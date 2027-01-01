import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { hidden } from '../../../src/sim/director.ts';
import { gestures } from '../../../src/sim/gesture.ts';
import { host } from '../06-home-court/host.ts';
import { bang, cast, dismiss, engage, hurt, leave, one, play, seen, type Step } from '../10-epiphany/cast.ts';

// Ten small situations in and around the flats. NOTES.md says what each is about. Each has a round that is counted from
// the tick, and everything that has happened to it is a signal. The simulation and the picture both read the same two
// things, the tick and `told`, so they agree without a word more, after a restore and for somebody who joins late.
//   life/<id>          somebody has used it, the last time
//   life/<id>/spoiled  it is over, once
// The people of the town are drawn only (`folk`): nothing can hit them. The men are the groups life/<id>, and none of
// them ever begins a fight. Nothing here counts as a find: the horn does not come sooner for it.
type C = MissionContext;
export type Id = 'car' | 'sleeper' | 'monitor' | 'door' | 'chalk' | 'star' | 'fire' | 'ice' | 'nurse' | 'lamp';

/** What both sides know: seconds since the mission began, the act, and how long ago something happened (-1: never). */
export interface Clock { t: number; act: string; age(signal: string): number }
/** Since a shot, or whatever else has ended it, or since the horn, which ends everything that belongs to the evening before. */
export const over = (k: Clock, id: Id) => { const a = k.age(`life/${id}/spoiled`), b = k.act === 'home' ? -1 : Math.max(0, k.age('horn')); return a < 0 ? b : b < 0 ? a : Math.max(a, b); };
export const clock = (c: C): Clock => {
  const { told } = host(c).s;
  return { t: c.tick / 30, act: c.id, age: (signal) => { const at = told.find((m) => m.id === signal)?.at; return at === undefined ? -1 : (c.tick - at) / 30; } };
};

// ---- Places
/** In the axes of a building: along it, across it, floor, metres above that floor. */
const frame = (ox: number, oy: number, oz: number, yaw: number) => (x: number, y: number, floor = 0, up = 0): Vec3 =>
  [ox + x * Math.cos(yaw) - y * Math.sin(yaw), oy + floor * 3.25 + up, oz - x * Math.sin(yaw) - y * Math.cos(yaw)];
export const YAW2 = -2.343226412426047, YAW1 = 0.757562032914702;
/** Building 2, where they live, and building 1 west of it. */
export const two = frame(3522.29, -31.86, -273.05, YAW2), one1 = frame(3452.305, -31.43, -341.275, YAW1);
const by = ([x, y, z]: Vec3, dx: number, dz: number, up = 0): Vec3 => [x + dx, y + up, z + dz];
export const facing = (a: Vec3, b: Vec3) => Math.atan2(a[0] - b[0], a[2] - b[2]);

/** The row of cars west of building 2, noses to the aisle. In one they look, on one somebody leans, and one is yours to call. */
export const CARS: Vec3[] = [[3487.92, -32.45, -280.93], [3485.98, -32.45, -278.89], [3478.02, -32.5, -271.02]];
export const CAR_YAW = 3.93;
const nose = (k: number, along = 0, out = 3.1): Vec3 => by(CARS[k], -0.71 * out + 0.71 * along, -0.71 * out - 0.7 * along);
/** They lie on a chair on the open gallery of the third floor, above those cars. */
export const KEYS = two(8.57, -19.02, 2, 0.47);
/** The lowest step of the south stairs. The bag stands beside him. */
export const SLEEPER = two(-6.7, 12.85), BAG = two(-5.75, 11.75), PRAM = two(-5.05, 19.5);
/** Seen from the corridor of the third floor through the whole of the dark cross corridor. */
export const MONITOR = two(-10.8, 10.55, 2);
/** The middle of the doorway, third floor, north. */
export const DOOR = two(14.05, -10.75, 2);
/** The flat on the ground floor whose door stands open, and what still stands behind the stairs. */
export const FLAT = two(0.9, 11.1), THINGS: Vec3[] = [two(-8.55, 12.1), two(-8.9, 11.7), two(-8.2, 11.65), two(-8.75, 12.6)];

/** Beside the door of each flat somebody has counted who sleeps there. Half a stroke is a child. The last of the four at yours breaks off. */
export const CHALK: { at: Vec3; side: 1 | -1; strokes: number[] }[] = [
  { at: two(-16.15, -10.66, 2, 1.35), side: 1, strokes: [1, 1, 1, 0.55] }, { at: two(-0.55, -10.66, 2, 1.35), side: 1, strokes: [1] },
  { at: two(13.05, -10.66, 2, 1.35), side: 1, strokes: [1, 1, 1] }, { at: two(-13.85, 11.0, 2, 1.35), side: -1, strokes: [1, 1, 0.5] },
];
/** A tree made only of strings of light, on a battery of its own, on the grass north of building 1. */
export const STAR: Vec3 = [3453, -32, -308.6], BOX: Vec3 = [3455.4, -32.05, -309.4];
/** The one free place in the row of cars below their balcony. */
export const FIRE: Vec3 = [3501.7, -32.4, -294.75], FIRE_YAW = 0.8;
export const ICE = one1(8.95, -19);
/** On the paving in the garden of building 1. */
export const NURSE = one1(-0.7, 4.95), BURNT = one1(-1.55, 4.5), KIT = one1(-0.2, 4.1);
/** A garage lamp on a pole between the cars of the east lot, and the car behind it in which somebody lives. */
export const LAMP: Vec3 = [3635, -32, -307.5], DWELLER: Vec3 = [3638.2, -32, -303.6];

