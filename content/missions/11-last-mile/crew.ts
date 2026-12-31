import type { Game } from '../../../src/sim/index.ts';
import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { handling, withinVehicle } from '../../../src/shared/vehicle.ts';
import { hurt } from '../../../src/sim/combat.ts';
import { enter, exit } from '../../../src/sim/vehicles.ts';
import { anim } from '../../../src/sim/state.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { may } from './alone.ts';
import { aboard, BEAT, board, driven, DUCKS, forget, loose, ours, own, point, room, thrown, type Car } from './bed.ts';
import { CREW, HALVES, homeward, roads, TRUCK, type RoadId } from './places.ts';
import { climb, spotOn } from './riders.ts';
import { IN, OFF, real, TOUGH } from './into.ts';
import { nearest, steer, THIEF, track } from './wheel.ts';
import { lines } from './lines.ts';
import { lost } from './lost.ts';

// The rival crew. Three men of the Red Boar who have watched for two weeks how it is done.
type C = MissionContext;
const members = (c: C, group: string) => {
  const a = host(c).s.army, k = a.groups.indexOf(group), out: number[] = [];
  if (k > 0) for (let i = 0; i < a.view.count; i++) if (a.group[i] === k && a.hp[i] > 0) out.push(i);
  return out;
};
export const truck = (c: C) => c.vehicle('truck');

/** Nothing on wheels offers its door before the engine of the truck has been seen to: the truck is dead, and in another car one only drove away from the cooler. */
export function dead(c: C) {
  if (c.elapsed <= 1 || c.used('bonnet') || c.counters.engine !== undefined) return;
  for (const car of host(c).s.vehicles) c.counters['shut/' + car.id] = c.tick + 2;
}

/** They sit there from the beginning, with their hands on their knees, and follow you with their eyes. */
export function kerb(c: C) {
  const g = host(c), v = g.s.army.view;
  if (mark(c, 'crew')) for (const { at, yaw } of CREW) c.act({ spawn: { unit: 'manAtArms', at, yaw, group: 'crew', contingent: 'redBoar', pose: 'sit', fixed: true, passive: true } });
  if (c.counters.engine !== undefined) return;
  for (const i of members(c, 'crew')) {
    if (!v.pose[i]) continue;
    own(g, i);
    const p = c.nearest([v.x[i], v.y[i], v.z[i]]);
    if (p) v.yaw[i] += Math.max(-0.03, Math.min(0.03, Math.atan2(Math.sin(Math.atan2(v.x[i] - p.position[0], v.z[i] - p.position[2]) - v.yaw[i]), Math.cos(Math.atan2(v.x[i] - p.position[0], v.z[i] - p.position[2]) - v.yaw[i]))));
  }
}
const RUN = 1.7;
/** Seconds in which the truck cannot be had back. In the first half second nobody sat at its wheel yet, and whoever pressed the key then had won before it began. */
export const LOCKED = 7;
/** Somebody has a hand on the door. The man on the bed sees to that. Before anything else in the tick, or the thief is thrown out by it. */
export function locked(c: C) {
  const car = truck(c), t = since(c, 'stolen');
  if (!car || t < 0 || t > LOCKED) return;
  const g = host(c), { counters } = c;
  for (const p of c.players) {
    const k = 'foot/' + p.id, was = [counters[k + '/x'], counters[k + '/y'], counters[k + '/z']] as Vec3;
    if (p.vehicle === car.id) {
      exit(g, p);
      // placed: he stands where he stood before he tried. Getting out put him on the left, whichever door he had tried: through the truck. Is the truck just rolling over that place, aside() goes on moving him out of its way.
      if (Math.hypot(was[0] - car.position[0], was[2] - car.position[2]) < 6) p.position = was;
      if (c.tick - (counters['shoved/' + p.id] ?? -99) > 40) c.act({ signal: 'crew/shoves' });
      counters['shoved/' + p.id] = c.tick;
    }
    if (p.vehicle === null) [counters[k + '/x'], counters[k + '/y'], counters[k + '/z']] = p.position;
  }
}
/** The engine starts, and for one moment nobody is at the wheel. */
export function theft(c: C) {
  const { counters } = c, g = host(c), a = g.s.army, v = a.view, t = since(c, 'engine'), car = truck(c);
  if (t < 0.5 || !car || counters.stolen !== undefined) return;
  if (mark(c, 'crew/up')) {
    // Whoever has shot them on the kerb finds out that there were more.
    for (let n = members(c, 'crew').length; n < 3; n++) c.act({ spawn: { unit: 'manAtArms', at: CREW[n].at, group: 'crew', contingent: 'redBoar', pose: 'guard', fixed: true } });
    c.act({ signal: 'crew/up' });
    c.act(lines.watched);
    members(c, 'crew').forEach((i) => [counters['run/' + v.id[i] + '/x'], counters['run/' + v.id[i] + '/z']] = [v.x[i], v.z[i]]);
    for (const p of c.players) if (p.vehicle === car.id) exit(g, p);
    // The doors are his now.
    car.held = 0;
  }
  const men = members(c, 'crew'), u = Math.min(1, (t - 0.5) / RUN);
  men.slice(0, 3).forEach((i, n) => {
    const x = counters['run/' + v.id[i] + '/x'], z = counters['run/' + v.id[i] + '/z'], to = point(car, [n ? 1.6 : -1.6, n > 1 ? -2 : 0.2, 0]);
    own(g, i);
    v.yaw[i] = Math.atan2(v.x[i] - to[0], v.z[i] - to[2]);
    // placed: one step of his way into the car.
    v.x[i] = x + (to[0] - x) * u;
    // placed: the same step.
    v.z[i] = z + (to[2] - z) * u;
    v.y[i] = g.world.groundHeight(v.x[i], v.z[i], car.position[1] + 1);
    v.anim[i] = anim.run;
    v.phase[i] = (c.tick % 18) / 18;
  });
  if (u < 1) return;
  delete car.held;
  men.slice(0, 3).forEach((i, n) => board(c, i, car, n));
  counters.stolen = c.tick;
  counters['truck/at'] = 0;
  car.speed = 7;
  locked(c);
  c.act({ signal: 'crew/drives' });
  c.act(lines.stolen);
}

