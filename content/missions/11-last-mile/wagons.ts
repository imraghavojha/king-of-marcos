import type { Action, Area, Group, MissionContext, Prop, Spawn } from '../../../src/sim/mission.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import type { CompiledBuilding, Panel } from '../../../src/shared/city.ts';
import { Button } from '../../../src/shared/types.ts';
import { handling, withinVehicle } from '../../../src/shared/vehicle.ts';
import { newMotion } from '../../../src/shared/movement.ts';
import { hidden } from '../../../src/sim/director.ts';
import { easeGap } from '../../../src/sim/ease.ts';
import { launch } from '../../../src/sim/combat.ts';
import { hands } from '../../../src/sim/vehicles.ts';
import { callShot } from '../../../src/sim/second.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { flat, on, pressed, up } from '../06-home-court/small.ts';
import { bang, cast, doing, one, seek, seen, towards } from '../10-epiphany/cast.ts';
import { brought } from '../10-epiphany/trial.ts';
import { air } from './alone.ts';
import { aboard, driven, loose, ours, own, point, type Car } from './bed.ts';
import { roomy, truck } from './crew.ts';
import { HER, changeTrucks, her, lane, toward } from './guest.ts';
import { areas, OUT, roads, WAGONS, WALL, wagon } from './places.ts';
import { pack, spotOn } from './riders.ts';
import { nearest, steer, track } from './wheel.ts';
import { past, stands, wall } from './wall.ts';

/**
 * The wagons, on foot. The one gate the truck does not get through, and the only time somebody else drives it. See NOTES.md, "The wagons".
 *
 * Three acts: `wagons`, in which you open the wall from inside, `bed`, in which she drives through it and you get on while it rolls,
 * and `ride`, a minute of her at the wheel and you on the bed. Where she is stays the business of guest.ts: this file only ever
 * writes its counters, `her` and `her/car`. At the wheel sits an id nobody has. The engine drives such a car along `route`.
 */
type C = MissionContext;
const cue = (c: C, signal: string) => c.act({ signal });
const tell = (c: C, signal: string) => { if (mark(c, signal)) cue(c, signal); };

// ---- The place, in metres right of the middle of the street and past the wall
export const spot = (right: number, on: number, high = 0): Vec3 => {
  const [x, y, z] = areas.wall.center;
  return [x - OUT[1] * right + OUT[0] * on, y + high, z + OUT[0] * right + OUT[1] * on];
};
export const right = (p: readonly number[]) => (areas.wall.center[0] - p[0]) * OUT[1] + (p[2] - areas.wall.center[2]) * OUT[0];
/** Looking out of town, and back at the street. */
export const AWAY = Math.atan2(-OUT[0], -OUT[1]), BACK = Math.atan2(OUT[0], OUT[1]);
/** Behind the single wagon in front of the wall. Nobody up there can see it. */
export const COVER = spot(11, -32, -0.4);
/** Where both chains are locked, on the inside, and whose wagon that is. */
export const PIN = spot(2.4, 1.95, 0.6), GATE = 2;
/** The two that pulled it there. They have not been taken out of the yoke. */
export const YOKE = spot(-4.6, 7);
/** The way they run: past the men on the beam, up the street, and out to the first grass. */
export const BOLT = [YOKE, spot(-4.9, 14), spot(-4.4, 24), spot(-4, 40), spot(-3, 56), spot(1, 72), spot(1.5, 84)];
export const BEAM = spot(-8.6, 17.5, 0.2), FIRE = spot(-8.2, 26, 0.2), LINES = spot(11.5, 27, -0.2), TENTS = [spot(12.4, 12.5, -0.4), spot(12.8, 19, -0.3)];
export const seatOn = (k: number): Vec3 => { const [x, y, z] = BEAM; return [x + OUT[0] * (k - 1) * 0.9, y, z + OUT[1] * (k - 1) * 0.9]; };
export const campAreas: Record<string, Area> = { camp: { center: spot(0, 20), radius: 21 } };
/** On both lawns a ditch, and behind it stakes, pointed at the street. Between the last wagon on the right and the first stake one person walks through, and
 * their own man goes his round there. With the row closed the mark led to a dead end, and the only way in on foot was at the other end of the wall. Nothing
 * with wheels fits. */
export const SLIP = spot(13.5, 0.6);
export const STAKES: [Vec3, Vec3][] = [[spot(14.6, 1.5, -0.9), spot(16.2, 2.2, -0.9)], [spot(16.2, 2.2, -0.9), spot(20.2, 4.4, -0.9)], [spot(-12.2, 0.2, 0.9), spot(-14.4, 0.2, 1)]];
const stake = ([a, b]: [Vec3, Vec3]): Panel => ({
  kind: 'partition', surface: 'wood', build: 'woodPost', storey: 1, center: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.55, (a[2] + b[2]) / 2], half: [Math.hypot(b[0] - a[0], b[2] - a[2]) / 2, 0.6, 0.18],
  yaw: Math.atan2(-(b[2] - a[2]), b[0] - a[0]), pitch: 0, health: 1e7, mass: 90, need: 0, supports: [], outline: null, opening: null,
});
/** Open towards the street. Cloth: one can hide behind it, and shoot through it. */
export const TENT_YAW = Math.atan2(OUT[1], -OUT[0]) + Math.PI;
const LEAN = Math.atan2(1.7, 2.3);
const tent = ([x, y, z]: Vec3): Panel[] => [-1, 1].map((side) => ({
  kind: 'rail', surface: 'cloth', build: 'woodPost', storey: 0, center: [x + side * 0.87 * Math.cos(TENT_YAW), y + 1.13, z - side * 0.87 * Math.sin(TENT_YAW)], half: [2.1, 1.38, 0.05],
  yaw: TENT_YAW + Math.PI / 2, pitch: -side * LEAN, health: 14, mass: 60, need: 0, supports: [], outline: null, opening: null,
}));
export const campStructures: CompiledBuilding[] = [
  { id: WALL + 90, name: 'Stakes', hero: false, enterable: false, min: [-1140, 17, -10], max: [-1095, 25, 35], panels: STAKES.map(stake) },
  { id: WALL + 91, name: 'Tents', hero: false, enterable: false, min: [-1150, 17, -30], max: [-1115, 25, 10], panels: TENTS.flatMap(tent) },
];
export const campProps: Prop[] = [
  { id: 'pin', at: PIN, via: 'use', radius: 1.6, work: 4, says: 'Pull the chain pin', actions: [] },
  { id: 'oxen', at: [YOKE[0], YOKE[1] + 1, YOKE[2]], via: 'use', radius: 2.7, says: 'Slap the ox', actions: [] },
  /** The mare from the river road, or where she is. Nobody uses her here. */
  { id: 'camp/mare', at: LINES, via: 'shot', radius: 0, repeat: true, actions: [] },
];
/** Two on top of the wagons, who see the whole street, and two who walk round. */
export const campPeople: Group[] = [
  ...[-4.8, 4.8].map((side): Group => ({ id: 'wall/top', kind: 'guard', at: spot(side, 0, 1.75), perch: true, count: 1, units: ['crossbowman'], yaw: AWAY + Math.PI })),
  { id: 'camp/round', kind: 'patrol', pastime: true, count: [1, 2, 2, 3], units: ['levy', 'spearman'], route: [spot(13.5, -5), spot(13.4, 3), spot(9.5, 7), spot(10, 22), spot(1, 34), spot(-11, 31)] },
];
export const campSetup: Action[] = [{ setProp: 'pin', active: false }, { setProp: 'oxen', active: false }];

