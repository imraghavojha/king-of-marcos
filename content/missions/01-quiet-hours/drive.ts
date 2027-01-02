import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { launch } from '../../../src/sim/combat.ts';
import { enter } from '../../../src/sim/vehicles.ts';
import { type Car } from '../../../src/sim/state.ts';
import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { ahead, along, FAMILY, lane, leg, on, progress, START, truckAt } from './places.ts';
import { lead } from '../../../src/sim/mover.ts';
import { watched } from '../../../src/sim/entrance.ts';
import { leaves } from './riders.ts';
import { lines } from './lines.ts';
import { hard } from './ease.ts';

// The drive. Model: the first drive in The Last of Us. Every hundred metres something is going on, and it has a cause.
// Most of it happens whether somebody looks or not. All distances are metres from the lot, see `out` in places.ts.
//
//  178 family     They load a car and wave. The riders are there before you are.
//  230 patrol     An abandoned police car. Its lights still turn.
//  330 column     Thirty men cross the road. Through them, or behind them.
//  430 house      The end of a block burns from the ground to the roof.
//  455 stone      A stone hits a car ahead, and the car lands across your lane.
//  575 block      A line of men who have been told to stop you. The verge is free.
//  690 runners    Neighbours run along the verge. Riders chase them.
//  800 riders     Four overtake along the verge, cross in front of you and jump the ditch. Arrows hit the bed.
//  880 camp       Straight through their breakfast.
//  985 bus        A burning bus angled into the right lane. Follow the taillights to the left.
// 1085 pumps      The 7-Eleven.
// 1170 host       They walk in your direction, all of them. That is when you know where it is.
// 1240 bank       Up the grass, and there they are.
type C = MissionContext;
export const S = { family: FAMILY, patrol: 232, column: 332, stone: 457, runners: 690, riders: 790, bus: 985, pumps: 1083, marching: 1165, bank: 1236 };

const far = (p: Vec3, q: Vec3) => Math.hypot(p[0] - q[0], p[2] - q[2]);
export const reached = (c: C) => c.counters['drive/s'] ?? START;
/** The car somebody sits in who is furthest along. */
const first = (c: C): Car | undefined =>
  host(c)
    .s.vehicles.filter((v) => v.occupants.length && v.health > 0)
    .sort((a, b) => along(b.position, reached(c)).s - along(a.position, reached(c)).s)[0];
/** Beside the driver's door. */
const doorOf = (car: Car): Vec3 => [car.position[0] - Math.cos(car.yaw) * 1.9, car.position[1], car.position[2] + Math.sin(car.yaw) * 1.9];
// Looking 42 m ahead on the inside of this turn aims across the verge.
// Ease the beacon in before the bend, then let it run ahead again on the straight.
const BEND = along([2672, -32, -450]).s;
export function roadBeacon(s: number): Vec3 {
  const t = Math.abs(s - (BEND - 30)) / 48;
  const shorten = t < 1 ? 7 * (1 + Math.cos(Math.PI * t)) : 0;
  const next = Math.min(lane.length, s + 42 - shorten);
  // Aim down the open lane before the curve exposes the bus.
  const left = Math.max(0, 1 - Math.abs(next - S.bus) / 56);
  return on(next, -2.8 * left).at;
}
/** Where the way goes on. By River Road as well, for whoever leaves by the back gate. */
export function onward(c: C): Vec3 {
  const car = first(c),
    truck = c.vehicle('truck'),
    p = car?.position ?? c.players.find((q) => q.health > 0)?.position;
  if (!p) return on(1e4).at;
  const door = () => doorOf(truck!);
  if (!car && waits(c) && far(p, truck!.position) < 9) return door();
  // Offer the working pickup at the start. Once somebody leaves it on
  // the road, a request for directions must not send them back to it.
  if (!car && truck && truck.health > 0 && inLot(truck) && far(p, truck.position) < 9 && (c.counters['drive/beside it'] ?? 0) < 600)
    return door();
  const here = along(p, reached(c));
  if (here.off > 45 && reached(c) < 208 && (p[2] > -235 || p[0] > 3645)) return ahead(p, c.counters.leg ?? leg(p));
  // Keep the first turn at the gate in sight.
  const s = Math.max(reached(c) - 20, here.s);
  return here.s < 200 ? on(s + 22).at : roadBeacon(s);
}
/** Somebody who fights is within 25 m. */
function threatened(c: C, at: Vec3) {
  const { army } = host(c).s,
    v = army.view;
  for (let i = 0; i < v.count; i++) if (army.hp[i] > 0 && !v.pose[i] && far(at, [v.x[i], 0, v.z[i]]) < 25) return true;
  return false;
}
// ---- The truck and the spare car. ----
const crew = (c: C) => c.players.length > 1;
const inLot = (car: Car) => far(car.position, truckAt) < 30;
/**
 * Before the engine runs. Its doors stay shut: whoever sat down in it, waiting, drew every blow meant for him into the truck, twice as hard,
 * and in two of four games it was a wreck before anybody had the cables. It can burn while they fight for it, and be saved, but not be lost.
 */