const passes = new Map<RoadId, { at: number; lane: number }[]>();
/** Their own wagons stand across half of the street. They know which half. Metres from the middle, or undefined where nothing stands. */
export function around(road: RoadId, at: number): number | undefined {
  let list = passes.get(road);
  if (!list) {
    const t = track(roads[road]);
    list = HALVES.flatMap(([x, , z]) => {
      const n = nearest(t, x, z), a = Math.max(0, n - 1), b = Math.min(t.x.length - 1, n + 1), dx = t.x[b] - t.x[a], dz = t.z[b] - t.z[a], d = Math.hypot(dx, dz) || 1, side = ((x - t.x[n]) * -dz + (z - t.z[n]) * dx) / d;
      return Math.hypot(t.x[n] - x, t.z[n] - z) < 6 ? [{ at: n, lane: -Math.sign(side) * 2.7 }] : [];
    });
    passes.set(road, list);
  }
  return list.find((w) => at > w.at - 25 && at < w.at + 4)?.lane;
}
/**
 * Stay left approaching the right turn by the river. Cutting the corner catches the pickup on the post at the kerb.
 * Over the grass at 25 m/s he swings wide in the first bend. Two trees stand there on his right, and close behind them one on his left: he keeps left of the middle
 * before he comes to the two, and is over on the right for the third. Two more stand on his right later on.
 */
const between = (at: number) => (at > 66 && at < 90 ? -1.5 : at > 980 && at <= 1002 ? -0.9 : at > 1002 && at < 1018 ? 1.8 : at > 1040 ? -0.4 : undefined);
/** Half a street is narrow for somebody who looks over his shoulder. At every wagon he leaves something of the truck, and always the same. */
function knocks(c: C, car: Car) {
  const at = c.counters['truck/at'];
  around('river', 0);
  passes.get('river')!.forEach((w, n) => {
    if (w.at > OFF || at < w.at - 1 || at > w.at + 6 || car.speed < 6 || !mark(c, 'truck/knock' + n)) return;
    car.speed *= 0.86;
    c.act({ signal: `truck/knock/${n + 1}` });
    c.act({ signal: 'truck/scrapes' });
  });
}
/** How far ahead of the nearest of you along its road, roughly. */
const lead = (c: C, car: Car) => Math.min(...c.players.filter((p) => p.health > 0).map((p) => Math.hypot(p.position[0] - car.position[0], p.position[2] - car.position[2])));
/** Seconds with nobody after them until they stall it. By then they are round the corner, and whoever comes on foot sees it standing there. */
const CARELESS = 10;
/** Far ahead they do not turn a corner that nobody behind them can see: they stop before it and look back. They used to stand 133 m away behind
 *  the houses while somebody was still getting into the car, who then did not know which way. Metres, for somebody slow and for somebody at speed. */
