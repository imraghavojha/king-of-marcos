import type { Action, MissionContext, Prop } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { handling } from '../../../src/shared/vehicle.ts';
import { lure } from '../../../src/sim/lure.ts';
import { pose } from '../../../src/sim/roles.ts';
import { anim } from '../../../src/sim/state.ts';
import { host, mark } from '../06-home-court/host.ts';
import { cue, flat, heal, on, pressed, up } from '../06-home-court/small.ts';
import { bang, cast, doing, hurt, leave, one, towards, type Doing } from '../10-epiphany/cast.ts';
import { slots } from '../10-epiphany/trial.ts';
import { driven, own } from './bed.ts';
import { DOOR, EAST, HALVES, roads, TRUCK, WAGONS } from './places.ts';
import { nearest, track } from './wheel.ts';

/**
 * Small situations beside the way, see docs/LIFE.md and NOTES.md, "Life". None is needed, none waits for anybody.
 *
 * Most of them are met at twenty metres a second. Those have one shape, one movement, and something that is heard behind you.
 * Where a round is follows from the tick alone (`turn`), and what has happened is a signal: `told` in the state keeps the last
 * time of each, so a checkpoint, somebody who joins late and the stage all know the same. The counters keep nothing but what
 * may happen only once. The stage draws what they hold in src/client/stage/missions/11-life.ts, from the same numbers.
 */
type C = MissionContext;
type Car = ReturnType<typeof driven>[number];

// ---- Clock and memory, for the simulation and for the stage
/** How long a round of each is, in seconds. */
export const ROUND = { shrine: 42, dog: 26, jury: 32, guard: 24, smith: 88, mare: 30, drum: 48, joust: 40, kite: 36, light: 60 } as const;
export type Id = keyof typeof ROUND;
export const turn = (id: Id, seconds: number) => seconds % ROUND[id];
/** Seconds since this was last told, or endless. */
const ago = (c: C, signal: string) => { const t = host(c).s.told.find((x) => x.id === signal); return t ? (c.tick - t.at) / 30 : Infinity; };
const now = (c: C, id: Id) => turn(id, c.tick / 30);
/** True in the one tick in which the round reaches this second. */
const strikes = (c: C, id: Id, second: number) => c.tick % (ROUND[id] * 30) === Math.round(second * 30);
/** Once in the whole mission. */
const once = (c: C, signal: string) => { const first = mark(c, signal); if (first) cue(c, signal); return first; };
/** Again, but not before so many seconds have gone by. */
const again = (c: C, signal: string, rest: number) => { const may = ago(c, signal) > rest; if (may) cue(c, signal); return may; };

// ---- Places beside a street
const path = track(roads.river);
/** `off` metres right of the middle at a point of the river road, negative is left, and which way it looks at the street from there. */
export function beside(i: number, off: number, y: number, along = 0): { at: Vec3; yaw: number; way: [number, number] } {
  const dx = path.x[i + 2] - path.x[i - 2], dz = path.z[i + 2] - path.z[i - 2], d = Math.hypot(dx, dz), f = dx / d, g = dz / d;
  return { at: [path.x[i] + f * along - g * off, y, path.z[i] + g * along + f * off], yaw: Math.atan2(-g * off, f * off), way: [f, g] };
}
/** The car with one of you in it that is nearest, and whether it still has the place before it. */
function comes(c: C, at: Vec3): { car: Car; d: number; fast: number; before: boolean } | undefined {
  const all = driven(c).filter((v) => v.occupants.length).map((car) => ({ car, d: flat(car.position, at), fast: Math.abs(car.speed) })).sort((a, b) => a.d - b.d)[0];
  if (!all) return;
  const { car } = all, s = Math.sign(car.speed), x = -Math.sin(car.yaw) * s, z = -Math.cos(car.yaw) * s;
  return { ...all, before: (at[0] - car.position[0]) * x + (at[2] - car.position[2]) * z > 0 };
}
/** So near, on foot or in a car. */
const reach = (c: C, at: Vec3) => up(c).reduce((d, p) => Math.min(d, flat(p.position, at)), Infinity);
/** They hear and see nothing but what this file tells them. */
function engage(c: C, group: string) {
  const g = host(c), men = cast(c, group);
  for (const i of men) own(g, i);
  // A noise would send them to have a look, and pull at them while they walk somewhere else.
  if (g.s.lures.some((l) => men.includes(l.slot))) g.s.lures = g.s.lures.filter((l) => !men.includes(l.slot));
}
/** One of them, whatever he has been doing, is hurt or has been woken by the engine: then he runs as well. None of them begins a fight. */
function flee(c: C, group: string) {
  const g = host(c), a = g.s.army;
  for (const i of slots(c, group)) if (a.hp[i] > 0 && !a.view.pose[i]) pose(g, i, 'flee');
}
const move = (c: C, i: number | undefined, does: Doing, at: Vec3, to: Vec3, pace?: number) => {
  const a = host(c).s.army;
  if (i === undefined || a.stun[i] || a.vy[i]) return;
  if (towards(c, i, at, pace)) doing(c, i, does, to);
};

