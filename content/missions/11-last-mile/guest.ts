import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { anim } from '../../../src/sim/state.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { handling, withinVehicle } from '../../../src/shared/vehicle.ts';
import { hidden } from '../../../src/sim/director.ts';
import { aboard, driven, forget, loose, own, saddle, ours, point, type Car } from './bed.ts';
import { areas, HALVES, homeward, OUT, passenger, roads, type RoadId } from './places.ts';
import { truck } from './crew.ts';
import { crush, ride as step } from './reins.ts';
import { may } from './alone.ts';
import { lost } from './lost.ts';
import { LED, onStreet, pack, riding, ROADS, spotOn, street } from './riders.ts';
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
export const lap = (car: Car): Vec3 => {
  const [side, up, back] = passenger(car.kind);
  return point(car, [side, -back, up]);
};
const room = (car: Car) => handling[car.kind].seats > 1 && car.occupants.length < handling[car.kind].seats;
// She is drawn by the stage, outside the player list. Close the last
// place to other boarders while she occupies it, including on the bike.
function reserve(c: C, car: Car) {
  if (car.occupants.length + 1 < handling[car.kind].seats) return;
  const key = 'shut/' + car.id;
  c.counters[key] = Math.max(c.counters[key] ?? 0, c.tick + 1);
}
const thief = (c: C) => {
  const a = host(c).s.army;
  for (let i = 0; i < a.view.count; i++) if (a.view.id[i] === c.counters['her/by']) return a.hp[i] > 0 ? i : -1;
  return -1;
};
/** Where she was a moment ago. */
const last = ({ counters: k }: C): Vec3 | undefined => (k['her/x'] === undefined ? undefined : [k['her/x'], k['her/y'], k['her/z']]);
export function her(c: C): Vec3 {
  const g = host(c), car = carOf(c), s = state(c);
  if (s === HER.car && car) return lap(car);
  if (s === HER.taken) {
    const i = thief(c), v = g.s.army.view;
    if (i >= 0) return [v.x[i], v.y[i] + 1, v.z[i]];
  }
  // Nobody has her and she is nowhere to be seen: then where she was last. The truck they began with is a wreck by now, a kilometre back.
  return c.person(NAME)?.position ?? last(c) ?? truck(c)?.position ?? areas.porch.center;
}
const seat = (c: C, car: Car) => {
  const g = host(c), k = g.s.people.findIndex((p) => p.id === NAME);
  if (k >= 0) g.s.people.splice(k, 1);
  c.counters.her = HER.car;
  c.counters['her/car'] = car.id;
  reserve(c, car);
};
/** Beside the street and not in somebody's hallway, wherever the car ended. */
const kerb = (c: C, at: Vec3, dismount = false): Vec3 => {
  const g = host(c), { t, at: n, off } = here(c, at);
  // Not into a wreck or a wall either: there she stood for ever. On her feet, with room to take a step.
  const free = ([x, y, z]: Vec3) => {
    const h = g.world.groundHeight(x, z, y + 1.5);
    return Math.abs(h - y) < 2 && !g.world.blocked(x, h, z, 0.45, 1.7) && !g.s.vehicles.some((v) => Math.hypot(v.position[0] - x, v.position[2] - z) < 6 && withinVehicle(v, x, z, 0.5));
  };
  // The kerb may be a long walk away. When both doors are blocked
  // look for a foothold beside the wreck first, even off the road.
  if (dismount) {
    for (const r of [0.45, 0.9, 1.35, 1.8, 2.25, 2.7, 3.15]) for (let i = 0; i < 16; i++) {
      const x = at[0] + r * Math.sin(i * Math.PI / 8), z = at[2] + r * Math.cos(i * Math.PI / 8);
      const h = g.world.groundHeight(x, z, at[1] + 0.65);
      if (Math.abs(h - at[1]) < 0.7 && free([x, h, z])) return [x, h, z];
    }
  }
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
/** A car stands there, whole or burnt. */
const parked = (c: C, x: number, z: number) => host(c).s.vehicles.some((v) => Math.hypot(v.position[0] - x, v.position[2] - z) < 6 && withinVehicle(v, x, z, 0.5));
/** The engine leads whoever follows straight on. She goes round what is parked there, a hand on its side, and not through it. */
function clears(c: C, at: Vec3) {
  const g = host(c), M = 0.36;
  for (const v of g.s.vehicles) {
    if (Math.abs(v.speed) > 2 || Math.abs(v.position[1] - at[1]) > 2 || !withinVehicle(v, at[0], at[2], M)) continue;
    const h = handling[v.kind], dx = at[0] - v.position[0], dz = at[2] - v.position[2], s = 2 * v.rotation[1] * v.rotation[3], k = 1 - 2 * v.rotation[1] ** 2, side = dx * k - dz * s, end = dx * s + dz * k;
    const a = h.width + M - Math.abs(side), b = h.length + M - Math.abs(end), [u, w] = a < b ? [Math.sign(side || 1) * Math.min(a, 0.2), 0] : [0, Math.sign(end || 1) * Math.min(b, 0.2)], x = at[0] + u * k + w * s, z = at[2] - u * s + w * k;
    // Whoever is in it already, because it was pushed over her, may leave it.
    if (!g.world.blocked(x, at[1] + 0.15, z, 0.25, 1.5) || g.world.blocked(at[0], at[1] + 0.15, at[2], 0.25, 1.5)) [at[0], at[2]] = [x, z];
  }
}
/** She is on her feet where she got down, and walks to the kerb from there. Only where there is no room for her feet she stands a step farther on. */
const stand = (c: C, from: Vec3) => {
  const g = host(c), y = g.world.groundHeight(from[0], from[2], from[1] + 1), here = !g.world.blocked(from[0], y + 0.15, from[2], 0.3, 1.6) && Math.abs(y - from[1]) < 2 && !parked(c, from[0], from[2]), to = kerb(c, [from[0], y, from[2]]);
  const at = here ? [from[0], y, from[2]] as Vec3 : kerb(c, [from[0], y, from[2]], true);
  c.counters.her = HER.road;
  c.counters['her/down'] = c.tick;
  [c.counters['her/x'], c.counters['her/y'], c.counters['her/z']] = at;
  if (c.person(NAME)) return;
  c.act({ person: NAME, kind: 'neighbour', at: [at[0], g.world.groundHeight(at[0], at[2], at[1] + 1.5), at[2]] });
  if (Math.hypot(to[0] - at[0], to[2] - at[2]) > 0.5) c.act({ person: NAME, to, pace: 'run' });
};
/** Beside that car, on the side where there is room for her, or as near to somebody as it goes. */
const door = (c: C, car: Car, near: Vec3): Vec3 => {
  const g = host(c), wide = handling[car.kind].width + 0.55, all = [1, -1].map((side) => point(car, [side * wide, -0.6, 0]))
    .sort((a, b) => Math.hypot(a[0] - near[0], a[2] - near[2]) - Math.hypot(b[0] - near[0], b[2] - near[2]));
  return all.find(([x, y, z]) => !g.world.blocked(x, g.world.groundHeight(x, z, y + 1) + 0.15, z, 0.3, 1.6) && !parked(c, x, z)) ?? all[0];
};
/** Metres a second, and metres from the middle of a car at which her hand is on it. */
const HURRIES = 4.2, REACH = 3.3;
/** She goes to that car on her own feet and gets in. True as soon as she sits in it. */
function getsIn(c: C, car: Car) {
  const g = host(c), p = c.person(NAME)!, at = p.position, [x, , z] = door(c, car, at), dx = x - at[0], dz = z - at[2], d = Math.hypot(dx, dz);
  if (d < 0.6 || Math.hypot(car.position[0] - at[0], car.position[2] - at[2]) < REACH) {
    seat(c, car);
    return true;
  }
  const step = Math.min(d, HURRIES / 30), u = at[0] + (dx / d) * step, w = at[2] + (dz / d) * step, y = g.world.groundHeight(u, w, at[1] + 0.6);
  if (g.world.blocked(u, y + 0.15, w, 0.25, 1.5) || Math.abs(y - at[1]) > 0.6) {
    // Round it, along the ways everybody goes.
    if (c.tick % 30 === 0) c.act({ person: NAME, to: [x, car.position[1], z], pace: 'run' });
    return false;
  }
  c.act({ person: NAME, mode: 'wait' });
  p.position = [u, y, w];
  return false;
}
// At the wagons she may arrive in a sedan and leave driving the pickup.
// Keep the walking person until she can actually reach the new door.
export function changeTrucks(c: C, pickup: Car) {
  const old = carOf(c);
  if (state(c) === HER.car && old && old.id !== pickup.id) {
    stand(c, door(c, old, pickup.position));
    return false;
  }
  const p = c.person(NAME);
  if (!p || state(c) !== HER.road) return true;
  const g = host(c), k = c.counters;
  const distance = Math.hypot(p.position[0] - pickup.position[0], p.position[2] - pickup.position[2]);
  if (distance < REACH) return getsIn(c, pickup);
  // The direct step into a parked car and the push back out cancel each
  // other. Leave the detour to errands, including its way round the corners.
  if (k['hers/walked'] === undefined || distance < k['hers/walked'] - 0.5) {
    k['hers/walked'] = distance;
    k['hers/progress'] = c.tick;
  }
  if (since(c, 'hers/progress') >= 2 || k['hers/detour'] !== undefined) {
    if (!g.s.errands[NAME] && (k['hers/detour'] === undefined || since(c, 'hers/detour') >= 1)) {
      k['hers/detour'] = c.tick;
      c.act({ person: NAME, to: door(c, pickup, p.position), pace: 'run' });
    }
    return false;
  }
  clears(c, p.position);
  return getsIn(c, pickup);
}

/** What she has to do so that an act can begin with her on board. */
export function ready(c: C) {
  if (state(c) !== HER.trunk) return;
  const g = host(c), car = driven(c).find(room) ?? truck(c) ?? g.s.vehicles.find((v) => v.health > 0 && room(v));
  if (car) seat(c, car);
  mark(c, 'knock');
  mark(c, 'lid');
}
/** On the way home she is taken once, by whoever gets to her first, and with friends twice. After that they only want the car. */
export const wanted = (c: C) => c.id !== 'run' || (c.counters['her/took'] ?? 0) < (c.players.length > 1 ? 2 : 1);
const HORSE = 'her/horse';
/** Somebody in the saddle, level with that car. */
function beside(c: C, car: Car) {
  const { army: a } = host(c).s, v = a.view;
  let best = -1, near = 4.5;
  for (let i = 0; i < v.count; i++) {
    const d = Math.hypot(v.x[i] - car.position[0], v.z[i] - car.position[2]);
    if (a.hp[i] > 0 && c.counters['ride/' + v.id[i]] !== undefined && d < near) [best, near] = [i, d];
  }
  return best;
}
/** Seconds between two calls. As long as one of them is on his way nobody else is needed. Alone there are never more than two at you: the one who calls strikes nobody meanwhile (`waits`), so there is room for the other. */
const CALLS = 12;
function calls(c: C, car: Car) {
  const { counters } = c;
  if (riding(c) || c.tick - (counters['her/calls'] ?? -1e9) < CALLS * 30 || !may(c, 0)) return;
  counters['her/calls'] = c.tick;
  pack(c, car, 1, 'guest');
}
/** He has her by the arm and looks for the one who comes for her: as long as that takes he strikes nobody. */
export const waits = (c: C, car: Car) => state(c) === HER.car && c.counters['her/car'] === car.id && c.tick - (c.counters['her/calls'] ?? -1e9) < CALLS * 30 && riding(c) > 0;
/** Two hands under her arms, and over to the horse that has kept up all this time. */
export function takes(c: C) {
  return (i: number, car: Car, soon = false) => {
    if (state(c) !== HER.car || c.counters['her/car'] !== car.id || (c.counters['her/safe'] ?? 0) > c.tick || !wanted(c)) return false;
    const g = host(c), v = g.s.army.view, s = street(c, car);
    // Whoever stands on the bed has no horse any more. He hands her over to the one who rides beside it, and if nobody does he calls one: a horse of his own came out of the air, and he was on it in one blink.
    const mate = v.flags[i] & 8 ? i : beside(c, car);
    if (mate < 0) calls(c, car);
    if (mate < 0 || soon) return false;
    i = mate;
    const id = v.id[i], from = 'ride/' + id, k = HORSE + '/', { counters } = c;
    for (const q of LED) delete counters[HORSE + q];
    if (counters[from + '/at'] !== undefined && counters[from + '/n'] !== undefined) for (const q of LED) { if (counters[from + q] !== undefined) counters[HORSE + q] = counters[from + q]; }
    else {
      // Beside the car, on the side he came from, wherever on the street that is.
      const yaw = car.yaw, right = (v.x[i] - car.position[0]) * Math.cos(yaw) - (v.z[i] - car.position[2]) * Math.sin(yaw) < 0 ? -1 : 1, p = [right, -right].map((q) => spotOn(c, s.t, s.at + 1, s.side + q * 3.3, car.position[1])).find((q) => q);
      if (!p) return false;
      [v.x[i], v.y[i], v.z[i], v.yaw[i]] = [...p.at, p.yaw];
    }
    for (const q of ['', '/car', '/side', '/t', '/stuck', '/aim', '/gap', ...LED]) delete counters[from + q];
    forget(c, id);
    // Clear of your bumper until he has pulled away.
    g.s.army.deck[i] = car.id + 1;
    saddle(g, i, true);
    counters[k + 'v'] = Math.max(8, car.speed);
    c.counters.her = HER.taken;
    c.counters['her/was'] = 1;
    c.counters['her/took'] = (c.counters['her/took'] ?? 0) + 1;
    c.counters['her/by'] = id;
    delete counters['her/lane'];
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
/** She slides down on the side where there is room for her. */
const besideHorse = (c: C, i: number): Vec3 => {
  const g = host(c), v = g.s.army.view, all = [1.05, -1.05].map((q): Vec3 => { const x = v.x[i] + Math.cos(v.yaw[i]) * q, z = v.z[i] - Math.sin(v.yaw[i]) * q; return [x, g.world.groundHeight(x, z, v.y[i] + 0.8), z]; });
  return all.find(([x, y, z]) => !g.world.blocked(x, y + 0.15, z, 0.3, 1.6)) ?? all[0];
};
/** Seconds until a horse with two on it has had enough: with friends, and alone, where nobody else can drive on. */
const LASTS = 60, LASTS_ALONE = 32;
function gallop(c: C) {
  const { counters } = c, g = host(c), a = g.s.army, v = a.view, i = thief(c);
  if (i < 0) {
    const k = a.view.id.indexOf(counters['her/by']);
    stand(c, k >= 0 && k < v.count ? besideHorse(c, k) : her(c));
    c.act({ signal: 'guest/falls' });
    return;
  }
  own(g, i);
  [counters['her/x'], counters['her/y'], counters['her/z']] = [v.x[i], v.y[i], v.z[i]];
  const clear = c.tick - counters['her/since'] > 75;
  if (clear) a.deck[i] = 0;
  else a.deck[i] = (counters['her/car'] ?? 0) + 1;
  saddle(g, i, true);
  v.anim[i] = anim.mountedCharge;
  v.phase[i] = (c.tick % 14) / 14;
  const p = c.nearest([v.x[i], v.y[i], v.z[i]]), far = p ? Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) : 99, s = here(c, [v.x[i], v.y[i], v.z[i]]);
  // Two on one horse. It is fast for a while.
  const pace = (counters['her/pace'] = Math.max(9.5, counters['her/pace'] - (counters['her/pace'] > 17 ? 0.09 : 0.022))), run = far > 70 ? 4 : pace;
  const t = onStreet(c, i, HORSE, ROADS.indexOf(s.id));
  if (t) {
    // At the end of the street he turns round and stands. He has run out of town. And he always makes for the west.
    const at = counters[HORSE + '/at'], way = counters[HORSE + '/way'] as 1 | -1, side = (counters['her/lane'] ??= counters[HORSE + '/o']), gone = Math.max(0, c.tick - counters['her/since'] - 60) / 60;
    if (way < 0 && counters[HORSE + '/v'] < 1) counters[HORSE + '/way'] = 1;
    const went = step(c, i, HORSE, { t, way: counters[HORSE + '/way'] as 1 | -1, pace: way < 0 || at > t.x.length - 6 ? 0 : run, side: side * Math.max(0, 1 - gone) + (clear ? Math.sin(c.tick / 40) * 1.6 : 0) });
    if (went === 'crushed') crush(c, i);
    if (counters[HORSE + '/v'] < 5) v.anim[i] = anim.mounted;
  }
  // On foot: a hand on her coat is enough. And nobody is hunted for ever: in the end he puts her down and is glad.
  const walker = clear && c.players.some((o) => o.health > 0 && o.vehicle === null && Math.hypot(o.position[0] - v.x[i], o.position[2] - v.z[i]) < 5);
  counters['her/pull'] = walker ? (counters['her/pull'] ?? 0) + 1 : 0;
  if (counters['her/pull'] > 45 || c.tick - counters['her/since'] > (c.players.length > 1 ? LASTS : LASTS_ALONE) * 30) {
    delete counters['her/by'];
    counters['her/pull'] = 0;
    loose(g, i);
    saddle(g, i, true);
    stand(c, besideHorse(c, i));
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
      if (Math.abs((t.x[i] - t.x[n]) * dz - (t.z[i] - t.z[n]) * dx) / d > 1.4) return far - 1;
    }
  }
  return LEAD;
}
/** Metres from the middle of the street from which on the mark first of all leads back onto it. */
const BESIDE = 5;
/** Behind the wagons. */
const out = (p: Vec3) => (p[0] - areas.wall.center[0]) * OUT[0] + (p[2] - areas.wall.center[2]) * OUT[1] > 0;
/** Near, but round the corner: the straight line there would go through a house on the new way home, and through the trees in front of hers. */
function corner(c: C, from: Vec3, to: Vec3) {
  const on = (id: RoadId) => {
    const t = track(roads[id]), n = nearest(t, from[0], from[2]), aim = nearest(t, to[0], to[2]);
    if (Math.hypot(t.x[n] - from[0], t.z[n] - from[2]) > 14 || Math.hypot(t.x[aim] - to[0], t.z[aim] - to[2]) > 14) return false;
    return Math.abs(aim - n) > inSight(t, n, aim < n ? -1 : 1);
  };
  return (!!c.counters['garage/back'] && on('home')) || (out(from) && out(to) && on('out'));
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
  const past = out(p.position);
  let best: { x: number; z: number; off: number } | undefined;
  // On this side of the wall, or back through it to somebody who is still on the other.
  const over = out(to);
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
  if (parked && parked.health > 0 && !lost(c, parked) && !ours(c, parked) && !driven(c).length) return lane(c, [...parked.position], 'any');
  if (state(c) === HER.car || state(c) === HER.trunk) return lane(c, areas[goal].center);
  const p = state(c) === HER.road ? c.person(NAME) : undefined;
  // Somebody of yours is driving near her: she is where that car has to go, also while she walks behind somebody. The end of the street would only lead it away from her again.
  if (p?.mode !== 'follow' || driven(c).some((v) => room(v) && Math.hypot(v.position[0] - p.position[0], v.position[2] - p.position[2]) < PICKS)) return lane(c, her(c));
  const far = (v: Car) => Math.hypot(v.position[0] - p.position[0], v.position[2] - p.position[2]);
  const car = host(c).s.vehicles.filter((v) => v.health > 0 && room(v) && !lost(c, v) && far(v) < 70 && Math.abs(v.speed) < 3).sort((a, b) => far(a) - far(b))[0];
  return car ? [...car.position] : lane(c, areas[goal].center);
}
export function guest(c: C) {
  const { counters } = c, g = host(c), t = truck(c), s = state(c);
  show(c);
  goal(c);
  if (c.id === 'bed' && counters['hers/crossing'] !== undefined) return;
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
      else stand(c, door(c, t, lap(t)));
      // As long as she needs to say who she is. The first ones who come already want her.
      counters['her/safe'] = c.tick + 14 * 30;
    }
    return;
  }
  if (s === HER.taken) return gallop(c);
  if (s === HER.car) {
    const car = carOf(c)!;
    // A door that the crew couldn't reach earlier doesn't eject her
    // from the wheel. She drives even while nobody else is aboard.
    const driving = counters['hers/car'] === car.id && counters['hers/wheel'] !== undefined && counters['hers/yours'] === undefined;
    if (!driving && !room(car)) return stand(c, door(c, car, lap(car)));
    if (!driving) reserve(c, car);
    if (car.health > 0 && (driving || ours(c, car))) {
      counters['her/left'] = c.tick;
      return;
    }
    // Everybody has got out. She gives them a moment, then she gets out as well.
    if (!(car.health > 0) || lost(c, car) || (Math.abs(car.speed) < 1 && c.tick - (counters['her/left'] ?? 0) > 150)) stand(c, door(c, car, lap(car)));
    return;
  }
  const p = c.person(NAME);
  if (!p) return stand(c, her(c));
  clears(c, p.position);
  // Only if nobody stops. In a car it is over in a moment, and then she has something else to say.
  if (counters['her/was'] && c.tick - (counters['her/down'] ?? c.tick) === 45 && mark(c, 'said/down')) c.act(lines.down);
  // Stop beside her, and she is in before you have opened the door.
  const lift = driven(c).find((o) => Math.abs(o.speed) < 6 && room(o) && Math.hypot(o.position[0] - p.position[0], o.position[2] - p.position[2]) < 7);
  if (lift) {
    if (!getsIn(c, lift)) return;
    counters['her/safe'] = c.tick + 20 * 30;
    c.act({ signal: 'guest/back' });
    if (counters['her/was'] && mark(c, 'said/back')) c.act(lines.back);
    return;
  }
  // One stands right there and nobody sits in it: she does not wait for the door to be held.
  const free = !driven(c).length && c.players.some((q) => q.health > 0 && Math.hypot(q.position[0] - p.position[0], q.position[2] - p.position[2]) < 14) ? g.s.vehicles.find((o) => o.health > 60 && !lost(c, o) && o.held === undefined && room(o) && Math.abs(o.speed) < 1 && Math.hypot(o.position[0] - p.position[0], o.position[2] - p.position[2]) < 8) : undefined;
  if (free && c.tick - (counters['her/down'] ?? 0) > 60) {
    if (!getsIn(c, free)) return;
    // Long enough for somebody to come to the wheel.
    [counters['her/left'], counters['her/safe']] = [c.tick + 25 * 30, c.tick + 35 * 30];
    c.act({ signal: 'guest/back' });
    return;
  }
  // A car that has slowed down for her: she does not wait until it is at her feet.
  const slow = driven(c).find((o) => Math.abs(o.speed) < 11 && room(o) && Math.hypot(o.position[0] - p.position[0], o.position[2] - p.position[2]) < 32);
  // She comes along when you are near, and she does not give up because you walk faster.
  const walker = slow ? c.players.find((q) => q.id === slow.occupants[0]) : c.players.find((q) => q.health > 0 && q.vehicle === null && Math.hypot(q.position[0] - p.position[0], q.position[2] - p.position[2]) < (p.mode === 'follow' ? 80 : 30));
  if (walker && (p.mode !== 'follow' || p.player !== walker.id)) c.act({ person: NAME, mode: 'follow', player: walker.id });
  else if (!walker && p.mode === 'follow') c.act({ person: NAME, mode: 'wait' });
  // She has tried a door that does not open. Out again.
  const far = walker ? Math.hypot(walker.position[0] - p.position[0], walker.position[2] - p.position[2]) : 0, moved = Math.hypot(p.position[0] - (counters['her/px'] ?? 0), p.position[2] - (counters['her/pz'] ?? 0)) > 1.5;
  if (far < 7 || moved) {
    [counters['her/px'], counters['her/pz']] = [p.position[0], p.position[2]];
    counters['her/still'] = c.tick;
  } else if (c.tick - (counters['her/still'] ?? c.tick) > 120) {
    // On her feet, by a way that people go. Only if that does not help for a long time either, and best where nobody looks, she stands on the street.
    const to = kerb(c, p.position), waits = c.tick - counters['her/still'];
    if (waits > 360 && (waits > 900 || hidden(g, ...p.position))) {
      p.position = [...to];
      counters['her/still'] = c.tick;
    } else if (waits % 120 === 1) c.act({ person: NAME, to, pace: 'run' });
    return;
  }
}