const AHEAD = [40, 60];
/** Points of the road from the truck on until the first that is out of everybody's sight, looked at three times a second. */
function open(c: C, at: number) {
  const { counters } = c, { world } = host(c), t = track(IN);
  if (c.tick % 10 && counters['truck/open'] !== undefined) return Math.max(-1, counters['truck/open'] - at);
  const eyes = c.players.filter((p) => p.health > 0).map((p) => p.position);
  let k = at - 1;
  for (; k < Math.min(t.x.length - 1, at + 14); k++) {
    const x = t.x[k + 1], z = t.z[k + 1], y = world.groundHeight(x, z, host(c).s.vehicles[0].position[1] + 2) + 1.3;
    if (!eyes.some((e) => !world.covered(e[0], e[1] + 1.55, e[2], x, y, z))) break;
  }
  counters['truck/open'] = k;
  return k - at;
}
/** Whoever shoots at the one at the wheel hits the cab, and sees it: sparks instead of blood, his head goes down, and one of those on the bed aims at once. */
function ducks(c: C, car: Car, wheel: number) {
  const { counters } = c, { events, s } = host(c), id = s.army.view.id[wheel];
  let hit = false;
  for (let k = 0; k < events.length; k++) {
    const e = events[k];
    if (e.type !== 'soldierHit' || e.soldier !== id) continue;
    const [x, , z] = e.impulse, d = Math.hypot(x, z) || 1, normal: Vec3 = [-x / d, 0, -z / d], [u, y, w] = e.position;
    events[k] = { type: 'impact', surface: 'metal', position: [u + normal[0] * 0.6, y, w + normal[2] * 0.6], normal, energy: 60, seed: e.soldier + k };
    hit = true;
  }
  if (!hit) return;
  if (c.tick - (counters['wheel/ducks'] ?? -99) > DUCKS) c.act({ signal: 'crew/ducks' });
  counters['wheel/ducks'] = c.tick;
  const by = aboard(c, car).findIndex((i, slot) => slot > 0 && i !== undefined);
  // Not oftener than he shoots anyway.
  if (by > 0 && c.tick - (counters['wheel/answer'] ?? -999) >= BEAT) [counters['wheel/answer'], counters['wheel/by']] = [c.tick, by];
}
/** They drive as people drive who learned it by watching. Fast while nobody is near, badly when somebody is. */
export function flight(c: C) {
  const { counters } = c, g = host(c), car = truck(c);
  if (!car || counters.stolen === undefined || !(car.health > 0)) return;
  const wheel = aboard(c, car)[0];
  if (wheel === undefined) {
    if (car.route) {
      delete car.route;
      delete car.cruise;
    }
    return;
  }
  const far = lead(c, car), t = since(c, 'stolen'), road = IN, on = real(c, car);
  // Whoever climbs on rides along: the wheel is his, and he does not let go of it before it stands.
  if (t > LOCKED) car.occupants = [THIEF, ...on];
  // The cab is between you and him. One burst through the back window must not end the chase before the garage.
  g.s.army.hp[wheel] = TOUGH;
  ducks(c, car, wheel);
  // Uncatchable at first, so that there is a chase. Then tired, then careless. Far ahead they wait to be seen.
  const near = driven(c).reduce((most, v) => Math.max(most, v.speed), 0), calm = Math.max(0, Math.min(1, (t - 42) / 45)), pace = 22 - 8 * calm;
  // Nobody comes after them but on foot. That makes them careless, and they stall it.
  // A car that is started half a town behind them, or stands against a wall there, is nobody after them: they stay where they are.
  const after = driven(c).some((v) => v !== car && Math.abs(v.speed) > 4 && Math.hypot(v.position[0] - car.position[0], v.position[2] - car.position[2]) < 150);
  counters['truck/bored'] = after || on.length ? 0 : (counters['truck/bored'] ?? 0) + 1;
  const stalled = counters['truck/bored'] > CARELESS * 30;
  // Again every fourteen seconds, for as long as they stand: round a corner the engine and the shouting are all there is to go by.
  if (stalled && (counters['truck/bored'] - CARELESS * 30 - 1) % 420 === 0) c.act({ signal: 'crew/stalls' });
  if (after) mark(c, 'truck/chased');
  const seen = !on.length && far > AHEAD[near > 8 ? 1 : 0] ? open(c, counters['truck/at'] ?? 0) : 99;
  // Out of sight already, with somebody after them: at a walk, until he comes round the corner.
  const waits = seen < 0 ? (after ? 5 : 0) : seen < 14 ? seen * 1.5 : 99;
  const cruise = Math.min(waits, stalled ? 0 : on.length ? 25 : far > 150 ? 5 : far > 80 ? 11 : far < 34 ? Math.max(pace, Math.min(25.5, near + 5 - 9 * calm)) : pace);
  // With somebody on their bumper they take the corners on two wheels.
  if (far < 34 && calm < 0.5 && car.speed > 6 && car.speed < cruise) car.speed += 0.12;
  const lane = around('river', counters['truck/at']) ?? between(counters['truck/at']) ?? Math.sin(c.tick / 34) * (counters['truck/at'] > OFF ? 0.3 : far < 22 ? 1.9 : 0.8);
  const n = track(road).x.length;
  counters['truck/at'] = steer(car, road, counters['truck/at'], counters['truck/at'] > n - 14 ? Math.max(0, (n - 4 - counters['truck/at']) * 2) : cruise, lane, on.length ? 1.4 : 1.3 - 0.3 * calm);
  knocks(c, car);
  // Whoever rides along cannot get him off a tree. After two seconds against something he is back in the middle of his way.
  counters['truck/hangs'] = on.length && t > LOCKED && counters['truck/at'] < n - 14 && Math.abs(car.speed) < 1 ? (counters['truck/hangs'] ?? 0) + 1 : 0;
  if (counters['truck/hangs'] > 60) {
    const way = track(road), k = counters['truck/at'] + 2, x = way.x[k], z = way.z[k];
    car.position = [x, g.world.groundHeight(x, z, car.position[1] + 1.5), z];
    car.yaw = Math.atan2(x - way.x[k + 1], z - way.z[k + 1]);
    counters['truck/hangs'] = 0;
  }
  // Their car is worth more to them than to you. It smokes, it does not end.
  car.health = Math.max(car.health, 150);
  if (far < 26 && t > 12 && driven(c).length && mark(c, 'said/beside')) c.act(lines.beside);
}
/** Four barrels stood on that bed. Whoever comes too close gets one. When they are gone there is nothing left to throw. */
export const BARRELS = 4;
export function barrels(c: C) {
  const { counters } = c, g = host(c), car = truck(c);
  if (!car || counters.stolen === undefined || ours(c, car)) return;
  const men = aboard(c, car).filter((i, slot) => slot > 0 && i !== undefined), left = BARRELS - (counters.barrels ?? 0), s = Math.sin(car.yaw), k = Math.cos(car.yaw);
  const beside = (v: Car) => (v.position[0] - car.position[0]) * k - (v.position[2] - car.position[2]) * s;
  const inReach = (v: Car) => {
    const fore = -(v.position[0] - car.position[0]) * s - (v.position[2] - car.position[2]) * k;
    return fore < 1.5 && fore > -19 && Math.abs(beside(v)) < 4.6;
  };
  const lifted = since(c, 'barrel');
  if (lifted < 0) {
    const at = driven(c).find(inReach);
    if (!men.length || !left || c.tick < (counters['barrel/next'] ?? 0) || !at) return;
    counters.barrel = c.tick;
    counters['barrel/at'] = at.id;
    counters['barrel/side'] = beside(at);
    c.act({ signal: 'crew/lifts' });
    return;
  }
  if (lifted < 0.8) return;
  delete counters.barrel;
  counters.barrels = (counters.barrels ?? 0) + 1;
  counters['barrel/next'] = c.tick + 40;
  // It goes where you were when he lifted it. Pull over, and it goes past.
  const v = g.s.vehicles[counters['barrel/at']], hit = men.length && inReach(v) && Math.abs(beside(v) - counters['barrel/side']) < 1.5 ? v : undefined;
  if (hit) {
    hit.speed *= 0.35;
    hit.health = Math.max(1, hit.health - 28);
    hit.yaw += (c.tick % 2 ? 1 : -1) * 0.12;
  }
  c.act({ signal: hit ? 'crew/hits' : 'crew/misses' });
  c.act({ signal: `cask/${counters.barrels}/gone` });
  if (counters.barrels === BARRELS) c.act(lines.empty);
}
/** Metres behind their tailgate at which whoever comes on foot makes the one at the wheel nervous. */
const NERVOUS = [8, 21];
/** Twice one of the casks goes over the tailgate by itself: when he tries to get the stalled truck going because somebody walks up to it,
 *  and when they jump the kerb and leave the street for the lawns. Nobody has lifted it, so it hits nobody. */