export function shut(c: C, least: number) {
  const truck = c.vehicle('truck');
  if (!truck) return;
  if (!truck.occupants.length) c.counters['shut/' + truck.id] = c.tick + 1;
  truck.health = Math.max(truck.health, least);
}
/** Help nearby friends board while the driver is stationary. Never lock the throttle. */
export const waits = (c: C) => {
  const truck = c.vehicle('truck');
  return crew(c) && !!truck && truck.health > 0 && inLot(truck) && Math.abs(truck.speed) < 1 && c.counters['drive/goes'] === undefined;
};
/** Seconds the noise keeps them away from somebody alone who is not in it yet. It was seven, and he often starts with thirty of a hundred. */
const QUIET = 45;
export const lingers = (c: C) => {
  const truck = c.vehicle('truck');
  return !crew(c) && !hard(c) && c.elapsed < QUIET && !!truck && truck.health > 0 && inLot(truck) && c.players[0].vehicle === null;
};
/** Leave the spare sedan available to stragglers as soon as the pickup opens. */
function board(c: C) {
  const truck = c.vehicle('truck');
  if (truck && lingers(c)) scare(c, truck.position);
  // Mended for somebody alone as well, as for a crew below: what the lot has left of it has to do for the whole road.
  if (truck && truck.health > 0 && !crew(c) && !hard(c) && inLot(truck) && c.players[0].vehicle === null) truck.health = Math.max(truck.health, Math.min(540, Math.max(truck.health, 300) + 4));
  const spare = c.vehicle('left0');
  if (spare) delete c.counters['shut/' + spare.id];
  if (!truck) return;
  delete c.counters['shut/' + truck.id];
  if (!crew(c)) return;
  if (Math.abs(truck.speed) >= 1 || spare?.occupants.length) mark(c, 'drive/goes');
  const { counters } = c;
  if (waits(c)) {
    // The bonnet is shut and nobody hits it any more: with what the lot has left of it, it would not have come to the 7-Eleven.
    truck.health = Math.min(540, Math.max(truck.health, 300) + 4);
    if (truck.occupants.length) {
      for (const p of c.players) if (p.vehicle === null) enter(host(c), p, true, truck);
      if (c.players.every(p => p.vehicle !== null)) mark(c, 'drive/goes');
      else if (c.elapsed > 3 && mark(c, 'drive/calls')) c.act(lines.getIn);
    }
    scare(c, truck.position);
  } else if (counters['drive/health'] > truck.health && truck.health > 0) {
    // A blow meant for somebody in a car goes into the car, twice as hard (hurt in src/sim/combat.ts), and four in it are four who are struck at.
    // Where it stands they reach all of them: there it is never more than the blow itself.
    const share = [1, 1, 0.65, 0.5, 0.4][Math.min(4, c.players.length)];
    truck.health = counters['drive/health'] - (counters['drive/health'] - truck.health) * (Math.abs(truck.speed) < 1 ? Math.min(0.5, share) : share);
  }
  counters['drive/health'] = truck.health;
}
/** Metres the truck has to be gone from its place, and from somebody on foot, before he counts as left behind, and how near the sedan he has to be to be told of it. */
const GONE = 16, AWAY = 20, CALLED = 70;
/**
 * The sedan stood there open and nobody said so: whoever the truck had left behind ran after it on foot. The mechanic, who has stayed, runs to its bonnet,
 * points at it and calls. Its lights flash until somebody sits in it (`drive/spare`, src/client/stage/missions/01.ts).
 */