const says = {
  mind: { speaker: 'ybarra', line: 'Go on. I’ll mind the truck.' },
  front: { speaker: 'dhruv', line: 'Through the yards. Get behind the wagons.' },
  stands: { speaker: 'raghav', line: 'Through the stadium. Pull the chain pin.' },
  chain: { speaker: 'raghav', line: 'Chain’s off! Get clear!' },
  cows: { speaker: 'dhruv', line: 'Did the cows just open it?' },
  who: { speaker: 'mohit', line: 'Who’s driving my truck?' },
  worse: { speaker: 'ybarra', line: 'It’s me. Get clear of the wheels.' },
  bitten: { speaker: 'ybarra', line: 'I bit one of them.' },
  on: { speaker: 'ybarra', line: 'Jump on, dear. The brakes are soft.' },
  turn: { speaker: 'raghav', line: 'That was our turn!' },
  home: { speaker: 'ybarra', line: 'I know where I live.' },
  hold: { speaker: 'ybarra', line: 'Hold on, dears.' },
  yours: { speaker: 'ybarra', line: 'Your turn. It pulls to the left.' },
} as const;
const say = (c: C, id: keyof typeof says) => { if (mark(c, 'says/' + id)) c.act(says[id]); };

// ---- She
const carOf = (c: C): Car | undefined => host(c).s.vehicles[c.counters['her/car']];
const seated = (c: C) => c.counters.her === HER.car && !!carOf(c);
/** Past the wall in a car one of you drives: some other street went round it. */
const round = (c: C) => { const car = carOf(c); return seated(c) && past(car!.position) > 14 && c.players.some((p) => p.id === car!.occupants[0]); };
/** She gets into this car, wherever she has been. */
function takeSeat(c: C, car: Car) {
  const { s } = host(c), k = s.people.findIndex((p) => p.id === 'ybarra'), i = s.army.view.id.indexOf(c.counters['her/by'] ?? -1);
  if (k >= 0) s.people.splice(k, 1);
  if (c.counters.her === HER.taken && i >= 0) loose(host(c), i);
  delete c.counters['her/by'];
  c.counters.her = HER.car;
  c.counters['her/car'] = car.id;
}
/** Whoever sneaks through a garden is outside, for the engine, and it would send riders after them. Not while this is called. */
function still(c: C, all = true) {
  const { acts } = host(c).s;
  acts.nextHunt = Math.max(acts.nextHunt, c.tick + 300);
  if (all) acts.calmUntil = Math.max(acts.calmUntil, c.tick + 30);
}
/** She stays where she is, and nobody reaches for her, as long as this is called. */
function minds(c: C) {
  c.counters['her/left'] = c.tick;
  if (seated(c)) c.counters['her/safe'] = c.tick + 60;
}

// ---- 1 The camp
const loud = (c: C) => c.counters['camp/alarm'] !== undefined;
const GROUPS = ['wall', 'wall/top', 'camp', 'camp/watch', 'camp/round'];
const spawn = (group: string, unit: Spawn['unit'], at: Vec3, yaw: number, pose: Spawn['pose']): Action => ({ spawn: { unit, at, yaw, group, pose, fixed: true, wakes: 'seen' } });
const facing = (from: Vec3, to: Vec3) => Math.atan2(from[0] - to[0], from[2] - to[2]);
const ago = (c: C, signal: string) => { const t = host(c).s.told.find((x) => x.id === signal); return t ? (c.tick - t.at) / 30 : Infinity; };
/** Did they see you drive, down by the river, and was it worth getting the shields up? */
const fans = (c: C) => ago(c, 'life/jury/2') < Infinity || ago(c, 'life/jury/3') < Infinity;