// ---- 1 Square. It takes coins, so it is a shrine.
export const METER: Vec3 = [-157, -26.2, 698];
/** Where they stand: in front of it, behind each other, and the end of the row he goes back to. */
const ROW: Vec3[] = [[-157.1, -26.15, 697.1], [-159.2, -26.1, 697.9], [-160.4, -26.05, 698.8], [-161.4, -26, 699.6]], CHAPLAIN: Vec3 = [-156.7, -26.2, 699.1];
/** One man's turn: a step, a coin, a bell, a prayer. */
export const COIN = 14;
// South past the pillars and down to the corner: the garden wall north and east of them has no gate.
const AWAY: Vec3[] = [[-152, -26.3, 702], [-151, -26.4, 711], [-146, -26.8, 727]];
function shrine(c: C) {
  const id = 'life/shrine', gone = ago(c, 'life/shrine/spoiled') < Infinity;
  on(c, id, !gone && ago(c, 'life/shrine/used') > 10);
  if (!gone && (hurt(c, id) || bang(c, METER, 32))) { cue(c, 'life/shrine/spoiled'); on(c, id, false); }
  if (gone) return void (flee(c, id), leave(c, id, AWAY));
  engage(c, id);
  // Somebody has turned the handle, and it buzzes. Nobody here has ever been answered before.
  if (pressed(c, id) && again(c, 'life/shrine/used', 10) && mark(c, 'life/shrine/bread')) { cue(c, 'life/shrine/bread'); heal(c, METER, 5, 25); }
  const t = now(c, 'shrine') % COIN, n = Math.floor(now(c, 'shrine') / COIN), men = slots(c, id), awed = ago(c, 'life/shrine/used') < 9;
  if (Math.abs(t - 2.6) < 0.01 && reach(c, METER) < 60) cue(c, 'life/shrine/coin');
  if (Math.abs(t - 11) < 0.01 && reach(c, METER) < 60) cue(c, 'life/shrine/over');
  const guest = up(c).find((p) => p.vehicle === null && flat(p.position, METER) < 4);
  men.slice(0, 3).forEach((i, k) => {
    const rank = (k - n + 3) % 3, place = rank === 0 && t > 9 ? 3 : rank;
    move(c, i, awed ? 'pray' : rank === 0 && t < 9 ? (t < 3 ? 'work' : 'pray') : 'stand', ROW[place], METER);
  });
  // He blesses each of them, and whoever comes to look as well. When the time has run out he does it once more, to be sure.
  move(c, men[3], awed ? 'pray' : t > 3 && t < 6 ? 'cheer' : t > 11 && t < 13 ? 'point' : 'stand', CHAPLAIN, guest ? guest.position : t > 3 && t < 9 ? ROW[0] : METER);
}

