import { gait, PACE, REEL, reels } from '../shared/gait.ts';
import { strike } from '../shared/movement.ts';
import type { BodyEvent, PlayerState, Vec3 } from '../shared/types.ts';
import { contact, contactPlayer } from './body.ts';
import { helpless, resting } from './control.ts';
import type { Game } from './index.ts';
import { shift } from './space.ts';
import { unit as U } from './state.ts';
import { ANIMS } from '../shared/constants.ts';

// Who pushes a player, and how far. A shield, the shoulder of a man who runs for his life, the flank of a horse, the wave of a blast, a
// friend who does not look where he runs, a crowd that heaves. What he gets of it follows from the mass and the speed of whoever
// pushes, as two bodies share their speed when they meet. A light push costs him half a step, a heavy one at most two. He stays on his feet and
// can walk and shoot all the time, only his aim waits until he has his balance (REEL in gait.ts). Nobody is hurt by it.
//
// A player who runs into somebody shoulders him aside: into(). Weapon blows and a rider at rest: shove(). Cars: cars.ts.

/** Kilograms with what he carries: the player, a man without armour, in mail, in plate, a horse with its rider. A shield as large as a door is as much as mail. */
const HIMSELF = 100, BARE = 80, MAIL = 95, PLATE = 115, HORSE = 560, SHIELD = 12;
/** People are neither balls nor sacks of flour. */
const SPRINGS = 1.2,
  /** Metres per second. More he does not get, or he would have to fall. Up to LIGHT it is a light one, and below FELT nobody notices. */
  MOST = PACE.sprint, LIGHT = 2.4, FELT = 0.7,
  /** Ticks between two pushes, and after a heavy one all others are light for so long. Nobody is passed on from shield to shield. */
  APART = 30, HEAVY = 60,
  /** Whoever brushes past pulls him along a little. */
  RUBS = 0.35,
  /** Ticks after a hard push in which nobody begins a blow at him. */
  SPARED = 21;

const heavyUnits: Partial<Record<number, number>> = { [U.knight]: PLATE, [U.boss]: PLATE, [U.porter]: PLATE, [U.manAtArms]: MAIL, [U.spearman]: MAIL, [U.sergeant]: MAIL, [U.pavise]: MAIL + SHIELD };
export function massOf(g: Game, i: number) {
  const b = g.s.army.view;
  return b.flags[i] & 8 ? HORSE : (heavyUnits[b.unit[i]] ?? BARE) + (b.shield[i] ? SHIELD : 0);
}
/** Metres per second that somebody who stands gets from whoever comes at him with this mass and speed. */
export const gives = (mass: number, speed: number) => (SPRINGS * speed * mass) / (mass + HIMSELF);
/** Steps until he has caught himself. */
export const lasts = (speed: number) => Math.min(REEL.steps, Math.round(4 + speed * 2.6));

const KNOCKED = ANIMS.indexOf('knockdown');
/** His place is his own: nothing carries him, holds him or leads him along an edge. */
const loose = (p: PlayerState) =>
  p.health > 0 && p.vehicle === null && p.draggedBy === undefined && p.dragging === undefined && !p.stunt && !(p.motion?.ticks && p.motion.action !== 'dive' && p.motion.action !== 'roll' && p.motion.action !== 'slide');
const busy = (p: PlayerState) =>
  p.health <= 0 || p.vehicle !== null || p.deck !== undefined || p.draggedBy !== undefined || p.dragging !== undefined || !!p.swimming || !!p.stunt || !!p.motion?.ticks || !!p.motion?.thrown || (p.stance !== 'stand' && p.stance !== 'crouch');
/** How far he can go that way: to a wall, to somebody's body, to an edge. */
function room(g: Game, p: PlayerState, x: number, z: number, far: number) {
  const w = g.world, a = g.s.army, b = a.view, q = p.position, solid = w.boxes.length || w.ground || w.lot || w.course;
  let free = far;
  if (solid)
    for (let r = 0.2; r < far + 0.5; r += 0.2) {
      const X = q[0] + x * r, Z = q[2] + z * r, floor = w.groundHeight(X, Z, q[1] + 0.41);
      // He himself is 0.3 m wide, and at an edge his heels need ground.
      if (floor < q[1] - 0.5 || w.blocked(X, Math.max(floor, q[1]), Z, 0.1, 1.5, true)) { free = Math.max(0, r - 0.55); break; }
    }
  for (let i = 0; i < b.count; i++) {
    const u = b.x[i] - q[0], v = b.z[i] - q[2];
    if (u > 2.4 || u < -2.4 || v > 2.4 || v < -2.4 || !(a.hp[i] > 0) || Math.abs(b.y[i] - q[1]) > 1.2) continue;
    const along = u * x + v * z, beside = Math.abs(u * z - v * x);
    if (along > 0.15 && beside < 0.42) free = Math.min(free, Math.max(0, along - 0.5));
  }
  return free;
}