// ---- People of the town: from this second on this, there, looking that way. Between two places they walk.
export type Pose = 'wait' | 'walk' | 'run' | 'carry' | 'sit' | 'work' | 'point' | 'beckon' | 'talk' | 'head' | 'listen' | 'cower' | 'despair' | 'comfort' | 'tend' | 'glance' | 'wave' | 'bag' | 'shawl' | 'help' | 'hide' | 'cold' | 'eat' | 'stand';
type Leg = [t: number, pose: Pose, at?: Vec3, to?: Vec3, pace?: number, gait?: Pose];
export interface Folk { id: string; at: Vec3; yaw: number; pose: Pose; moves: boolean }
function person(id: string, legs: readonly Leg[], t: number): Folk {
  let at = legs[0][2]!, yaw = 0, pose: Pose = legs[0][1], moves = false;
  for (let i = 0; i < legs.length && (i === 0 || legs[i][0] <= t); i++) {
    const [from, does, to, look, pace = 1.35, gait = 'walk'] = legs[i], left = Math.min(t, legs[i + 1]?.[0] ?? Infinity) - from;
    moves = false; pose = does;
    if (to) {
      const d = Math.hypot(to[0] - at[0], to[2] - at[2]), part = d < 0.01 || i === 0 ? 1 : Math.min(1, Math.max(0, left) * pace / d);
      if (part < 1) { moves = true; pose = gait; }
      if (d > 0.01 && i) yaw = facing(at, to);
      at = [at[0] + (to[0] - at[0]) * part, at[1] + (to[1] - at[1]) * part, at[2] + (to[2] - at[2]) * part];
    }
    if (look && !moves) yaw = facing(at, look);
  }
  return { id, at, yaw, pose, moves };
}
/** One point after another without a stop. The last leg says what is done there. */
function way(from: number, points: readonly Vec3[], start: Vec3, pace: number, gait: Pose, then: Pose, look?: Vec3): Leg[] {
  let t = from, last = start;
  return points.map((p, i): Leg => { const leg: Leg = [t, i === points.length - 1 ? then : gait, p, i === points.length - 1 ? look : undefined, pace, gait]; t += Math.hypot(p[0] - last[0], p[2] - last[2]) / pace; last = p; return leg; });
}

/** A signal with its place, so that it is heard from where it happens. */
const tell = (c: C, signal: string, at: Vec3) => { const g = host(c); g.events.push({ type: 'mission', id: g.mission.id, phase: 'life/' + signal, at: [...at] }); };
/** True in the tick in which a thing that can be used again has been used. */
function pressed(c: C, id: Id) {
  const at = host(c).s.told.find((m) => m.id === 'life/' + id)?.at, key = 'life/pressed/' + id;
  if (at === undefined || c.counters[key] === at) return false;
  c.counters[key] = at;
  return true;
}

// ---- 1. The cars. Three of them have found out that a car answers when it is leaned on, and do not know which one will be next.
export const CAR_ROUND = 34;
/** The light and the horn of each car, 0 to 1, at this moment. */
export function honks(k: Clock, car: number): number {
  const called = k.age('life/car'), t = car === 2 ? called : car === 1 && over(k, 'car') < 0 ? k.age('life/car/chirps') : -1;
  return t >= 0 && t < (car === 2 ? 5.4 : 2.7) && t % 0.9 < 0.5 ? 1 : 0;
}
function car(c: C, k: Clock) {
  if (pressed(c, 'car')) tell(c, 'car/answers', CARS[2]);
  const t = k.t % CAR_ROUND, called = k.age('life/car');
  if (over(k, 'car') >= 0) return leave(c, 'life/car', [[3472, -32.5, -277], [3464, -32.5, -268], [3452, -32.7, -262]], 4.2);
  if (hurt(c, 'life/car') || bang(c, CARS[0], 55) || seen(c, nose(0), 5) || seen(c, nose(1), 5)) return tell(c, 'car/spoiled', CARS[0]);
  if (called >= 0 && called < 31) {
    // Heads first. Then all three of them, one behind the other, and nobody wants to be the first who touches it.
    for (const n of [0, 1, 2]) play(c, 'life/car', n, [[0, 'duck', undefined, CARS[2]], [0.9 + n * 0.5, n ? 'stand' : 'point', nose(2, n * 0.95 - 0.95, n ? 3.9 : 3.1), CARS[2]], [13, 'talk', undefined, CARS[2]], [16 + n, 'work', undefined, CARS[2]], [20, n ? 'pray' : 'work', undefined, CARS[2]]], called);
    return;
  }
  const last = k.age('life/car/chirps');
  if (t >= 12 && t < 13 && (last < 0 || last > 5) && cast(c, 'life/car').length === 3) tell(c, 'car/chirps', CARS[1]);
  // In the mirror of this one there is a face. It is the same face for both of them.
  play(c, 'life/car', 0, [[0, 'work', nose(0), CARS[0]], [6, 'point', undefined, CARS[0]], [12.4, 'stand', undefined, CARS[1]], [13.4, 'stand', nose(1, 0.9), CARS[1]], [20, 'talk', undefined, nose(1)], [25, 'work', nose(0), CARS[0]]], t);
  play(c, 'life/car', 1, [[0, 'stand', nose(0, 0.95), CARS[0]], [6, 'work', undefined, CARS[0]], [12.6, 'duck', undefined, CARS[1]], [14.4, 'stand', nose(1, -0.95), CARS[1]], [22, 'point', undefined, CARS[1]], [26.5, 'talk', nose(0, 0.95), nose(0)]], t);
  play(c, 'life/car', 2, [[0, 'stand', nose(1), nose(0)], [7, 'work', undefined, CARS[1]], [12.2, 'duck', nose(1, 0, 4.6), CARS[1]], [17, 'stand', undefined, CARS[1]], [20, 'pray', nose(1), CARS[1]], [27, 'stand', undefined, nose(0)]], t);
}

