import type { Action, MissionContext, Prop } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { handling } from '../../../src/shared/vehicle.ts';
import { pose } from '../../../src/sim/roles.ts';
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
export const ROUND = { shrine: 42, dog: 26, jury: 32, guard: 24 } as const;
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
const ROW: Vec3[] = [[-157.9, -26.15, 698], [-159.2, -26.1, 698.3], [-160.4, -26.05, 698.8], [-161.4, -26, 699.6]], CHAPLAIN: Vec3 = [-156.7, -26.2, 699.1];
/** One man's turn: a step, a coin, a bell, a prayer. */
export const COIN = 14;
const AWAY: Vec3[] = [[-150, -26.6, 694], [-128, -27.4, 684], [-126, -28, 660]];
function shrine(c: C) {
  const id = 'life/shrine', gone = ago(c, 'life/shrine/spoiled') < Infinity;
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
/** Behind the tailgate, far enough from the door that nobody who wants to drive strokes a dog. */
export const SITS: Vec3 = [TRUCK[0] + TAIL[0] * 5.6, -25.2, TRUCK[2] + TAIL[1] * 5.6];
const LISTENS: Vec3 = [TRUCK[0] + TAIL[0] * 3.6, -25.25, TRUCK[2] + TAIL[1] * 3.6 + 0.5], TRUNK: Vec3 = [TRUCK[0] + TAIL[0], -24.6, TRUCK[2] + TAIL[1]];
/** After them as far as the corner, and then home. It is three miles by road, and he does not take the road. */
const AFTER: Vec3[] = [[-150, -26.4, 682], [-132, -27.4, 679]], HOMEWARD: Vec3[] = [[-150, -26.4, 679], [-196, -24.9, 678], [-222, -24.5, 688]];
/** Beside her door. */
export const MAT: Vec3 = [DOOR.at[0] + DOOR.out[0] * 2.6 - DOOR.out[1] * 1.6, 28, DOOR.at[2] + DOOR.out[1] * 2.6 + DOOR.out[0] * 1.6];
function dog(c: C) {
  const id = 'life/dog', { counters } = c, g = host(c), a = g.s.army, i = slots(c, id).find((k) => a.hp[k] > 0);
  // At the end he is there before you, whatever has happened on the Square.
  if (c.id === 'gold' || c.id === 'porch') {
    if (reach(c, DOOR.at) > 130) return;
    if (cast(c, 'life/home').length === 0) c.act(one('life/home', 'dog', [MAT[0], g.world.groundHeight(MAT[0], MAT[2], 29.5), MAT[2]], Math.atan2(-DOOR.out[0], -DOOR.out[1])));
    engage(c, 'life/home');
    const [k] = cast(c, 'life/home'), her = comes(c, MAT);
    if (k !== undefined) doing(c, k, her && her.d < 45 ? 'shout' : 'stand', her ? her.car.position : DOOR.at);
    if (her && her.d < 45) once(c, 'life/dog/home');
    return;
  }
  if (i === undefined) return;
  // He cannot be killed, and the engine does not get him for its own dogs. Whoever tries has frightened a dog.
  if (!a.view.pose[i]) pose(g, i, 'patrol');
  engage(c, id);
  const stolen = counters.stolen !== undefined, off = ago(c, 'life/dog/spoiled') < Infinity;
  if (!off && !stolen && (a.hp[i] < a.max[i] || bang(c, SITS, 30))) cue(c, 'life/dog/spoiled');
  a.hp[i] = a.max[i];
  on(c, id, !stolen && !off);
  const leg = counters['life/dog/leg'] ?? 0;
  if (off || leg >= AFTER.length) return void leave(c, id, HOMEWARD, 3.4);
  if (stolen) {
    once(c, 'life/dog/runs');
    if (towards(c, i, AFTER[leg], 6)) counters['life/dog/leg'] = leg + 1;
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
  if (pressed(c, id) && mark(c, 'life/jury/cup')) { cue(c, 'life/jury/used'); c.act({ reward: 'ammo', at: CUP }); on(c, id, false); }
  const t = now(c, 'jury'), low = ago(c, 'life/jury/ducks') < 5, n = [0, 1, 2, 3].find((k) => ago(c, 'life/jury/' + k) < 5), on3 = n === 3 && last > 1.4;
  slots(c, id).forEach((i, k) => {
    // Now and then one of them goes to the kerb to see whether anybody is coming at all.
    const looks = k === 2 && t > 18 && t < 27 && last > 8 && !low, kerb: Vec3 = [seat(2)[0] - Math.sin(JURY.yaw) * 2.6, at[1], seat(2)[2] - Math.cos(JURY.yaw) * 2.6];
    move(c, i, low ? 'duck' : on3 ? 'cheer' : n === 0 && k === 1 ? 'point' : looks ? 'point' : 'sit', looks ? kerb : seat(k), looks ? [at[0] - way[0] * 30, 0, at[2] - way[1] * 30] : out);
  });
}

// ---- 4 River road. It is her crossing, and it is Thursday.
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

// ---- What index.ts takes from here
const all = [shrine, dog, jury, guard];
export const life = (c: C) => { for (const scene of all) scene(c); };
export const lifeSetup: Action[] = [
  ...ROW.slice(0, 3).map((at) => one('life/shrine', 'levy', at, -1.57)), one('life/shrine', 'priest', CHAPLAIN, 0.4),
  one('life/dog', 'dog', SITS, -1.72),
  ...[0, 1, 2].map((k) => one('life/jury', 'levy', seat(k), JURY.yaw)),
];
const small = (id: string, at: Vec3, radius: number, high = 0.9): Prop => ({ id, at: [at[0], at[1] + high, at[2]], via: 'use', radius, repeat: true, actions: [] });
export const lifeProps: Prop[] = [
  small('life/shrine', METER, 1.9), small('life/dog', SITS, 1.7, 0.6), small('life/jury', CUP, 2.2, 0.5), small('life/guard', GUARD.at, 2.2),
];
