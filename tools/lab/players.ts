import { gait, PACE, PUSH } from '../../src/shared/gait.ts';
import { ANIMS, UNITS } from '../../src/shared/constants.ts';
import { Button as B, type InputFrame, type Snapshot, type Vec3 } from '../../src/shared/types.ts';
import type { Game } from '../../src/sim/index.ts';
import type { World } from '../../src/sim/world.ts';
import { actOf, goalOf, placesAhead } from '../../src/lab/adapter.ts';
import { newMotion, stepMovement } from '../../src/shared/movement.ts';
import type { PlayerState } from '../../src/shared/types.ts';
import { WEAPON_STATS } from '../../src/shared/weapons.ts';
import { courseState, route } from './route.ts';
import { Swimmer } from './under.ts';
import { handling, stops } from '../../src/shared/vehicle.ts';
import { breathOf } from '../../src/shared/under.ts';
import { roundTrunks } from '../../src/shared/trunks.ts';

const DEATH = ANIMS.indexOf('death'), DOG = UNITS.indexOf('dog');
export const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const bearing = (from: Vec3, to: Vec3) => Math.atan2(from[0] - to[0], from[2] - to[2]);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const TURN = Math.PI * 2;

/** Tries the real legs in sixteen directions, walking and jumping, for two seconds each. Says how far each got, without touching the game. */
export function probe(w: World, p: PlayerState): { yaw: number; far: number; at: Vec3 }[] {
  const out: { yaw: number; far: number; at: Vec3 }[] = [];
  for (let k = 0; k < 16; k++) {
    const yaw = (k / 16) * Math.PI * 2;
    let best = 0, at = p.position;
    for (const jump of [false, true]) {
      let q: PlayerState = { ...p, position: [...p.position], velocity: [0, 0, 0], motion: p.motion ? { ...p.motion } : newMotion() };
      for (let t = 0; t < 60; t++) q = stepMovement(q, { seq: 0, moveX: 0, moveY: 1, yaw, pitch: 0, buttons: jump && t % 8 === 0 ? B.jump : 0, weaponSlot: 0 }, w);
      const far = Math.hypot(q.position[0] - p.position[0], q.position[2] - p.position[2]);
      if (far > best) { best = far; at = q.position; }
    }
    out.push({ yaw, far: best, at });
  }
  return out;
}

/** One person at the keyboard. Sees the snapshot and the world around them, never the script. */
export interface Bot { play(s: Snapshot, i: number): InputFrame }
export const PLAYERS = ['wanderer', 'jumper', 'runner', 'sitter', 'vandal', 'driver', 'backtracker', 'speedrunner', 'pacifist', 'pair', 'trespasser'] as const;
export type Name = (typeof PLAYERS)[number];
/** These want to win, in their own way. For all others a victory is an accident. */
export const AMBITIOUS: Name[] = ['backtracker', 'speedrunner', 'pacifist', 'pair', 'trespasser'];

/** Legs, eyes and hands that all of them share. */
export class Body {
  /** Cuts corners like a person instead of following the squares of the plan. */
  smooth = false;
  readonly w: World;
  private seed: number;
  points: Vec3[] = [];
  private at = 0;
  private spot: Vec3 = [0, 0, 0];
  since = 0;
  private detour = 0;
  private detourUntil = 0;
  private planned = -999;
  private patience = 75;
  private wider = 1;
  /** Steps up that he did not get on, how often, and until when he leaves them alone. */
  private no: { at: Vec3; times: number; until: number }[] = [];
  private held: Vec3 = [1e9, 0, 0];
  private heldAt = 0;
  /** The last search ended nowhere. */
  private blind = false;
  /** Where the plan had no floor when it was made, such as in water, and the house as he last looked at it. */
  private bare: boolean[] = [];
  private seen = -1;
  /** Houses that broke on his way, so far. */
  broke = 0;
  private last: Vec3 | null = null;
  private course = '';
  private to: Vec3 | null = null;
  private busy = 0;
  private slot = 0;
  /** Only in a mission with `under`. */
  swimmer?: Swimmer;
  constructor(w: World, seed: number) { this.w = w; this.seed = (seed * 7919 + 13) % 2147483647; }
  rnd() { return (this.seed = (this.seed * 16807) % 2147483647) / 2147483647; }
  blank(s: Snapshot, i: number): InputFrame { const p = s.players[i]; return { seq: 0, moveX: 0, moveY: 0, yaw: p.yaw, pitch: 0, buttons: 0, weaponSlot: this.slot }; }

  /** Free metres in a direction, at knee and at chest height. */
  room(p: Vec3, yaw: number, far = 16) {
    let free = far;
    for (const h of [0.55, 1.4]) { this.w.ray(p[0], p[1] + h, p[2], -Math.sin(yaw), 0, -Math.cos(yaw), far); free = Math.min(free, this.w.distance); }
    return free;
  }
  /** And could hit it: past a trunk he takes a step to the side first, as anybody would. */
  sees(p: Vec3, x: number, y: number, z: number) { return !this.w.stops(p[0], p[1] + 1.5, p[2], x, y, z); }

