import { beside, blows, feels, grave, middle, type Blow, type Felt } from '../shared/blow.ts';
import type { Vec3 } from '../shared/types.ts';
import { contact, reel } from './body.ts';
import { wound } from './combat.ts';
import { dread, dreads } from './dread.ts';
import { looksUp, unmoved } from './glance.ts';
import type { Game } from './index.ts';
import { jostle } from './jostle.ts';
import { topple } from './kick.ts';
import { inScatter } from './scatter.ts';
import { anim as A, counter, unit as U, type State } from './state.ts';

// Something large comes down, and everybody near it knows before it strikes (shared/blow.ts). Whoever stands under it looks up, a moment later than
// his neighbour, and runs aside; some hesitate until almost too late. The others turn their heads, and some point. Then it strikes: it takes whoever is still
// under it, throws over whoever is beside it, and goes through the knees of all the others. A second or two later they are back at what they did.
//
// No mission writes anything for this. Men with a pose are led by glance.ts, which puts them back; whoever fights is led here, from army.ts, and only
// for as long as it takes. Whoever has a player before him goes on fighting, unless it comes down on him. Whom a mission leads with { dread } is his own
// affair, and `unmoved` groups know the play. Nothing is taken from the shared dice, so a game in which nothing falls is the same game as before.

interface Heed { id: number; slot: number; what: 'runs' | 'stares' | 'points'; from: number; to: number; hit: number; /** Where it comes down, and where he wants to be. */ sx: number; sz: number; tx: number; tz: number }
type Told = State & { heeds?: Heed[]; heeded?: [id: number, hit: number][]; /** Let go by `letsGo`, and until when somebody leads them. */ loosed?: number; /** The tick, and whom a blow buried in it. */ buried?: number[] };

const FLEES = 7,
  /** Metres from its edge at which one still feels meant, and metres beyond it that are far enough. */
  NEAR = 1.6, CLEAR = 1.4,
  /** Metres up and down between his feet and the place where it strikes. */
  LEVEL = 2.6,
  RUN = 4.5 / 30,
  /** Ticks until the ground has it. By then a mission that has its own scene for this moment (shock.ts) has said so, and keeps its men. */
  KNEES = 2,
  /** At one blow. */
  MOST = 60, CRUSHED = 6;