export function loses(c: C) {
  const { counters } = c, car = truck(c);
  if (!car || counters.stolen === undefined || counters.barrel !== undefined || (counters.barrels ?? 0) >= BARRELS || aboard(c, car)[0] === undefined) return;
  const s = Math.sin(car.yaw), k = Math.cos(car.yaw), walks = Math.abs(car.speed) < 1 && !driven(c).length && c.players.some((p) => {
    const x = p.position[0] - car.position[0], z = p.position[2] - car.position[2], back = x * s + z * k;
    return p.health > 0 && p.vehicle === null && back > NERVOUS[0] && back < NERVOUS[1] && Math.abs(x * k - z * s) < 8;
  });
  const why = walks && (counters['truck/bored'] ?? 0) > CARELESS * 30 ? 'jumps' : counters['truck/at'] > OFF && car.speed > 8 ? 'kerb' : '';
  if (!why || !mark(c, 'cask/' + why)) return;
  // It jumps forward once and dies again.
  if (why === 'jumps') car.speed = 3;
  counters.barrels = (counters.barrels ?? 0) + 1;
  counters['barrel/next'] = c.tick + 40;
  c.act({ signal: 'crew/misses' });
  c.act({ signal: `cask/${counters.barrels}/gone` });
  if (counters.barrels === BARRELS) c.act(lines.empty);
}
/** Room for a car, from its nose to its tail. */
const roomy = (c: C, { at: [x, y, z], yaw }: { at: Vec3; yaw: number }) => [-1.7, 0, 1.7].every((e) => !host(c).world.blocked(x + Math.sin(yaw) * e, y + 0.4, z + Math.cos(yaw) * e, 1.2, 1.2));
/** How many of these there are in the whole mission. Four people break twice as many: with six they walked the last three hundred metres of Lindsey Street. */
const LIFTS = (c: C) => (c.players.length > 2 ? 12 : 6);
/** Nobody has a car, and there is none near. Somebody from the houses has left one at the corner. */
export function lift(c: C) {
  const { counters } = c, g = host(c), p = c.players.find((q) => q.health > 0);
  // She sits on the kerb, somebody stands beside her, and their car is a long way back. That is the end of a chase, and no place to be stuck in.
  const lady = counters.her === 3 ? c.person('ybarra') : undefined, by = lady && p && Math.hypot(lady.position[0] - p.position[0], lady.position[2] - p.position[2]) < 12;
  counters['lift/waits'] = by ? (counters['lift/waits'] ?? 0) + 1 : 0;
  const waits = counters['lift/waits'] > 90, clear = waits ? 24 : 42;
  if (waits && (counters['lift/next'] ?? 0) > c.tick + 8 * 30) counters['lift/next'] = c.tick + 8 * 30;
  // A car around a bend may be farther away than the usual search radius.
  // Do not leave another in its place while they are still walking to it.
  const last = g.s.vehicles[counters['lift/car']];
  if (last?.occupants.length) delete counters['lift/car'];
  if (!p || c.tick < (counters['lift/next'] ?? 0) || (counters.lifts ?? 0) >= LIFTS(c) || c.players.some((q) => q.health > 0 && q.vehicle !== null)) return;
  if (g.s.vehicles.some((v) => v.health > 60 && !lost(c, v) && Math.hypot(v.position[0] - p.position[0], v.position[2] - p.position[2]) < clear)) return;
  if (last && last.health > 60 && !lost(c, last) && Math.hypot(last.position[0] - p.position[0], last.position[2] - p.position[2]) <= 72) return;
  let best: { at: Vec3; yaw: number } | undefined, score = Infinity;
  for (const id of Object.keys(roads) as RoadId[]) {
    const t = track(roads[id]), n = nearest(t, p.position[0], p.position[2]);
    if (Math.hypot(t.x[n] - p.position[0], t.z[n] - p.position[2]) > 42) continue;
    for (const offset of [12, -12, 16, -16, 19, -19, 34, -34]) {
      const j = n + offset;
      if (j < 1 || j >= t.x.length - 1) continue;
      const y = climb(c, t, n, j, p.position[1]);
      for (const side of waits ? [4.2, -4.2, 2, -2] : [4.2, -4.2]) {
        const q = spotOn(c, t, j, side, y);
        if (!q) continue;
        const [x, , z] = q.at, d = Math.hypot(x - p.position[0], z - p.position[2]);
        if (d >= score || d > 72 || !roomy(c, q)) continue;
        // Prefer a corner that still hides the car when anybody turns around.
        // On an open road leave it well behind everyone or at the far end.
        const closest = Math.min(...g.s.players.filter(o => o.stance !== 'dead').map(o => Math.hypot(x - o.position[0], z - o.position[2])));
        if (closest < 20) continue;
        const ends = [-2, 0, 2].map((e): Vec3 => [x + Math.sin(q.yaw) * e, q.at[1], z + Math.cos(q.yaw) * e]);
        const rank = ends.every(at => !seen(c, at, [], true)) ? 0 :
          closest >= 30 && ends.every(at => !seen(c, at, [])) ? 1 : closest >= 60 ? 2 : Infinity;
        if (rank * 100 + d < score) [score, best] = [rank * 100 + d, q];
      }
    }
  }
  counters['lift/next'] = c.tick + 60;
  if (!best) return;
  counters.lifts = (counters.lifts ?? 0) + 1;
  counters['lift/next'] = c.tick + 20 * 30;
  c.act({ vehicle: counters.lifts % 2 ? 'pickup' : 'sedan', at: best.at, yaw: best.yaw });
  counters['lift/car'] = g.s.vehicles.length - 1;
  c.act({ signal: 'lift/horn' });
}
/** What still holds after so many streets holds a little longer. Once at the beginning of an act. */
export const patch = (c: C) => {
  for (const car of driven(c)) car.health = Math.max(car.health, handling[car.kind].hp * 0.6);
};
/** Can one of the others have this place in his picture? The lens is behind him, and higher and further back when he sits in a car. */
function seen(c: C, [x, y, z]: Vec3, but: readonly number[], allAround = false) {
  const g = host(c);
  return g.s.players.some((q) => {
    if (but.includes(q.id) || q.stance === 'dead') return false;
    const [X, Y, Z] = q.position, dx = x - X, dz = z - Z, d = Math.hypot(dx, dz), sin = Math.sin(q.yaw), cos = Math.cos(q.yaw);
    if (d < 20) return true;
    if (!allAround && -dx * sin - dz * cos < -0.16 * d) return false;
    const back = q.vehicle === null ? 0 : 6, high = q.vehicle === null ? 1.65 : 3.2;
    return [-0.8, 0.8].some((side) => [0.4, 1.7].some((h) => {
      const from = [X + side * cos + back * sin, Y + high, Z - side * sin + back * cos], to = [x - from[0], y + h - from[1], z - from[2]], l = Math.hypot(...to);
      return g.world.ray(from[0], from[1], from[2], to[0] / l, to[1] / l, to[2] / l, l) < 0;
    }));
  });
}
/** Points of the street before them at which a friend who was left behind may wait with a car of his own, the best first. */
const WAITS_AT = [50, 60, 70, 80, 42, 90];
/**
 * Friends who have lost them come to them by another street: together, in a car of their own, on the road ahead, or behind them if there is no such place.
 * Only where none of the others can see the places they go from nor the one they come to, and their own pictures are black for that moment. Whoever is seen
 * goes on on his own feet until then. True when they are there.
 */