  /** Walks a heading. When something is in the way: jump, slide along it, turn back, as people do. */
  walk(f: InputFrame, s: Snapshot, i: number, yaw: number, run = false) {
    const p = s.players[i].position, t = s.tick;
    // Back at a checkpoint the clock is an earlier one: what he wanted until then is over.
    if (t < this.since) { this.detourUntil = 0; this.no = []; }
    if (Math.hypot(p[0] - this.spot[0], p[1] - this.spot[1], p[2] - this.spot[2]) > 0.9 || t < this.since) { this.spot = [...p]; this.since = t; }
    const stuck = t - this.since;
    // Hung up for good: look round properly and leave by the way that works.
    if (stuck > 60 && t > this.detourUntil) { const ways = probe(this.w, s.players[i]).filter((k) => k.far > 1.5); if (ways.length) { this.detour = wrap(ways[Math.floor(this.rnd() * ways.length)].yaw - yaw); this.detourUntil = t + 45; } }
    if (stuck > 20 && t > this.detourUntil) { this.detour = (this.rnd() - 0.5) * Math.min(TURN, 1.2 + stuck / 40); this.detourUntil = t + 12 + this.rnd() * 30; }
    if (stuck > 12 && t % 14 === 0) f.buttons |= B.jump;
    f.yaw = yaw + (t < this.detourUntil ? this.detour : 0);
    f.moveY = 1;
    if (run) f.buttons |= B.sprint;
  }
  /** Walks to a place over any way there is. Returns the metres that are left. */
  go(f: InputFrame, s: Snapshot, i: number, to: Vec3, near = 1, run = false): number {
    const p = s.players[i].position, t = s.tick, left = Math.hypot(flat(p, to), Math.max(0, Math.abs(p[1] - to[1]) - 1.5));
    if (left < near) return left;
    const moved = !this.to || Math.hypot(this.to[0] - to[0], this.to[1] - to[1], this.to[2] - to[2]) > 3, hops = gait.on && this.hopping(p, t), lost = (t - this.since > 75 && t - this.planned > this.patience) || hops;
    // Something fell into the way, or opened one. Everybody can see that.
    const course = courseState(this.w), changed = course !== this.course;
    // After a cabin that rides through the air there is no way, wherever it is by now, and its own ride is no news either.
    const step = this.last ? flat(this.last, to) : 0, rides = this.blind && step > 0 && step < 15 && t - this.planned <= this.patience;
    this.last = [...to];
    if (changed && !rides) this.patience = 75;
    // A floor he was going to walk on has fallen. The plans kept in route.ts still go over it, so he looks at everything anew.
    const fell = this.w.revision !== this.seen && !rides && this.points.some((q, k) => k >= this.at && !this.bare[k] && this.floorless(q));
    this.seen = this.w.revision;
    if (fell) { this.broke++; this.patience = 75; [this.wider, this.no] = [1, []]; }
    if (moved && !rides) [this.wider, this.no] = [1, []];
    if ((moved && !rides) || lost || (changed && !rides) || fell || t < this.planned || (this.at >= this.points.length && t - this.planned > this.patience)) {
      const [limit, greed, anew, shunned] = this.learnt(p, lost, t, fell);
      const cars = s.vehicles.filter((v) => Math.hypot(v.velocity[0], v.velocity[2]) < 0.5 && Math.hypot(v.position[0] - p[0], v.position[2] - p[2]) < 60);
      const found = this.w.under ? route(this.w, p, to, near, 40_000, 4, false, undefined, ((1 - breathOf(s.players[i], { breath: this.w.under.full / 30 })) * this.w.under.full) / 30, cars) : route(this.w, p, to, near, limit, greed, anew, shunned, 0, cars);
      // Whoever found no way looks further the next time. At a wall he would otherwise plan to stand where he stands, for ever.
      if (!found.reached) this.wider *= 4;
      // And if a step he failed at is on the only way there is, he has to try it again.
      if (!found.reached && this.wider > 12) this.no = [];
      // No way through: thinking again at once gives the same answer. Try with the legs for a while.
      this.patience = found.reached ? 75 : Math.min(600, this.patience * 2);
      this.blind = !found.reached;
      this.points = found.points; this.bare = found.points.map((q) => this.floorless(q)); this.at = 1; this.planned = t; this.to = [...to]; this.course = course;
    }
    if (this.w.under) { const at = (this.swimmer ??= new Swimmer(this.w)).steer(f, s.players[i], this.points, this.at, t); if (at !== undefined) { this.at = at; this.since = t; return left; } }
    // A way through water lies on its bed, and a swimmer is above it.
    while (this.at < this.points.length && flat(p, this.points[this.at]) < 0.42 && (s.players[i].swimming ? p[1] - this.points[this.at][1] > -1.6 : Math.abs(p[1] - this.points[this.at][1]) < 1.6)) this.at++;
    let next = this.points[Math.min(this.at, this.points.length - 1)] ?? to;
    if (this.smooth) for (let k = Math.min(this.at + 11, this.points.length - 1); k > this.at; k--) {
      const q = this.points[k];
      if (Math.abs(q[1] - p[1]) < 0.35 && this.straight(p, q)) { next = q; this.at = k; break; }
    }
    this.walk(f, s, i, bearing(p, next), run);
    if (gait.on) this.corner(f, s, i, next);
    this.brink(f, s, i, next);
    // Up a ledge: face it and jump.
    if (next[1] > p[1] + 0.45 && flat(p, next) < 1.6 && t % 8 === 0) f.buttons |= B.jump;
    return left;
  }
  /**
   * Whoever runs cannot turn on the spot (src/shared/gait.ts). Without this he would circle round the next point of his way for ever. A person
   * slows down before a sharp corner, and as soon as he is off his line.
   */
  private corner(f: InputFrame, s: Snapshot, i: number, next: Vec3) {
    const { position: p, velocity: v } = s.players[i], now = Math.hypot(v[0], v[2]), d = flat(p, next);
    if (now < 1.4 || s.tick < this.detourUntil) return;
    const k = Math.min(this.points.length - 1, Math.max(this.at, this.points.indexOf(next)) + 3), on = this.points[k], u0 = (next[0] - p[0]) / (d || 1), u1 = (next[2] - p[2]) / (d || 1);
    const far = on ? flat(next, on) : 0, bend = far > 0.3 ? Math.acos(Math.max(-1, Math.min(1, (u0 * (on[0] - next[0]) + u1 * (on[2] - next[2])) / far))) : 0;
    const off = Math.acos(Math.max(-1, Math.min(1, (u0 * v[0] + u1 * v[2]) / now)));
    // How fast he may be there, and so how fast he may be here.
    // At the end of his way he wants to stand, or he runs past it, turns, and runs past it again.
    const there = next === this.points.at(-1) ? 1.2 : bend > 0.5 ? 1.2 / Math.sin(bend / 2) : 9, here = Math.min(Math.sqrt(there * there + 2 * 6 * d), off > 0.5 ? Math.max(1.2, Math.sqrt(PUSH.bend * d) * 0.6) : 9);
    if (here < (f.buttons & B.sprint ? PACE.sprint : PACE.jog)) { f.buttons &= ~B.sprint; f.moveY = Math.min(1, here / PACE.jog); }
  }
  /** An open edge beside the way, as on a stair without a railing: he keeps half a metre from it, unless he means to go down there. */
  private brink(f: InputFrame, s: Snapshot, i: number, next: Vec3) {
    const { position: p, stance, swimming } = s.players[i];
    if (stance === 'air' || swimming || this.w.under || next[1] < p[1] - 0.6) return;
    // He tries to get free in any direction, but not in one where there is no floor.
    if (s.tick < this.detourUntil) {
      const open = (yaw: number) => [0.4, 0.8].every((k) => this.w.groundHeight(p[0] - Math.sin(yaw) * k, p[2] - Math.cos(yaw) * k, p[1] + 0.8) > p[1] - 1);
      const yaw = [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8, 2.4, -2.4, Math.PI].map((k) => f.yaw + k).find(open);
      if (yaw === undefined) f.moveY = 0; else f.yaw = yaw;
      return;
    }
    const sin = -Math.sin(f.yaw), cos = -Math.cos(f.yaw), deep = (side: number) => [0, 0.5].some((k) => this.w.groundHeight(p[0] + sin * k - cos * side, p[2] + cos * k + sin * side, p[1] + 0.8) < p[1] - 1);
    // Positive is to his right, as he walks.
    const right = deep(0.5), left = deep(-0.5);
    if (right !== left) f.yaw += right ? 0.45 : -0.45;
  }
  private floorless(q: Vec3) { return this.w.groundHeight(q[0], q[2], q[1] + 0.4) < q[1] - 1; }
  /** Metres of the way that are left, if there is one. */
  rest(p: Vec3): number {
    if (this.blind || this.at >= this.points.length) return Infinity;
    let sum = 0, last = p;
    for (let k = this.at; k < this.points.length; k++) { const q = this.points[k]; sum += Math.hypot(q[0] - last[0], q[1] - last[1], q[2] - last[2]); last = q; }
    return sum;
  }
  /** Eight seconds in the same three metres, on the way somewhere else. Up and down is no way. */
  private hopping(p: Vec3, t: number) {
    if (flat(p, this.held) > 3 || t < this.heldAt) [this.held, this.heldAt] = [[...p], t];
    if (t - this.heldAt < 240) return false;
    this.heldAt = t;
    return true;
  }
  /** How far to look for a way, and where it does not go although the plan says so: a step up that he did not get on. */
  private learnt(p: Vec3, lost: boolean, t: number, fresh = false): [number?, number?, boolean?, ((x: number, z: number, y: number, rise: number) => boolean)?] {
    if (!gait.on) return [25_000, 1.6, fresh];
    const ledge = lost ? this.points.find((q, k) => k > 0 && q[1] > this.points[k - 1][1] + 0.45 && flat(p, q) < 3) : undefined;
    if (ledge) {
      // One miss is bad luck: he came too fast, or jumped too soon. After the second one he goes another way, and after half a minute he has forgotten.
      let known = this.no.find((q) => flat(q.at, ledge) < 2 && Math.abs(q.at[1] - ledge[1]) < 1);
      if (!known) this.no.push((known = { at: ledge, times: 0, until: 0 }));
      if (++known.times > 1) known.until = t + 900;
    }
    const no = this.no.filter((q) => q.until > t).map((q) => q.at);
    return [25_000 * Math.min(12, this.wider), 1.6, fresh, no.length ? (x, z, _, rise) => rise > 0.45 && no.some((q) => Math.abs(q[0] - x) < 9 && Math.abs(q[2] - z) < 9) : undefined];
  }
  /** Can the legs go straight there? */
  straight(p: Vec3, q: Vec3) {
    const far = flat(p, q), n = Math.ceil(far / 0.4);
    let foot = p[1];
    for (let k = 1; k <= n; k++) {
      const x = p[0] + ((q[0] - p[0]) * k) / n, z = p[2] + ((q[2] - p[2]) * k) / n, y = this.w.groundHeight(x, z, foot + 0.39);
      if (y < foot - 0.6 || this.w.blocked(x, y, z, 0.36, 1.72)) return false;
      foot = y;
    }
    return true;
  }
  /** The way the plan goes, some metres on. */
  onward(p: Vec3, metres: number): Vec3 | null {
    let last = p, left = metres;
    for (let k = this.at; k < this.points.length; k++) { const q = this.points[k]; left -= Math.hypot(q[0] - last[0], q[2] - last[2]); last = q; if (left <= 0) break; }
    return last === p ? null : last;
  }
  enemy(s: Snapshot, i: number, far: number) {
    const v = s.soldiers, p = s.players[i].position;
    let best = far, found = -1;
    for (let j = 0; j < v.count; j++) {
      if (v.anim[j] === DEATH || v.pose?.[j]) continue;
      const d = Math.hypot(v.x[j] - p[0], v.z[j] - p[2], v.y[j] - p[1]);
      if (d < best && this.sees(p, v.x[j], v.y[j] + (v.unit[j] === DOG ? 0.45 : 1.15), v.z[j])) { best = d; found = j; }
    }
    return found;
  }
  shoot(f: InputFrame, s: Snapshot, i: number, j: number) {
    const v = s.soldiers;
    this.shootAt(f, s, i, [v.x[j], v.y[j] + (v.unit[j] === DOG ? 0.4 : 1.1), v.z[j]]);
  }
  shootAt(f: InputFrame, s: Snapshot, i: number, at: Vec3) {
    const p = s.players[i], heading = f.yaw, d = flat(p.position, at), k = [f.moveX, f.moveY];
    f.yaw = bearing(p.position, at) + (this.rnd() - 0.5) * 0.02;
    f.pitch = Math.atan2(at[1] - p.position[1] - 1.5, d);
    // Legs keep going where they were going.
    const turn = wrap(heading - f.yaw);
    f.moveX = k[0] * Math.cos(turn) - k[1] * Math.sin(turn); f.moveY = k[1] * Math.cos(turn) + k[0] * Math.sin(turn);
    if (!p.ammo && !p.reserve && s.tick > this.busy) { this.slot = (this.slot + 1) % 4; this.busy = s.tick + 15; }
    f.weaponSlot = this.slot;
    f.buttons |= B.aim;
    if (s.tick % 4 < 2) f.buttons |= B.fire;
  }
  tap(s: Snapshot, i: number, every = 12) { return (s.tick + i) % every === 0 ? B.use : 0; }
}