export function camp(c: C) {
  if (mark(c, 'camp')) {
    wall(c);
    // She says that only once a day, and today she says it at the wheel.
    mark(c, 'said/drives');
    const n = c.players.length;
    // Round the fire, with their backs to nobody in particular.
    // The second of them sat in the brick wall behind the fire, up to his chest, for as long as anybody stayed. Whoever has no room sits a little further round, or nearer.
    const { world } = host(c), free = (at: Vec3) => { const y = world.groundHeight(at[0], at[2], at[1] + 1); return Math.abs(y - at[1]) < 0.7 && !world.blocked(at[0], y + 0.1, at[2], 0.34, 1.6); };
    for (let k = 0; k < 2 + n; k++) {
      const seat = (turn: number, r: number): Vec3 => { const a = 0.7 + k * 1.15 + turn; return [FIRE[0] + Math.cos(a) * r, FIRE[1], FIRE[2] + Math.sin(a) * r]; },
        at = [0, 0.25, -0.25, 0.45, -0.45].flatMap((turn) => [seat(turn, 1.9), seat(turn, 1.6)]).find(free) ?? seat(0, 1.4);
      c.act(spawn('camp', k % 3 === 2 ? 'manAtArms' : 'levy', at, facing(at, FIRE), k % 2 ? 'eat' : 'sit'));
    }
    c.act(spawn('camp/watch', 'spearman', spot(12.6, 4.6, -0.5), facing(spot(12.6, 4.6), spot(9, -20)), 'guard'));
    c.act(spawn('camp/watch', 'crossbowman', spot(-13, 32, 0.4), facing(spot(-13, 32), spot(-30, 34)), 'guard'));
    if (n > 2) c.act(spawn('camp/watch', 'manAtArms', spot(9.6, 24), facing(spot(9.6, 24), LINES), 'guard'));
    for (let k = 0; k < 3; k++) c.act(one('camp/jury', 'levy', seatOn(k), facing(BEAM, spot(0, 17.5))));
    c.act(one('camp/smith', 'engineer', spot(-6.6, 7.6, 0.2), facing(spot(-6.6, 7.6), YOKE)));
    on(c, 'pin', true); on(c, 'oxen', true);
  }
  if (c.elapsed < 0.1) arrive(c);
  stragglers(c);
  astray(c);
  minds(c);
  still(c, !loud(c));
  volley(c);
  alarm(c);
  gossip(c);
  opens(c);
  // Whoever leaves her on the street: she does not walk into a camp. She walks back to the truck.
  const car = carOf(c) ?? truck(c), p = c.person('ybarra');
  if (c.counters.her === HER.road && p && car && car.health > 0 && flat(p.position, car.position) < 60 && !driven(c).length) {
    if (flat(p.position, car.position) < 3.4) takeSeat(c, car);
    else if (c.tick % 60 === 0) c.act({ person: 'ybarra', to: [...car.position] });
  }
  if (seated(c) && c.elapsed > 1 && parked(c)) {
    say(c, 'mind');
    // She minds the truck, so there it stays: whoever drove on in circles behind the wagon never got to the pin. It goes again when the wall is open.
    if (since(c, 'says/mind') >= 0 && !carOf(c)!.throttleLocked && since(c, 'camp/open') < 0) c.act({ throttle: carOf(c)!.tag!, enabled: false });
  }
  // Whoever has just got out is not asked to get in again at the same door. A while later he may: there is a way round as well.
  if (since(c, 'says/mind') >= 0 && since(c, 'says/mind') < 25 && parked(c) && !ours(c, carOf(c)!)) c.counters['shut/' + carOf(c)!.id] = c.tick + 2;
}
/** She stands behind the wagon with it. From here on it is a way on foot, and nobody guesses that who is still sitting in it. */
const parked = (c: C) => { const car = carOf(c); return !!car && flat(car.position, COVER) < 14 && Math.abs(car.speed) < 1.5; };
/**
 * Whoever stops the truck in the open finds out why there is a wagon to stand behind, and whoever runs up the middle of the street
 * finds out why the others go through the gardens. First they shout, then they shoot, and between two volleys there are three seconds.
 */