// ---- 2 Square. He knows who is in the trunk. He is the only one, and he says so all the time.
const TAIL = [Math.sin(EAST), Math.cos(EAST)];
/** Behind the tailgate, so far from the cooler that whoever wants to load it strokes no dog. */
export const SITS: Vec3 = [TRUCK[0] + TAIL[0] * 8, -25.2, TRUCK[2] + TAIL[1] * 8];
const LISTENS: Vec3 = [TRUCK[0] + TAIL[0] * 3.6, -25.25, TRUCK[2] + TAIL[1] * 3.6 + 1.2], TRUNK: Vec3 = [TRUCK[0] + TAIL[0], -24.6, TRUCK[2] + TAIL[1]];
/** After them as far as the corner, and then home. It is three miles by road, and he does not take the road. */
// Run round the tailgate first. The driver may still be waiting for the
// others to board, and the straight line to the corner goes through the bed.
const AFTER: Vec3[] = [[-175.5, -25.3, 682.5], [-150, -26.4, 682], [-132, -27.4, 679]], HOMEWARD: Vec3[] = [[-150, -26.4, 679], [-196, -24.9, 678], [-222, -24.5, 688]];
/** Beside her door. */
export const MAT: Vec3 = [DOOR.at[0] + DOOR.out[0] * 2.6 - DOOR.out[1] * 1.6, 28, DOOR.at[2] + DOOR.out[1] * 2.6 + DOOR.out[0] * 1.6];
function dog(c: C) {
  const id = 'life/dog', { counters } = c, g = host(c), a = g.s.army, dogs = slots(c, id), i = dogs.find((k) => a.hp[k] > 0);
  // Retirement out of sight also clears health. Only a lethal wound sets fallen.
  if (i === undefined) on(c, id, false);
  if (dogs.some(k => a.fallen[k])) mark(c, 'life/dog/dead');
  if (counters['life/dog/dead'] !== undefined) return;
  if (c.id === 'gold' || c.id === 'porch') {
    if (reach(c, DOOR.at) > 130) return;
    if (mark(c, 'life/home')) c.act(one('life/home', 'dog', [MAT[0], g.world.groundHeight(MAT[0], MAT[2], 29.5), MAT[2]], Math.atan2(-DOOR.out[0], -DOOR.out[1])));
    engage(c, 'life/home');
    const [k] = cast(c, 'life/home'), her = comes(c, MAT);
    if (k !== undefined) doing(c, k, her && her.d < 45 ? 'shout' : 'stand', her ? her.car.position : DOOR.at);
    if (her && her.d < 45) once(c, 'life/dog/home');
    return;
  }
  if (i === undefined) return;
  // A surviving dog runs from the shot. The army cannot take him for its own.
  if (!a.view.pose[i]) pose(g, i, 'patrol');
  engage(c, id);
  const stolen = counters.stolen !== undefined, off = ago(c, 'life/dog/spoiled') < Infinity;
  if (!off && !stolen && (a.hp[i] < a.max[i] || bang(c, SITS, 30))) cue(c, 'life/dog/spoiled');
  a.hp[i] = a.max[i];
  on(c, id, !stolen && !off && ago(c, 'life/dog/used') > 4);
  const leg = counters['life/dog/leg'] ?? 0;
  if ((off && leg > 0) || leg >= AFTER.length) return void leave(c, id, HOMEWARD, 3.4);
  if (stolen || off) {
    if (!off) once(c, 'life/dog/runs');
    if (towards(c, i, AFTER[leg], off ? 3.4 : 6)) counters['life/dog/leg'] = leg + 1;
    return;
  }
  const t = now(c, 'dog'), told = ago(c, 'life/dog/used');
  // Stroke him, and he shows you. Twice, because you are slow.
  if (pressed(c, id) && again(c, 'life/dog/used', 4)) heal(c, SITS, 5, 5);
  if ((strikes(c, 'dog', 17) || Math.abs(told - 1.6) < 0.01) && reach(c, SITS) < 60) cue(c, 'life/dog/barks');
  if (told < 5 || (t > 12 && t < 20)) move(c, i, (told > 1.5 && told < 3) || (t > 17 && t < 18.5) ? 'shout' : 'stand', LISTENS, TRUNK, 2);
  else move(c, i, 'stand', SITS, TRUNK, 1.4);
}