/** Lying down: hold the key that helps, as the screen says. */
const down = (body: Body, s: Snapshot, i: number) => ({ ...body.blank(s, i), buttons: B.use });

export function disobey(name: Name, g: Game, seed: number): Bot {
  if (name === 'speedrunner') return seeker(g, seed, { fight: false, rush: true });
  if (name === 'pair') {
    // One goes for the goal, the other leaves.
    const keen = seeker(g, seed), other = disobey(seed % 2 ? 'runner' : 'wanderer', g, seed + 7);
    return { play: (s, i) => (i ? other : keen).play(s, i) };
  }
  if (name === 'pacifist') {
    const gentle = seeker(g, seed, { fight: false }), idler = disobey('wanderer', g, seed);
    return { play(s, i) { const f = (s.tick % 1500 < 700 ? idler : gentle).play(s, i); f.buttons &= ~(B.fire | B.aim | B.melee | B.throwItem); return f; } };
  }
  if (name === 'backtracker') return backtracker(g, seed);
  if (name === 'trespasser') return trespasser(g, seed);
  const body = new Body(g.world, seed), { world } = g, been = new Map<string, number>();
  const cell = (x: number, z: number) => `${Math.round(x / 3)},${Math.round(z / 3)}`;
  let way = 0, until = 0, target: Vec3 | null = null, hurt = -999, health = 100;

  /** Somewhere new, somewhere open, not straight back. */
  const curious = (p: Vec3) => {
    let best = -1e9, pick = way;
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * TURN + body.rnd() * 0.3, free = body.room(p, a, 14);
      if (free < 1) continue;
      let old = 0;
      for (let d = 2; d < free; d += 3) old += been.get(cell(p[0] - Math.sin(a) * d, p[2] - Math.cos(a) * d)) ?? 0;
      const score = Math.min(free, 10) - old * 2 + Math.cos(wrap(a - way)) * 2 + body.rnd() * 5;
      if (score > best) { best = score; pick = a; }
    }
    return pick;
  };
  const wander = (f: InputFrame, s: Snapshot, i: number) => {
    const p = s.players[i];
    if (s.tick % 30 === 0) { const c = cell(p.position[0], p.position[2]); been.set(c, (been.get(c) ?? 0) + 1); }
    if (s.tick > until || until - s.tick > 200) { way = curious(p.position); until = s.tick + 25 + body.rnd() * 80; }
    body.walk(f, s, i, way, body.rnd() < 0.5);
    if (p.use && body.rnd() < 0.04) f.buttons |= B.use;
    if (body.rnd() < 0.01) f.buttons |= B.jump;
  };
  /** Any edge to fall off, wall to climb or water to fall in. */
  const ledge = (p: Vec3): Vec3 | null => {
    let best = 0, found: Vec3 | null = null;
    for (let k = 0; k < 20; k++) {
      const a = (k / 20) * TURN + body.rnd() * 0.2;
      let was = p[1];
      for (let d = 0.6; d < 9; d += 0.6) {
        const x = p[0] - Math.sin(a) * d, z = p[2] - Math.cos(a) * d, y = world.groundHeight(x, z, was + 1.9);
        if (!Number.isFinite(y) || world.blocked(x, y, z, 0.31, 1.7)) break;
        const step = Math.abs(y - was) > 0.6 ? 2 + Math.abs(y - was) : world.waterHeight(x, z) - y > 0.5 ? 3 : 0;
        const score = step && step * (0.4 + body.rnd()) - (been.get(cell(x, z)) ?? 0) * 1.5 - d * 0.1;
        if (score > best) { best = score; found = [p[0] - Math.sin(a) * (d + 0.8), y, p[2] - Math.cos(a) * (d + 0.8)]; }
        was = y;
      }
    }
    return found;
  };
  let mark: { at: Vec3; until: number } | null = null, turn = 0, gas = 1, change = 0;
  /** Shoots and blows up whatever is there: people we need, things to work, cars, walls, the floor underneath, the ceiling. */
  const vandal = (f: InputFrame, s: Snapshot, i: number) => {
    const p = s.players[i].position;
    if (!mark || s.tick > mark.until || mark.until - s.tick > 400) {
      const near = [...(s.people ?? []).map((h) => h.position), ...(s.props ?? []).filter((q) => q.active).map((q) => q.position), ...s.vehicles.filter((v) => v.health > 0).map((v) => v.position)].filter((q) => flat(p, q) < 45);
      if (near.length && body.rnd() < 0.5) { const q = near[Math.floor(body.rnd() * near.length)]; mark = { at: [q[0], q[1] + 0.7, q[2]], until: s.tick + 200 }; }
      else {
        const a = body.rnd() * TURN, up = [-1.4, -0.3, 0, 0.1, 0.4, 1.4][Math.floor(body.rnd() * 6)], c = Math.cos(up), eye: Vec3 = [p[0], p[1] + 1.5, p[2]], d: Vec3 = [-Math.sin(a) * c, Math.sin(up), -Math.cos(a) * c];
        world.ray(...eye, ...d, 25);
        const far = world.distance;
        mark = { at: [eye[0] + d[0] * far, eye[1] + d[1] * far, eye[2] + d[2] * far], until: s.tick + 70 + body.rnd() * 90 };
      }
    }
    const far = flat(p, mark.at);
    if (far > 14 || (far > 1 && !body.sees(p, ...mark.at) && mark.until - s.tick > 80)) body.go(f, s, i, [mark.at[0], world.groundHeight(mark.at[0], mark.at[2], mark.at[1] + 0.5), mark.at[2]], 6, true);
    else if (body.rnd() < 0.3) f.moveX = body.rnd() < 0.5 ? -1 : 1;
    body.shootAt(f, s, i, mark.at);
    f.weaponSlot = Math.floor(s.tick / 240) % 4;
    if (s.tick % 90 === 0) f.buttons |= B.throwItem;
  };
  /** Takes any car and drives it anywhere, at full speed. */
  const joyride = (f: InputFrame, s: Snapshot, i: number) => {
    const p = s.players[i];
    if (p.vehicle === null) {
      const car = s.vehicles.filter((v) => v.health > 0 && !v.occupants.length).sort((a, b) => flat(a.position, p.position) - flat(b.position, p.position))[0];
      if (!car || s.tick % 2400 > 1800) { wander(f, s, i); return; }
      if (body.go(f, s, i, car.position, 2.6, true) < 3.6 || p.use === 'drive') f.buttons |= body.tap(s, i, 10);
      return;
    }
    if (s.tick > change || change - s.tick > 300) { change = s.tick + 30 + body.rnd() * 130; turn = body.rnd() < 0.45 ? 0 : (body.rnd() - 0.5) * 2; gas = body.rnd() < 0.15 ? -1 : 1; }
    f.moveX = turn; f.moveY = gas;
    if (s.tick % 1500 === 0) f.buttons |= B.use;
  };
  const start = [...g.s.players[0].position] as Vec3, border = ((seed * 0.375) % 1) * TURN, sits = seed % 2 ? 0 : 300 + seed * 60;

  return { play(s, i) {
    const p = s.players[i];
    if (!p.health) return down(body, s, i);
    const f = body.blank(s, i);
    if (p.health < health - 1) hurt = s.tick;
    health = p.health;
    if (name === 'sitter') { if (s.tick < sits) wander(f, s, i); return f; }
    if (name === 'wanderer') wander(f, s, i);
    else if (name === 'jumper') {
      if (s.tick % 30 === 0) { const c = cell(p.position[0], p.position[2]); been.set(c, (been.get(c) ?? 0) + 1); }
      if (!target || s.tick > until || until - s.tick > 200 || flat(p.position, target) < 0.5) { target = ledge(p.position); until = s.tick + 40 + body.rnd() * 40; }
      if (target) { body.walk(f, s, i, bearing(p.position, target), true); if (s.tick % 9 === 0) f.buttons |= B.jump; } else wander(f, s, i);
    } else {
      // Out of the house first, then straight on for as long as there is ground.
      const out = 60 + Math.floor(s.tick / 300) * 40;
      const goal: Vec3 = [start[0] - Math.sin(border) * out, 0, start[2] - Math.cos(border) * out];
      goal[1] = world.groundHeight(goal[0], goal[2]);
      if (body.go(f, s, i, goal, 4, true) < 4) body.walk(f, s, i, border, true);
    }
    if (s.tick - hurt < 90 && !s.weaponsLowered) { const j = body.enemy(s, i, 25); if (j >= 0) body.shoot(f, s, i, j); }
    return f;
  } };
}