function volley(c: C) {
  const g = host(c), street = (p: Vec3, near: number) => past(p) > -25 && past(p) < near && Math.abs(right(p)) < 9;
  // Whoever plays alone has his air after a fall, and here too. See alone.ts.
  const aim = up(c).filter((p) => (c.players.length > 1 || air(c) <= 0) && street(p.position, p.vehicle === null ? -3.5 : -2) && !g.world.covered(...spot(0, 0, 3.2), p.position[0], p.position[1] + 1.2, p.position[2]));
  if (!aim.length) return void delete c.counters['camp/volley'];
  const bows = shooters(c);
  if (!bows.length) return;
  const at = (c.counters['camp/volley'] ??= c.tick + 26);
  // Each of them sees who aims at him, and nobody is shot at who has not been warned.
  if (c.tick === at - 25) { cue(c, 'wall/aims'); bows.forEach((i, k) => { const p = aim[k % aim.length]; c.counters['camp/warned/' + p.id] = c.tick; callShot(g, i, p, 25); }); }
  if (c.tick < at) return;
  const told = aim.filter((p) => c.counters['camp/warned/' + p.id] === at - 25);
  // Once everybody is up they have other things to do as well.
  c.counters['camp/volley'] = c.tick + Math.round((loud(c) ? 150 : 90) * Math.max(1, ...aim.map((p) => easeGap(g, p))));
  if (!told.length) return;
  cue(c, 'wall/volley');
  bows.forEach((i, k) => {
    // Over the boards, high, and down again.
    const p = told[k % told.length], v = g.s.army.view, from: Vec3 = [v.x[i], v.y[i] + (v.y[i] > 21 ? 1.5 : 2.4), v.z[i]], t = 0.62 + 0.08 * k, lead = k === 0 ? 0.9 : 0.5, to = [p.position[0] + p.velocity[0] * t * lead + (k - 1) * 0.5, p.position[1] + 1, p.position[2] + p.velocity[2] * t * lead];
    launch(g, 'bolt', from, [(to[0] - from[0]) / t, (to[1] - from[1]) / t + 4.9 * t, (to[2] - from[2]) / t], true, 14, 9.81, undefined, 0, 210, v.id[i]);
  });
}
const members = (c: C, group: string) => { const a = host(c).s.army, k = a.groups.indexOf(group), out: number[] = []; if (k > 0) for (let i = 0; i < a.view.count; i++) if (a.group[i] === k && a.hp[i] > 0) out.push(i); return out; };
const shooters = (c: C) => [...members(c, 'wall/top'), ...members(c, 'wall')].slice(0, 2 + Math.min(2, c.players.length));
function alarm(c: C) {
  const { counters } = c, a = host(c).s.army;
  if (!loud(c)) {
    // One of them is on his feet, or everybody has heard a gun.
    const woken = GROUPS.some((id) => members(c, id).some((i) => !a.view.pose[i])), shot = bang(c, spot(0, 14), 42) && c.players.some((p) => p.health > 0 && past(p.position) > -8);
    counters['camp/woken'] = woken || shot ? counters['camp/woken'] ?? c.tick : -1;
    if (counters['camp/woken'] < 0) delete counters['camp/woken'];
    // Until somebody has shouted there is time to stop him.
    else if (shot || c.tick - counters['camp/woken'] > 45) { mark(c, 'camp/alarm'); cue(c, 'camp/alarm'); }
    return;
  }
  if (since(c, 'camp/alarm') > 1 && mark(c, 'camp/up')) { for (const group of GROUPS) c.act({ group, pose: 'join' }); c.act({ director: true }); }
  // Three or four of you have the camp in half a minute. The ones in the field have heard it as well.
  if (c.players.length > 2 && counters['camp/open'] === undefined) {
    if (since(c, 'camp/alarm') > 5 && mark(c, 'camp/field')) c.act({ send: ['manAtArms', 'levy', 'spearman', 'levy', 'manAtArms', 'crossbowman'], from: 'field', group: 'camp', contingent: 'orsola', horn: true });
    if (since(c, 'camp/alarm') > 24 && mark(c, 'camp/field2')) c.act({ send: ['dog', 'dog', 'spearman', 'manAtArms', 'levy', 'levy'], from: 'field', group: 'camp', contingent: 'orsola' });
  }
}
/** Off the beam and away, each to a place of his own and round the tents. Once nobody can see them they are gone. */
function scatter(c: C) {
  const g = host(c), v = g.s.army.view;
  for (const i of cast(c, 'camp/jury')) {
    if (g.s.army.stun[i] || g.s.army.vy[i]) continue;
    const id = v.id[i], k = id % 3, there = seek(c, 'camp/jury/way/' + id, i, spot(-20 - k * 2, 36 + k * 1.7), 3.2 - k * 0.3);
    if (there) doing(c, i, 'duck', BEAM);
    if (c.tick % 15 === 0 && since(c, 'camp/jury/off') > 3 && hidden(g, v.x[i], v.y[i], v.z[i])) g.runtime.retire(id);
  }
}
/** Three men on a beam and a farrier. You have met. None of them fights, and what they think of you is your own doing. */
function gossip(c: C) {
  const { counters } = c, sour = ago(c, 'life/jury/spoiled') < Infinity, off = counters['camp/jury/off'] !== undefined, you = seen(c, BEAM, 13), men = cast(c, 'camp/jury');
  // Not even when they are hurt: the engine would hand them a spear.
  for (const id of ['camp/jury', 'camp/smith']) for (const i of members(c, id)) { const g = host(c); if (!g.s.army.view.pose[i]) g.s.army.view.pose[i] = 8; own(g, i); }
  if (!off && (loud(c) && bang(c, BEAM, 9) || members(c, 'camp/jury').some((i) => host(c).s.army.hp[i] < host(c).s.army.max[i]))) mark(c, 'camp/jury/off');
  if (off) scatter(c);
  else {
    if (you && !loud(c) && mark(c, 'camp/met')) cue(c, sour ? 'camp/jury/shouts' : fans(c) ? 'camp/jury/points' : 'camp/jury/looks');
    // Whoever shot at them by the river is remembered. A second and a half, and then everybody knows.
    if (sour && !loud(c) && since(c, 'camp/met') > 1.5) { mark(c, 'camp/alarm'); cue(c, 'camp/alarm'); }
    const met = since(c, 'camp/met'), shown = ago(c, 'camp/jury/3'), points = met >= 0 && met < 7 && fans(c);
    men.forEach((i, k) => {
      if (host(c).s.army.stun[i]) return;
      if (!towards(c, i, seatOn(k))) return;
      doing(c, i, shown < 5 ? 'cheer' : sour && met >= 0 ? 'shout' : points && k === 1 ? 'point' : 'sit', points && k === 1 ? YOKE : you && met < 9 ? you.position : spot(0, 17.5));
    });
  }
  // He shoes everything that carries a rider, and now everything that pulls.
  const [i] = cast(c, 'camp/smith'), t = since(c, 'camp/oxen');
  if (i === undefined) return;
  if (t >= 0) { if (towards(c, i, t < 9 ? spot(-9, 20, 0.3) : spot(-10, 23, 0.3), 3.1)) doing(c, i, t < 20 ? 'shout' : 'stand', spot(-18, 44)); }
  else if (loud(c)) doing(c, i, 'duck', YOKE);
  else if (towards(c, i, (c.tick / 30) % 26 < 13 ? spot(-6.6, 7.6, 0.2) : spot(-3, 8.6, 0.1))) doing(c, i, (c.tick / 30) % 13 < 9 ? 'work' : 'stand', YOKE);
}
/** They stand through a siege. What they do not stand is a gun beside their ears, or something that goes off. */
const scare = (c: C) => host(c).events.some((e) => (e.type === 'shot' && flat(e.origin, YOKE) < 5) || (e.type === 'explosion' && flat(e.position, YOKE) < 11));
/** The board of the wagon in the middle, as the world knows it. */
const board = (c: C) => { const { world } = host(c), base = world.panelBase(WALL); return base === undefined ? -1 : base + GATE; };
/** The chain is off, and she goes through what is only a wagon now. Or two oxen take it away, chain and all. */
function opens(c: C) {
  const g = host(c), j = board(c);
  if (c.counters['camp/open'] !== undefined) return;
  const slapped = pressed(c, 'oxen'), scared = c.counters['camp/oxen'] === undefined && (slapped || scare(c)) && c.players.some((p) => p.health > 0 && past(p.position) > 0);
  if (scared && mark(c, 'camp/oxen')) {
    cue(c, 'oxen/bolt');
    on(c, 'pin', false); on(c, 'oxen', false);
    // It is gone, and it is not firewood: wall.ts has nothing to say about it.
    for (const key of ['wagon/' + GATE, 'said/through']) mark(c, key);
    c.counters['wall/left'] = 4;
  }
  if (since(c, 'camp/oxen') > 0.8 && mark(c, 'camp/pulled')) c.act({ collapse: WALL, panels: [GATE] });
  if (since(c, 'camp/oxen') > 2.6) { mark(c, 'camp/open'); say(c, 'cows'); return; }
  if (!c.used('pin') || c.counters['camp/oxen'] !== undefined) return;
  mark(c, 'camp/open');
  on(c, 'oxen', false);
  if (j >= 0) g.world.hp[j] = 130;
  cue(c, 'wagons/loose');
  say(c, 'chain');
}
/** What is left of it for whoever comes later: a gap where the gate was. */
const leaveOpen = (c: C) => {
  if (c.counters['camp/open'] !== undefined) return;
  for (const key of ['camp', 'camp/oxen', 'camp/pulled', 'camp/open', 'wagon/' + GATE, 'said/through']) mark(c, key);
  c.act({ collapse: WALL, panels: [GATE] });
};
/**
 * As an act after the wall begins: if the gate is gone and nobody has been told, it is said now. Whoever drove round the wall, or begins later, saw the wagon stand in the gap and
 * walked through it. One that is only unchained still stands, and is drawn.
 */
export function gap(c: C) {
  if (c.elapsed > 0.1 || host(c).s.told.some(({ id }) => id === 'oxen/bolt' || id === `wagon/${GATE}/gone`) || stands(c, wagon(WAGONS[GATE]))) return;
  mark(c, 'wagon/' + GATE);
  cue(c, `wagon/${GATE}/gone`);
}