export interface Push { /** Metres per second he gets, x and z. */ x: number; z: number; cause: NonNullable<BodyEvent['cause']>; by?: number; at?: Vec3; /** Never more than a light one. */ light?: boolean }
/** Pushes him, if this is a moment in which he can be pushed. True if it moved him. */
export function jostle(g: Game, p: PlayerState, push: Push) {
  const s = g.s, last = `jostle/${p.id}`, hard = `jostle/hard/${p.id}`;
  let speed = Math.hypot(push.x, push.z);
  if (!gait.on || speed < FELT || busy(p) || helpless(g, p) || s.time - (s.counters[last] ?? -APART) < APART) return false;
  const x = push.x / speed, z = push.z / speed, heavy = !push.light && !resting(g, p) && s.time - (s.counters[hard] ?? -HEAVY) >= HEAVY;
  speed = Math.min(speed, heavy ? MOST : LIGHT);
  const far = reels(speed, lasts(speed)), free = room(g, p, x, z, far);
  // Against a wall or a man he only sways. Where there is less room, less of a push arrives.
  if (free < 0.12) return false;
  if (free < far) for (let n = 0; n < 6 && reels(speed, lasts(speed)) > free; n++) speed *= 0.8;
  const steps = lasts(speed), v = p.velocity;
  // A shove from behind must not add another sprint to the one in progress.
  const vx = v[0] + x * speed, vz = v[2] + z * speed;
  const k = MOST / Math.max(MOST, Math.hypot(vx, vz));
  strike(p, vx * k, vz * k, 0, steps);
  s.counters[last] = s.time;
  if (speed > LIGHT) s.counters[hard] = s.time;
  contactPlayer(g, p, { what: 'stagger', part: 'torso', cause: push.cause, push: [x * speed, 0, z * speed], ticks: steps, metres: reels(speed, steps), ...(push.by !== undefined && { by: push.by }), ...(push.at && { at: push.at }) });
  // One hard push, one pause. The next one within it does not make it longer.
  if (speed > LIGHT && !spareHim(g, p)) s.counters[`jostle/grace/${p.id}`] = s.time + SPARED;
  return true;
}

/** He has just been pushed hard and has not got his balance back: nobody begins a blow, a shove or a grab at him. Whoever has begun one finishes it. */
export const spareHim = (g: Game, p: PlayerState) => resting(g, p) || g.s.time < (g.s.counters[`jostle/grace/${p.id}`] ?? 0);