function hash(id: number, salt: number) {
  let h = Math.imul(id + 1, 0x9e3779b1) ^ Math.imul(salt + 71, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return (h ^ (h >>> 13)) >>> 0;
}
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const of = (g: Game) => (g.s as Told).heeds;
/** A blow has just buried him. His friends look up at it, but there is nobody to be angry with, and nerve.ts does not take an officer's death for the end of their scene: it would wake everybody within 25 m. */
export const buried = (g: Game, id: number) => (g.s as Told).buried?.[0] === g.s.time && (g.s as Told).buried!.includes(id, 1);
export const heeds = (g: Game, i: number) => !!of(g)?.some((h) => h.slot === i && h.id === g.s.army.view.id[i]);

/** Every tick, after the pieces have moved and before the army thinks. */
export function heedTick(g: Game) {
  const c = g.world.course, s = g.s as Told;
  if (!c) return;
  const now = s.time;
  if (s.heeds?.length) s.heeds = s.heeds.filter((h) => s.army.view.id[h.slot] === h.id && s.army.hp[h.slot] > 0 && now < h.to);
  if (s.loosed !== undefined && now >= s.loosed) { delete s.loosed; dread(g, { dread: 'over', at: [0, 0, 0] }); }
  const all = blows(c, now);
  if (!all.length) return;
  for (const b of all) {
    if (now <= b.hit && grave(b) && !s.heeded?.some((o) => o[0] === b.id && o[1] === b.hit)) {
      s.heeded = [...(s.heeded ?? []).filter((o) => o[1] > now - 300), [b.id, b.hit]];
      warned(g, b);
    }
    if (now === b.hit && b.kind === 'above') struck(g, b);
    if (now === b.hit + KNEES && b.kind === 'above') shaken(g, b);
  }
}
const felt: Felt = { in: 0, force: 0, push: [0, 0], d: 0, kind: 'floor' };
/** Somebody whom nobody but his mission moves, or who is something else than a man on his feet. */
function apart(g: Game, i: number) {
  const a = g.s.army, v = a.view;
  return !(a.hp[i] > 0) || !!v.engine[i] || !!(v.flags[i] & 8) || v.unit[i] === U.dog || a.diver[i] === 2 || !!a.climb[i] || !!a.thrown[i] || !!a.deck[i] || a.boss[i] > 0 || v.unit[i] === U.boss || dreads(g, i) || unmoved(g, i) || inScatter(g, i);
}
function warned(g: Game, b: Blow) {
  const s = g.s as Told, a = s.army, v = a.view, c = g.world.course!, now = s.time, near: { i: number; d: number; force: number; push: [number, number]; under: boolean }[] = [], at = middle(c, b, now);
  letsGo(g, b);
  for (let i = 0; i < v.count; i++) {
    if (apart(g, i) || v.pose[i] === FLEES || Math.hypot(v.x[i] - b.at[0], v.z[i] - b.at[2]) > b.reach + b.radius) continue;
    const p: Vec3 = [v.x[i], v.y[i], v.z[i]], on = c.under(p, now);
    if (on === b.piece && on >= 0) continue;
    feels(b, p, now, on, null, felt);
    const under = felt.d < NEAR && Math.abs(p[1] - b.at[1]) < LEVEL;
    if (!under && felt.force < 0.06) continue;
    near.push({ i, d: felt.d, force: felt.force, push: [...felt.push], under });
  }
  near.sort((p, q) => p.d - q.d || p.i - q.i);
  let told = 0, points = 0;
  for (const { i, d, push, under } of near) {
    if (told >= MOST) break;
    const h = hash(v.id[i], b.hit), left = b.hit - now, late = 4 + (h >>> 4) % 9 + Math.round(d * 0.6);
    if (late >= left - 3) continue;
    // Behind a wall one hears it when it strikes, and not before.
    const eyes = (o: Vec3, up: number) => g.world.covered(o[0], o[1] + up, o[2], v.x[i], v.y[i] + 1.6, v.z[i]);
    if (!under && eyes(at, 0) && eyes(b.at, 1.7)) continue;
    // One in four under it only stares, until it is too late. One in five shows it to the others.
    const shows = !under && points < 6 && (h >>> 9) % 5 === 0;
    if (shows) points++;
    const far = under ? away(b, v.x[i], v.z[i], push) : 0;
    if (v.pose[i]) {
      const notice = under && h % 4 === 0 ? Math.max(late, left - 10 - (h >>> 4) % 8) : late;
      if (looksUp(g, i, b.at, notice, b.hit, shows, under ? { x: push[0], z: push[1], far } : undefined)) told++;
      continue;
    }
    if (a.passive[i] || a.stun[i]) continue;
    // A fight goes on. Only whoever stands under it has something more urgent, and whoever has nobody before him looks up for a moment.
    const busy = a.wind[i] || a.special[i] || a.press[i] || a.cast[i] || a.panic[i] || a.rage[i] || s.players.some((p) => p.health > 0 && Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) < 7);
    if (!under && (busy || (h >>> 12) % 3 === 0)) continue;
    s.heeds = [...(s.heeds ?? []).filter((o) => o.slot !== i), {
      id: v.id[i], slot: i, what: under ? 'runs' : shows ? 'points' : 'stares', from: now + late, to: under ? b.hit + 10 + (h >>> 7) % 12 : Math.min(b.hit + 8, now + late + 22 + (h >>> 7) % 20), hit: b.hit,
      sx: b.at[0], sz: b.at[2], tx: v.x[i] + push[0] * far, tz: v.z[i] + push[1] * far,
    }];
    told++;
  }
  if (told) counter(s, 'blow/heeded');
}
/** Metres that way until he is clear of it. */
function away(b: Blow, x: number, z: number, [dx, dz]: [number, number]) {
  let far = CLEAR;
  while (far < 9 && beside(b, x + dx * far, z + dz * far) < CLEAR) far += 0.5;
  return far;
}
/** Groups of the mission that were held in a pose until now. */
function letsGo(g: Game, b: Blow) {
  const { letsGo: names } = g.mission, s = g.s as Told;
  if (!names?.length || b.force < 0.4 || (s as State & { dreading?: object }).dreading) return;
  const a = s.army, v = a.view, near = (i: number) => a.hp[i] > 0 && v.pose[i] > 0 && names.includes(a.groups[a.group[i]]) && Math.hypot(v.x[i] - b.at[0], v.z[i] - b.at[2]) < b.radius + 16 && Math.abs(v.y[i] - b.at[1]) < 5;
  let any = false;
  for (let i = 0; i < v.count && !any; i++) any = near(i);
  if (!any) return;
  dread(g, { dread: 'breaks', at: [...b.at], reach: b.radius + 16, groups: [...names] });
  s.loosed = b.rest + 75;
}