// ---- 3 River road. Three men on a bench who have seen every tournament between here and Bastrop.
export const JURY = beside(188, 10.5, -30.65);
export const seat = (k: number): Vec3 => [JURY.at[0] + JURY.way[0] * (k - 1) * 0.9, JURY.at[1], JURY.at[2] + JURY.way[1] * (k - 1) * 0.9];
export const CUP: Vec3 = [JURY.at[0] + JURY.way[0] * 2, JURY.at[1], JURY.at[2] + JURY.way[1] * 2];
/** How many shields for how many metres a second. */
export const verdict = (fast: number) => (fast >= 19 ? 3 : fast >= 13 ? 2 : fast >= 7 ? 1 : 0);
function jury(c: C) {
  const id = 'life/jury', { at, way } = JURY, off = ago(c, 'life/jury/spoiled') < Infinity;
  const out: Vec3 = [at[0] - Math.sin(JURY.yaw) * 8, at[1], at[2] - Math.cos(JURY.yaw) * 8];
  const car = comes(c, at);
  if (off) return void (flee(c, id), leave(c, id, [[at[0] + Math.sin(JURY.yaw) * 14 + way[0] * 6, at[1], at[2] + Math.cos(JURY.yaw) * 14 + way[1] * 6]]));
  // A judge who is driven at leaves the bench.
  if (hurt(c, id) || (car && car.d < 4.5 && car.fast > 3)) { cue(c, 'life/jury/spoiled'); on(c, id, false); return; }
  if (reach(c, at) > 120) return;
  engage(c, id);
  const last = Math.min(...[0, 1, 2, 3].map((n) => ago(c, 'life/jury/' + n)));
  if (car && car.before && car.d < 42 && car.fast > 4 && last > 14) {
    const n = verdict(car.fast);
    cue(c, 'life/jury/' + n);
    // Three shields have a prize, and the prize is a man with a bucket of rivets.
    if (n === 3 && mark(c, 'life/jury/prize')) { cue(c, 'life/jury/prize'); car.car.health = Math.min(handling[car.car.kind].hp, car.car.health + 60); }
  }
  if (bang(c, at, 28)) again(c, 'life/jury/ducks', 3);
  if (pressed(c, id) && mark(c, 'life/jury/cup')) { cue(c, 'life/jury/used'); c.act({ give: 'ammo', by: id, at: CUP }); on(c, id, false); }
  const t = now(c, 'jury'), low = ago(c, 'life/jury/ducks') < 5, n = [0, 1, 2, 3].find((k) => ago(c, 'life/jury/' + k) < 5), on3 = n === 3 && last > 1.4;
  slots(c, id).forEach((i, k) => {
    // Now and then one of them goes to the kerb to see whether anybody is coming at all.
    const looks = k === 2 && t > 18 && t < 27 && last > 8 && !low, kerb: Vec3 = [seat(2)[0] - Math.sin(JURY.yaw) * 2.6, at[1], seat(2)[2] - Math.cos(JURY.yaw) * 2.6];
    move(c, i, low ? 'duck' : on3 ? 'cheer' : n === 0 && k === 1 ? 'point' : looks ? 'point' : 'sit', looks ? kerb : seat(k), looks ? [at[0] - way[0] * 30, 0, at[2] - way[1] * 30] : out);
  });
}

// ---- 4 River road. It is her crossing, and school is out at three.
export const GUARD = beside(250, 8.8, -34.1);
const WAGON = HALVES[0];
/** The half that is free lies on the left, seen from her side of the street. */
export const FREE: Vec3 = beside(280, -2.5, -35.9).at;
function guard(c: C) {
  const id = 'life/guard', { at } = GUARD, far = reach(c, at);
  if (far > 170) return;
  if (bang(c, at, 40)) again(c, 'life/guard/ducks', 3);
  const car = comes(c, at), whole = c.counters['wagon/' + WAGONS.length] === undefined;
  // Long before anybody could see the wagon she is showing which half is free.
  if (car && whole && car.before && car.d < 100 && car.fast > 4) again(c, 'life/guard/shows', 12);
  if (car && car.d < 4 && car.fast > 3) again(c, 'life/guard/jumps', 6);
  // Past it on the right side, or through it.
  const by = car && Math.hypot(car.car.position[0] - WAGON[0], car.car.position[2] - WAGON[2]) < 8;
  if (by) again(c, 'life/guard/passes', 8);
  if (Math.abs(ago(c, 'life/guard/passes') - 0.8) < 0.01) cue(c, whole ? 'life/guard/whistles' : 'life/guard/despairs');
  if (pressed(c, id) && mark(c, 'life/guard/used')) { cue(c, 'life/guard/used'); heal(c, at, 5, 40); on(c, id, false); }
}