function overtakes(c: C, lost: Game['s']['players'], car: Car) {
  const g = host(c), { counters } = c, ids = lost.map((p) => p.id), W = g.world;
  if (!lost.length || lost.some((p) => (counters['over/' + p.id] ?? 0) >= 4 || seen(c, p.position, ids))) return false;
  // Where it drives, or where it points while it stands: on some of these lines home is the other way.
  const [fx, fz] = Math.hypot(car.velocity[0], car.velocity[2]) > 1 ? [car.velocity[0], car.velocity[2]] : [-Math.sin(car.yaw), -Math.cos(car.yaw)];
  for (const on of [1, -1]) for (const id of [...homeward(c), 'grass'] as RoadId[]) {
    const t = track(roads[id]), at = nearest(t, car.position[0], car.position[2]), last = t.x.length - 2;
    if (Math.hypot(t.x[at] - car.position[0], t.z[at] - car.position[2]) > 12 || at >= last) continue;
    const ahead = fx * (t.x[at + 1] - t.x[at]) + fz * (t.z[at + 1] - t.z[at]) < 0 ? -1 : 1;
    for (const k of WAITS_AT) for (const side of [4.2, -4.2]) {
      const to = at + on * ahead * k;
      if (to < 1 || to > last) continue;
      const q = spotOn(c, t, to, side, climb(c, t, at, to, car.position[1]));
      if (!q || seen(c, q.at, ids) || !roomy(c, q)) continue;
      // Its nose points to where they are.
      const yaw = ahead > 0 ? q.yaw : q.yaw + Math.PI, sin = Math.sin(yaw), cos = Math.cos(yaw), wide = handling.sedan.width + 0.55;
      const doors = [[-wide, 0], [wide, 0], [-wide, -1.1], [wide, -1.1]].map(([w, f]): Vec3 => { const x = q.at[0] + cos * w - sin * f, z = q.at[2] - sin * w - cos * f; return [x, W.groundHeight(x, z, q.at[1] + 0.6), z]; }).filter(([x, y, z]) => !W.blocked(x, y + 0.1, z, 0.3, 1.7));
      if (doors.length < lost.length) continue;
      c.act({ vehicle: 'sedan', at: q.at, yaw });
      lost.forEach((p, n) => {
        if (p.vehicle !== null) exit(g, p);
        p.position = doors[n];
        p.velocity = [0, 0, 0];
        p.yaw = g.s.kit[g.s.players.indexOf(p)].frame.yaw = yaw;
        g.events.push({ type: 'brought', player: p.id, yaw });
        counters['over/' + p.id] = (counters['over/' + p.id] ?? 0) + 1;
        counters['behind/' + p.id] = 0;
      });
      return true;
    }
  }
  return false;
}
/** Everybody into the car, whoever has the wheel keeps it. After a restart with her as well, on the street. Otherwise only who has been left far behind, and he comes in one of his own. */
export function together(c: C, all: boolean) {
  const g = host(c), { counters } = c, cars = g.s.vehicles.filter((v) => v.health > 0 && v.held === undefined);
  const car = driven(c).find((v) => v.id === counters['her/car']) ?? driven(c)[0] ?? (all ? cars.find((v) => v.id === (counters['her/car'] ?? truck(c)?.id)) ?? cars[0] : undefined);
  if (!car) return;
  if (all) {
    // On the wheels and in the lane, not where it stood against a wall.
    let best: { at: Vec3; yaw: number } | undefined, near = 60;
    for (const id of homeward(c)) {
      const t = track(roads[id]), n = nearest(t, car.position[0], car.position[2]), p = spotOn(c, t, n, 0, car.position[1]), d = p ? Math.hypot(p.at[0] - car.position[0], p.at[2] - car.position[2]) : 99;
      if (p && d < near) [near, best] = [d, p];
    }
    if (best) [car.position, car.yaw] = [[...best.at], best.yaw];
    car.rotation = [0, Math.sin(car.yaw / 2), 0, Math.cos(car.yaw / 2)];
    car.speed = 0;
    if ((counters.her ?? 0) > 0) [counters.her, counters['her/car'], counters['her/safe'], counters['her/left']] = [1, car.id, c.tick + 20 * 30, c.tick];
    delete counters['her/by'];
    g.s.people = g.s.people.filter((h) => h.id !== 'ybarra');
    counters['pack/next'] = c.tick + 10 * 30;
  }
  for (const p of c.players) {
    if (p.vehicle === car.id || (!all && !(p.health > 0))) continue;
    const far = Math.hypot(p.position[0] - car.position[0], p.position[2] - car.position[2]), k = 'behind/' + p.id;
    counters[k] = far > 70 ? (counters[k] ?? 0) + 1 : 0;
    if (!all) {
      continue;
    }
    if (car.occupants.length >= handling[car.kind].seats) continue;
    counters[k] = 0;
    if (p.vehicle !== null) exit(g, p);
    p.position = [car.position[0], car.position[1] + 0.2, car.position[2]];
    enter(g, p);
    // His picture is black for it, and that of whoever would see him come. Without the word he flew two hundred metres in one step.
    g.events.push({ type: 'brought', player: p.id, yaw: p.yaw });
    counters['seat/' + p.id] = p.vehicle === null ? 0 : p.vehicle + 1;
  }
  // Not every tick: it asks for a dozen lines of sight.
  if (!all && c.tick % 10 === 0) overtakes(c, g.s.players.filter((p) => p.health > 0 && (counters['behind/' + p.id] ?? 0) >= 14 * 30), car);
}
/** A place to begin again from, every half minute that is quiet and in which she is on board. */
export function saves(c: C) {
  const { counters } = c, car = driven(c)[0];
  if (!car || c.tick < (counters['save/next'] ?? c.tick + 1) || counters.her !== 1 || aboard(c, car).some((i) => i !== undefined) || c.players.some((p) => p.health < 55)) {
    counters['save/next'] ??= c.tick + 20 * 30;
    return;
  }
  counters['save/next'] = c.tick + 30 * 30;
  c.act({ checkpoint: true });
}
/** After a restart as well: nobody has to begin again with a wreck. */
export function again(c: C) {
  // The engine says so once. A number that is saved with everything else would say it only the first time.
  if (!host(c).events.some((e) => e.type === 'mission' && e.phase === 'restore')) return;
  if (c.id === 'run' || c.id === 'gold') together(c, true);
  for (const car of host(c).s.vehicles) {
    if (!(car.health > 0)) continue;
    car.health = Math.max(car.health, handling[car.kind].hp * 0.6);
    // And nobody begins again with an axe behind his head.
    if (ours(c, car)) for (const i of aboard(c, car)) if (i !== undefined) thrown(c, i, car, 1);
  }
}
/** Whoever steps out of a moving car beside another one arrives in the other one. */
export function leaps(c: C) {
  const { counters } = c, g = host(c);
  for (const p of c.players) {
    const k = 'seat/' + p.id, last = counters[k];
    counters[k] = p.vehicle === null ? 0 : p.vehicle + 1;
    if (!last || p.vehicle !== null || !(p.health > 0)) continue;
    const from = g.s.vehicles[last - 1];
    const to = g.s.vehicles
      .filter((v) => v !== from && v.health > 0 && v.held === undefined && Math.abs(v.speed) > 2.5 && v.occupants.length < handling[v.kind].seats)
      .map((v) => ({ v, d: Math.hypot(v.position[0] - from.position[0], v.position[2] - from.position[2]) }))
      .filter(({ v, d }) => d < 6.4 && Math.hypot(v.velocity[0] - from.velocity[0], v.velocity[2] - from.velocity[2]) < 11)
      .sort((a, b) => a.d - b.d)[0]?.v;
    if (!to) continue;
    const beside = p.position;
    p.position = [to.position[0], to.position[1] + 0.2, to.position[2]];
    // It does not open: he stands where he got out, not in the middle of it.
    if (!enter(g, p)) { p.position = beside; continue; }
    counters[k] = to.id + 1;
    c.act({ signal: 'leap' });
  }
}
/** Half a metre further towards there, not all of it in one step. `most`: or less than that. */
export function nudged(g: ReturnType<typeof host>, from: Vec3, to: Vec3, most = 0.5): Vec3 {
  const d = Math.hypot(to[0] - from[0], to[2] - from[2]), k = d > most ? most / d : 1, x = from[0] + (to[0] - from[0]) * k, z = from[2] + (to[2] - from[2]) * k;
  return k === 1 ? to : [x, g.world.groundHeight(x, z, from[1] + 0.6), z];
}
/** For the engine a car without one of you in it is parked, and a parked car does not move. This one does: whoever stands in its way is thrown aside. */
export function aside(c: C) {
  const g = host(c);
  for (const car of g.s.vehicles) {
    if (car.occupants.length || !(car.health > 0) || Math.abs(car.speed) < 0.4) continue;
    const s = Math.sin(car.yaw), k = Math.cos(car.yaw), { width } = handling[car.kind];
    for (const p of c.players) {
      if (!(p.health > 0) || p.vehicle !== null || Math.abs(p.position[1] - car.position[1]) > 1.4 || !withinVehicle(car, p.position[0], p.position[2], 0.34)) continue;
      const x = p.position[0] - car.position[0], z = p.position[2] - car.position[2], fore = -x * s - z * k, first = x * k - z * s < 0 ? -1 : 1;
      for (const side of [first, -first]) {
        const [u, , w] = point(car, [side * (width + 0.5), fore, 0]), y = g.world.groundHeight(u, w, car.position[1] + 0.8);
        if (g.world.blocked(u, y, w, 0.31, 1.75)) continue;
        // Out of the way at a run, and not through the corner of a wall.
        const next = nudged(g, p.position, [u, y, w], 0.2);
        if (g.world.blocked(...next, 0.28, 1.75) && !g.world.blocked(...p.position, 0.28, 1.75)) continue;
        p.position = next;
        break;
      }
      if (Math.abs(car.speed) > 4 && c.tick - (c.counters['aside/' + p.id] ?? -99) > 45) {
        c.counters['aside/' + p.id] = c.tick;
        hurt(g, p, 12, [...car.position], true);
        c.act({ signal: 'crew/brushes' });
      }
    }
  }
}
/** How deep two cars are in each other, corners too, and the shortest way out: from the first to the second. */
export function overlap(a: Car, b: Car): [deep: number, x: number, z: number] {
  const dx = b.position[0] - a.position[0], dz = b.position[2] - a.position[2], A = handling[a.kind], B = handling[b.kind];
  const [sa, ca, sb, cb] = [Math.sin(a.yaw), Math.cos(a.yaw), Math.sin(b.yaw), Math.cos(b.yaw)];
  let out: [number, number, number] = [Infinity, 0, 0];
  for (const [x, z] of [[sa, ca], [ca, -sa], [sb, cb], [cb, -sb]]) {
    const off = dx * x + dz * z, deep = A.length * Math.abs(sa * x + ca * z) + A.width * Math.abs(ca * x - sa * z) + B.length * Math.abs(sb * x + cb * z) + B.width * Math.abs(cb * x - sb * z) - Math.abs(off);
    if (deep <= 0) return [0, 0, 0];
    if (deep < out[0]) out = [deep, off < 0 ? -x : x, off < 0 ? -z : z];
  }
  return out;
}
/** Two cars that want to be in the same place. The engine knows walls and people, but not this. */
export function touch(c: C) {
  const g = host(c), cars = g.s.vehicles.filter((v) => v.health > 0 && (v.occupants.length || v.route || Math.abs(v.speed) > 1));
  for (let m = 0; m < cars.length; m++) for (let n = m + 1; n < cars.length; n++) {
    const a = cars[m], b = cars[n], A = handling[a.kind], B = handling[b.kind];
    if (Math.hypot(a.position[0] - b.position[0], a.position[2] - b.position[2]) > A.length + B.length + 0.5 || Math.abs(a.position[1] - b.position[1]) > 2) continue;
    const [deep, nx, nz] = overlap(a, b);
    if (!deep) continue;
    const closing = Math.max(0, (a.velocity[0] - b.velocity[0]) * nx + (a.velocity[2] - b.velocity[2]) * nz);
    const shove = (v: Car, s: number) => {
      const x = v.position[0] + nx * s, z = v.position[2] + nz * s, y = g.world.groundHeight(x, z, v.position[1] + 0.6);
      if (g.world.blocked(x, y + 0.5, z, handling[v.kind].width, 0.8)) return false;
      [v.position[0], v.position[2]] = [x, z];
      return true;
    };
    // Where one has no room the other gives way for both.
    if (!shove(a, -deep / 2)) shove(b, deep);
    else if (!shove(b, deep / 2)) shove(a, -deep / 2);
    // Along their noses: the one behind loses what the one in front gains.
    const along = (v: Car) => -Math.sin(v.yaw) * nx - Math.cos(v.yaw) * nz;
    a.speed -= along(a) * closing * 0.5;
    b.speed += along(b) * closing * 0.5;
    // From the side the nose swings.
    a.yaw += (1 - Math.abs(along(a))) * Math.min(0.05, closing * 0.008) * Math.sign(nx * Math.cos(a.yaw) - nz * Math.sin(a.yaw));
    b.yaw -= (1 - Math.abs(along(b))) * Math.min(0.05, closing * 0.008) * Math.sign(nx * Math.cos(b.yaw) - nz * Math.sin(b.yaw));
    if (closing > 1.5 && c.tick - (c.counters['touch/t'] ?? -99) > 12) {
      c.counters['touch/t'] = c.tick;
      a.health = Math.max(1, a.health - closing * 2.2);
      b.health = Math.max(1, b.health - closing * 2.2);
      c.act({ signal: closing > 6 ? 'cars/crash' : 'cars/touch' });
      // Nobody stands well on a bed when that happens.
      for (const v of [a, b]) for (const i of aboard(c, v)) if (i !== undefined) {
        const key = `on/${g.s.army.view.id[i]}/g`;
        c.counters[key] = Math.max(0.05, c.counters[key] - closing * 0.07);
      }
    }
  }
}