// ---- 2 and 3. He was to watch the stairs and is asleep on them. Upstairs the monitor of a pram tells how deeply.
export const SOCKS_ROUND = 40;
/** How much of somebody he hears: nothing of who creeps, a little of who walks past his feet, all of who runs. */
export function steps(players: readonly { position: Vec3; velocity: Vec3; health: number }[], at: Vec3): number {
  let loud = 0;
  for (const p of players) {
    const d = Math.hypot(p.position[0] - at[0], p.position[2] - at[2]), v = Math.hypot(p.velocity[0], p.velocity[2]);
    if (p.health <= 0 || Math.abs(p.position[1] - at[1]) > 2) continue;
    if (v > 1.3 && v < 3.2 && d < 2.2) loud = Math.max(loud, 0.45);
    else if (v >= 3.2 && d < 8) loud = Math.max(loud, 1.5);
  }
  return loud;
}
/** Asleep, on his way to the pram and back, or gone. */
export function sleeps(k: Clock) {
  const talk = k.age('life/monitor');
  return over(k, 'sleeper') >= 0 ? 'gone' : talk >= 0 && talk < 27 ? 'led' : 'asleep';
}
function sleeper(c: C, k: Clock) {
  if (pressed(c, 'monitor')) tell(c, 'monitor/speaks', PRAM);
  if (over(k, 'sleeper') >= 0) return leave(c, 'life/sleeper', [two(-4.4, 12.4), two(-4.4, 21.6), two(-4, 28), two(4, 40)], 4.4);
  const n = c.counters, now = sleeps(k), loud = steps(c.players, SLEEPER);
  n['life/stir'] = now === 'asleep' ? Math.max(0, (n['life/stir'] ?? 0) + (loud ? loud : -0.35) / 30) : 0;
  if (hurt(c, 'life/sleeper') || bang(c, SLEEPER, 45) || n['life/stir'] >= 1 || (now === 'led' && k.age('life/monitor') > 1 && cast(c, 'life/sleeper').some((i) => { const v = host(c).s.army.view; return seen(c, [v.x[i], v.y[i], v.z[i]], 3.2); })))
    return tell(c, 'sleeper/spoiled', SLEEPER);
  if (n['life/stir'] > 0.4 && (k.age('life/sleeper/stirs') < 0 || k.age('life/sleeper/stirs') > 3)) tell(c, 'sleeper/stirs', SLEEPER);
  const stirs = k.age('life/sleeper/stirs');
  if (now === 'led') {
    // Somebody has spoken out of the pram. There is nobody in it. He rocks it all the same.
    play(c, 'life/sleeper', 0, [[0, 'stand', SLEEPER, PRAM], [1.4, 'stand', two(-4.4, 12.6)], [2.9, 'work', two(-4.35, 18.6), PRAM], [16, 'stand', undefined, PRAM], [18, 'stand', two(-4.4, 12.6)], [23, 'sit', SLEEPER, two(-5, 9)]], k.age('life/monitor'));
  } else play(c, 'life/sleeper', 0, [[0, stirs >= 0 && stirs < 1.6 ? 'stand' : 'sit', SLEEPER, two(-5, 9)]], 0);
}
/** Whoever lives beside those stairs fetches what is theirs from behind them, in socks, one thing at a time. */
export function socks(k: Clock): (Folk & { has: number }) | null {
  const gone = over(k, 'sleeper'), inside = two(1.7, 12.9), door = two(0.9, 11.9), out = two(0.9, 9.9), stair = two(-4.9, 9.9), past = two(-5.2, 11.4), there = two(-8.1, 11.75);
  const legs = [...way(2, [door, out, stair, past, there], inside, 0.85, 'walk', 'work', THINGS[0]), ...way(20, [past, stair, out, door, inside], there, 0.85, 'carry', 'wait', door)];
  legs.unshift([0, 'listen', inside, door]);
  const n = Math.floor(k.t / SOCKS_ROUND), t = k.t % SOCKS_ROUND, has = t > 18 && n < THINGS.length ? n : -1;
  if (gone >= 0) {
    const then: Clock = { t: k.t - gone, act: 'home', age: () => -1 }, was = socks(then);
    if (!was || gone > 9) return null;
    const p = person('socks', [[0, 'cower', was.at, SLEEPER], ...way(0.7, was.at[2] > out[2] - 0.5 && Math.hypot(was.at[0] - inside[0], was.at[2] - inside[2]) < 3 ? [inside] : [out, door, inside], was.at, 3.6, 'run', 'hide', door)], gone);
    return { ...p, has: was.has };
  }
  if (n >= THINGS.length) return { ...person('socks', [[0, 'listen', door, SLEEPER]], 0), has: -1 };
  // He stirs, and for as long as that lasts there is nobody here.
  const stirs = k.age('life/sleeper/stirs');
  const p = person('socks', legs, stirs >= 0 && stirs < 2.6 ? Math.max(0, t - stirs) : stirs >= 2.6 && stirs < 5.2 ? Math.max(0, t - (5.2 - stirs)) : t);
  return { ...p, pose: stirs >= 0 && stirs < 2.6 && p.moves ? 'cower' : p.pose, has };
}