/** Where everybody was when this tick began. Taken from the state itself, so a replay from a checkpoint knows the same speeds from its first tick on. */
export interface Were { time: number; id: Int32Array; x: Float32Array; y: Float32Array; z: Float32Array; yaw: Float32Array; count: number }
const were = new WeakMap<Game, Were>();
/** Before anybody moves. */
export function stoodAt(g: Game) {
  const b = g.s.army.view;
  let was = were.get(g);
  if (!was || was.id.length !== b.id.length) were.set(g, (was = { time: -9, id: new Int32Array(b.id.length), x: new Float32Array(b.id.length), y: new Float32Array(b.id.length), z: new Float32Array(b.id.length), yaw: new Float32Array(b.id.length), count: 0 }));
  was.time = g.s.time; was.count = b.count;
  was.id.set(b.id); was.x.set(b.x); was.y.set(b.y); was.z.set(b.z); was.yaw.set(b.yaw);
}
/** In this tick, or nothing. */
export const before = (g: Game) => { const was = were.get(g); return was?.time === g.s.time ? was : undefined; };
const FLEEING = 7, TOUCH = 0.66;
/** A player runs into somebody at so many metres per second or more, this near; metres a tick somebody of his weight gives way to the side as long as they touch; ticks until it is told again. */
const RUNS_IN = 1.5, MEETS = 0.9, YIELDS = 0.065, TOLD = 16;
/** Whoever stands in his way goes back with a shoulder and a step to the side he already stands on, also one with a shield or in the middle of a blow, which he does not lose by it. How much slower the runner is meanwhile: pressure.ts. */
function into(g: Game, p: PlayerState) {
  const s = g.s, a = s.army, b = a.view, v = p.velocity, [px, py, pz] = p.position;
  let best = RUNS_IN, by = -1, nx = 0, nz = 0;
  for (let i = 0; i < b.count; i++) {
    const dx = b.x[i] - px, dz = b.z[i] - pz;
    if (dx > MEETS || dx < -MEETS || dz > MEETS || dz < -MEETS || !(a.hp[i] > 0) || Math.abs(b.y[i] - py) > 1.2) continue;
    if (b.engine[i] || a.climb[i] || a.deck[i] || a.thrown[i] || a.rail[i] || a.cling[i] || b.flags[i] & 8 || b.unit[i] === U.dog || b.anim[i] === KNOCKED) continue;
    const d = Math.hypot(dx, dz), l = Math.max(0.05, d), on = (v[0] * dx + v[2] * dz) / l;
    if (d < MEETS && on > best) [best, by, nx, nz] = [on, i, dx / l, dz / l];
  }
  if (by < 0) return;
  const speed = Math.hypot(v[0], v[2]), gx = v[0] / speed, gz = v[2] / speed, m = massOf(g, by), side = gx * nz - gz * nx > 0 ? 1 : -1;
  // Aside, and a little along with him.
  let x = nx * 0.45 - side * gz * 0.9, z = nz * 0.45 + side * gx * 0.9;
  const l = Math.hypot(x, z) || 1, step = (YIELDS * 2 * HIMSELF) / (m + HIMSELF); x /= l; z /= l;
  if (!shift(g, by, x * step, z * step)) shift(g, by, nx * step, nz * step);
  const last = `jostle/into/${p.id}`;
  if (s.time - (s.counters[last] ?? -TOLD) < TOLD) return;
  s.counters[last] = s.time;
  // The shoulder he passes goes back with him, the rest of the man turns after it. He has slowed down before he touched him, hence the 2.
  const got = Math.min(3.2, (SPRINGS * 2 * best * HIMSELF) / (m + HIMSELF)), ax = -side * gz, az = side * gx;
  contact(g, by, { what: 'shove', cause: 'body', push: [(gx * 0.8 + ax * 0.6) * got, 0, (gz * 0.8 + az * 0.6) * got], at: [b.x[by] - ax * 0.2, b.y[by] + 1.35, b.z[by] - az * 0.2], ticks: 7, metres: 0.3 });
}
/** After everybody has moved: whoever ran into a player. */
export function jostleTick(g: Game) {
  const s = g.s;
  if (!gait.on || s.openingHold) return;
  const was = before(g);
  for (const p of s.players) if (!busy(p)) { into(g, p); if (was) meets(g, p, was); }
  mates(g);
  if (s.people.length) yieldPath(g);
}
/** Metres from the middle of somebody who makes room to a wall, and the ways he tries, from straight aside to along the wall. */
const AIR = 0.32, ASIDE = [0, 0.8, -0.8, 1.45, -1.45];
/** Someone on foot can see a runner coming. Take a short step to the
 * nearer side of his line. Never displace a casualty or a scripted hold. */