function left(c: C) {
  const spare = c.vehicle('left0'), truck = c.vehicle('truck');
  if (!crew(c) || !spare || !(spare.health > 0) || spare.occupants.length || !inLot(spare)) return;
  const runs = truck && truck.health > 0 ? truck.position : null;
  if (runs && far(runs, truckAt) < GONE) return;
  // Whoever has only just climbed out beside the truck is not left behind.
  if (!c.players.some((p) => p.health > 0 && p.vehicle === null && far(p.position, spare.position) < CALLED && !(runs && far(p.position, runs) < AWAY))) return;
  if (mark(c, 'drive/spare')) {
    const s = Math.sin(spare.yaw), k = Math.cos(spare.yaw), [x, y, z] = spare.position;
    c.act({ signal: 'drive/spare' });
    c.act({ person: 'mechanic', to: [x - k * 1.7 - s * 2.3, y, z + s * 1.7 - k * 2.3], pace: 'run' });
  }
  // Twice: what the others shout in that second takes the first one's place, and the same sentence is not said again within twenty seconds.
  const t = since(c, 'drive/spare');
  if ((t > 0.8 && mark(c, 'drive/spare/called')) || (t > 24 && mark(c, 'drive/spare/again'))) c.act(lines.spare);
}
/** The mark of whoever they have left behind leads to the sedan, and not along the road after the truck. */
export function spareFor(c: C, p: PlayerState): Vec3 | undefined {
  const spare = c.vehicle('left0');
  return p.health > 0 && p.vehicle === null && c.counters['drive/spare'] !== undefined && spare && spare.health > 0 && !spare.occupants.length && inLot(spare) && far(p.position, spare.position) < CALLED ? spare.position : undefined;
}
/** No horse has ever heard a V8 without a muffler, and no pilgrim either. Whoever is near it runs, and whoever keeps one of them from coming, until they are gone. */
function scare(c: C, at: Vec3) {
  if (c.tick % 30) return;
  const { army } = host(c).s,
    v = army.view,
    near = new Set<string>(),
    close = (i: number) => far(at, [v.x[i], 0, v.z[i]]) < 45 || c.players.some((p) => far(p.position, [v.x[i], 0, v.z[i]]) < 25);
  for (let i = 0; i < v.count; i++) if (army.hp[i] > 0 && close(i)) near.add(army.groups[army.group[i]]);
  // Those four come for the truck, whatever it sounds like. Afterwards they are like all others.
  if (c.counters['drive/ridersIn'] !== undefined && c.counters['drive/after'] === undefined) near.delete('overrun');
  for (const group of near) if (group) c.act({ group, pose: 'flee' });
}
/** Counts how far they have come. Never less than before. */
function measure(c: C) {
  const truck = c.vehicle('truck');
  // Not while they are fighting for it.
  if (truck && !first(c) && !waits(c) && c.near(truck.position, 6) && !threatened(c, truck.position)) c.counters['drive/beside it'] = (c.counters['drive/beside it'] ?? 0) + 1;
  for (const p of c.players) {
    if (p.health <= 0) continue;
    // People on foot count once nobody can be waiting for them in the truck.
    if (p.vehicle === null && truck?.occupants.length) continue;
    const { s, off } = along(p.position, reached(c));
    if (off < 45 && (p.vehicle !== null || s > 208)) c.counters['drive/s'] = Math.max(reached(c), s);
    else if (off >= 45) c.counters.leg = progress(p.position, c.counters.leg ?? -1);
  }
}
/** The living men of a group. */
function men(c: C, group: string) {
  const a = host(c).s.army,
    code = a.groups.indexOf(group),
    list: number[] = [];
  if (code > 0) for (let i = 0; i < a.view.count; i++) if (a.group[i] === code && a.hp[i] > 0) list.push(i);
  return list;
}
/** One tick further along the road, at a gallop: round cars and whoever else is on it, never through them. */
const gallop = (c: C, i: number, from: number, side: number, pace: number, back = true, hop = 0) => lead(host(c), i, lane, 'led/' + host(c).s.army.view.id[i], { from, side, pace, back, hop });
const ride = (c: C, group: string, count: number, s: number) =>
  c.act({ spawn: { unit: 'cavalry', at: on(s, 5).at, count, fixed: true, group, contingent: 'orsola', pose: 'guard', yaw: on(s).yaw } });