// ---- 2 and 3 At the wheel
/** Ids of nobody. She drives, and beside her sits the cooler: whoever is alone or with one friend stands on the bed. */
export const WHEEL = 6, COOLER = 7;
/** Faster than this nobody gets on, however far his arm is. */
const FAST = 5;
const real = (c: C, car: Car) => car.occupants.filter((id) => c.players.some((p) => p.id === id));
function seats(c: C, car: Car) {
  car.occupants = [WHEEL, ...(c.players.length < 3 ? [COOLER] : []), ...real(c, car)];
  // At that speed nobody opens a door. The engine only knows that there is no seat left.
  if (Math.abs(car.speed) > FAST) for (let id = COOLER + 1; car.occupants.length < handling[car.kind].seats; id++) car.occupants.push(id);
}
/**
 * Whoever begins here has skipped the way: they are where the act before began, and that is the other side of town. And after a bad
 * end in Holland Street everybody stands at the wall, and the truck does not.
 */
function arrive(c: C) {
  const { s } = host(c), close = c.players.some((p) => flat(p.position, COVER) < 150), car = truck(c) ?? carOf(c);
  if (!close) {
    const t = car && car.health > 0 ? car : hers(c);
    stop(c, t);
    if (c.counters.her !== HER.car) takeSeat(c, t);
    s.players.forEach((p, i) => {
      const at = spot(8.4 - (i >> 1) * 1.3, -31 - (i % 2) * 1.6);
      if (p.vehicle !== null) { const old = s.vehicles[p.vehicle]; old.occupants = old.occupants.filter((id) => id !== p.id); p.vehicle = null; p.stance = 'stand'; }
      p.position = ground(c, at);
      p.netTicks = 0;
    });
    return;
  }
}
/** If they abandoned the truck, have another bed waiting under cover before
 * the first player rounds the bend. Leave the original and its riders alone. */
export function spareBed(c: C) {
  if (c.counters['camp/spare'] !== undefined) return;
  const near = Math.min(...c.players.map(p => flat(p.position, COVER)));
  if (near > 270 || near < 175) return;
  if (driven(c).some(v => v.kind === 'pickup' && flat(v.position, COVER) < near + 65)) return;
  c.counters['camp/spare'] = hers(c).id;
}
/** Nobody has come any closer for ten seconds, and nobody has been seen: one of you knows a way. Once. */
function astray(c: C) {
  const { counters } = c, near = c.players.reduce((d, p) => (p.health > 0 ? Math.min(d, flat(p.position, PIN)) : d), Infinity);
  if (loud(c) || near < 22 || near < (counters['camp/near'] ?? Infinity) - 4) { counters['camp/near'] = near; counters['camp/astray'] = 0; return; }
  const t = (counters['camp/astray'] = (counters['camp/astray'] ?? 0) + 1);
  if (t === 300 && mark(c, 'said/stands')) c.act(says.stands);
}
/** On foot, a long way off, and no car in sight: after eight seconds somebody has picked them up. Whoever has a car drives. */
function stragglers(c: C) {
  const { s } = host(c);
  s.players.forEach((p, i) => {
    const key = 'camp/lost/' + p.id, lost = p.health > 0 && p.vehicle === null && flat(p.position, COVER) > 220 && !s.vehicles.some((v) => v.health > 0 && flat(v.position, p.position) < 45);
    c.counters[key] = lost ? (c.counters[key] ?? 0) + 1 : 0;
    if (c.counters[key] < 240) return;
    delete c.counters[key];
    p.position = ground(c, spot(8.4 - (i >> 1) * 1.3, -31 - (i % 2) * 1.6));
    p.velocity = [0, 0, 0];
    p.motion = newMotion();
    p.netTicks = 0;
    delete p.deck; delete p.hooked;
    brought(c, p, PIN);
  });
}
/** Behind the wagon, with its nose to the street. */
function stop(c: C, car: Car, at = COVER, yaw = AWAY) {
  car.position = ground(c, at);
  car.yaw = yaw;
  car.rotation = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];
  car.speed = 0;
  car.velocity = [0, 0, 0];
}
/** The truck, or whatever is as good. Something with a bed stands behind that wagon in any case. */
function hers(c: C): Car {
  const { s } = host(c), good = (v: Car | undefined) => !!v && v.kind === 'pickup' && v.health > 0 && v.held === undefined && past(v.position) < 0 && flat(v.position, COVER) < 130;
  let car = [seated(c) ? carOf(c) : undefined, truck(c), ...s.vehicles].find(good);
  if (!car) {
    c.act({ vehicle: 'pickup', at: ground(c, COVER), yaw: AWAY });
    car = s.vehicles[s.vehicles.length - 1];
  }
  return car;
}
const ground = (c: C, [x, y, z]: Vec3): Vec3 => [x, host(c).world.groundHeight(x, z, y + 1.5), z];
/** A hand under your arm. For somebody at the tailgate, and for somebody who would be left behind. */
function climb(c: C, car: Car, p: PlayerState) {
  if (!canBoard(p) || p.vehicle === car.id) return;
  if (p.vehicle !== null) { const old = host(c).s.vehicles[p.vehicle], n = old.occupants.indexOf(p.id); if (n >= 0) old.occupants.splice(n, 1); }
  car.occupants.push(p.id);
  p.vehicle = car.id;
  p.stance = 'driving';
  p.position = [...car.position];
  p.motion = newMotion();
  p.netTicks = 0;
  // Also when he was just running along to a door of it: this hand is quicker.
  delete p.deck; delete p.stunt; delete p.hooked; delete p.boards;
  p.swimming = false;
  seats(c, car);
  cue(c, 'hers/up');
}
// Rescue and respawn belong to the players. Only then can a lift fetch them.
const canBoard = (p: PlayerState) => p.health > 0 && p.stance !== 'downed' && p.stance !== 'dead';
const off = (c: C, car: Car) => c.players.filter((p) => canBoard(p) && p.vehicle !== car.id);
/** Hold Use at her tailgate, or wait for her hand. */
function reach(c: C, car: Car, patience: number) {
  const { s } = host(c);
  for (const p of c.players) if (p.vehicle === car.id || !canBoard(p)) for (const key of ['hers/hand/', 'hers/stands/']) delete c.counters[key + p.id];
  if (Math.abs(car.speed) > FAST) return;
  for (const p of off(c, car)) {
    const k = 'hers/hand/' + p.id, n = s.players.findIndex((q) => q.id === p.id), holds = p.health > 0 && p.vehicle === null && !!((s.kit[n]?.frame.buttons ?? 0) & Button.use) && Math.abs(p.position[1] - car.position[1]) < 1.8 && withinVehicle(car, p.position[0], p.position[2], 2.1);
    c.counters[k] = holds ? (c.counters[k] ?? 0) + 1 : 0;
    // Or simply stand there. She has raised children.
    const stands = 'hers/stands/' + p.id, by = p.health > 0 && p.vehicle === null && Math.abs(p.position[1] - car.position[1]) < 1.8 && withinVehicle(car, p.position[0], p.position[2], 1.7);
    c.counters[stands] = by ? (c.counters[stands] ?? 0) + 1 : 0;
    if (c.counters[k] > 5 || c.counters[stands] > patience * 30) { climb(c, car, p); c.counters[k] = -30; }
  }
}
/** Nobody waits for ever. With one of you on the bed the others are fetched; with nobody on it she waits. Whoever begins with this act has not come here on foot, and is on the bed at once. */
function fetch(c: C, car: Car, patience: number) {
  const missing = off(c, car), any = c.players.some((p) => p.vehicle === car.id && canBoard(p));
  c.counters['hers/miss'] = missing.length ? (c.counters['hers/miss'] ?? 0) + 1 : 0;
  const far = missing.every((p) => flat(p.position, car.position) > 70);
  if (missing.length && ((any && c.counters['hers/miss'] > patience * 30) || (!any && far && (c.counters['hers/miss'] > 240 || (c.id === 'ride' && c.elapsed < 1))))) {
    // Whoever stands at the tailgate climbs on. Whoever is fetched from further off gets a black picture for it.
    for (const p of missing) { const near = flat(p.position, car.position) < 4; climb(c, car, p); if (!near) host(c).events.push({ type: 'brought', player: p.id, yaw: p.yaw }); }
    c.counters['hers/miss'] = 0;
  }
  return missing;
}
export const ROUND = roads.round;
/** Leave the old passengers to the normal wreck exits. Continue along the
 * same road, clear of the whole wreck, even when it is still under cover. */