/** Called by army.ts for everybody who fights. True: that is all he does in this tick. */
export function heeding(g: Game, i: number) {
  const list = of(g), v = g.s.army.view, h = list?.find((o) => o.slot === i && o.id === v.id[i]), a = g.s.army, now = g.s.time;
  if (!h || now < h.from) return false;
  if (a.stun[i] || a.climb[i]) return false;
  a.wind[i] = a.special[i] = a.press[i] = a.pressKind[i] = a.cast[i] = a.coast[i] = 0;
  const looks = (x: number, z: number, k: number) => { v.yaw[i] = wrap(v.yaw[i] + wrap(Math.atan2(v.x[i] - x, v.z[i] - z) - v.yaw[i]) * k); }, t = now - h.from;
  if (h.what === 'runs') {
    // The last to understand watches first, but still tries to escape.
    const own = hash(h.id, h.hit), go = own % 4 ? h.from : Math.max(h.from, h.hit - 5 - (own >>> 4) % 8);
    if (now < go) {
      looks(h.sx, h.sz, 0.2);
      v.anim[i] = A.spot;
      v.phase[i] = 0.5;
      return true;
    }
    const dx = h.tx - v.x[i], dz = h.tz - v.z[i];
    if (Math.hypot(dx, dz) > 0.25 && steps(g, i, h.tx, h.tz, Math.min(RUN, 0.06 + (now - go) * 0.02))) {
      looks(h.tx, h.tz, 0.45);
      v.anim[i] = A.flee;
      v.phase[i] = (now * 0.052 + h.id * 0.37) % 1;
      return true;
    }
    // Nowhere to go: down, arms over the head. Out of it: he looks round at it.
    looks(h.sx, h.sz, 0.25);
    v.anim[i] = Math.hypot(dx, dz) > 0.5 && now <= h.hit ? A.cower : A.brace;
    v.phase[i] = 0.5;
    return true;
  }
  looks(h.sx, h.sz, 0.2);
  v.anim[i] = h.what === 'points' && t > 7 ? A.point : A.spot;
  v.phase[i] = 0.5;
  return true;
}
/** One step on, round whoever stands there. False: he cannot. */
export function steps(g: Game, i: number, x: number, z: number, pace: number) {
  const v = g.s.army.view, w = g.world, way = Math.atan2(x - v.x[i], z - v.z[i]);
  for (const turn of [0, 0.5, -0.5, 1, -1]) {
    const X = v.x[i] + Math.sin(way + turn) * pace, Z = v.z[i] + Math.cos(way + turn) * pace, Y = w.groundHeight(X, Z, v.y[i] + 0.42);
    if (Math.abs(Y - v.y[i]) > 0.42 || w.blocked(X, Y + 0.05, Z, 0.26, 1.6) || taken(g, i, X, Z)) continue;
    v.x[i] = X;
    v.y[i] = Y;
    v.z[i] = Z;
    return true;
  }
  return false;
}
function taken(g: Game, i: number, x: number, z: number) {
  const { army: a, players } = g.s, v = a.view;
  for (let j = 0; j < v.count; j++) {
    if (j === i || !(a.hp[j] > 0) || Math.abs(v.y[j] - v.y[i]) > 1) continue;
    const d = Math.hypot(v.x[j] - x, v.z[j] - z);
    if (d < 0.42 && d < Math.hypot(v.x[j] - v.x[i], v.z[j] - v.z[i])) return true;
  }
  return players.some((p) => Math.hypot(p.position[0] - x, p.position[2] - z) < 0.55 && Math.abs(p.position[1] - v.y[i]) < 1.5);
}

