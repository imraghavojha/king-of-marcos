import { gait, thrownBy, thrownFar } from '../shared/gait.ts';
import { RISE, topple } from '../shared/bodies.ts';
import { strike } from '../shared/movement.ts';
import type { BodyEvent, PlayerState, Vec3 } from '../shared/types.ts';
import { contactPlayer } from './body.ts';
import { hurt } from './combat.ts';
import { controlOf, helpless, REST, resting, took } from './control.ts';
import type { Game } from './index.ts';
import { counter, type Car } from './state.ts';
import { exit } from './vehicles.ts';

// What takes a player off his feet by its weight alone: a car, a horse that meets him with its chest, a blast beside him. One rule for all three.
// It costs him no health beyond what the thing itself does. He lies, gets up, and until he has stood for 0.7 s nobody strikes him (resting() in
// control.ts). Within eight seconds he falls once at most: whatever comes meanwhile only pushes him.

/** Ticks he lies, and between two falls. */
export const LIES = 36, AGAIN = 240;
/** Metres from a blast in which it throws him, and to which he staggers. */
export const NEAR = 3, FAR = 6;
/** Nearer than this it throws him at once. */
export const THROWS = 1.6;
/** Metres down that count as an edge, and how deep it may go beyond it. Nothing hurts whoever falls: deeper than this it would look like nothing at all, and he is kept up there. */
const DROP = 1.2, DEEP = 6;

export const mayFall = (g: Game, p: PlayerState) =>
  gait.on && p.health > 0 && g.s.time - (g.s.counters[`fall/last/${p.id}`] ?? -AGAIN) >= AGAIN && !resting(g, p) && !helpless(g, p) && p.vehicle === null && p.deck === undefined && p.draggedBy === undefined &&
  p.dragging === undefined && !p.carrying && !p.swimming && !p.stunt && p.stance !== 'downed' && p.stance !== 'dead' && p.stance !== 'mantle';

/** How far the ground goes on that way. */
function ground(g: Game, p: PlayerState, x: number, z: number, far: number) {
  const w = g.world, [X, Y, Z] = p.position;
  if (!w.boxes.length && !w.ground && !w.lot && !w.course) return far;
  let y = Y;
  for (let r = 0.3; r <= far + 0.6; r += 0.3) {
    const next = w.groundHeight(X + x * r, Z + z * r, y + 0.41);
    // Over an edge as well: held up there by nothing he would lean on an invisible wall. Not into a pit, and not where a mission says so (`closed`).
    if (next < y - DROP) return next > Y - DEEP && next > (w.course?.def.pit ?? -Infinity) + 1 && !w.course?.def.closed?.some((c) => Math.hypot(X + x * r - c.at[0], Z + z * r - c.at[2]) < c.radius && Math.abs(y - c.at[1]) < 3) ? far : Math.max(0, r - 0.9);
    // Behind a wall there is nothing to fall from.
    if (w.blocked(X + x * r, Math.max(next, y) + 0.5, Z + z * r, 0.1, 0.6, true)) return far;
    y = Math.min(y, next);
  }
  return far;
}
/** Metres he comes with such a blow. How he covers them is in gait.ts: in the air he keeps his speed, and what is left of it on the ground runs out within half a second. */
const flies = (speed: number, up: number) => speed * (0.045 + up * 0.062);
/** Something heavy that rolls or runs gives him at least so much of its speed, and at most so many metres a second. */
const SHARE = 0.5, FAST = 8;
/** No two falls are the same: up to so much of the way more or less, and so many radians to one side. From the moment and the man, so every machine and every replay has the same. */
const SPREAD = 0.14, ASIDE = 0.12;
const chance = (g: Game, p: PlayerState, n: number) => { const x = Math.imul(g.s.time * 31 + p.id * 7 + n * 101 + 17, 0x9e3779b1) >>> 0; return (((x ^ (x >>> 15)) >>> 0) % 2001) / 1000 - 1; };