// ---- 5 River road. He was told to shoe everything that carries a rider.
export const FORGE = beside(338, -11.5, -37.4);
/** Right and up the street from the middle of his car. */
const about = (x: number, z: number): Vec3 => [FORGE.at[0] - FORGE.way[1] * x + FORGE.way[0] * z, FORGE.at[1], FORGE.at[2] + FORGE.way[0] * x + FORGE.way[1] * z];
export const BRAZIER = about(2.7, 2.6), CHEST = about(2.9, 0.2);
/** Seconds for one wheel, the second in which it says what it thinks of it, and how long he pumps all four up again. */
export const WHEEL = 18, HISS = 10;
/** How flat each of them is, 0 to 1, in the order he takes them: right front, right back, left back, left front. */
export function flats(t: number): number[] {
  const air = 1 - Math.min(1, Math.max(0, (t - 4 * WHEEL - 3) / 11));
  return [0, 1, 2, 3].map((k) => Math.min(1, Math.max(0, (t - k * WHEEL - HISS) / 2.2)) * air);
}
const CORNERS: Vec3[] = [about(1.45, 1.4), about(1.45, -1.4), about(-1.45, -1.4), about(-1.45, 1.4)], BEHIND = [about(1.6, -3), about(-1.6, -3)], BEFORE = [about(-1.6, 3), about(1.6, 3)];
function smith(c: C) {
  const id = 'life/smith', { at } = FORGE, off = ago(c, 'life/smith/spoiled') < Infinity, car = comes(c, at);
  // His chest has everything a car needs. He would not know what for. It stays there when he has run, and is offered only while a car stands there that needs it.
  const needs = host(c).s.vehicles.filter((v) => v.health > 0 && v.health < handling[v.kind].hp && flat(v.position, at) < 30);
  if (pressed(c, id) && mark(c, 'life/smith/used')) {
    cue(c, 'life/smith/used');
    for (const v of needs) v.health = Math.min(handling[v.kind].hp, v.health + 200);
  }
  on(c, id, needs.length > 0 && c.counters['life/smith/used'] === undefined);
  if (off) return void (flee(c, id), leave(c, id, [about(-9, 4), about(-15, 14)]));
  if (hurt(c, id) || bang(c, at, 26) || (car && car.d < 4 && car.fast > 3)) { cue(c, 'life/smith/spoiled'); return; }
  if (reach(c, at) > 130) return;
  engage(c, id);
  const [i] = cast(c, id), t = now(c, 'smith'), k = Math.floor(t / WHEEL), u = t % WHEEL;
  if (i === undefined) return;
  if (car && !car.before && car.d < 24 && car.fast > 8) again(c, 'life/smith/misses', 20);
  if (k < 4 && Math.abs(u - HISS) < 0.01 && reach(c, at) < 70) cue(c, 'life/smith/hiss');
  const missed = ago(c, 'life/smith/misses');
  if (missed < 2.5 && car) return doing(c, i, 'shout', car.car.position);
  if (k > 3) return move(c, i, u < 13 ? 'work' : 'salute', CORNERS[0], at);
  const way = k === 2 && u < 4 ? (u < 1.2 ? BEHIND[0] : BEHIND[1]) : k === 0 && u < 4 ? (u < 1.6 ? BEFORE[1] : CORNERS[0]) : k === 3 && u < 0.1 ? CORNERS[3] : CORNERS[k];
  const strikes = u > 5 && u < HISS;
  move(c, i, u < 13 ? 'stand' : 'point', way, u < 13 ? at : BRAZIER, 1.6);
  const v = host(c).s.army.view;
  if (strikes && v.anim[i] === anim.idle) { v.anim[i] = anim.attackHigh; v.phase[i] = (u * 0.8) % 1; }
}

// ---- 6 River road. Nobody rides her any more. She runs with whatever runs.
export const LAWN = { from: 572, to: 690, off: 10 };
const onLawn = (u: number, off: number): Vec3 => { const i = Math.floor(u), f = beside(i, off, 0, (u - i) * 2); return f.at; };
function mare(c: C) {
  const id = 'life/mare', { counters } = c, g = host(c), prop = c.prop(id);
  if (!prop || reach(c, prop.position) > 220) return;
  const key = (k: string) => 'life/mare/' + k, scared = ago(c, key('spoiled')) < Infinity;
  let u = counters[key('at')] ?? LAWN.from, pace = counters[key('pace')] ?? 0, off = counters[key('off')] ?? LAWN.off;
  const car = comes(c, prop.position), here = car ? nearest(path, car.car.position[0], car.car.position[2], Math.max(0, Math.floor(u)), 40, 40) : -1;
  const along = car && car.fast > 6 && car.d < 48 && here > 1 && (path.x[here + 1] - path.x[here - 1]) * -Math.sin(car.car.yaw) + (path.z[here + 1] - path.z[here - 1]) * -Math.cos(car.car.yaw) > 0;
  if (!scared && bang(c, prop.position, 34)) cue(c, key('spoiled'));
  const goes = u < LAWN.to && (scared || along);
  // Level with your door if she can, and she can for a while.
  const wish = !goes ? 0 : scared ? 14 : Math.min(17, Math.max(3, car!.fast + (here - u) * 1.1 + 3));
  if (goes && pace === 0) { cue(c, key('runs')); on(c, id, false); }
  if (!goes && pace > 0 && pace <= 0.35) { cue(c, key('stands')); on(c, id, counters[key('bag')] === undefined); }
  pace = pace < wish ? Math.min(wish, pace + 0.35) : Math.max(wish, pace - 0.35);
  // Whoever comes too close gets more room.
  const room = car && car.d < 5.5 && car.fast > 2 ? LAWN.off + 4 : LAWN.off;
  off += Math.max(-0.05, Math.min(0.12, room - off));
  if (pressed(c, id) && mark(c, key('bag'))) { cue(c, key('used')); c.act({ give: 'ammo', by: id, at: [...prop.position] }); on(c, id, false); }
  if (pace > 0 || counters[key('at')] === undefined || off !== LAWN.off) {
    u = Math.min(LAWN.to, u + pace / 60);
    if (u >= LAWN.to) pace = Math.min(pace, 0.35);
    const p = onLawn(u, off);
    c.act({ moveProp: id, at: [p[0], g.world.groundHeight(p[0], p[2], (prop.position[1] || -37) + 0.8), p[2]] });
  }
  [counters[key('at')], counters[key('pace')], counters[key('off')]] = [u, pace, off];
}