// Ride in along Aquarena. The first part of the approach is beyond the
// gate. Sound the warning when the riders reach the bend, not at ignition.
const approach = S.family + 108;
function overrun(c: C) {
  if (c.counters['drive/ridersIn'] === undefined) {
    if (reached(c) > START + 12 || c.players.some((p) => far(p.position, on(approach, 5).at) < 85)) return;
    mark(c, 'drive/ridersIn');
    ride(c, 'overrun', 4, approach);
  }
  const t = since(c, 'drive/ridersIn') - (approach - S.family - 42) / 15;
  if (t > 4.6) {
    if (mark(c, 'drive/after')) c.act({ group: 'overrun', pose: 'join' });
    return;
  }
  if (t >= 0 && mark(c, 'drive/overrun')) c.act({ signal: 'road/overrun' });
  if (t > 3.2 && mark(c, 'drive/burns')) {
    c.act({ blast: on(S.family + 4, 7).at, radius: 3, kind: 'firePot', damage: 0 });
    const car = c.vehicle('theirs');
    if (car) car.health = 0;
  }
  men(c, 'overrun').forEach((i, k) => gallop(c, i, approach + 3.5 * k, [2.6, -2.6, 0.4, -4.4][k % 4], 15));
  if (t > 2.1) for (const person of ['father', 'daughter']) if (c.person(person) && mark(c, 'drive/' + person)) c.act({ person, mode: 'hide' });
}
/** A stone comes down on an empty car ahead of them. The wreck stays where the stone hit. The open lane is on the left. */
function stone(c: C) {
  const car = c.vehicle('hit');
  if (!car || reached(c) < S.stone - 92) return;
  const FLIES = 1.9,
    to = on(S.stone, 1.4).at;
  if (mark(c, 'drive/stone')) {
    const from: Vec3 = [to[0] - 40, to[1] + 34, to[2] - 74],
      g = 9.81;
    launch(host(c), 'boulder', from, [(to[0] - from[0]) / FLIES, (to[1] - from[1]) / FLIES + (g * FLIES) / 2, (to[2] - from[2]) / FLIES], false, 0, g, undefined, 0, Math.round(FLIES * 30) + 1);
    c.act({ signal: 'road/stone1' });
  }
  if (since(c, 'drive/stone') >= FLIES && mark(c, 'drive/hit')) {
    car.health = 0;
    c.act({ blast: car.position, radius: 4, kind: 'propane', damage: 0 });
  }
}
/** Metres along the road where riders can begin who come from behind: here, or so much further back that nobody sees it. With one car there is
 * nobody behind it. With two they stood there all at once, a horse's length before the second. */
