import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { anim } from '../../../src/sim/state.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { withinVehicle } from '../../../src/shared/vehicle.ts';
import { aboard, driven, forget, loose, own, saddle, ours, point, type Car } from './bed.ts';
import { areas, HALVES, homeward, OUT, roads } from './places.ts';
import { truck } from './crew.ts';
import { spotOn, street } from './riders.ts';
import { nearest, track } from './wheel.ts';
import { lines } from './lines.ts';

// Mrs. Ybarra of Holland Street, seventy-one. She set out by herself for her insulin, and they put her in a trunk. The
// cooler has been an arm's length away from her all the time. From the moment the lid opens the load has an opinion.
type C = MissionContext;
/** trunk: still in it. car: on a car, with the cooler on her knees. taken: before a rider's saddle. road: on her own feet. */
export const HER = { trunk: 0, car: 1, taken: 2, road: 3 } as const;
const NAME = 'ybarra';
const state = (c: C) => c.counters.her ?? HER.trunk;
const carOf = (c: C): Car | undefined => host(c).s.vehicles[c.counters['her/car']];
/** Where she sits: on the trunk she came out of, looking back at whoever follows, or on the back seat. */
export const lap = (car: Car): Vec3 => point(car, car.kind === 'pickup' ? [0, -1.1, 0.95] : [0.42, -0.62, 0.32]);
const thief = (c: C) => {
  const a = host(c).s.army;
  for (let i = 0; i < a.view.count; i++) if (a.view.id[i] === c.counters['her/by']) return a.hp[i] > 0 ? i : -1;
  return -1;
};
export function her(c: C): Vec3 {
  const g = host(c), car = carOf(c), s = state(c);
  if (s === HER.car && car) return lap(car);
  if (s === HER.taken) {
    const i = thief(c), v = g.s.army.view;
    if (i >= 0) return [v.x[i], v.y[i] + 1, v.z[i]];
  }
  return c.person(NAME)?.position ?? truck(c)?.position ?? areas.porch.center;
}
const seat = (c: C, car: Car) => {
  const g = host(c), k = g.s.people.findIndex((p) => p.id === NAME);
  if (k >= 0) g.s.people.splice(k, 1);
  c.counters.her = HER.car;
  c.counters['her/car'] = car.id;
};
/** Beside the street and not in somebody's hallway, wherever the car ended. */
const kerb = (c: C, at: Vec3): Vec3 => {
  const g = host(c), { t, at: n, off } = here(c, at);
  // Not into a wreck or a wall either: there she stood for ever. On her feet, with room to take a step.
  const free = ([x, y, z]: Vec3) => {
    const h = g.world.groundHeight(x, z, y + 1.5);
    return Math.abs(h - y) < 2 && !g.world.blocked(x, h, z, 0.45, 1.7) && !g.s.vehicles.some((v) => Math.hypot(v.position[0] - x, v.position[2] - z) < 6 && withinVehicle(v, x, z, 0.5));
  };
  if ((off < 5 || off > 60) && free(at)) return at;
  if (off < 5 || off > 60) for (const r of [2, 3.2, 4.6, 6.5]) for (let k = 0; k < 8; k++) {
    const x = at[0] + r * Math.sin(k * 0.785), z = at[2] + r * Math.cos(k * 0.785), p: Vec3 = [x, g.world.groundHeight(x, z, at[1] + 1.5), z];
    if (free(p)) return p;
  }
  for (const k of [0, 2, -2, 4, -4, 7]) for (const side of [3.2, -3.2]) {
    const p = spotOn(c, t, n + k, side, at[1]);
    if (p && free(p.at)) return p.at;
  }
  return at;
};
const stand = (c: C, from: Vec3) => {
  const g = host(c), at = kerb(c, from), y = g.world.groundHeight(at[0], at[2], at[1] + 1.5);
  c.counters.her = HER.road;
  c.counters['her/down'] = c.tick;
  if (!c.person(NAME)) c.act({ person: NAME, kind: 'neighbour', at: [at[0], y, at[2]] });
};
/** What she has to do so that an act can begin with her on board. */
export function ready(c: C) {
  if (state(c) !== HER.trunk) return;
  const g = host(c), car = driven(c)[0] ?? truck(c) ?? g.s.vehicles.find((v) => v.health > 0);
  if (car) seat(c, car);
  mark(c, 'knock');
  mark(c, 'lid');
}
/** On the way home she is taken once, by whoever gets to her first, and with friends twice. After that they only want the car. */
export const wanted = (c: C) => c.id !== 'run' || (c.counters['her/took'] ?? 0) < (c.players.length > 1 ? 2 : 1);
/** Two hands under her arms, and over to the horse that has kept up all this time. */
export function takes(c: C) {
  return (i: number, car: Car) => {
    if (state(c) !== HER.car || c.counters['her/car'] !== car.id || (c.counters['her/safe'] ?? 0) > c.tick || !wanted(c)) return false;
    const g = host(c), v = g.s.army.view, id = v.id[i], { t, at, side } = street(c, car);
    // On the side he came from, and beside the car, wherever on the street that is.
    const right = (v.x[i] - car.position[0]) * Math.cos(car.yaw) - (v.z[i] - car.position[2]) * Math.sin(car.yaw) < 0 ? -1 : 1;
    let lane = side + right * 3.3, p = spotOn(c, t, at + 1, lane, car.position[1]);
    if (!p) p = spotOn(c, t, at + 1, (lane = side - right * 3.3), car.position[1]);
    if (!p) return false;
    forget(c, id);
    // Clear of your bumper until he has pulled away.
    g.s.army.deck[i] = car.id + 1;
    saddle(g, i, true);
    [v.x[i], v.y[i], v.z[i]] = p.at;
    c.counters.her = HER.taken;
    c.counters['her/was'] = 1;
    c.counters['her/took'] = (c.counters['her/took'] ?? 0) + 1;
    c.counters['her/by'] = id;
    c.counters['her/at'] = at + 1;
    c.counters['her/lane'] = lane;
    c.counters['her/pace'] = Math.max(12, car.speed + 7);
    c.counters['her/since'] = c.tick;
    c.act({ signal: 'guest/taken' });
    if (mark(c, 'said/taken')) c.act(lines.taken);
    return true;
  };
}
/** The way home from anywhere: the street that is nearest, always towards the west. */
function here(c: C, at: Vec3) {
  const all = homeward(c).map((id) => {
    const t = track(roads[id]), n = nearest(t, at[0], at[2]);
    return { id, t, at: n, off: Math.hypot(t.x[n] - at[0], t.z[n] - at[2]) };
  });
  return all.reduce((a, b) => (b.off < a.off - 0.5 ? b : a));
}
/** Seconds until a horse with two on it has had enough: with friends, and alone, where nobody else can drive on. */
const LASTS = 60, LASTS_ALONE = 32;
function gallop(c: C) {
  const { counters } = c, g = host(c), a = g.s.army, v = a.view, i = thief(c);
  if (i < 0) {
    const k = a.view.id.indexOf(counters['her/by']);
    stand(c, k >= 0 && k < v.count ? [v.x[k], v.y[k], v.z[k]] : her(c));
    c.act({ signal: 'guest/falls' });
    return;
  }
  own(g, i);
  const clear = c.tick - counters['her/since'] > 75;
  if (clear) a.deck[i] = 0;
  else a.deck[i] = (counters['her/car'] ?? 0) + 1;
  saddle(g, i, true);
  v.anim[i] = anim.mountedCharge;
  v.phase[i] = (c.tick % 14) / 14;
  const p = c.nearest([v.x[i], v.y[i], v.z[i]]), far = p ? Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) : 99, s = here(c, [v.x[i], v.y[i], v.z[i]]);
  // Two on one horse. It is fast for a while.
  const pace = (counters['her/pace'] = Math.max(9.5, counters['her/pace'] - (counters['her/pace'] > 17 ? 0.09 : 0.022))), run = far > 70 ? 4 : pace;
  if (counters['her/road'] !== s.t.x.length || Math.abs(counters['her/at'] - s.at) > 12) counters['her/at'] = s.at;
  counters['her/road'] = s.t.x.length;
  // At the end of the street he turns round and stands. He has run out of town.
  const at = Math.min(s.t.x.length - 3, counters['her/at'] + run / 60), q = spotOn(c, s.t, at, (counters['her/lane'] ?? 0) * Math.max(0, 1 - Math.max(0, c.tick - counters['her/since'] - 60) / 60) + (clear ? Math.sin(c.tick / 40) * 1.6 : 0), v.y[i]);
  counters['her/at'] = at;
  if (q) {
    v.x[i] += (q.at[0] - v.x[i]) * 0.3;
    v.z[i] += (q.at[2] - v.z[i]) * 0.3;
    v.y[i] += (q.at[1] - v.y[i]) * 0.5;
    v.yaw[i] = q.yaw;
  }
  // On foot: a hand on her coat is enough. And nobody is hunted for ever: in the end he puts her down and is glad.
  const walker = clear && c.players.some((o) => o.health > 0 && o.vehicle === null && Math.hypot(o.position[0] - v.x[i], o.position[2] - v.z[i]) < 5);
  counters['her/pull'] = walker ? (counters['her/pull'] ?? 0) + 1 : 0;
  if (counters['her/pull'] > 45 || c.tick - counters['her/since'] > (c.players.length > 1 ? LASTS : LASTS_ALONE) * 30) {
    delete counters['her/by'];
    counters['her/pull'] = 0;
    loose(g, i);
    saddle(g, i, true);
    stand(c, [v.x[i], v.y[i], v.z[i]]);
    counters['her/safe'] = c.tick + 25 * 30;
    c.act({ signal: 'guest/falls' });
    return;
  }
  // Beside him, with a hand free: whoever is not driving can simply take her back. The driver has to slow him down.
  const beside = !clear ? undefined : driven(c).find((o) => Math.hypot(o.position[0] - v.x[i], o.position[2] - v.z[i]) < 4.2);
  counters['her/reach'] = beside ? (counters['her/reach'] ?? 0) + (beside.occupants.length > 1 ? 2 : 1) : 0;
  if (beside && counters['her/reach'] === 2) c.act({ signal: 'guest/reaches' });
  if (beside && counters['her/reach'] > 50) {
    delete counters['her/by'];
    saddle(g, i, true);
    a.steady[i] = a.calm[i] = a.passive[i] = 0;
    c.act({ group: a.groups[a.group[i]], pose: 'join' });
    seat(c, beside);
    counters['her/safe'] = c.tick + 25 * 30;
    c.act({ signal: 'guest/back' });
    if (mark(c, 'said/back')) c.act(lines.back);
  }
}
/** What the screen says one is doing. As long as somebody has her, that. */
function goal(c: C) {
  const g = host(c), o = g.s.objective, act = g.mission.acts?.find((a) => a.id === c.id);
  if (o && act?.goal) o.goal = state(c) === HER.taken ? 'Get her back' : act.goal;
}
/** She has lived here for forty years, and she sees everything there is beside the road. */
const SEES = { 'life/guard/shows': lines.crossing, 'life/jury/3': lines.shields, 'life/mare/runs': lines.mare } as const;
function talks(c: C) {
  for (const e of host(c).events) if (e.type === 'mission' && e.phase in SEES && mark(c, 'said/' + e.phase)) c.act(SEES[e.phase as keyof typeof SEES]);
}
/** For riders who reach for her straight from the saddle. */
export const grab = (c: C) => ({
  can: (car: Car) => state(c) === HER.car && c.counters['her/car'] === car.id && (c.counters['her/safe'] ?? 0) <= c.tick && wanted(c),
  do: takes(c),
});
/** For the stage: where she is, and whether she is out of the trunk. Nobody can use it. */
const show = (c: C) => {
  const p = c.prop('her');
  if (!p) return;
  p.active = state(c) !== HER.trunk;
  p.position = [...her(c)];
};
/** Whose way the goal shows. There is one goal for everybody, so it stays with one of them: whoever drives her, or else whoever was nearest, until somebody else is much nearer. */
function guide(c: C, to: Vec3) {
  const { counters } = c, up = c.players.filter((p) => p.health > 0), car = state(c) === HER.car ? carOf(c) : undefined;
  const driver = car && up.find((p) => p.vehicle === car.id);
  if (driver) return driver;
  const far = (p: { position: Vec3 }) => Math.hypot(p.position[0] - to[0], p.position[2] - to[2]);
  const near = up.reduce<(typeof up)[number] | undefined>((a, b) => (a && far(a) <= far(b) ? a : b), undefined), kept = up.find((p) => p.id + 1 === counters['goal/of']);
  // Somebody who has just gone down gets up again. The mark waits for him a moment.
  if (kept) counters['goal/up'] = c.tick;
  else if (counters['goal/of'] && c.tick - (counters['goal/up'] ?? 0) < 240) return c.players.find((p) => p.id + 1 === counters['goal/of']) ?? near;
  const one = kept && near && far(near) > far(kept) - 60 ? kept : near;
  if (one) counters['goal/of'] = one.id + 1;
  return one;
}
/** Farther than a street can be seen the goal is the street itself: a point on it, that far ahead of you, whichever street you are on. */
const SEEN = 62, LEAD = 20;
/** How far ahead on a road between houses: as far as the straight line there stays on it. Otherwise the mark leads into the wall of the corner. */
function inSight(t: ReturnType<typeof track>, n: number, way: number) {
  for (let far = 7; far <= LEAD; far++) {
    const k = Math.max(0, Math.min(t.x.length - 1, n + way * far)), dx = t.x[k] - t.x[n], dz = t.z[k] - t.z[n], d = Math.hypot(dx, dz) || 1;
    for (let j = 1; j < far; j++) {
      const i = Math.max(0, Math.min(t.x.length - 1, n + way * j));
      if (Math.abs((t.x[i] - t.x[n]) * dz - (t.z[i] - t.z[n]) * dx) / d > 2.5) return far - 1;
    }
  }
  return LEAD;
}
/** Metres from the middle of the street from which on the mark first of all leads back onto it. */
const BESIDE = 5;
/** Near, but round the corner: on the new way home the straight line there would go through a house. */
function corner(c: C, from: Vec3, to: Vec3) {
  if (!c.counters['garage/back']) return false;
  const t = track(roads.home), n = nearest(t, from[0], from[2]), aim = nearest(t, to[0], to[2]);
  if (Math.hypot(t.x[n] - from[0], t.z[n] - from[2]) > 14 || Math.hypot(t.x[aim] - to[0], t.z[aim] - to[2]) > 14) return false;
  return Math.abs(aim - n) > inSight(t, n, aim < n ? -1 : 1);
}
/** Back onto the street, but not through the wall of a front garden: the nearest point of it with nothing between. */
function open(c: C, t: ReturnType<typeof track>, n: number, way: number, from: Vec3) {
  const W = host(c).world;
  for (let k = 0; k <= 24; k++) {
    const i = n + (k % 2 ? way : -way) * Math.ceil(k / 2), dx = t.x[i] - from[0], dz = t.z[i] - from[2], d = Math.hypot(dx, dz);
    let y = from[1], free = d < 40;
    for (let m = 1.5; free && m < d; m += 0.8) {
      const x = from[0] + (dx * m) / d, z = from[2] + (dz * m) / d;
      y = W.groundHeight(x, z, y + 0.6);
      free = !W.blocked(x, y + 0.5, z, 0.7, 0.8);
    }
    if (free) return i;
  }
  return n + way * Math.min(5, inSight(t, n, way));
}
export function lane(c: C, to: Vec3, end: 'west' | 'thief' | 'any' = 'west'): Vec3 {
  const p = guide(c, to), g = host(c);
  if (!p || (Math.hypot(p.position[0] - to[0], p.position[2] - to[2]) < SEEN && !corner(c, p.position, to))) return to;
  // Back to something that stands still: straight there, whichever way the street goes.
  if (end === 'any') return to;
  const past = (p.position[0] - areas.wall.center[0]) * OUT[0] + (p.position[2] - areas.wall.center[2]) * OUT[1] > 0;
  let best: { x: number; z: number; off: number } | undefined;
  // On this side of the wall, or back through it to somebody who is still on the other.
  const over = (to[0] - areas.wall.center[0]) * OUT[0] + (to[2] - areas.wall.center[2]) * OUT[1] > 0;
  if (past && !over && Math.hypot(p.position[0] - areas.wall.center[0], p.position[2] - areas.wall.center[2]) < 40) return [...areas.before.center];
  for (const id of end === 'thief' ? (['river'] as const) : past ? (['out'] as const) : homeward(c).filter((r) => r !== 'out')) {
    const t = track(roads[id]), n = nearest(t, p.position[0], p.position[2]), off = Math.hypot(t.x[n] - p.position[0], t.z[n] - p.position[2]), aim = nearest(t, to[0], to[2]), way = aim < n - 6 ? -1 : 1, at = Math.max(0, Math.min(t.x.length - 1, n + way * (off > 25 ? 4 : off > BESIDE && id === 'home' ? (open(c, t, n, way, p.position) - n) * way : inSight(t, n, way))));
    if (!best || off < best.off - 1) best = { x: t.x[at], z: t.z[at], off };
  }
  // A wagon stands across one half there. The mark is on the other half.
  for (const [x, , z, yaw] of HALVES) if (Math.hypot(x - best!.x, z - best!.z) < 16) {
    const side = Math.sign((x - best!.x) * -Math.cos(yaw) + (z - best!.z) * Math.sin(yaw)) || 1;
    best!.x += Math.cos(yaw) * side * 2.4;
    best!.z -= Math.sin(yaw) * side * 2.4;
    break;
  }
  return [best!.x, g.world.groundHeight(best!.x, best!.z, p.position[1] + 6), best!.z];
}
/** Metres from her within which a car that is driven comes back for her. */
const PICKS = 150;
/** Where to, with her and without: to her, with her to the nearest car, and in the car to the end of this part. */
export function toward(c: C, goal: keyof typeof areas): Vec3 {
  const t = truck(c);
  // Still in the trunk, and you have walked away from it. Something there is knocking.
  if (state(c) === HER.trunk && t && !ours(c, t)) return lane(c, [...t.position], 'any');
  // She sits in it, and nobody is at the wheel. Then that is the way: back into it.
  const parked = state(c) === HER.car ? carOf(c) : undefined;
  if (parked && parked.health > 0 && !ours(c, parked) && !driven(c).length) return lane(c, [...parked.position], 'any');
  if (state(c) === HER.car || state(c) === HER.trunk) return lane(c, areas[goal].center);
  const p = state(c) === HER.road ? c.person(NAME) : undefined;
  // Somebody of yours is driving near her: she is where that car has to go, also while she walks behind somebody. The end of the street would only lead it away from her again.
  if (p?.mode !== 'follow' || driven(c).some((v) => v.occupants.length < 4 && Math.hypot(v.position[0] - p.position[0], v.position[2] - p.position[2]) < PICKS)) return lane(c, her(c));
  const far = (v: Car) => Math.hypot(v.position[0] - p.position[0], v.position[2] - p.position[2]);
  const car = host(c).s.vehicles.filter((v) => v.health > 0 && far(v) < 70 && Math.abs(v.speed) < 3).sort((a, b) => far(a) - far(b))[0];
  return car ? [...car.position] : lane(c, areas[goal].center);
}
export function guest(c: C) {
  const { counters } = c, g = host(c), t = truck(c), s = state(c);
  show(c);
  goal(c);
  if (s === HER.car) talks(c);
  if (s === HER.trunk) {
    if (!t || counters.stolen === undefined) return;
    // Nobody has time to listen as long as somebody is standing on it.
    if (!ours(c, t) && (aboard(c, t)[0] !== undefined || !c.near([...t.position], 25))) return;
    if (!aboard(c, t).some((i) => i !== undefined) && mark(c, 'knock')) c.act({ signal: 'trunk/knock' });
    const k = since(c, 'knock');
    if (k > 1.4 && mark(c, 'said/knock')) c.act(lines.knock);
    if (k > 4.2 && mark(c, 'lid')) {
      c.act({ signal: 'trunk/opens' });
      c.act(lines.trunk);
      if (t.health > 0) seat(c, t);
      else stand(c, point(t, [2.2, -1, 0]));
      // As long as she needs to say who she is. The first ones who come already want her.
      counters['her/safe'] = c.tick + 14 * 30;
    }
    return;
  }
  if (s === HER.taken) return gallop(c);
  if (s === HER.car) {
    const car = carOf(c)!;
    if (car.health > 0 && ours(c, car)) {
      counters['her/left'] = c.tick;
      return;
    }
    // Everybody has got out. She gives them a moment, then she gets out as well.
    if (!(car.health > 0) || (Math.abs(car.speed) < 1 && c.tick - (counters['her/left'] ?? 0) > 150)) stand(c, point(car, [2, -0.6, 0]));
    return;
  }
  const p = c.person(NAME);
  if (!p) return stand(c, her(c));
  // Only if nobody stops. In a car it is over in a moment, and then she has something else to say.
  if (counters['her/was'] && c.tick - (counters['her/down'] ?? c.tick) === 45 && mark(c, 'said/down')) c.act(lines.down);
  // Stop beside her, and she is in before you have opened the door.
  const lift = driven(c).find((o) => Math.abs(o.speed) < 6 && o.occupants.length < 4 && Math.hypot(o.position[0] - p.position[0], o.position[2] - p.position[2]) < 7);
  if (lift) {
    seat(c, lift);
    counters['her/safe'] = c.tick + 20 * 30;
    c.act({ signal: 'guest/back' });
    if (counters['her/was'] && mark(c, 'said/back')) c.act(lines.back);
    return;
  }
  // One stands right there and nobody sits in it: she does not wait for the door to be held.
  const free = !driven(c).length && c.players.some((q) => q.health > 0 && Math.hypot(q.position[0] - p.position[0], q.position[2] - p.position[2]) < 14) ? g.s.vehicles.find((o) => o.health > 60 && o.held === undefined && o.kind !== 'horse' && Math.abs(o.speed) < 1 && Math.hypot(o.position[0] - p.position[0], o.position[2] - p.position[2]) < 8) : undefined;
  if (free && c.tick - (counters['her/down'] ?? 0) > 60) {
    seat(c, free);
    // Long enough for somebody to come to the wheel.
    [counters['her/left'], counters['her/safe']] = [c.tick + 25 * 30, c.tick + 35 * 30];
    c.act({ signal: 'guest/back' });
    return;
  }
  // A car that has slowed down for her: she does not wait until it is at her feet.
  const slow = driven(c).find((o) => Math.abs(o.speed) < 11 && o.occupants.length < 4 && Math.hypot(o.position[0] - p.position[0], o.position[2] - p.position[2]) < 32);
  if (slow && p.mode !== 'follow') c.act({ person: NAME, mode: 'follow', player: slow.occupants[0] });
  // She comes along when you are near, and she does not give up because you walk faster.
  const walker = slow ? c.players.find((q) => q.id === slow.occupants[0]) : c.players.find((q) => q.health > 0 && q.vehicle === null && Math.hypot(q.position[0] - p.position[0], q.position[2] - p.position[2]) < (p.mode === 'follow' ? 80 : 30));
  if (walker && p.mode !== 'follow') c.act({ person: NAME, mode: 'follow', player: walker.id });
  else if (!walker && p.mode === 'follow') c.act({ person: NAME, mode: 'wait' });
  // She has tried a door that does not open. Out again.
  const far = walker ? Math.hypot(walker.position[0] - p.position[0], walker.position[2] - p.position[2]) : 0, moved = Math.hypot(p.position[0] - (counters['her/px'] ?? 0), p.position[2] - (counters['her/pz'] ?? 0)) > 1.5;
  if (far < 7 || moved) {
    [counters['her/px'], counters['her/pz']] = [p.position[0], p.position[2]];
    counters['her/still'] = c.tick;
  } else if (c.tick - (counters['her/still'] ?? c.tick) > 120) {
    p.position = [...kerb(c, p.position)];
    counters['her/still'] = c.tick;
  }
}
