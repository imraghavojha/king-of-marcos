import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { hidden } from '../../../src/sim/director.ts';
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

// ---- 1. The cars. Three of them have found out that a car answers when it is leaned on, and do not know which one will be next.
export const CAR_ROUND = 34;
/** The light and the horn of each car, 0 to 1, at this moment. */
export function honks(k: Clock, car: number): number {
  const called = k.age('life/car'), t = car === 2 ? called : car === 1 && over(k, 'car') < 0 ? k.age('life/car/chirps') : -1;
  return t >= 0 && t < (car === 2 ? 5.4 : 2.7) && t % 0.9 < 0.5 ? 1 : 0;
}
function car(c: C, k: Clock) {
  const t = k.t % CAR_ROUND, called = k.age('life/car');
  if (over(k, 'car') >= 0) return leave(c, 'life/car', [[3472, -32.5, -277], [3464, -32.5, -268], [3452, -32.7, -262]], 4.2);
  if (hurt(c, 'life/car') || bang(c, CARS[0], 55) || seen(c, nose(0), 5) || seen(c, nose(1), 5)) return c.act({ signal: 'life/car/spoiled' });
  if (called >= 0 && called < 31) {
    // Heads first. Then all three of them, one behind the other, and nobody wants to be the first who touches it.
    for (const n of [0, 1, 2]) play(c, 'life/car', n, [[0, 'duck', undefined, CARS[2]], [0.9 + n * 0.5, n ? 'stand' : 'point', nose(2, n * 0.95 - 0.95, n ? 3.9 : 3.1), CARS[2]], [13, 'talk', undefined, CARS[2]], [16 + n, 'work', undefined, CARS[2]], [20, n ? 'pray' : 'work', undefined, CARS[2]]], called);
    return;
  }
  const last = k.age('life/car/chirps');
  if (t >= 12 && t < 13 && (last < 0 || last > 5) && cast(c, 'life/car').length === 3) c.act({ signal: 'life/car/chirps' });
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
  if (over(k, 'sleeper') >= 0) return leave(c, 'life/sleeper', [two(-4.4, 12.4), two(-4.4, 21.6), two(-4, 28), two(4, 40)], 4.4);
  const n = c.counters, now = sleeps(k), loud = steps(c.players, SLEEPER);
  n['life/stir'] = now === 'asleep' ? Math.max(0, (n['life/stir'] ?? 0) + (loud ? loud : -0.35) / 30) : 0;
  if (hurt(c, 'life/sleeper') || bang(c, SLEEPER, 45) || n['life/stir'] >= 1 || (now === 'led' && k.age('life/monitor') > 1 && cast(c, 'life/sleeper').some((i) => { const v = host(c).s.army.view; return seen(c, [v.x[i], v.y[i], v.z[i]], 3.2); })))
    return c.act({ signal: 'life/sleeper/spoiled' });
  if (n['life/stir'] > 0.4 && (k.age('life/sleeper/stirs') < 0 || k.age('life/sleeper/stirs') > 3)) c.act({ signal: 'life/sleeper/stirs' });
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
    if (bang(c, DOOR, 30)) { c.act({ signal: 'life/door/spoiled' }); c.act({ setProp: 'life/door', active: false }); }
    else if (open >= OUT && (shut < 0 || shut > open)) { c.act({ signal: 'life/door/through' }); c.act({ reward: 'heal', at: two(14.6, -12.2, 2) }); }
  } else if (k.age('life/door/through') > 5 && c.prop('life/door')?.active) c.act({ setProp: 'life/door', active: false });
}

// ---- All of it
const men: Partial<Record<Id, [UnitId, Vec3, number][]>> = {
  car: [['levy', nose(0), facing(nose(0), CARS[0])], ['levy', nose(0, 0.95), facing(nose(0, 0.95), CARS[0])], ['levy', nose(1), facing(nose(1), CARS[1])]],
  sleeper: [['levy', SLEEPER, facing(SLEEPER, two(-5, 9))]],
};
/** Where one has to look for each, and in which acts it goes on. */
export const scenes: Record<string, { at: Vec3; acts: string[]; tool?: Vec3 }> = {
  car: { at: CARS[0], acts: ['home'], tool: KEYS },
  sleeper: { at: SLEEPER, acts: ['home'] },
  monitor: { at: MONITOR, acts: ['home'], tool: by(MONITOR, 0, 0, 0.8) },
  door: { at: DOOR, acts: ['home'], tool: two(13.6, -10.2, 2, 1.05) },
};
const enter = (id: Id): Action[] => (men[id] ?? []).map(([unit, at, yaw]) => one('life/' + id, unit, at, yaw));
export const lifeSetup: Action[] = [...enter('car'), ...enter('sleeper'), { reward: 'heal', at: BAG }];
/** The same lesson once more, in one's own hand. Set down when the mission begins, because they are no guns. */
const toFind: Action[] = [{ reward: 'bottle', at: nose(0, -0.9, 2.9) }];
export const lifeProps = [
  { id: 'life/car', at: by(KEYS, 0, 0, 0.45), via: 'use' as const, radius: 1.8, repeat: true, actions: [] },
  { id: 'life/monitor', at: by(MONITOR, 0, 0, 0.8), via: 'use' as const, radius: 1.9, repeat: true, actions: [] },
  { id: 'life/door', at: scenes.door.tool!, via: 'use' as const, radius: 1.9, hold: { open: [], shut: [], lasts: 4, wedge: 7 }, actions: [] },
];
/** Every tick, in every act. */
export function life(c: C) {
  const k = clock(c), n = c.counters;
  if (n['life/act/' + c.id] === undefined) {
    n['life/act/' + c.id] = c.tick;
    if (c.id === 'home') { for (const id of Object.keys(men)) engage(c, 'life/' + id); for (const a of toFind) c.act(a); }
    else for (const p of lifeProps) if (!scenes[p.id.slice(5)].acts.includes(c.id)) c.act({ setProp: p.id, active: false });
  }
  car(c, k); sleeper(c, k);
  if (c.id === 'home') return door(c, k);
  // Where the big things happen nobody of these stands about. Unseen they are gone at once, and after eight seconds in any case.
  for (const id of Object.keys(men) as Id[]) {
    if (scenes[id].acts.includes(c.id) || !cast(c, 'life/' + id).length) continue;
    const g = host(c), v = g.s.army.view, late = (c.tick - n['life/act/' + c.id]) / 30;
    if (late > 8 || cast(c, 'life/' + id).every((i) => hidden(g, v.x[i], v.y[i], v.z[i]))) dismiss(c, 'life/' + id);
  }
}
/** Hooked into every act: never true, always asked. */
export const lifeBeat = { id: 'life', when: (c: C) => { life(c); return false; }, actions: [] as Action[] };