function yieldPath(g: Game) {
  const { s, world } = g;
  for (const h of s.people) {
    if (h.kind === 'wounded' || h.hang || h.grip !== undefined || h.mode === 'carry' || h.mode === 'drag' ||
        h.kind === 'prisoner' && h.mode === 'wait' || s.climbs.has(h.id)) continue;
    const pos = h.position;
    for (const p of s.players) {
      // Also from somebody who drags a thing or a friend: he looks behind him least of all.
      if ((busy(p) && !(p.health > 0 && p.dragging !== undefined)) || Math.abs(pos[1] - p.position[1]) > 0.65) continue;
      const dx = pos[0] - p.position[0], dz = pos[2] - p.position[2];
      if (dx * dx + dz * dz > 5) continue;
      const [vx, , vz] = p.velocity, speed = Math.hypot(vx, vz);
      const t = speed > 0.2 ? Math.min(0.32, Math.max(0, (dx * vx + dz * vz) / (speed * speed))) : 0;
      const x = dx - vx * t, z = dz - vz * t, d = Math.hypot(x, z);
      if (d >= 0.62) continue;
      const step = Math.min(0.08, 0.62 - d);
      const ux = d > 0.01 ? x / d : speed ? -vz / speed : 1, uz = d > 0.01 ? z / d : speed ? vx / speed : 0;
      // With a wall behind him he goes along it, and does not let himself be pushed into it.
      const wide = world.blocked(pos[0], pos[1], pos[2], AIR, 1.6) ? 0.25 : AIR;
      const turn = ASIDE.find((r) => {
        const X = pos[0] + step * (ux * Math.cos(r) + uz * Math.sin(r)), Z = pos[2] + step * (uz * Math.cos(r) - ux * Math.sin(r)), y = world.groundHeight(X, Z, pos[1] + 0.25);
        return Math.abs(y - pos[1]) <= 0.22 && !world.blocked(X, y, Z, wide, 1.6) &&
          !s.people.some((o) => o !== h && Math.abs(o.position[1] - y) < 0.7 && Math.hypot(X - o.position[0], Z - o.position[2]) < 0.5);
      });
      if (turn === undefined) continue;
      pos[0] += step * (ux * Math.cos(turn) + uz * Math.sin(turn)); pos[2] += step * (uz * Math.cos(turn) - ux * Math.sin(turn));
      pos[1] = world.groundHeight(pos[0], pos[2], pos[1] + 0.25);
      break;
    }
  }
}
function meets(g: Game, p: PlayerState, was: Were) {
  const s = g.s, a = s.army, b = a.view, [px, py, pz] = p.position;
  let best = 0, by = -1, X = 0, Z = 0, near = 0, sumX = 0, sumZ = 0;
  for (let i = 0; i < b.count; i++) {
    const dx = px - b.x[i], dz = pz - b.z[i];
    if (dx > 2 || dx < -2 || dz > 2 || dz < -2 || !(a.hp[i] > 0) || Math.abs(b.y[i] - py) > 1.2 || b.engine[i] || a.climb[i]) continue;
    // A horse and its rider: hoof.ts.
    if (b.flags[i] & 8) continue;
    const d0 = Math.hypot(dx, dz);
    if (d0 < 1.15 && !a.stun[i]) { near++; sumX += dx / Math.max(0.3, d0); sumZ += dz / Math.max(0.3, d0); }
    // On foot only whoever runs for his life. All others see him, and stop in front of him.
    if (!a.panic[i] && b.pose[i] !== FLEEING) continue;
    if (a.stun[i] || a.wind[i] || i >= was.count || was.id[i] !== b.id[i]) continue;
    const vx = (b.x[i] - was.x[i]) * 30, vz = (b.z[i] - was.z[i]) * 30, speed = Math.hypot(vx, vz);
    // Faster than that he was put there.
    if (speed < 1.5 || speed > 16) continue;
    const ox = dx, oz = dz, d = d0;
    if (d > TOUCH) continue;
    const l = Math.max(0.05, d), nx = d > 0.05 ? ox / l : vx / speed, nz = d > 0.05 ? oz / l : vz / speed, rx = vx - p.velocity[0], rz = vz - p.velocity[2], on = rx * nx + rz * nz;
    // He is past already, or the player ran into him, which is his own affair.
    if (on < 0.4 || vx * nx + vz * nz < 0.3) continue;
    const kx = nx * on + (rx - nx * on) * RUBS, kz = nz * on + (rz - nz * on) * RUBS, k = Math.hypot(kx, kz), got = gives(massOf(g, i), k);
    if (got > best) [best, by, X, Z] = [got, i, (kx / k) * got, (kz / k) * got];
  }
  if (by >= 0 && jostle(g, p, { x: X, z: Z, cause: 'body', by: b.id[by] })) {
    // What he gave away he no longer has.
    contact(g, by, { what: 'shove', cause: 'body', push: [-X * 0.7, 0, -Z * 0.7] });
    return;
  }
  // Packed between many he is heaved to and fro, not only leant on.
  if (near >= 5 && (s.time + p.id * 17) % 48 === 0) {
    const l = Math.hypot(sumX, sumZ), turn = s.time * 0.37 + p.id * 2, x = sumX + Math.sin(turn) * 1.4, z = sumZ + Math.cos(turn) * 1.4, d = Math.hypot(x, z) || 1, speed = Math.min(LIGHT, 1.1 + near * 0.1 + l * 0.12);
    jostle(g, p, { x: (x / d) * speed, z: (z / d) * speed, cause: 'body', light: true });
  }
}
/** Metres between the middles of two friends, and how much of what is missing each of them gives in one step: less than anybody walks, so nobody is thrown off his line. */
const ROOM = 0.56, GIVES = 0.03;
/** Nobody stands in a friend. Both step half of it aside, whoever has a wall behind him leaves it to the other. */
function makeRoom(g: Game, p: PlayerState, q: PlayerState, dx: number, dz: number, d: number) {
  const a = p.id * 2.4 + 0.7, x = d > 0.03 ? dx / d : Math.cos(a), z = d > 0.03 ? dz / d : Math.sin(a), step = Math.min(GIVES, (ROOM - d) / 2);
  for (const [who, side] of [[p, -1], [q, 1]] as const) {
    const { position: at } = who, X = at[0] + x * step * side, Z = at[2] + z * step * side, y = who.swimming ? at[1] : who.deck !== undefined ? (g.world.deckAt(X + x * side * 0.15, at[1], Z + z * side * 0.15) === who.deck ? at[1] : NaN) : g.world.groundHeight(X, Z, at[1] + 0.25);
    // On a ramp or a stair the floor beside him is a little higher or lower, and his shoulder may touch it where he is already.
    // On the deck of a boat nobody makes room over the side.
    if (!(Math.abs(y - at[1]) <= 0.25) || (g.world.blocked(X, y, Z, 0.3, 1.6) && !g.world.blocked(at[0], at[1], at[2], 0.3, 1.6))) continue;
    at[0] = X; at[1] = y; at[2] = Z;
  }
}
/** Two friends who run into each other. Both feel it, and it takes neither speed nor aim from anybody. */
function mates(g: Game) {
  const all = g.s.players;
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++) {
      const p = all[i], q = all[j], dx = q.position[0] - p.position[0], dz = q.position[2] - p.position[2], d = Math.hypot(dx, dz);
      if (d > TOUCH || Math.abs(p.position[1] - q.position[1]) > 1) continue;
      // Side by side in the water, in a dive or on their way through the air they come apart as well, and nothing more: four who got out of
      // the way of the same thing in the same moment ran on inside each other.
      // Online both machines have already separated the pair during the predicted step.
      if (!g.lag && d < ROOM && loose(p) && loose(q) && p.deck === q.deck && !p.swimming === !q.swimming) makeRoom(g, p, q, dx, dz, d);
      if (busy(p) || busy(q)) continue;
      const l = Math.max(0.05, d), rx = p.velocity[0] - q.velocity[0], rz = p.velocity[2] - q.velocity[2], r = Math.hypot(rx, rz), nx = d > 0.05 ? dx / l : rx / (r || 1), nz = d > 0.05 ? dz / l : rz / (r || 1), on = rx * nx + rz * nz;
      // Side by side or at a walk they make room for each other.
      if (on < 2.6) continue;
      const last = `jostle/touch/${p.id}/${q.id}`;
      if (g.s.time - (g.s.counters[last] ?? -APART) < APART) continue;
      g.s.counters[last] = g.s.time;
      const k = Math.min(LIGHT, gives(HIMSELF, on)) * 0.5, at: Vec3 = [(p.position[0] + q.position[0]) / 2, p.position[1] + 1.2, (p.position[2] + q.position[2]) / 2];
      contactPlayer(g, q, { what: 'shove', cause: 'body', at, push: [nx * k, 0, nz * k] });
      contactPlayer(g, p, { what: 'shove', cause: 'body', at, push: [-nx * k, 0, -nz * k] });
    }
}
/** How fast the wave of a blast makes him at so many metres from it. */
export const wave = (metres: number, radius: number) => Math.max(0, 1 - metres / (radius * 2.2)) * 9;
/** A man who shoves goes into it with his legs, and faster with a shield in front of him. */
export function shove(g: Game, p: PlayerState, i: number, dx: number, dz: number) {
  const b = g.s.army.view, d = Math.max(0.01, Math.hypot(dx, dz)), got = gives(massOf(g, i), b.shield[i] ? 5.5 : 4), x = (dx / d) * got, z = (dz / d) * got;
  if (jostle(g, p, { x, z, cause: 'hands', by: b.id[i] })) return;
  contactPlayer(g, p, { what: 'shove', part: 'torso', cause: 'hands', by: b.id[i], push: [x, 0, z], metres: 0.1 });
}