// ---- 4. A door that falls shut by itself, two people, and somebody in a chair who cannot walk.
export const DOOR_ROUND = 24;
/** The three of them are out. Before that `k.age('life/door/open')` counts while it is held. */
const OUT = 2.4;
/** How far the leaf stands open, 0 to 1. */
export function leaf(k: Clock): number {
  const open = k.age('life/door/open'), shut = k.age('life/door/shut'), wedged = k.age('life/door/wedged'), out = k.age('life/door/through'), t = k.t % DOOR_ROUND;
  if (out < 0 && over(k, 'door') >= 0) return Math.max(0, 0.9 - over(k, 'door'));
  if (wedged >= 0) return 1;
  if (open >= 0 && (shut < 0 || shut > open)) return Math.min(1, 0.12 + open * 2.4);
  if (out >= 0 || (shut >= 0 && shut < 1.2)) return Math.max(0.12, 1 - Math.max(0, shut) / 1.2);
  return t < 1 ? 0.12 + 0.88 * t : t < 5.4 ? 1 : Math.max(0.12, 1 - ((t - 5.4) / 1.3) ** 2);
}
export interface Carried { at: Vec3; yaw: number; up: number }
export function family(k: Clock): { folk: Folk[]; chair: Carried } | null {
  const out = k.age('life/door/through'), end0 = over(k, 'door'), t = k.t % DOOR_ROUND, floor = (x: number, y: number) => two(x, y, 2);
  const seat = floor(14.05, -13), hall = floor(14.05, -8), hold = floor(14.65, -12.2);
  if (out < 0 && end0 >= 0) return end0 > 4 ? null : { chair: { at: seat, yaw: facing(seat, hall), up: 0 }, folk: [person('granny', [[0, 'cower', seat, hall]], 0), person('back', [[0, 'comfort', floor(14.1, -13.7), seat]], 0), person('front', [[0, 'hide', hold, hall]], 0)] };
  if (out >= 0) {
    // Along the corridor to the open gallery. There is air there, and one sees who comes.
    const route = [floor(14.05, -9.8), floor(5.2, -9.8), floor(5.15, -12), floor(5.15, -18.7), floor(6.3, -19.35)], walk = way(0, route, seat, 0.95, 'carry', 'sit', floor(6.6, -24)), end = walk.at(-1)![0] + 1.6;
    const legs: Leg[] = [[-1, 'sit', seat, hall], ...walk, [end + 2, 'wave', undefined, floor(5.15, -17)], [end + 6, 'sit', undefined, floor(6.6, -24)]], g = person('granny', legs, out);
    // Two who carry a chair do not turn on the spot.
    if (out < end - 1.6) g.yaw = facing(person('granny', legs, Math.max(0, out - 0.5)).at, person('granny', legs, out + 0.6).at);
    const up = out < end ? 0.24 * Math.min(1, out * 2) : 0;
    const dir = [-Math.sin(g.yaw), -Math.cos(g.yaw)], beside = (d: number): Vec3 => [g.at[0] + dir[0] * d, g.at[1], g.at[2] + dir[1] * d];
    if (out < end) return { chair: { at: g.at, yaw: g.yaw, up }, folk: [{ ...g, pose: 'sit', at: by(g.at, 0, 0, up) }, { id: 'back', at: beside(-0.72), yaw: g.yaw, pose: 'carry', moves: g.moves }, { id: 'front', at: beside(0.78), yaw: g.yaw, pose: 'carry', moves: g.moves }] };
    return { chair: { at: g.at, yaw: g.yaw, up: 0 }, folk: [g, person('back', [[end, 'carry', beside(-0.72)], [end + 0.4, 'comfort', floor(5.75, -19.0), g.at]], out), person('front', [[end, 'carry', beside(0.78)], [end + 0.3, 'glance', floor(7.0, -19.95), floor(7, -30)]], out)] };
  }
  // One holds the door and sees that it takes two to lift her. One lets go, and it takes one to hold the door.
  const lift = t > 8.2 && t < 12.4 ? 0.2 * Math.min(1, (t - 8.2) * 2, (12.4 - t) * 2) : 0, at = by(seat, (hall[0] - seat[0]) * 0.09 * lift * 2, (hall[2] - seat[2]) * 0.09 * lift * 2);
  return { chair: { at, yaw: facing(seat, hall), up: lift }, folk: [
    { ...person('granny', [[0, 'sit', seat, hall]], 0), at: by(at, 0, 0, lift) },
    person('back', [[0, 'beckon', floor(14.05, -13.7), hold], [5, 'help', undefined, hold], [7.6, 'carry', undefined, hall], [12.6, 'despair', undefined, hall], [16.5, 'comfort', undefined, seat]], t),
    person('front', [[0, 'work', hold, DOOR], [2.6, 'glance', undefined, seat], [5.4, 'carry', floor(14.05, -12.2), hall], [12.6, 'head', undefined, hall], [17, 'talk', undefined, seat], [21.6, 'work', hold, DOOR]], t),
  ] };
}
function door(c: C, k: Clock) {
  const open = k.age('life/door/open'), shut = k.age('life/door/shut');
  if (k.age('life/door/spoiled') >= 0) return;
  if (k.age('life/door/through') < 0) {
    if (bang(c, DOOR, 30)) { tell(c, 'door/spoiled', DOOR); c.act({ setProp: 'life/door', active: false }); }
    else if (open >= OUT && (shut < 0 || shut > open)) { tell(c, 'door/through', DOOR); c.act({ reward: 'heal', at: two(14.6, -12.2, 2) }); }
  } else if (k.age('life/door/through') > 5 && c.prop('life/door')?.active) c.act({ setProp: 'life/door', active: false });
}