// ---- 7 River road, below the music building. Whoever has drums is answered.
/** Seconds since a signal, or endless: the simulation asks its memory, the stage its cues. */
export type Past = (signal: string) => number;
const LANE = { low: 842, high: 856, off: -9.6 }, PUSH = 31, REST = 35, DOWN = 7, WAIT = 1.5, BACK = 9.5;
/** The ground of the slope at every eighth of it. */
const RISE = [-27.62, -27.47, -27.32, -27.2, -27.07, -26.98, -26.91, -26.81, -26.6];
/** From 0 at the foot of the slope to 1 at its top. */
export function slope(u: number, off = 0): Vec3 {
  const i = LANE.low + u * (LANE.high - LANE.low), k = Math.min(LANE.high - 1, Math.floor(i)), n = Math.min(7, Math.floor(u * 8));
  return beside(k, LANE.off + off, RISE[n] + (RISE[n + 1] - RISE[n]) * (u * 8 - n), (i - k) * 2).at;
}
export const SLOPE_WAY = beside(849, LANE.off, 0).way;
export interface Rolling { u: number; /** Where the two of them are. */ they: number; does: 'push' | 'rest' | 'rolls' | 'up' }
const newestOf = (past: Past, name: string) => { let best = { t: Infinity, u: 0 }; for (let n = 0; n <= 9; n++) { const t = past(name + n); if (t < best.t) best = { t, u: n / 9 }; } return best; };
export function rolling(past: Past, seconds: number): Rolling {
  const slip = newestOf(past, 'life/drum/slips/'), helped = newestOf(past, 'life/drum/helped/');
  if (helped.t < Infinity) { const u = helped.u + (1 - helped.u) * Math.min(1, helped.t / 4); return { u, they: u, does: u < 1 ? 'push' : 'up' }; }
  const fall = (from: number, t: number): Rolling => { const x = Math.min(1, t / Math.max(0.6, DOWN * from)); return { u: from * (1 - x * x), they: from * (1 - Math.min(1, Math.max(0, t - WAIT) / Math.max(0.1, BACK * from))), does: x < 1 ? 'rolls' : 'rest' }; };
  let t = turn('drum', seconds);
  if (slip.t < Infinity) { const over = WAIT + BACK * slip.u + 1; if (slip.t < over) return fall(slip.u, slip.t); t = turn('drum', slip.t - over); }
  if (t >= REST) return fall(1, t - REST);
  // Four heaves, and a breath after each.
  const h = Math.min(4, (t / PUSH) * 4), k = Math.floor(h), u = Math.min(1, (k + Math.min(1, (h - k) / 0.75)) / 4);
  return { u, they: u, does: t < PUSH && (h - k) < 0.75 ? 'push' : 'rest' };
}
function drum(c: C) {
  const id = 'life/drum', past: Past = (s) => ago(c, s), { counters } = c;
  if (ago(c, 'life/drum/hit') < Infinity) return;
  const s = rolling(past, c.tick / 30), at = slope(s.u), far = reach(c, at);
  if (far > 150) return;
  const g = host(c), car = comes(c, at), ground = (p: Vec3): Vec3 => [p[0], g.world.groundHeight(p[0], p[2], -24), p[2]], n = Math.max(1, Math.min(9, Math.round(s.u * 9)));
  if (car && car.d < 2.6 && car.fast > 4) { cue(c, 'life/drum/hit'); on(c, id, false); return; }
  if (c.tick % 6 === 0) c.act({ moveProp: id, at: ((p) => [p[0], p[1] + 0.7, p[2]] as Vec3)(ground(at)) });
  if (s.does === 'up') {
    // They have it up there at last, and this is what they wanted it for.
    if (Math.round(ago(c, 'life/drum/helped/' + counters['life/drum/from']) * 30) % 360 === 180) { cue(c, 'life/drum/beats'); lure(g, at, 60); }
    return;
  }
  const loud = bang(c, at, 34);
  if (loud) again(c, 'life/drum/ducks', 4);
  // A car goes past, or a shot falls, and four hands let go.
  const held = s.does === 'push' || (s.does === 'rest' && s.u > 0);
  if (held && s.u > 0.2 && (loud || (car && car.d < 15 && car.fast > 8)) && newestOf(past, 'life/drum/slips/').t > 14) cue(c, 'life/drum/slips/' + n);
  if (s.does === 'rolls' && s.u > 0.1 && counters['life/drum/was'] !== 1) cue(c, 'life/drum/rolls');
  counters['life/drum/was'] = s.does === 'rolls' ? 1 : 0;
  // Four hands more. Two of you are faster than one.
  if (c.used(id)) { pressed(c, id); counters['life/drum/from'] = n; cue(c, 'life/drum/helped/' + n); heal(c, at, 6, 20); on(c, id, false); }
}