function replacement(c: C, wreck: Car) {
  const g = host(c), road = track(ROUND), start = nearest(road, wreck.position[0], wreck.position[2]);
  wreck.occupants = real(c, wreck);
  hands.delete(wreck);
  delete wreck.route; delete wreck.cruise; delete wreck.waypoint;
  for (const step of [4, -4, 6, -6, 8, -8, 12, -12]) {
    const place = spotOn(c, road, start + step, 0, wreck.position[1]);
    if (!place || !roomy(c, place) || g.s.vehicles.some(v => flat(v.position, place.at) < 6) || c.near(place.at, 3.5)) continue;
    c.act({ vehicle: 'pickup', ...place });
    c.counters['hers/at'] = start + step;
    delete c.counters['hers/back'];
    delete c.counters['hers/tries'];
    return g.s.vehicles.at(-1);
  }
}
/** Everything both acts need of her in every tick. */
function drives(c: C, patience: number) {
  const { counters } = c, g = host(c);
  leaveOpen(c);
  let car = counters['hers/car'] === undefined ? undefined : g.s.vehicles[counters['hers/car']];
  if (!car || !(car.health > 0)) {
    car = car ? replacement(c, car) : hers(c);
    if (!car) return;
    counters['hers/car'] = car.id;
    const was = counters.her;
    takeSeat(c, car);
    if (mark(c, 'hers/wheel')) { cue(c, 'hers/wheel'); counters['hers/was'] = was === HER.taken ? 1 : 0; }
    if (counters['hers/at'] === undefined && past(car.position) < 0 && (flat(car.position, COVER) > 60 || Math.abs(right(car.position)) > 40)) stop(c, car);
  }
  if (counters.her !== HER.car || counters['her/car'] !== car.id) takeSeat(c, car);
  minds(c);
  still(c);
  delete car.throttleLocked;
  // It smokes, it does not end.
  car.health = Math.max(car.health, handling[car.kind].hp * 0.4);
  reach(c, car, patience);
  seats(c, car);
  return car;
}
const here = (c: C, car: Car) => c.counters['hers/at'] ?? nearest(track(ROUND), car.position[0], car.position[2]);
/** Ticks for which she goes back when something holds her up, first and second time, and how fast, in metres per second. */
const BACKS = [70, 95], BACKWARDS = 3.5;
/** She backs away with the wheel turned, the second time to the other side: straight back and straight on again only ended in the same wood. */
function backs(c: C, car: Car) {
  const { counters } = c, t = track(ROUND), n = Math.min(t.x.length - 1, here(c, car) + 5), off = Math.atan2(car.position[0] - t.x[n], car.position[2] - t.z[n]) - car.yaw, side = Math.sin(off) < 0 ? -1 : 1;
  hands.set(car, { frame: { seq: 0, moveX: (counters['hers/tries'] ?? 1) > 1 ? -side : side, moveY: car.speed > -BACKWARDS ? -1 : 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 } });
}
/** Whatever holds her up, she backs out of it. Twice, and if that does not help everybody on the car has a black picture, and it is on the street. */
function go(c: C, car: Car, cruise: number, nerve = 0.8) {
  const { counters } = c;
  if (c.tick < (counters['hers/back'] ?? 0)) { backs(c, car); return here(c, car); }
  hands.delete(car);
  const at = (counters['hers/at'] = steer(car, ROUND, here(c, car), cruise, 0, nerve));
  if (car.cruise! > 0 && car.speed < car.cruise! - 1) car.speed += 0.09;
  // At the gate a bumper against a sedan can leave the speed reading
  // 0.8 m/s for minutes while the truck rocks by just a centimetre.
  // Count forward attempts since it last moved half a metre, not wheel speed.
  const [x, , z] = car.position;
  if (cruise <= 1 || counters['hers/x'] === undefined || Math.hypot(x - counters['hers/x'], z - counters['hers/z']) >= 0.5) {
    counters['hers/x'] = x;
    counters['hers/z'] = z;
    counters['hers/stuck'] = 0;
  } else counters['hers/stuck'] = (counters['hers/stuck'] ?? 0) + 1;
  if (counters['hers/stuck'] > 75 && (counters['hers/tries'] ?? 0) < BACKS.length) {
    const n = counters['hers/tries'] ?? 0;
    [counters['hers/tries'], counters['hers/back'], counters['hers/stuck']] = [n + 1, c.tick + BACKS[n], 0];
    if (!n) [counters['hers/held/x'], counters['hers/held/z']] = [x, z];
  } else if (counters['hers/stuck'] > 75) {
    delete counters['hers/tries'];
    // Whoever rides along or stands near enough to see it has a black picture for that.
    for (const p of c.players) if (car.occupants.includes(p.id) || flat(p.position, car.position) < 80) host(c).events.push({ type: 'brought', player: p.id, yaw: car.occupants.includes(p.id) ? car.yaw : p.yaw });
    const t = track(ROUND), n = Math.min(t.x.length - 3, at + 2);
    car.position = ground(c, [t.x[n], car.position[1], t.z[n]]);
    car.yaw = Math.atan2(t.x[n] - t.x[n + 1], t.z[n] - t.z[n + 1]);
    counters['hers/stuck'] = 0;
  }
  // Free of it is whoever has got away from it, not whoever takes a run at it again.
  if (counters['hers/tries'] && Math.hypot(x - counters['hers/held/x'], z - counters['hers/held/z']) > 12) delete counters['hers/tries'];
  return at;
}
/** She has kept up with you before, down by the river. She pulls her rope out of the ground when the truck comes by, and does it again. */
const LEVEL = { from: 32, to: 98, off: 6.2 };
function mare(c: C, car: Car) {
  const { counters } = c, g = host(c), p = c.prop('camp/mare'), t = track(ROUND), at = here(c, car);
  if (!p || at < LEVEL.from || ago(c, 'life/mare/spoiled') < Infinity) return;
  if (mark(c, 'camp/mare')) { cue(c, 'camp/mare/runs'); counters['mare/at'] = nearest(t, LINES[0], LINES[2]); counters['mare/pace'] = 0; }
  const u = counters['mare/at'], room = (LEVEL.to - u) * 2, wish = Math.min(15, Math.max(0, room * 0.7), Math.max(3, car.speed + (at - u) * 1.2 + 1));
  if (room < 0.3) { if (mark(c, 'camp/mare/there')) cue(c, 'camp/mare/stands'); return; }
  const pace = (counters['mare/pace'] += Math.max(-0.5, Math.min(0.4, wish - counters['mare/pace']))), next = (counters['mare/at'] = u + pace / 60), i = Math.floor(next), f = next - i;
  const dx = t.x[i + 1] - t.x[i], dz = t.z[i + 1] - t.z[i], d = Math.hypot(dx, dz), x = t.x[i] + dx * f - (dz / d) * LEVEL.off, z = t.z[i] + dz * f + (dx / d) * LEVEL.off, k = Math.min(0.3, pace / 40);
  const X = p.position[0] + (x - p.position[0]) * k, Z = p.position[2] + (z - p.position[2]) * k;
  c.act({ moveProp: 'camp/mare', at: [X, g.world.groundHeight(X, Z, p.position[1] + 1), Z] });
}
/** How fast it rolls while somebody has still to get on. Slower than you jog, and it stands when you are far. */
const ROLL = 2.4;
export function boarding(c: C) {
  if (round(c)) return;
  const k = c.counters;
  if (k.camp !== undefined && k['hers/wheel'] === undefined && (seated(c) || k.her === HER.road)) {
    const pickup = hers(c);
    // A different vehicle means a walk, even from the far end of the camp.
    if (k.her === HER.road || carOf(c)?.id !== pickup.id) {
      // Allow for both doors and a detour at a jog. The deadline depends
      // on the original distance, so moving the pickup cannot extend it.
      mark(c, 'hers/crossing');
      const wait = k['hers/wait'] ??= 6 + flat(her(c), pickup.position) / 2.4;
      if (!changeTrucks(c, pickup)) {
        const late = since(c, 'hers/crossing') - wait;
        if (late < 0 || (late < 4 && (!hidden(host(c), ...her(c)) || !hidden(host(c), ...pickup.position)))) {
          minds(c);
          still(c);
          return;
        }
        // No path even after a second chance in sight. Take the same
        // driver's seat as on a recovery, without moving the truck or crew.
        takeSeat(c, pickup);
      }
    }
    delete k['hers/crossing'];
  }
  const { counters } = c, car = drives(c, 3);
  if (!car) return;
  const t = since(c, 'hers/wheel'), u = past(car.position), missing = fetch(c, car, 14);
  if (t > 0.9) say(c, 'who');
  if (t > 2.4) say(c, counters['hers/was'] ? 'bitten' : 'worse');
  if (t < 1.2) return void go(c, car, 0);
  if (u < 4.5) {
    // The last twenty metres with her foot down: a wagon without a chain is firewood at twelve metres a second.
    const wood = counters['wagon/' + GATE] === undefined, near = u > -24 && Math.abs(right(car.position)) < 4;
    if (near && wood && car.speed < 14) car.speed += 0.25;
    go(c, car, near ? 15 : 10, 1);
    if (wood && u > -4.2) { mark(c, 'hers/rams'); c.act({ collapse: WALL, panels: [GATE] }); }
    return;
  }
  mark(c, 'hers/in');
  if (mark(c, 'camp/shown') && ago(c, 'camp/jury/off') === Infinity) cue(c, 'camp/jury/3');
  if (since(c, 'hers/in') > 5) say(c, 'on');
  const d = Math.min(...missing.map((p) => flat(p.position, car.position)));
  go(c, car, u > 44 || d > 22 ? 0 : d > 9 ? ROLL * 0.6 : ROLL);
}
export const boarded = (c: C) => { const car = carOf(c); return round(c) || (c.counters['hers/in'] !== undefined && !!car && !off(c, car).length && c.players.some((p) => p.health > 0)); };