// ---- 5. The chalk. Four people live here, and somebody has got to the fourth.
function chalk(c: C, k: Clock) {
  // Wiped off, they are there again the next time the world has changed. He counts five now: he has heard the dogs.
  if (c.id === 'armed' && k.age('life/chalk') > 60 && k.age('life/chalk/again') < 0 && c.players.every((p) => Math.hypot(p.position[0] - CHALK[0].at[0], p.position[2] - CHALK[0].at[2]) > 25)) tell(c, 'chalk/again', CHALK[0].at);
}

// ---- 6. The only star in this fog. The power has gone, and they have found the one string that has a battery.
export const STAR_ROUND = 48;
export const dark = (k: Clock) => { const off = k.age('life/star/off'), on = k.age('life/star/on'); return off >= 0 && (on < 0 || off < on); };
function star(c: C, k: Clock) {
  const g = group('star', c.id), ring = [by(STAR, 2.6, 1.9), by(STAR, 3.2, -1.2), by(STAR, -0.9, 3.3)], off = k.age('life/star/off');
  if (pressed(c, 'star')) tell(c, dark(k) ? 'star/on' : 'star/off', STAR);
  if (ended(c, k, 'star', g, STAR, c.id === 'home' ? 45 : 22)) return leave(c, g, [by(STAR, 6, 8), by(STAR, -2, 22), by(STAR, -14, 30)], 4.2);
  if (!cast(c, g).length) return;
  if (dark(k)) {
    // Nobody says a word at first. Then all three do. In the end one of them finds the switch himself.
    if (off > 15 && mended(c, g)) return tell(c, 'star/on', STAR);
    play(c, g, 0, [[0, 'duck', undefined, STAR], [2, 'stand', undefined, STAR], [6, 'shout', undefined, STAR], [11, 'work', by(BOX, 0.5, 0.7), BOX]], off);
    play(c, g, 1, [[0, 'stand', undefined, STAR], [4, 'pray', undefined, STAR]], off);
    play(c, g, 2, [[0, 'stand', undefined, ring[0]], [3, 'talk', undefined, ring[0]], [7, 'point', undefined, BOX]], off);
    return;
  }
  const on = k.age('life/star/on');
  if (on >= 0 && on < 4) { [0, 1, 2].forEach((n) => play(c, g, n, [[0, 'cheer', undefined, STAR]], on)); return; }
  const t = k.t % STAR_ROUND, gift = [by(STAR, 1.5, 1.2), by(STAR, 1.75, -0.5), by(STAR, -0.4, 1.8)], far = [by(STAR, 7, 6), by(STAR, 9, -0.5), by(STAR, 1, 9)];
  // One after another they come out of the fog, lay something down, and kneel until the next one is there.
  [0, 1, 2].forEach((n) => play(c, g, n, [[0, 'pray', ring[n], STAR], [6 + n * 11, 'stand', far[n], by(far[n], 4, 4)], [13 + n * 11, 'work', gift[n], STAR], [20 + n * 11, 'pray', ring[n], STAR]], t));
}
const mended = (c: C, g: string) => { const v = host(c).s.army.view, [i] = cast(c, g); return i !== undefined && Math.hypot(v.x[i] - BOX[0] - 0.5, v.z[i] - BOX[2] - 0.7) < 0.4; };

// ---- 7. A cooking fire, exactly between two white lines. They have swept up. It has been given a notice all the same.
function fire(c: C, k: Clock) {
  if (pressed(c, 'fire')) c.act({ give: 'heal', by: 'life/fire', at: by(FIRE, -1.5, -1.3) });
  if (c.used('life/pot') && k.age('life/fire/spoiled') < 0) { tell(c, 'fire/spoiled', FIRE); c.act({ setProp: 'life/fire', active: false }); }
}