export interface Throw { x: number; z: number; up: number; /** A point that meets him, and not the whole weight behind it. */ light?: true; cause: NonNullable<BodyEvent['cause']>; by?: number; at?: Vec3 }
/** Throws him, if he may fall now. False: then a push has to do. */
export function fell(g: Game, p: PlayerState, t: Throw, what: 'car' | 'horse' | 'blast' | 'piece') {
  if (!mayFall(g, p)) return false;
  // The king's men take his control once in twenty seconds, whichever way (control.ts); a rider is one of them. Until then his blow is a push.
  if (what === 'horse' && g.s.time < controlOf(g, p).next) return false;
  const thrown = throws(g, p, t);
  p.reloading = false;
  const kit = g.s.kit[g.playerIndex(p.id)];
  kit.reload = kit.stage = 0;
  took(g, p);
  g.s.counters[`fall/last/${p.id}`] = g.s.time;
  g.s.counters[`fall/rest/${p.id}`] = g.s.time + LIES + REST;
  counter(g.s, `fall/${what}`);
  return thrown;
}
/** He goes the way of the blow, in the game and in the picture. */
function throws(g: Game, p: PlayerState, t: Throw) {
  { const a = chance(g, p, 1) * ASIDE, c = Math.cos(a), n = Math.sin(a), k = 1 + chance(g, p, 2) * SPREAD; t = { ...t, x: (t.x * c + t.z * n) * k, z: (t.z * c - t.x * n) * k }; }
  const speed = Math.hypot(t.x, t.z), far = Math.max(flies(speed, t.up), t.cause === 'blast' || t.light ? 0 : thrownFar(Math.min(FAST, speed * SHARE), t.up)), free = speed > 0.1 ? ground(g, p, t.x / speed, t.z / speed, far) : far, k = free < far ? free / far : 1, v = speed > 0.1 ? thrownBy(far * k, t.up) / speed : 0;
  strike(p, t.x * v, t.z * v, t.up);
  topple(p, RISE.least, true); // he does not stagger, he flies
  contactPlayer(g, p, { what: 'fall', part: 'torso', cause: t.cause, push: [t.x * k, t.up, t.z * k], ticks: LIES, metres: far * k, ...(t.by !== undefined && { by: t.by }), ...(t.at && { at: t.at }) });
  return true;
}
/** Faster than this nobody lands on his feet beside a car: 20 km/h. */
export const RUNS = 5.6;
/** Health for every metre a second above that. At 77 km/h it is 41, and it never takes his life. */
const SKINS = 2.6;
/**
 * He gets out of something that goes `x`, `z` metres a second. He keeps most of that, rolls along the road until it has run out, and gets up.
 * This is his own doing: it asks no 240 ticks since the last fall, and nobody's leave.
 */
function bails(g: Game, p: PlayerState, x: number, z: number, at: Vec3, aside: readonly [number, number] = [0, 0], up = 1.2) {
  const speed = Math.hypot(x, z), goes = Math.min(MOST_ROLL, speed * 0.75), far = thrownFar(goes, up), free = ground(g, p, x / speed, z / speed, far), v = thrownBy(Math.min(far, free), up) / speed;
  strike(p, x * v + aside[0], z * v + aside[1], up);
  // He lies until he has stopped, and not a moment less.
  topple(p, Math.max(RISE.least, Math.min(RISE.most + 15, Math.round((speed * v) / 5.9 * 30) + 8)), true);
  const kit = g.s.kit[g.playerIndex(p.id)];
  p.reloading = false;
  kit.reload = kit.stage = 0;
  took(g, p);
  g.s.counters[`fall/last/${p.id}`] = g.s.time;
  g.s.counters[`fall/rest/${p.id}`] = g.s.time + (p.floored ?? LIES) + REST;
  counter(g.s, 'fall/bail');
  hurt(g, p, Math.min(p.health - 1, (speed - RUNS) * SKINS), at);
  contactPlayer(g, p, { what: 'fall', part: 'torso', cause: 'vehicle', push: [x * v + aside[0], up, z * v + aside[1]], ticks: LIES, metres: Math.min(far, free) });
}
/** Metres over the ground at which whoever sits there has his feet when he stretches his legs: so high he begins to fly, and his hips are where they were in the saddle. */
const SADDLE: Partial<Record<Car['kind'], number>> = { horse: 0.58, dirtBike: 0.05 };
/** He begins where he sat. He was put down on his feet beside it first, on the far side of a hedge if that was the free one, and fell from there: from the saddle to the ground in one picture, and no flight. */
function fromSaddle(g: Game, p: PlayerState, v: Car) {
  const lift = SADDLE[v.kind], [x, y, z] = v.position;
  if (lift === undefined || g.world.blocked(x, y + lift, z, 0.31, 1.5, false, false, v)) return false;
  p.position = [x, y + lift, z];
  return true;
}
/** Metres a second to the side, and up, with which he leaves a saddle by himself. */
const ASIDE_OFF = 2.4, UP_OFF = 2.2;
/** He has just left something that goes `x`, `z` metres a second, by his own will or because it burns. Out of a car he rolls from its door, out of a saddle he jumps to the side on which there is room for him (beside() in vehicles.ts). */
export function jumpsOff(g: Game, p: PlayerState, v: Car, x: number, z: number, doored = false) {
  const c = Math.cos(v.yaw), s = Math.sin(v.yaw), side = Math.sign((p.position[0] - v.position[0]) * c - (p.position[2] - v.position[2]) * s) || 1;
  if (fromSaddle(g, p, v)) bails(g, p, x, z, [...v.position], [c * side * ASIDE_OFF, -s * side * ASIDE_OFF], UP_OFF);
  else { const clear = behindDoor(v, x, z, doored); bails(g, p, x, z, [...v.position], [c * side * clear, -s * side * clear]); }
}
/** Metres a second to the side with which he leaves a car that rolls backwards. Its doors hang in front: the open one comes after him, and when its edge, a metre out, is where he was, he is past it. */
const CLEARS = 4.6;
export const behindDoor = (v: Car, x: number, z: number, doored: boolean) => (doored && x * Math.sin(v.yaw) + z * Math.cos(v.yaw) > 0.5 ? CLEARS : 0);
/**
 * Out of a saddle, against his will: a bike that stops dead, a horse that falls, either of them in flames at speed. The one rule for all of them. He flies from where he sat, the way he went, and lies.
 * It asks no 240 ticks since his last fall: nobody stays in the air because he has fallen before. `costs`: health, never his life.
 */