function unseenBack(c: C, s: number) {
  for (let far = 0; far <= 90; far += 5) if ([0, 6, 12].every((more) => !watched(host(c), ...on(s - far - more, 0).at))) return s - far;
  return s;
}
/** The hunt comes up the verge from behind the runners. */
function hunters(c: C) {
  if (reached(c) < S.runners - 76) return;
  const n = c.counters, begin = S.runners - 82, lasts = 6.5;
  if (mark(c, 'drive/hunters')) ride(c, 'hunters1', 4, (n['drive/hunters/at'] = unseenBack(c, begin)));
  const t = since(c, 'drive/hunters');
  if (t > lasts) {
    if (mark(c, 'drive/hunters2')) c.act({ group: 'hunters1', pose: 'join' });
    return;
  }
  men(c, 'hunters1').forEach((i, k) => gallop(c, i, n['drive/hunters/at'] - 4 * k, [-3.9, 4.6, -5.6, 6.4][k % 4], 11.5 + (begin - n['drive/hunters/at']) / lasts, false));
}
/** They overtake on the verge, look into the car, cross over in front of the bonnet and jump the ditch. */
function overtake(c: C) {
  const car = first(c),
    { counters } = c;
  if (counters['drive/beside'] === undefined) {
    if (reached(c) < S.riders || !car) return;
    mark(c, 'drive/beside');
    ride(c, 'beside', 4, (counters['drive/at'] = unseenBack(c, reached(c) - 23)));
    // They have to make up for it before they are beside the car.
    counters['drive/more'] = (reached(c) - 23 - counters['drive/at']) / 4.6;
    c.act({ signal: 'road/riders' });
  }
  const t = since(c, 'drive/beside');
  // As fast as the car and a little more, whatever it does. Nobody can shake them off for these seconds. Behind the ditch they ride on until nobody sees them.
  const pace = t > 9.5 ? 7 : Math.max(7, Math.min(24, (car?.speed ?? 0) + (t < 4.6 ? 6.5 : 8))) + (t < 4.6 ? counters['drive/more'] : 0);
  men(c, 'beside').forEach((i, k) => {
    const over = Math.max(0, Math.min(1, (t - 5.2 - 0.35 * k) / 1.5)),
      gone = Math.max(0, t - 6.7 - 0.35 * k),
      side = k % 2 ? 1 : -1,
      row = side * (k > 1 ? 7.4 : 5.8);
    if (t > 9.5 && leaves(c, i)) return;
    gallop(c, i, counters['drive/at'] - 3.4 * k, row + ((side > 0 ? -9 : -1.5) - row) * over - 9 * gone, pace, false, gone > 0.3 && gone < 1.1 ? 1.5 * Math.sin((Math.PI * (gone - 0.3)) / 0.8) : 0);
  });
}
/** Three volleys from the roofs on the right. Most of it goes into the bed, and all of it is heard. */
function arrows(c: C) {
  const car = first(c);
  if (!car) return;
  for (const [n, s] of [812, 838, 866].entries()) {
    if (reached(c) < s || !mark(c, 'drive/volley' + n)) continue;
    for (let k = 0; k < 7; k++) {
      const from = on(reached(c) + 34 + 2 * k, 33).at,
        ahead = 1.25,
        x = -Math.sin(car.yaw) * car.speed * ahead,
        z = -Math.cos(car.yaw) * car.speed * ahead,
        // The bed is behind him, and archers aim where the car was.
        back = 1 + ((k * 7) % 5) * 0.7,
        to: Vec3 = [car.position[0] + x + Math.sin(car.yaw) * back + ((k * 3) % 5) * 0.4 - 0.8, car.position[1] + 0.7, car.position[2] + z + Math.cos(car.yaw) * back];
      from[1] += 9;
      launch(host(c), 'arrow', from, [(to[0] - from[0]) / ahead, (to[1] - from[1]) / ahead + (9.81 * ahead) / 2, (to[2] - from[2]) / ahead], true, 5, 9.81);
    }
  }
}
/** Every tick of the drive. */
/** A neighbour leaves the car park first. Ease through bends, go round the wrecks and
 * brake in sight of the people following. The car has its own position and speed,
 * including when the truck stops or somebody takes the back gate. */