// ---- 8. The ice machine. Two in a queue of two. One of them has understood it.
export const ICE_ROUND = 32;
function ice(c: C, k: Clock) {
  const g = group('ice', c.id), t = k.t % ICE_ROUND, first = one1(8.0, -18.88), second = one1(8.0, -19.62), waits = one1(6.95, -19.2), last = one1(6.05, -19.15), flood = k.age('life/ice');
  if (ended(c, k, 'ice', g, ICE, 15)) return leave(c, g, [one1(5.2, -19.3), one1(4.7, -18.3), one1(4.8, -9.6), one1(-9, -9.6)], 4);
  if (cast(c, g).length < 2) return;
  if (flood >= 0 && flood < 9) {
    // All of it at once. They have never seen anybody so good at it.
    play(c, g, 0, [[0, 'duck', undefined, ICE], [2, 'stand', undefined, ICE], [3.4, 'cheer', undefined, ICE], [6.5, 'work', undefined, ICE]], flood);
    play(c, g, 1, [[0, 'duck', undefined, ICE], [2.6, 'cheer', undefined, ICE], [5, 'salute', undefined, c.nearest(ICE)?.position]], flood);
    return;
  }
  const guest = c.players.find((p) => p.health > 0 && Math.abs(p.position[1] - ICE[1]) < 1.5 && Math.hypot(p.position[0] - waits[0], p.position[2] - waits[2]) < 2.6);
  if (guest) {
    // There is a queue, and a guest goes first.
    play(c, g, 0, [[0, 'salute', one1(7.6, -19.75), guest.position]], 0); play(c, g, 1, [[0, 'point', last, ICE]], 0);
    return;
  }
  const falls = k.age('life/ice/falls');
  if (((t >= 12 && t < 12.5) || (t >= 19 && t < 19.5)) && (falls < 0 || falls > 3)) tell(c, 'ice/falls', ICE);
  play(c, g, 0, [[0, 'work', first, ICE], [4, 'talk', undefined, waits], [12.3, 'duck', undefined, ICE], [14, 'stand', undefined, ICE], [17, 'work', undefined, ICE], [19.8, 'cheer', undefined, ICE], [22.5, 'pray', undefined, ICE], [26, 'stand', undefined, ICE]], t);
  play(c, g, 1, [[0, 'stand', waits, ICE], [4.5, 'point', undefined, ICE], [8, 'work', second, ICE], [12.6, 'talk', undefined, first], [15, 'point', undefined, ICE], [20.4, 'cheer', undefined, first], [24, 'stand', waits, ICE]], t);
}

// ---- 9. The garden of building 1. She has worked nights for eleven years, and a burn is a burn.
export const NURSE_ROUND = 36;
export function nurse(k: Clock): Folk | null {
  const gone = k.age('life/nurse/spoiled'), off = one1(9.6, 0), door = one1(10.35, 0), inside = one1(10.6, 6.6);
  if (k.act !== 'armed' && k.act !== 'truck') return null;
  // He has got up and stands between her and the noise. Then she runs.
  if (gone >= 0) return gone > 9 ? null : person('nurse', [[0, 'cower', NURSE, BURNT], ...way(1.6, [one1(0.6, 3), off, door, inside], NURSE, 3.4, 'run', 'hide', door)], gone);
  return person('nurse', [[0, 'tend', NURSE, BURNT], [15, 'talk', undefined, BURNT], [18.5, 'wait', one1(-0.35, 4.75), KIT], [20, 'work', undefined, KIT], [24, 'tend', NURSE, BURNT], [31, 'glance', undefined, one1(9, 0)]], k.t % NURSE_ROUND);
}
function burnt(c: C, k: Clock) {
  const g = group('nurse', c.id), gone = k.age('life/nurse/spoiled'), t = k.t % NURSE_ROUND;
  // One for whoever asks, and one for whoever has come along.
  if (pressed(c, 'nurse')) {
    c.act({ give: 'heal', by: 'life/nurse', at: KIT });
    // What she has for the second one stays there for him.
    if (c.players.length > 1) c.act({ reward: 'heal', at: by(KIT, -0.4, 0.7, 0.1) });
  }
  if (ended(c, k, 'nurse', g, NURSE, 24)) {
    if (gone >= 0 && gone < 1.8) play(c, g, 0, [[0, 'stand', one1(-0.1, 4.4), one1(9, 0)]], gone, 3);
    else leave(c, g, [one1(-2.2, 1), one1(-9.6, 0), one1(-10.4, 0), one1(-10.6, 5)], 3.8);
    return;
  }
  play(c, g, 0, [[0, 'sit', BURNT, NURSE], [10, 'duck'], [11.2, 'sit', undefined, NURSE], [16, 'pray', undefined, NURSE], [18, 'sit', undefined, NURSE], [29, 'duck'], [30, 'sit', undefined, NURSE]], t);
}