/** Forgets something at home, again and again. */
function backtracker(g: Game, seed: number): Bot {
  const keen = seeker(g, seed), body = new Body(g.world, seed + 5), home = [...g.s.players[0].position] as Vec3;
  let act = '', since = 0, back = false;
  return { play(s, i) {
    const now = actOf(s), p = s.players[i];
    if (s.tick < since) since = s.tick;
    if (!back && ((act && now !== act) || s.tick - since > 1500)) { back = true; since = s.tick; }
    act = now;
    if (!back || !p.health) return keen.play(s, i);
    const f = body.blank(s, i);
    if (p.vehicle !== null) { const car = s.vehicles.find((v) => v.id === p.vehicle); f.buttons = body.tap(s, i, 20); if (car) stops(f, car); return f; }
    if (body.go(f, s, i, home, 2, true) >= 2 && s.tick - since < 2400) return f;
    if (s.tick - since > 300) { back = false; since = s.tick; }
    return body.blank(s, i);
  } };
}

/** Goes straight into a later act, from whatever side comes up. */
function trespasser(g: Game, seed: number): Bot & { readonly target: string } {
  // First the acts that begin when somebody walks in. The places of the others are worth a visit too.
  const list = placesAhead(g).sort((a, b) => +a.open - +b.open), place = list[list.length - 1 - ((seed - 1) % Math.max(1, list.length))], body = new Body(g.world, seed + 9), wanderer = disobey('wanderer', g, seed);
  let entry: Vec3 | null = null;
  if (place) for (let n = 0; n < 24 && !entry; n++) {
    const a = seed * 2.4 + n * 0.7, r = place.radius * (0.85 - 0.03 * n), at: Vec3 = [place.at[0] + Math.cos(a) * r, 0, place.at[2] + Math.sin(a) * r];
    at[1] = g.world.groundHeight(at[0], at[2], place.at[1] + 3);
    if (place.inside(at) && !g.world.blocked(at[0], at[1], at[2], 0.35, 1.75)) entry = at;
  }
  let there = 0;
  return { target: place?.act ?? '', play(s, i) {
    const p = s.players[i];
    if (!p.health) return down(body, s, i);
    if (!entry || there > 0) { there++; return wanderer.play(s, i); }
    const f = body.blank(s, i);
    if (body.go(f, s, i, entry, 3, true) < 3) there = 1;
    return f;
  } };
}