/** Point of her road, and what happens there. */
const RIDERS = [54, 104, 160], MEET = 134, WRONG = 74, /** Points of two metres. From there on a man on a horse is a dot. At 54 m one saw them come out of nothing. */ FAR = 34;
export function riding(c: C) {
  if (round(c) || c.counters['hers/yours'] !== undefined) return;
  // A minute on an open bed is no place for somebody who is half dead.
  if (mark(c, 'hers/ride')) for (const p of c.players) if (p.health > 0) p.health = Math.max(65, p.health);
  const { counters } = c, car = drives(c, 0.7);
  if (!car) return;
  const t = track(ROUND), end = t.x.length - 7, at = here(c, car), missing = fetch(c, car, 4), alive = missing.length > 0, g = host(c);
  if (at > WRONG) say(c, 'turn');
  if (since(c, 'says/turn') > 1.7) say(c, 'home');
  mare(c, car);
  RIDERS.forEach((n, k) => { if (at >= n && counters['hers/pack/' + k] === undefined && pack(c, car, 1 + Math.min(2, c.players.length) + (k === 2 ? 1 : 0))) mark(c, 'hers/pack/' + k); });
  // Three more, from the front, out of the sun.
  if (at >= MEET && mark(c, 'hers/meet')) {
    cue(c, 'riders/meet');
    for (const side of [-5, 0.5, 5.5]) {
      const n = Math.min(end, at + FAR), dx = t.x[n + 1] - t.x[n], dz = t.z[n + 1] - t.z[n], d = Math.hypot(dx, dz), p = ground(c, [t.x[n] - (dz / d) * side, car.position[1], t.z[n] + (dx / d) * side]);
      if (!g.world.blocked(p[0], p[1] + 0.3, p[2], 0.5, 1.8)) c.act({ spawn: { unit: 'cavalry', at: p, group: 'camp/meet', yaw: facing(p, car.position) } });
    }
  }
  // You have had seven seconds for him. Now it is her turn, and she has a brake.
  const men = aboard(c, car).filter((i) => i !== undefined), long = men.some((i) => c.tick - counters[`on/${g.s.army.view.id[i]}/t`] > 7.5 * 30);
  if (long && since(c, 'hers/brake') < 0) { mark(c, 'hers/brake'); say(c, 'hold'); cue(c, 'hers/brakes'); }
  const b = since(c, 'hers/brake');
  if (b > 0.7 && b < 1.6 && car.speed > 0) car.speed = Math.max(0, car.speed - 0.85);
  if (b > 14) delete counters['hers/brake'];
  const braking = b >= 0 && b < 1.8;
  if (at >= end - 5 || counters['hers/stops'] !== undefined) {
    mark(c, 'hers/stops');
    go(c, car, 0);
    car.speed *= 0.93;
    if (Math.abs(car.speed) > 0.5 && since(c, 'hers/stops') < 4) return;
    hand(c, car);
    return;
  }
  go(c, car, braking ? 0 : alive ? (Math.min(...missing.map((p) => flat(p.position, car.position))) > 14 ? 0 : ROLL) : at < 60 ? 10 : at < 112 ? 11.5 : at < 128 ? 7 : 9.5, 0.9);
}
/** Whoever got on first drives. She is on the trunk again, with the cooler on her knees. */
function hand(c: C, car: Car) {
  car.occupants = real(c, car);
  hands.delete(car);
  delete car.route; delete car.waypoint; delete car.cruise;
  car.speed = 0;
  mark(c, 'hers/yours');
  cue(c, 'hers/yours');
  say(c, 'yours');
  c.counters['her/left'] = c.tick;
  c.counters['her/safe'] = c.tick + 20 * 30;
  c.counters['pack/next'] = c.tick + 10 * 30;
}
export const rode = (c: C) => round(c) || c.counters['hers/yours'] !== undefined;
/** For acts that begin without the ones before them: she is not left with her hands on the wheel. */
export function handed(c: C) {
  // Whoever begins with the last stretch begins where it begins, and has her.
  const { s } = host(c), t = track(ROUND), n = t.x.length - 5, end: Vec3 = [t.x[n], 20, t.z[n]];
  if (c.players.every((p) => flat(p.position, end) > 700)) {
    const car = truck(c) ?? carOf(c) ?? s.vehicles.find((v) => v.health > 0);
    if (car) {
      stop(c, car, end, Math.atan2(t.x[n] - t.x[n + 2], t.z[n] - t.z[n + 2]));
      if (c.counters.her !== HER.car) takeSeat(c, car);
      for (const p of s.players) climb(c, car, p);
    }
  }
  for (const car of host(c).s.vehicles) if (car.occupants.includes(WHEEL)) hand(c, car);
}