/** Before something heavy kills him: nobody else joins a fight because of it. */
export function buries(g: Game, i: number) {
  const s = g.s as Told, a = s.army, v = a.view, now = s.time;
  for (let j = 0; j < v.count; j++) if (v.pose[j] && Math.hypot(v.x[j] - v.x[i], v.z[j] - v.z[i]) < 12) a.steady[j] = Math.max(a.steady[j], now + 45);
  s.buried = [...(s.buried?.[0] === now ? s.buried : [now]), v.id[i]];
}
/** The blow itself. */
function struck(g: Game, b: Blow) {
  const s = g.s, a = s.army, v = a.view, c = g.world.course!, now = s.time, hits: { i: number; d: number }[] = [];
  for (let i = 0; i < v.count; i++) {
    if (apart(g, i) || Math.hypot(v.x[i] - b.at[0], v.z[i] - b.at[2]) > b.reach + b.radius) continue;
    const p: Vec3 = [v.x[i], v.y[i], v.z[i]], on = c.under(p, now);
    // He came down on it. Whom it came down on is not aboard, even if his feet are on it by now.
    if (b.piece >= 0 && a.aboard[i] === b.piece + 1) continue;
    feels(b, p, now, on, null, felt);
    const level = Math.abs(p[1] - b.at[1]) < LEVEL;
    // In it, not only inside of its outline: a mast is thin, and what lies across a square is not the square. A slab that lies reaches to the ankles.
    if (level && felt.d === 0 && (b.piece < 0 || c.overlap(p[0], p[1], p[2], 0.35, 1.7) > 0.05 || (c.top(p[0], p[2], p[1] + 1.9, now) > p[1] + 0.02 && c.found === b.piece))) hits.push({ i, d: Math.hypot(p[0] - b.at[0], p[2] - b.at[2]) });
  }
  hits.sort((p, q) => p.d - q.d || p.i - q.i);
  hits.forEach(({ i }, n) => {
    const x = v.x[i] - b.at[0], z = v.z[i] - b.at[2], l = Math.hypot(x, z) || 1;
    counter(s, 'blow/struck');
    // It buries a few. The others are thrown aside by it.
    if (n < CRUSHED && !a.calm[i]) {
      buries(g, i);
      wound(g, i, v.pose[i] ? a.hp[i] : 70 + 160 * b.force, [(x / l) * 3, 2, (z / l) * 3], 'crush');
    } else if (!v.pose[i]) topple(g, i, x / l, z / l, 4);
  });
}
/** Whoever is beside it goes over, and it goes through the knees of all the others. */
function shaken(g: Game, b: Blow) {
  const s = g.s, a = s.army, v = a.view, c = g.world.course!, now = s.time, taken = new Set(((s as State & { shock?: { slot: number }[] }).shock ?? []).map((m) => m.slot));
  // The existing body solver checks walls, drops, immunity and repeated pushes.
  // A light stagger leaves both the trigger and the sights live. Moving floors
  // already give their own jolt in heave.ts.
  for (const player of s.players) {
    const at = player.position;
    feels(b, at, now, c.under(at, now), g.world, felt);
    if (felt.kind !== 'above' || felt.force < 0.5 || felt.d > 6) continue;
    const speed = (1.1 + felt.force) * (0.92 + hash(player.id, b.hit) % 17 / 100);
    jostle(g, player, { cause: 'floor', x: felt.push[0] * speed, z: felt.push[1] * speed, light: true, at: b.at });
  }
  for (let i = 0; i < v.count; i++) {
    if (v.pose[i] || a.passive[i] || a.aboard[i] || taken.has(i) || apart(g, i) || Math.hypot(v.x[i] - b.at[0], v.z[i] - b.at[2]) > b.reach + b.radius) continue;
    const p: Vec3 = [v.x[i], v.y[i], v.z[i]];
    feels(b, p, now, c.under(p, now), null, felt);
    const level = Math.abs(p[1] - b.at[1]) < LEVEL, h = hash(v.id[i], b.hit);
    if (level && felt.d < NEAR && b.force > 0.5 && h % 2 && topple(g, i, felt.push[0], felt.push[1], 2.5 + 3 * b.force)) continue;
    // Through the knees of all the others, the less the further away.
    if (felt.force < 0.14 || a.stun[i]) continue;
    const speed = 0.8 + 3 * felt.force, ticks = 6 + Math.round(5 * felt.force) - (h % 3);
    a.stun[i] = Math.min(8, ticks);
    a.wind[i] = 0;
    const holds = g.world.groundHeight(v.x[i] + felt.push[0] * 0.8, v.z[i] + felt.push[1] * 0.8, v.y[i] + 0.41) < v.y[i] - 0.6;
    a.vx[i] = holds ? 0 : felt.push[0] * speed;
    a.vz[i] = holds ? 0 : felt.push[1] * speed;
    contact(g, i, { what: 'stagger', cause: 'floor', push: [felt.push[0] * speed, 0.3, felt.push[1] * speed], ticks: a.stun[i], metres: holds ? 0 : reel(speed, a.stun[i]) });
  }
}