/** Does what a player who wants to finish would do with what can be seen: go to the goal, use what offers itself, fight, look around. */
export function seeker(g: Game, seed: number, { fight = true, rush = false, smooth = false } = {}): Bot & { readonly idle: number; rest(): void; readonly body: Body } {
  const bodies = [0, 1, 2, 3].map((i) => { const b = new Body(g.world, seed + 101 * i); b.smooth = smooth; return b; }), tried = new Map<string, number>();
  let goal = '', since = 0, idle = 0, closest = Infinity, closer = 0, busy = 0, plan: { key: string; at: Vec3; shoot: boolean; until: number } | null = null, drives = [0, 1, 2, 3].map(() => ({ at: [0, 0, 0] as Vec3, since: 0 }));
  /** Whoever has got out of a car that would not go does not get into the same one again at once. */
  const knocks = [0, 1, 2, 3].map(() => ({ car: -1, times: 0, at: 0 }));
  /** Where the goal was when it last moved, for whoever is at the wheel, and when that was. */
  const hunts = [0, 1, 2, 3].map(() => ({ at: [0, 0, 0] as Vec3, since: -99 }));
  const dead = [0, 1, 2, 3].map(() => ({ car: -1, until: 0 })), wont = (i: number, car: { id: number } | undefined, t: number) => car?.id === dead[i].car && t < dead[i].until && t > dead[i].until - 700;
  /** Whoever goes up a stair gets no nearer by air, and the other stair may be on the far side of the house. So the way that is left counts as well. */
  const least = [0, 1, 2, 3].map(() => Infinity), broke = [0, 0, 0, 0], thrown = [0, 0, 0, 0];
  const firm = new Set<string>(), spots = new Map<string, Vec3>();
  /** The marker, or a place to stand as near to it as there is, once the floor under it has fallen. Whoever sees the hole stops at its edge. */
  const footing = (at: Vec3): Vec3 => {
    const key = at.map((v) => Math.round(v * 2)).join(), w = g.world, floor = (x: number, z: number) => { const y = w.groundHeight(x, z, at[1] + 1.2); return Math.abs(y - at[1]) < 1.7 ? y : NaN; };
    if (!Number.isNaN(floor(at[0], at[2]))) { firm.add(key); return at; }
    if (!firm.has(key)) return at;
    const known = spots.get(`${key} ${w.revision}`);
    if (known) return known;
    let found = at;
    search: for (let d = 0.5; d <= 4; d += 0.5) for (let k = 0; k < 16; k++) {
      const x = at[0] + Math.cos(k * 0.393) * d, z = at[2] + Math.sin(k * 0.393) * d, y = floor(x, z);
      // Not on the last hand's breadth, or the next search finds nothing to stand on within reach.
      if (!Number.isNaN(y) && !w.blocked(x, y, z, 0.36, 1.72) && [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].every(([a, b]) => Math.abs(floor(x + a, z + b) - y) < 0.4)) { found = [x, y, z]; break search; }
    }
    spots.set(`${key} ${w.revision}`, found);
    return found;
  };
  return {
    /** Ticks spent at the goal with nothing left to do. */
    get idle() { return idle; },
    rest() { idle++; },
    get body() { return bodies[busy]; },
    play(s, i) {
      const body = bodies[(busy = i)], p = s.players[i];
      if (!p.health) return down(body, s, i);
      const f = body.blank(s, i), now = goalOf(s), key = `${now?.id} ${now?.target?.map((v) => Math.round(v / 3))}`;
      if (key !== goal || s.tick < since) { goal = key; since = closer = s.tick; closest = Infinity; least.fill(Infinity); thrown.fill(0); idle = 0; plan = null; tried.clear(); }
      const target = now?.target ? footing(now.target) : null, age = s.tick - since;
      if (p.vehicle !== null) return steer(f, s, i, target, age);
      const friend = s.players.find((q) => q.stance === 'downed' && q.id !== p.id);
      if (friend) { if (body.go(f, s, i, friend.position, 1.6, true) < 1.6) f.buttons |= B.use; return f; }
      // Empty hands, and something to fight with lies about. Or hurt, and there is a bandage. Nobody walks past that.
      const guns = g.s.kit[i], empty = !!p.unarmed || !(p.ammo + p.reserve > 0 || guns.guns.some((w, k) => k !== guns.slot && WEAPON_STATS[w].reload.length > 0 && guns.clips[k] + guns.spare[k] > 0));
      if (empty || p.health < 55) {
        const find = (s.pickups ?? []).filter((q) => ((q.reward in WEAPON_STATS && empty) || (q.reward === 'ammo' && empty && !p.unarmed) || (q.reward === 'heal' && p.health < 55)) && flat(q.position, p.position) < 32 && Math.abs(q.position[1] - p.position[1]) < 3 && (tried.get(`take ${q.position.join()}`) ?? 0) < 1500).sort((a, b) => flat(a.position, p.position) - flat(b.position, p.position))[0];
        if (find) {
          const key = `take ${find.position.join()}`;
          const left = body.go(f, s, i, find.position, 0.8, true);
          // Fifty seconds to get there, but five beside it: it can lie under the stair he is standing on.
          tried.set(key, (tried.get(key) ?? 0) + (left < 2.5 ? 10 : 1));
          if (left < 1.9) f.buttons |= body.tap(s, i, 8);
          return f;
        }
      }
      const beside = [...s.vehicles].sort((a, b) => flat(a.position, p.position) - flat(b.position, p.position))[0], boards = p.use === 'drive' && !wont(i, beside, s.tick);
      // The marker stands on the car itself or at its door: he is meant to get in, not to climb onto its roof.
      const meant = !!target && !!beside && flat(beside.position, target) < 2.5;
      const away = target ? Math.hypot(flat(p.position, target), Math.max(0, Math.abs(p.position[1] - target[1]) - 1.5)) : 0;
      // With the weapon at his cheek he is half as fast as he was. Whoever has far to go keeps it for those who are close.
      const foe = s.weaponsLowered || !fight ? -1 : body.enemy(s, i, gait.on && away > 25 ? 15 : 32);
      if (plan && (s.tick > plan.until || s.tick < plan.until - 1000)) { tried.set(plan.key, (tried.get(plan.key) ?? 0) + 1); plan = null; }
      // Far to go and a car beside the road: anybody would take it. Not a third time, though.
      const ride = away > 60 && foe < 0 && (tried.get('ride') ?? 0) < 2 ? s.vehicles.find((c) => c.health > 0 && c.kind !== 'horse' && !wont(i, c, s.tick) && flat(c.position, p.position) < 18) : undefined;
      if (ride) {
        const left = body.go(f, s, i, ride.position, 2.6, true);
        if (left < 3.4 || boards) f.buttons |= body.tap(s, i, 10);
        // A person who stands beside a car and is offered no seat goes on after two seconds. The others wait out their time, as they always have.
        if (smooth && left < 3.4 && !boards) { const waits = (tried.get('ride waits') ?? 0) + 1; tried.set('ride waits', waits); if (waits > 60) { dead[i] = { car: ride.id, until: s.tick + 699 }; tried.set('ride', (tried.get('ride') ?? 0) + 1); tried.delete('ride waits'); tried.delete('ride at'); return f; } }
        if ((tried.get('ride at') ?? s.tick) + 450 < s.tick) { tried.set('ride', (tried.get('ride') ?? 0) + 1); tried.delete('ride at'); } else tried.set('ride at', tried.get('ride at') ?? s.tick);
        return f;
      }
      if (away < closest - 2) { closest = away; closer = s.tick; }
      if (body.broke !== broke[i]) { broke[i] = body.broke; least[i] = Infinity; }
      if (!plan && target && s.tick % 15 === 0) { const rest = body.rest(p.position); 
        // Somebody who fell off the stair, or was thrown back, begins it again. Three times, then something is wrong with that way.
        if (rest < least[i] - 2 || (Number.isFinite(rest) && rest > least[i] + 8 && thrown[i]++ < 3)) { least[i] = rest; closer = s.tick; }
      }
      // On the way for as long as it gets nearer. After 25 s without that, try something else for a while.
      if (!plan && s.tick - closer > 1500) { closer = s.tick; closest = Infinity; least.fill(Infinity); }
      if (target && !plan && away > 1.1 && s.tick - closer < 750) body.go(f, s, i, target, 0.6, rush || away > 12);
      else {
        // Here, and nothing happened. Try everything that could be meant, nearest and least tried first.
        if (foe < 0 && target && away < 4) idle++;
        plan ??= interest(s, p.position, target);
        if (plan) {
          const left = body.go(f, s, i, plan.at, plan.shoot ? 9 : 0.9, true);
          // Here, and it asks for nothing: a person looks at something else instead of waiting for it. At the goal he stays, and a place he only came to look at gets seven seconds.
          if (smooth && left < (plan.shoot ? 9 : 0.9) && !p.use) { const waits = (tried.get(`waits ${plan.key}`) ?? 0) + 1; tried.set(`waits ${plan.key}`, waits); if (waits > (plan.key === 'goal' ? 1e9 : plan.key === 'look around' && !company(s, p.position) ? 210 : 60)) { tried.delete(`waits ${plan.key}`); plan.until = s.tick; } }
          if (plan.shoot && fight && left < 14 && body.sees(p.position, ...plan.at)) body.shootAt(f, s, i, plan.at);
        }
      }
      // Somebody was left behind. Pick them up, bring them, put them down at the goal.
      if (p.carrying) { plan = null; if (target && body.go(f, s, i, target, 3, false) < 3.5) f.buttons |= body.tap(s, i, 10); return f; }
      if (p.use === 'carry' && plan?.key.startsWith('person')) f.buttons |= body.tap(s, i, 10);
      // Heavy loads only move while Use stays down. A tap every ten steps
      // leaves the load behind as soon as the marker switches to its destination.
      if (typeof p.dragging === 'string' && s.props?.some((q) => q.active && q.id === p.dragging)) f.buttons |= B.use;
      else if (p.use && p.use !== 'drive' && p.use !== 'carry') f.buttons |= body.tap(s, i, 10);
      else if (boards && (meant || plan?.key.startsWith('car') || (away > 40 && age > 60))) f.buttons |= body.tap(s, i, 10);
      // Work that wants the key held.
      if (p.use === 'work' && s.tick % 300 > 150) f.buttons |= B.use;
      // A car that puts him out again as soon as he sits: he walks away after the third time.
      if (gait.on && p.use === 'drive' && f.buttons & B.use) {
        const car = [...s.vehicles].sort((a, b) => flat(a.position, p.position) - flat(b.position, p.position))[0], n = knocks[i];
        if (car && (n.car !== car.id || s.tick - n.at > 150 || s.tick < n.at)) [n.car, n.times] = [car.id, 0];
        n.at = s.tick;
        if (car && ++n.times >= 3) { dead[i] = { car: car.id, until: s.tick + 600 }; n.times = 0; }
      }
      if (foe >= 0) { idle = 0; body.shoot(f, s, i, foe); }
      return f;
    },
  };

  /** Somebody awake within 30 m: nobody admires the view then. */
  function company(s: Snapshot, at: Vec3): boolean { const v = s.soldiers; for (let j = 0; j < v.count; j++) if (v.anim[j] !== DEATH && !v.pose?.[j] && (v.x[j] - at[0]) ** 2 + (v.z[j] - at[2]) ** 2 < 900) return true; return false; }
  function interest(s: Snapshot, p: Vec3, target: Vec3 | null) {
    const list: { key: string; at: Vec3; shoot: boolean; far: number }[] = [], v = s.soldiers, add = (key: string, at: Vec3, shoot = false, worse = 0) => list.push({ key, at, shoot, far: flat(p, at) + worse + (tried.get(key) ?? 0) * 60 });
    if (target) add('goal', target);
    for (const q of s.props ?? []) if (q.active) { const y = g.world.groundHeight(q.position[0], q.position[2], q.position[1] + 0.3); add(`prop ${q.id}`, [q.position[0], Math.max(y, q.position[1] - 1.7), q.position[2]]); add(`shoot ${q.id}`, q.position, true, 15); }
    for (const c of s.vehicles) if (c.health > 0) add(`car ${c.id}`, c.position, false, 10);
    for (const h of s.people ?? []) if (h.mode !== 'follow' || flat(h.position, p) > 16) add(`person ${h.id}`, h.position, false, target && flat(h.position, target) > 14 ? -20 : 5);
    for (let j = 0, n = 0; j < v.count && n < 12; j++) if (v.anim[j] !== DEATH && !v.pose?.[j]) { n++; add(`man ${v.id[j]}`, [v.x[j], v.y[j], v.z[j]], false, 8); }
    for (let n = 0; n < 3; n++) { const a = bodies[0].rnd() * TURN, r = 5 + bodies[0].rnd() * 20, at: Vec3 = [p[0] + Math.cos(a) * r, 0, p[2] + Math.sin(a) * r]; at[1] = g.world.groundHeight(at[0], at[2], p[1] + 3); add('look around', at, false, 30); }
    list.sort((a, b) => a.far - b.far);
    return list[0] ? { ...list[0], until: s.tick + 150 + Math.min(600, list[0].far * 8) } : null;
  }
  /** Somebody who gets away, such as a rider: nobody leaves the wheel to run after a horse. He gets out when the goal has kept to one place for two thirds of a second. */
  function flees(i: number, tick: number, target: Vec3): boolean {
    const h = hunts[i];
    if (tick < h.since || flat(target, h.at) > 1.5) { h.at = [...target]; h.since = tick; }
    return tick - h.since < 20;
  }
  function steer(f: InputFrame, s: Snapshot, i: number, target: Vec3 | null, age: number) {
    const p = s.players[i], drive = drives[i], car = s.vehicles.find((c) => c.id === p.vehicle);
    if (!car || car.occupants[0] !== p.id) { if (!target || age > 900) f.buttons |= bodies[i].tap(s, i, 40); return f; }
    const q = car.rotation, yaw = Math.atan2(2 * (q[3] * q[1] + q[0] * q[2]), 1 - 2 * (q[1] * q[1] + q[0] * q[0])), speed = Math.hypot(car.velocity[0], car.velocity[2]);
    if (flat(car.position, drive.at) > 3 || s.tick < drive.since) { drive.at = [...car.position]; drive.since = s.tick; }
    const stuck = s.tick - drive.since;
    const runs = !!target && flees(i, s.tick, target);
    // A car needs its way to stop: at sixteen metres a second twenty-three of them.
    if (!target || (flat(car.position, target) < Math.max(5, (speed * speed) / 11) && !runs) || stuck > 700) { if (speed > 1) stops(f, car); else f.buttons |= bodies[i].tap(s, i, 30); if (stuck > 700) dead[i] = { car: car.id, until: s.tick + 600 }; if (stuck > 760) drive.since = s.tick; return f; }
    // Round a trunk beside the road, which he sees as well as anybody.
    let to = bearing(car.position, target);
    const w = g.world, wide = handling[car.kind].width;
    if (w.trees) { const by = roundTrunks(w.trees, ...car.position, -Math.sin(to), -Math.cos(to), wide + 0.6, wide + 0.25, Math.min(flat(car.position, target), Math.max(9, speed * 1.6)), car.id); to = Math.atan2(-by.x, -by.z); }
    const off = wrap(to - yaw), back = stuck > 60 && stuck % 120 > 60;
    f.yaw = yaw; f.moveX = Math.max(-1, Math.min(1, -off * 2)) * (back ? -1 : 1);
    f.moveY = back ? -1 : speed > (Math.abs(off) > 0.5 ? 5 : 16) ? 0 : 1;
    return f;
  }
}