// ---- 10. The lamp in the east lot. Whoever lives in that car wants to know who comes. So does whoever waits at the truck.
export const LAMP_ROUND = 40;
/** How bright, 0 to 1. Once in a round an arm is waved to see whether it still works. */
export function shines(k: Clock): number {
  if (k.act !== 'truck' || k.age('life/lamp/spoiled') >= 0) return 0;
  const trip = k.age('life/lamp/trips'), t = k.t % LAMP_ROUND;
  return trip >= 0 && trip < 6 ? 1 : t > 21 && t < 24 ? 0.7 : 0;
}
export function dweller(k: Clock): Folk | null {
  if (k.act !== 'truck') return null;
  const gone = k.age('life/lamp/spoiled'), trip = k.age('life/lamp/trips'), out = by(DWELLER, 0.9, -1.4);
  if (gone >= 0) return gone > 8 ? null : person('dweller', [[0, 'cower', DWELLER, LAMP], ...way(1.4, [by(DWELLER, 3, 0.8), by(DWELLER, 9, 6)], DWELLER, 3.6, 'run', 'hide')], gone);
  if (trip >= 0 && trip < 9) return person('dweller', [[0, 'cower', DWELLER, LAMP], [6.4, 'glance', undefined, LAMP]], trip);
  return person('dweller', [[0, 'shawl', DWELLER, LAMP], [9, 'listen', undefined, LAMP], [18, 'glance', out, LAMP], [20.6, 'wave', undefined, LAMP], [24.4, 'shawl', DWELLER, LAMP], [32, 'cold', undefined, LAMP]], k.t % LAMP_ROUND);
}
function lamp(c: C, k: Clock) {
  if (pressed(c, 'lamp')) c.act({ give: 'ammo', by: 'life/lamp', at: by(LAMP, 0.9, 1.6, 0.1) });
  if (k.age('life/lamp/spoiled') >= 0) return;
  if (c.used('life/bulb')) { tell(c, 'lamp/spoiled', LAMP); return c.act({ setProp: 'life/lamp', active: false }); }
  const last = k.age('life/lamp/trips');
  if (last >= 0 && last < 7) return;
  const { army } = host(c).s, v = army.view, here: number[] = [];
  for (let i = 0; i < v.count; i++) if (army.hp[i] > 0 && Math.hypot(v.x[i] - LAMP[0], v.z[i] - LAMP[2]) < 10 && Math.abs(v.y[i] - LAMP[1]) < 4) here.push(i);
  if (!here.length && !c.near(LAMP, 8)) return;
  tell(c, 'lamp/trips', LAMP);
  // Turned the right way it goes on in their faces. That costs them a second.
  if (k.age('life/lamp') >= 0) for (const i of here) if (!v.pose[i] && !army.boss[i] && !army.dazed[i] && !army.stun[i]) army.dazed[i] = army.dazedFor[i] = 30;
}