export function unseats(g: Game, p: PlayerState, v: Car, way: { x: number; z: number; up: number }, costs: number) {
  const from: Vec3 = [...v.position];
  exit(g, p);
  fromSaddle(g, p, v);
  throws(g, p, { ...way, cause: 'vehicle', at: from });
  const kit = g.s.kit[g.playerIndex(p.id)];
  p.reloading = false;
  kit.reload = kit.stage = 0;
  took(g, p);
  g.s.counters[`fall/last/${p.id}`] = g.s.time;
  g.s.counters[`fall/rest/${p.id}`] = g.s.time + LIES + REST;
  counter(g.s, 'fall/saddle');
  hurt(g, p, Math.min(p.health - 1, costs), from);
}
/** Metres a second he rolls away with at most: at 100 km/h he would roll 30 m, through half a scene, and lie there for four seconds. */
const MOST_ROLL = 10.5;
/** What has just taken the last of his health takes him along as well: he lies, and waits for his friends, where it threw him. Were he only drawn there, he would have to come back. */
export function lastThrow(g: Game, p: PlayerState, t: Throw) {
  if (!gait.on || p.stance !== 'downed' || p.vehicle !== null || p.deck !== undefined || p.draggedBy !== undefined || p.swimming || p.stunt || p.hooked !== undefined || p.floored) return false;
  return throws(g, p, t);
}
/** A blast in the open, `d` metres from him. True if it threw him. */
export function blown(g: Game, p: PlayerState, o: Vec3, d: number, r: number) {
  if (d > Math.min(NEAR, r)) return false;
  // Right beside him it throws him; further off it takes his balance: he reels away from it, and folds.
  const near = d < THROWS, dx = p.position[0] - o[0], dz = p.position[2] - o[2], l = Math.hypot(dx, dz), k = near ? 12 - d * 1.2 : 9;
  // Right under him it takes him backwards.
  const x = l > 0.1 ? dx / l : Math.sin(p.yaw), z = l > 0.1 ? dz / l : Math.cos(p.yaw);
  return fell(g, p, { x: x * k, z: z * k, up: near ? 4.4 - d * 0.5 : 1.8, cause: 'blast', at: o }, 'blast');
}
/** The step itself has thrown him: a jerk of the floor, a piece that met him, the push of a mission. He has his speed already, and nothing is added. */
export function thrown(g: Game, p: PlayerState) {
  const [x, y, z] = p.velocity, kit = g.s.kit[g.playerIndex(p.id)];
  p.reloading = false;
  kit.reload = kit.stage = 0;
  took(g, p);
  g.s.counters[`fall/last/${p.id}`] = g.s.time;
  g.s.counters[`fall/rest/${p.id}`] = g.s.time + (p.floored ?? 0) + REST;
  counter(g.s, 'fall/thrown');
  contactPlayer(g, p, { what: 'fall', part: 'torso', cause: 'floor', push: [x, Math.max(0, y), z], ticks: LIES });
}