function convoy(c: C) {
  const n = c.counters,
    car = c.vehicle('escape');
  if (!car || car.health <= 0) return;
  const progress = reached(c);
  if (progress <= START + 0.5) return;
  // Give the driver a look-ahead point on the open lane. Progress comes
  // from the tyres, so a blocked sedan cannot jump through the obstacle.
  const { s } = along(car.position, n['escape/s'] ?? START);
  n['escape/s'] = s;
  n['shut/' + car.id] = c.tick + 1;
  const lead = Math.min(34, 26 + Math.max(0, progress - START - 13) / 2);
  const { x, y, z } = convoyPose(s + Math.min(14, 6 + Math.abs(car.speed) * 0.5));
  car.route = [[x, y, z]];
  car.waypoint = 0;
  car.cruise = s > S.bank ? 0 : Math.max(0, Math.min(21, (progress + lead - s) * 1.2));
}

export function convoyPose(travel: number) {
  // Cut the inside of the first corner, then take the open side of
  // the parked car, the wreck, the median trees and the bus.
  const center = (s: number) => {
    const bend = (at: number, width: number) => 0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, Math.abs(s - at) / width));
    const side =
      -7.3 * bend(S.stone + 2, 36) +
      0.75 * bend(777, 18) -
      3.7 * bend(524, 24) -
      3 * bend(881, 28) -
      2.8 * bend(S.bus, 42);
    const a = on(s - 6).at,
      b = on(s + 6).at,
      m = on(s).at;
    const yaw = Math.atan2(a[0] - b[0], a[2] - b[2]);
    return { x: (a[0] + 2 * m[0] + b[0]) / 4 + side * Math.cos(yaw), y: m[1], z: (a[2] + 2 * m[2] + b[2]) / 4 - side * Math.sin(yaw) };
  };
  const { x, y, z } = center(travel),
    from = center(travel - 2),
    to = center(travel + 2);
  const yaw = Math.atan2(from.x - to.x, from.z - to.z);
  return { x, y, z, yaw };
}
export function drive(c: C) {
  measure(c);
  board(c);
  // As in the act before: it is not lost while they still fight for it in the lot. Four men once broke it in nine seconds beside
  // the man it was meant for, and he had twelve hundred metres to walk.
  const truck = c.vehicle('truck');
  if (truck && truck.health > 0 && inLot(truck)) truck.health = Math.max(truck.health, 150);
  if (mark(c, 'drive/set')) {
    // Whoever begins here finds him still in the hall of building 4, where he first hid. He has long been at the truck.
    const mechanic = c.person('mechanic');
    if (mechanic?.hideAt && far(mechanic.position, truckAt) > 40 && !watched(host(c), ...mechanic.position)) mechanic.position = [...mechanic.hideAt];
    c.act({ vehicle: 'sedan', at: on(S.stone, 1.4).at, yaw: on(S.stone).yaw, tag: 'hit' });
    c.counters['shut/' + c.vehicle('hit')!.id] = c.tick + 1;
    c.act({ vehicle: 'bus', at: on(S.bus, 6).at, yaw: on(S.bus).yaw + 0.42, tag: 'bus' });
    c.counters['shut/' + c.vehicle('bus')!.id] = c.tick + 1;
  }
  left(c);
  convoy(c);
  overrun(c);
  stone(c);
  hunters(c);
  overtake(c);
  arrows(c);
}
/** Once, when they are s metres down the road. Whoever joins the road further on does not get what lies behind. */
const at = (id: string, s: number, actions: Action[], reach = 160) => ({ id, when: (c: C) => reached(c) > s && reached(c) < s + reach, actions });
const crowd = (group: string, s: number, side: number, count: number, turn: number, unit: 'levy' | 'manAtArms' = 'levy'): Action => ({
  spawn: { unit, at: on(s, side).at, count, group, pose: 'guard', yaw: on(s).yaw + turn, wakes: 'hurt' },
});
const RUN = ['neighbour', 'student', 'student', 'neighbour', 'student', 'neighbour', 'student'] as const;
// The crew can look over the drive from the porch long before ignition.
const patrol = on(S.patrol, 5.4);
const lower = ([x, y, z]: Vec3, by: number): Vec3 => [x, y - by, z];
export const departure: Action[] = [
  { vehicle: 'sedan', at: patrol.at, yaw: patrol.yaw + 0.9, tag: 'patrol', parked: {} },
  { vehicle: 'suburban', at: on(FAMILY + 4, 7).at, yaw: on(FAMILY + 4).yaw + 0.12, tag: 'theirs', parked: {} },
  { vehicle: 'sedan', ...on(START + 23), tag: 'escape', parked: {} },
  // The verge lies lower than the road there.
  { person: 'father', kind: 'neighbour', at: lower(on(FAMILY, 4.4).at, 0.27), hideAt: on(FAMILY + 6, 12).at },
  { person: 'daughter', kind: 'student', at: lower(on(FAMILY + 2.4, 5.2).at, 0.385), hideAt: on(FAMILY + 8, 13).at },
];
export const sights = [
  at('stop', START + 2, [lines.stop], 18),
  at('patrol', S.patrol - 42, [{ signal: 'road/patrol' }]),
  at('column', S.column - 135, [
    ...[2, 7, 12, 17, 22].map((side, i) => crowd('column', S.column + (i % 2), side, 6, Math.PI / 2, i === 2 ? 'manAtArms' : 'levy')),
    { herd: 'column', way: [on(S.column, -9).at, on(S.column - 6, -26).at], pace: 1.7, width: 5 },
    { signal: 'road/column' },
  ]),
  at('house', 270, [{ signal: 'road/house' }]),
  at('ram', S.stone + 45, [lines.block]),
  // They come along the left lane, the ones who are quicker in front.
  at('runners', S.runners - 125, [
    ...RUN.flatMap((kind, i): Action[] => {
      const to = on(S.runners + 72 + 3 * i, -7 - (i % 3)).at;
      return [
        { person: 'flees' + i, kind, at: on(S.runners - 28 + 4 * i, -5 - (i % 3) * 1.5).at, hideAt: to },
        { person: 'flees' + i, to, pace: 'run' },
      ];
    }),
    { signal: 'road/runners' },
  ]),
  at('bus', S.bus - 130, [{ signal: 'road/bus' }]),
  at('jam', 930, [{ signal: 'road/jam' }]),
  at('shop', 1000, [{ signal: 'road/shop' }, { group: 'shop', pose: 'flee' }]),
  at('pumps', S.pumps - 48, [{ blast: on(S.pumps, -15).at, radius: 8, kind: 'propane', damage: 0 }, { signal: 'road/pumps' }]),
  // The same way as you, slowly, singing. They make room when they hear what comes behind them.
  at('marching', S.marching - 118, [
    ...[0, 9, 18, 27].map((d) => crowd('marching', S.marching + d, (d % 4) - 1, 8, 0)),
    { herd: 'marching', way: [on(1225).at, on(1255, 14).at], pace: 1.3, width: 8 },
    { signal: 'road/marching' },
  ]),
  { id: 'part', when: (c: C) => men(c, 'marching').some((i) => c.players.some((p) => p.health > 0 && far(p.position, [host(c).s.army.view.x[i], 0, host(c).s.army.view.z[i]]) < 21)), actions: [{ herd: 'marching', way: null } as Action, { group: 'marching', pose: 'flee' } as Action] },
  at('bridge', 1130, [{ signal: 'road/bridge' }]),
];