const TOP = 26;
/** A January engine. Flat out into a house would be the end of any car, and this mission is about driving. */
export function limit(c: C) {
  for (const car of driven(c)) if (car.speed > TOP && car.occupants[0] !== THIEF) car.speed = Math.max(TOP, car.speed - 0.7);
}
/** The second truck. He who learned it best drives, and he has only one idea: into you. */
export function rival(c: C, road: RoadId, leaveAt: Vec3) {
  const { counters } = c, g = host(c), mine = driven(c)[0], t = track(roads[road]);
  if (counters.rival === undefined) {
    if (!mine || mine.speed < 5) return;
    // A passenger can look back and a second driver can be a long way
    // behind the first. Leave room for the entire pickup beyond both of
    // them. Near the start of the road wait until it has room to enter.
    const from = nearest(t, mine.position[0], mine.position[2]);
    let at = from - 36, p;
    for (; at >= Math.max(2, from - 78); at -= 2) {
      if (c.players.some(o => Math.hypot(o.position[0] - t.x[at], o.position[2] - t.z[at]) < 68)) continue;
      p = spotOn(c, t, at, 0, climb(c, t, from, at, mine.position[1]));
      if (p) break;
    }
    if (!p) return;
    c.act({ vehicle: 'pickup', at: p.at, yaw: p.yaw, tag: 'rival' });
    const first = g.s.army.view.count, car = c.vehicle('rival')!;
    c.act({ spawn: { unit: 'manAtArms', at: p.at, count: 3, group: 'rivals', contingent: 'redBoar', pose: 'guard', fixed: true } });
    for (let i = first, n = 0; i < g.s.army.view.count; i++, n++) board(c, i, car, n);
    car.speed = mine.speed;
    counters.rival = c.tick;
    counters['rival/at'] = at;
    c.act({ signal: 'rival/horn' });
    c.act(lines.rival);
    return;
  }
  const car = c.vehicle('rival');
  if (!car || !(car.health > 0) || !mine) return;
  const crew = aboard(c, car);
  if (crew[0] === undefined || car.occupants.length) {
    delete car.route;
    if (mark(c, 'rival/out')) c.act({ signal: 'rival/out' });
    return;
  }
  const here = counters['rival/at'], yours = nearest(t, mine.position[0], mine.position[2]), gap = (yours - here) * 2;
  // Near her house he has lost: he brakes on his own side of the street and stays there. His own place as a goal has no direction: he turned north with his foot down, and drove through a tree.
  if (counters['rival/ends'] !== undefined || Math.hypot(car.position[0] - leaveAt[0], car.position[2] - leaveAt[2]) < 40) {
    counters['rival/ends'] ??= c.tick;
    counters['rival/at'] = steer(car, roads[road], here, 0, around(road, here) ?? -2.2);
    return;
  }
  const side = Math.sin((c.tick - counters.rival) / 50) > 0 ? 1 : -1, level = Math.abs(gap) < 4;
  // Up to your door, then over.
  counters['rival/at'] = steer(car, roads[road], here, Math.max(5, Math.min(23, mine.speed + (gap > 0 ? Math.min(7, 1 + gap * 0.3) : gap * 0.6))), around(road, here) ?? (level ? side * 0.9 : side * 3.2));
  const hop = level && Math.hypot(car.position[0] - mine.position[0], car.position[2] - mine.position[2]) < 4.6;
  counters['rival/hop'] = hop ? (counters['rival/hop'] ?? 0) + 1 : 0;
  if (counters['rival/hop'] === 20) c.act({ signal: 'riders/stands' });
  if (counters['rival/hop'] > 50) {
    const next = [1, 2, 3].map((s) => crew[s]).find((i) => i !== undefined), slot = room(c, mine);
    counters['rival/hop'] = -120;
    if (next !== undefined && slot && may(c, 1)) {
      forget(c, g.s.army.view.id[next]);
      board(c, next, mine, slot);
    }
  }
}
/** What is left of them goes on foot. */
export const disband = (c: C) => {
  const g = host(c), v = g.s.army.view;
  for (let i = 0; i < v.count; i++) if (g.s.army.hp[i] > 0 && c.counters['on/' + v.id[i]] === undefined && c.counters['ride/' + v.id[i]] === undefined && v.pose[i]) loose(g, i);
};
export { ours, TRUCK };