// ---- All of it
/** Whoever comes back in a later act is somebody else. */
const group = (id: Id, act: string) => 'life/' + id + (act === 'home' || act === 'run' ? '' : '/later');
/** Whether it is over for his men, and says so once if that has just happened. The horn ends only what began before it. */
function ended(c: C, k: Clock, id: Id, g: string, at: Vec3, shy: number) {
  if (k.age(`life/${id}/spoiled`) >= 0 || c.id === 'run') return true;
  if (!hurt(c, g) && !bang(c, at, shy)) return false;
  // What nobody has begun cannot be ended.
  if (cast(c, g).length || hurt(c, g)) tell(c, id + '/spoiled', at);
  return false;
}
const men: Partial<Record<Id, [UnitId, Vec3, number][]>> = {
  car: [['levy', nose(0), facing(nose(0), CARS[0])], ['levy', nose(0, 0.95), facing(nose(0, 0.95), CARS[0])], ['levy', nose(1), facing(nose(1), CARS[1])]],
  sleeper: [['levy', SLEEPER, facing(SLEEPER, two(-5, 9))]],
  star: [['penitent', by(STAR, 2.6, 1.9), 0.9], ['levy', by(STAR, 3.2, -1.2), 1.9], ['levy', by(STAR, -0.9, 3.3), -0.3]],
  ice: [['levy', one1(8.0, -18.88), facing(one1(8.0, -18.88), ICE)], ['levy', one1(6.95, -19.2), facing(one1(6.95, -19.2), ICE)]],
  nurse: [['levy', BURNT, facing(BURNT, NURSE)]],
};
/** Where one has to look for each, and in which acts it goes on. */
export const scenes: Record<string, { at: Vec3; acts: string[]; tool?: Vec3 }> = {
  car: { at: CARS[0], acts: ['home'], tool: KEYS },
  sleeper: { at: SLEEPER, acts: ['home'] },
  monitor: { at: MONITOR, acts: ['home'], tool: by(MONITOR, 0, 0, 0.8) },
  door: { at: DOOR, acts: ['home'], tool: two(13.6, -10.2, 2, 1.05) },
  chalk: { at: CHALK[0].at, acts: ['home'], tool: two(-15.95, -10.4, 2, 1.3) },
  star: { at: STAR, acts: ['home', 'armed', 'truck'], tool: by(BOX, 0, 0, 0.8) },
  fire: { at: FIRE, acts: ['home', 'armed', 'truck'], tool: by(FIRE, 0, 0, 0.9) },
  ice: { at: ICE, acts: ['armed', 'truck'], tool: one1(8.4, -19, 0, 1.1) },
  nurse: { at: NURSE, acts: ['armed', 'truck'], tool: by(KIT, 0, 0, 0.8) },
  lamp: { at: LAMP, acts: ['truck'], tool: by(LAMP, 0, 0, 1.2) },
};
const enter = (id: Id, act = 'home'): Action[] => (men[id] ?? []).map(([unit, at, yaw]) => one(group(id, act), unit, at, yaw));
export const lifeSetup: Action[] = [...enter('car'), ...enter('sleeper'), ...enter('star'), { reward: 'heal', at: BAG }];
/** The same lesson once more, in one's own hand. Set down when the mission begins, because they are no guns. */
const toFind: Action[] = [{ reward: 'brick', at: nose(0, -0.9, 2.9) }, { reward: 'bottle', at: two(-15.5, -10.25, 2) }];
export const lifeProps = [
  { id: 'life/car', says: 'Press the car key', at: by(KEYS, 0, 0, 0.45), via: 'use' as const, radius: 1.8, repeat: true, actions: [] },
  { id: 'life/monitor', says: 'Speak through the monitor', at: by(MONITOR, 0, 0, 0.8), via: 'use' as const, radius: 1.42, repeat: true, actions: [] },
  { id: 'life/door', says: 'Hold the door', at: scenes.door.tool!, via: 'use' as const, radius: 1.9, hold: { open: [], shut: [], lasts: 4, wedge: 7 }, actions: [] },
  { id: 'life/chalk', says: 'Wipe the chalk off', at: scenes.chalk.tool!, via: 'use' as const, radius: 1.5, work: 1.2, actions: [] },
  { id: 'life/star', says: 'Flip the switch', at: scenes.star.tool!, via: 'use' as const, radius: 1.9, repeat: true, actions: [] },
  { id: 'life/fire', says: 'Eat', at: scenes.fire.tool!, via: 'use' as const, radius: 2.1, actions: [] },
  { id: 'life/pot', at: by(FIRE, 0, 0, 0.35), via: 'shot' as const, radius: 0.4, actions: [] },
  { id: 'life/ice', says: 'Get ice', at: scenes.ice.tool!, via: 'use' as const, radius: 1.9, repeat: true, actions: [] },
  { id: 'life/nurse', says: 'Take the bandage', at: scenes.nurse.tool!, via: 'use' as const, radius: 2, actions: [] },
  { id: 'life/lamp', says: 'Turn the lamp', at: scenes.lamp.tool!, via: 'use' as const, radius: 2, work: 1.5, actions: [] },
  { id: 'life/bulb', at: by(LAMP, 0, 0, 3.5), via: 'shot' as const, radius: 0.45, actions: [] },
];
const belongs = (id: string): Id => (id === 'pot' ? 'fire' : id === 'bulb' ? 'lamp' : id as Id);
/** Every tick, in every act. */
export function life(c: C) {
  const k = clock(c), n = c.counters, acts = (id: string) => scenes[belongs(id)].acts;
  // Whoever prays, chalks or tends something gets up only if this is asked in every tick. See src/sim/gesture.ts.
  gestures(c);
  if (n['life/act/' + c.id] === undefined) {
    n['life/act/' + c.id] = c.tick;
    if (c.id === 'home') { for (const id of ['car', 'sleeper', 'star']) engage(c, 'life/' + id); for (const a of toFind) c.act(a); }
    // Before its time nothing can be used, and afterwards what has been used stays used.
    for (const { id, repeat } of lifeProps as { id: string; repeat?: boolean }[]) {
      const now = acts(id.slice(5)).includes(c.id);
      if (!now || repeat || !c.used(id)) c.act({ setProp: id, active: now && k.age(`life/${belongs(id.slice(5))}/spoiled`) < 0 });
    }
  }
  if (c.id === 'home' || c.id === 'run') { car(c, k); sleeper(c, k); }
  if (c.id === 'home') door(c, k);
  if (['home', 'armed', 'truck'].includes(c.id)) { fire(c, k); chalk(c, k); }
  if (['home', 'run', 'armed', 'truck'].includes(c.id)) star(c, k);
  if (c.id === 'armed' || c.id === 'truck') { ice(c, k); burnt(c, k); }
  if (c.id === 'truck') lamp(c, k);
  const g = host(c), v = g.s.army.view, late = (c.tick - n['life/act/' + c.id]) / 30;
  for (const id of Object.keys(men) as Id[]) {
    // Nobody appears in plain view.
    if (c.id !== 'home' && acts(id).includes(c.id) && n['life/in/' + id] === undefined && k.age(`life/${id}/spoiled`) < 0 && c.tick % 15 === 0 && men[id]!.every(([, at]) => hidden(g, ...at))) {
      n['life/in/' + id] = c.tick;
      for (const a of enter(id, c.id)) c.act(a);
      engage(c, group(id, c.id));
    }
    // Where the big things happen nobody of these stands about. Unseen they are gone at once, and after eight seconds in any case.
    for (const name of acts(id).includes(c.id) ? (c.id === 'home' ? [] : ['life/' + id]) : ['life/' + id, `life/${id}/later`])
      if (cast(c, name).length && (late > 8 || cast(c, name).every((i) => hidden(g, v.x[i], v.y[i], v.z[i])))) dismiss(c, name);
  }
}
/** Hooked into every act: never true, always asked. */
export const lifeBeat = { id: 'life', when: (c: C) => { life(c); return false; }, actions: [] as Action[] };