// ---- 8 River road, up on the plateau. Last night somebody rode at a car, and won.
export const WON = beside(1184, -11.5, 11.06);
function joust(c: C) {
  const id = 'life/joust', { at } = WON, far = reach(c, at);
  if (far > 150 || ago(c, 'life/joust/used') < Infinity) return;
  const dead = ago(c, 'life/joust/shot') < Infinity;
  if (pressed(c, id) && mark(c, 'life/joust/used')) { cue(c, 'life/joust/used'); c.act({ give: 'ammo', by: id, at: [at[0], at[1], at[2]] }); on(c, id, false); return; }
  if (dead) return;
  if (bang(c, at, 9)) { cue(c, 'life/joust/shot'); lure(host(c), at, 60); return; }
  // It has been hoarse since midnight. Whoever goes past wakes it up for good.
  if (strikes(c, 'joust', 20) && far < 90) cue(c, 'life/joust/chirps');
  const car = comes(c, at);
  if ((car && car.d < 17 && car.fast > 6) || far < 2.5) if (again(c, 'life/joust/alarm', 25)) lure(host(c), at, 50);
}

// ---- 9 The soccer field, gold. It was half of a tent, and then there was wind.
export const KITE: Vec3 = [-1268, 21.44, 46], FRIEND: Vec3 = [-1266.4, 21.44, 47.3];
/** Where the wind takes it: over the roofs to Holland Street, where it comes down on a lawn. */
export const LANDS: Vec3 = [-1488, 26, -186], FLIES = 70;
/** How far his feet are off the ground. */
export const lifted = (past: Past, seconds: number) => {
  const bow = (t: number, long: number) => (t > 0 && t < long ? Math.sin((t / long) * Math.PI) : 0);
  if (past('life/kite/free') < Infinity || past('life/kite/used') < Infinity) return 0;
  return Math.max(1.1 * bow(turn('kite', seconds) - 16, 5), 2 * bow(past('life/kite/pulls'), 4));
};
function kite(c: C) {
  const id = 'life/kite', far = reach(c, KITE), past: Past = (s) => ago(c, s);
  if (far > 240) return;
  const free = ago(c, 'life/kite/free'), car = comes(c, KITE), used = ago(c, 'life/kite/used') < Infinity;
  if (free === Infinity && (hurt(c, id) || bang(c, KITE, 40) || (car && car.d < 4 && car.fast > 3))) { cue(c, 'life/kite/free'); on(c, id, false); return; }
  if (free < Infinity && (free > 9 || hurt(c, id))) return void (flee(c, id), leave(c, id, [[-1280, 21, 30], [-1290, 21, 12]], 2.4));
  engage(c, id);
  const g = host(c), a = g.s.army, v = a.view, [he, friend] = slots(c, id), sky: Vec3 = [KITE[0] - 10, 40, KITE[2] - 10];
  if (free === Infinity && !used && car && car.d < 42 && car.fast > 8) again(c, 'life/kite/pulls', 14);
  if (c.used(id) && !used && free === Infinity) { pressed(c, id); cue(c, 'life/kite/used'); heal(c, KITE, 5, 20); on(c, id, false); }
  const up = lifted(past, c.tick / 30);
  if (Math.abs(turn('kite', c.tick / 30) - 16) < 0.01 && far < 110 && up === 0 && free === Infinity && !used) cue(c, 'life/kite/lifts');
  if (he !== undefined && a.hp[he] > 0) { doing(c, he, free < Infinity ? 'point' : used ? 'salute' : 'cheer', sky); v.y[he] = g.world.groundHeight(v.x[he], v.z[he], 22) + up; }
  // His friend holds on to his belt when it matters, and otherwise knows better.
  if (friend !== undefined && a.hp[friend] > 0) doing(c, friend, free < Infinity ? 'point' : up > 0 ? 'work' : used ? 'sit' : 'point', up > 0 ? KITE : sky);
}