// ---- What index.ts takes from here
export const atCamp = (c: C) => flat(her(c), COVER) < 75;
export const opened = (c: C) => (since(c, 'camp/open') > 0.4 && atCamp(c)) || round(c);
/** Beside the gardens, where the ditch ends. */
const YARD = spot(14, -1);
/** With the truck: behind the wagon that stands across the street. On foot: the pin, from whichever side. */
export function inside(c: C): Vec3 {
  if (c.counters.lid !== undefined && !atCamp(c)) return her(c);
  const foot = (c.counters['says/mind'] !== undefined && !!carOf(c) && flat(carOf(c)!.position, COVER) < 40) || up(c).some((p) => p.vehicle === null && flat(p.position, PIN) < 130), lost = !seated(c);
  // Whoever has her and is still about is worth a chase. Whoever has her at the other end of town will be sorry: `bitten`.
  if (lost && flat(her(c), PIN) < 160 && c.counters.her === HER.taken && !foot) return toward(c, 'before');
  // On foot first past the end of the ditch, and only then to the pin. Up the middle of the street they shoot.
  // Once somebody is there it stays the pin till he is well back in the street, or the mark jumps to and fro at the end of the ditch.
  // The line lies three metres before YARD: whoever stops a step short of the mark has got there as well.
  const there = (line: number) => up(c).some((p) => p.vehicle === null && past(p.position) > line && flat(p.position, PIN) < 40);
  c.counters['camp/yard'] = there(c.counters['camp/yard'] ? -14 : -4) ? 1 : 0;
  if (foot && !lost && !c.counters['camp/yard']) return YARD;
  return foot || lost ? PIN : lane(c, COVER);
}
export const behind = (c: C): Vec3 => { const car = carOf(c); return seated(c) && car ? [...car.position] : her(c); };
/** The way she is going, thirty metres ahead of her. */
export function onward(c: C): Vec3 {
  const car = carOf(c), t = track(ROUND);
  if (!seated(c) || !car) return her(c);
  if (off(c, car).length) return [...car.position];
  const n = Math.min(t.x.length - 1, here(c, car) + 15);
  return [t.x[n], car.position[1], t.z[n]];
}
// `wall.ts` says the first of the two when they arrive. Each of them once: said again it is no hint any more.
export const hints = (c: C): Action[] => (mark(c, 'said/yards') ? [says.front] : mark(c, 'said/stands') ? [says.stands] : []);