// ---- 10 Holland Street. That light is on before dark, because somebody sees to it.
export const DRIVE: Vec3 = [-1525.6, 26.4, -197.6];
/** Beside the door, in metres out of it and to the right of whoever comes out. */
export const step = (out: number, side: number, up = 0): Vec3 => [DOOR.at[0] + DOOR.out[0] * out - DOOR.out[1] * side, DOOR.at[1] - 1.05 + up, DOOR.at[2] + DOOR.out[1] * out + DOOR.out[0] * side];
export const BOX = step(1.3, -2.1);
function light(c: C) {
  const id = 'life/light', far = reach(c, DRIVE);
  if (far > 130) return;
  const used = ago(c, 'life/light/used') < Infinity, car = comes(c, DRIVE);
  if (!used && (bang(c, DRIVE, 50) || (car && car.d < 3 && car.fast > 3))) again(c, 'life/light/ducks', 6);
  if (c.used(id) && !used) { pressed(c, id); cue(c, 'life/light/used'); heal(c, DRIVE, 5, 20); on(c, id, false); }
  if (strikes(c, 'light', 25) && !used && far < 60 && ago(c, 'life/light/ducks') > 12) cue(c, 'life/light/swaps');
}

// ---- What index.ts takes from here
const all = [shrine, dog, jury, guard, smith, mare, drum, joust, kite, light];
export const life = (c: C) => { for (const scene of all) scene(c); };
export const lifeSetup: Action[] = [
  ...ROW.slice(0, 3).map((at) => one('life/shrine', 'levy', at, -1.57)), one('life/shrine', 'priest', CHAPLAIN, 0.4),
  one('life/dog', 'dog', SITS, -1.72),
  ...[0, 1, 2].map((k) => one('life/jury', 'levy', seat(k), JURY.yaw)),
  one('life/smith', 'engineer', CORNERS[0], FORGE.yaw),
  { spawn: { at: KITE, unit: 'levy', pose: 'guard', group: 'life/kite', contingent: 'redBoar', fixed: true, yaw: 0.8 } },
  { spawn: { at: FRIEND, unit: 'manAtArms', pose: 'guard', group: 'life/kite', contingent: 'redBoar', fixed: true, yaw: 0.8 } },
];
const small = (id: string, says: string, at: Vec3, radius: number, high = 0.9): Prop => ({ id, says, at: [at[0], at[1] + high, at[2]], via: 'use', radius, repeat: true, actions: [] });
export const lifeProps: Prop[] = [
  small('life/shrine', 'Turn the handle', METER, 1.9), small('life/dog', 'Stroke the dog', SITS, 1.7, 0.6), small('life/jury', 'Take a prize', CUP, 2.2, 0.5), small('life/guard', 'Take first aid', GUARD.at, 2.2),
  small('life/smith', 'Repair the car', CHEST, 2, 0.5), small('life/mare', 'Open the saddlebag', beside(LAWN.from, LAWN.off, -37.5).at, 2.6, 0),
  { ...small('life/drum', 'Push the drum', slope(0), 2.4, 0.7), work: 4 }, small('life/joust', 'Turn the alarm off', WON.at, 2.6), { ...small('life/kite', 'Hold the rope', KITE, 2.2), work: 2.5 }, { ...small('life/light', 'Carry the battery', DRIVE, 2.4), work: 3 },
];
