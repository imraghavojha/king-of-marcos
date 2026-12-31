import { hasTyres } from '../../../src/shared/car.ts';
import type { Game } from '../../../src/sim/index.ts';
import type { MissionContext } from '../../../src/sim/mission.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { handling } from '../../../src/shared/vehicle.ts';
import { hurt, launch, wound } from '../../../src/sim/combat.ts';
import { callShot } from '../../../src/sim/second.ts';
import { pose, poses } from '../../../src/sim/roles.ts';
import { anim, unit } from '../../../src/sim/state.ts';
import { host, mark } from '../06-home-court/host.ts';
import { THIEF } from './wheel.ts';
import { lines } from './lines.ts';

// Men on a moving car. One can sit at the wheel, three can stand on the bed or on the roof. As long as it is their car
// they shoot from it. As soon as it is yours they want it back, and driving is what you have against them.
type C = MissionContext;
export type Car = Game['s']['vehicles'][number];
/** Right, forward, up from the middle of the car. The first is the wheel. In front of the others stands the trunk. */
const PLACES: Record<'open' | 'roof', Vec3[]> = {
  open: [[-0.46, 0.4, 0.2], [0.42, -1.66, 0.78], [-0.42, -1.8, 0.78], [0, -2.15, 0.78]],
  roof: [[-0.42, 0.25, 0.1], [0.3, -0.5, 1.42], [-0.35, -1.75, 1.02], [0.35, -1.85, 1.02]],
};
export const point = (car: Car, [side, fore, up]: Vec3): Vec3 => {
  const s = Math.sin(car.yaw), c = Math.cos(car.yaw);
  return [car.position[0] + side * c - fore * s, car.position[1] + up, car.position[2] - side * s - fore * c];
};
const seat = (car: Car, slot: number) => point(car, PLACES[car.kind === 'pickup' ? 'open' : 'roof'][slot]);
/** A car somebody of ours is in. */
export const ours = (c: C, car: Car) => c.players.some((p) => p.health > 0 && p.vehicle === car.id);
export const driven = (c: C) => host(c).s.vehicles.filter((v) => v.health > 0 && ours(c, v));

/** Nothing the engine does wakes him. Only this mission. */
export function own(g: Game, i: number) {
  const a = g.s.army;
  a.steady[i] = 4e9;
  a.calm[i] = a.passive[i] = 1;
  a.startle[i] = 0;
}
/** Up on a horse, or down from it. The unit has to change as well: whoever is cavalry is drawn with a horse under him, also on the bed of a truck. */
export function saddle(g: Game, i: number, up: boolean) {
  const v = g.s.army.view;
  if (up) {
    v.flags[i] |= 8;
    v.unit[i] = unit.cavalry;
  } else {
    v.flags[i] &= ~8;
    if (v.unit[i] === unit.cavalry) v.unit[i] = unit.manAtArms;
  }
}
export function loose(g: Game, i: number) {
  const a = g.s.army;
  a.steady[i] = a.calm[i] = a.passive[i] = a.deck[i] = 0;
  saddle(g, i, false);
  pose(g, i, 'join');
}
/** Who stands where on it, by index in the army. */
export function aboard(c: C, car: Car): number[] {
  const g = host(c), a = g.s.army, v = a.view, out: number[] = [];
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && c.counters['on/' + v.id[i]] === car.id + 1) out[c.counters[`on/${v.id[i]}/s`]] = i;
  return out;
}
/** Free place to stand, or 0. */
export function room(c: C, car: Car) {
  const on = aboard(c, car);
  return [2, 1, 3].find((s) => on[s] === undefined) ?? 0;
}
export function board(c: C, i: number, car: Car, slot: number) {
  const g = host(c), id = g.s.army.view.id[i], k = 'on/' + id;
  c.counters[k] = car.id + 1;
  c.counters[k + '/s'] = slot;
  c.counters[k + '/t'] = c.tick;
  c.counters[k + '/g'] = 1;
  // Where he comes from, seen from the car: from there he jumps.
  const v = g.s.army.view, dx = v.x[i] - car.position[0], dz = v.z[i] - car.position[2], sin = Math.sin(car.yaw), cos = Math.cos(car.yaw);
  [c.counters[k + '/x'], c.counters[k + '/f'], c.counters[k + '/y']] = [dx * cos - dz * sin, -dx * sin - dz * cos, v.y[i] - car.position[1] + (v.flags[i] & 8 ? 0.9 : 0)];
  saddle(g, i, false);
  g.s.army.deck[i] = car.id + 1;
  own(g, i);
  // Leave the men in the bed free to fight. The cab shields the driver.
  if (slot) v.pose[i] = 0;
  if (slot && ours(c, car)) {
    c.act({ signal: 'bed/lands' });
    if (mark(c, 'said/bed')) c.act(lines.bed);
  }
}
export function forget(c: C, id: number) {
  for (const s of ['', '/s', '/t', '/g', '/b', '/sways', '/x', '/f', '/y', '/off', '/ax', '/ay', '/az', '/bx', '/by', '/bz']) delete c.counters[`on/${id}${s}`];
}
/** Off he goes, the way the car was not going. */
export function thrown(c: C, i: number, car: Car, side: number) {
  const g = host(c), a = g.s.army, v = a.view, s = Math.sin(car.yaw), k = Math.cos(car.yaw), out = handling[car.kind].width + 0.9;
  // From the bed he goes over the side from where he stands. Only out of the cab he is set down beside the door: there is a roof over him.
  const bed = (c.counters[`on/${v.id[i]}/s`] ?? 0) > 0, step = Math.hypot(v.x[i] - car.position[0], v.z[i] - car.position[2]) < 4 && bed;
  forget(c, v.id[i]);
  a.deck[i] = 0;
  // placed: half a metre over the side of the bed he stands on.
  if (step) { v.x[i] += side * 0.5 * k; v.z[i] -= side * 0.5 * s; v.y[i] = Math.max(v.y[i], car.position[1] + 0.5); }
  else {
    v.x[i] = car.position[0] + side * out * k;
    v.z[i] = car.position[2] - side * out * s;
    v.y[i] = car.position[1] + 0.5;
  }
  wound(g, i, 400, [car.velocity[0] + side * 3 * k, 2.4, car.velocity[2] - side * 3 * s], 'vehicle');
  c.act({ signal: 'bed/falls' });
}
/** Whoever of you is nearest as the crow flies. */
const close = (c: C, x: number, z: number) => c.players.filter((p) => p.health > 0).sort((a, b) => Math.hypot(a.position[0] - x, a.position[2] - z) - Math.hypot(b.position[0] - x, b.position[2] - z))[0];
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const bolt = (c: C, from: Vec3, to: PlayerState, off: number) => {
  const g = host(c), speed = 46, d = Math.hypot(to.position[0] - from[0], to.position[2] - from[2]), t = d / speed;
  const at = [to.position[0] + to.velocity[0] * t, to.position[1] + 0.9, to.position[2] + to.velocity[2] * t];
  launch(g, 'bolt', from, [(at[0] - from[0]) / t + off, (at[1] - from[1]) / t + 4.9 * t, (at[2] - from[2]) / t - off], true, 7, 9.81);
};

/** Seconds after landing in which he only holds on. */
/** Ticks from his first step to the blow. At least 0.7 s of it after the last sound. */
export const STRIKES = 36;
/** Ticks from one shot of a man on their bed to his next. */
export const BEAT = 110;
/** Ticks for which the one at the wheel keeps his head down after a bullet. */
export const DUCKS = 45;
/** Ticks from the saddle, or from the kerb, to his place on the car. */
const JUMPS = 14, /** And from there down to the ground beside it. */ DOWN = 11;
/** Metres, times u (1 - u): the arc of a body that is so many ticks in the air. Nothing but its weight bends it. */
export const ARC = (ticks: number) => 0.5 * 9.81 * (ticks / 30) ** 2;
const CLIMB = 1.2, /** Seconds after which his hand is on her. */ REACHES = 11,
  /** Then his arms get tired, and so long later he lets go, even of somebody who only ever drives straight on. */
  TIRED = 11, SPENT = 11;
/** So much is left to whoever rides along with the thief: the garage comes after it. */
const SPARED = 45, /** With three or four there is always somebody who is still on his feet. */ SPARED_CREW = 25;
/** `takes`: what happens when one has stood behind the driver for so long that he can reach what they came for. `soon`: not yet, but somebody should come for it. `waits`: he only holds on to it. */
export function beds(c: C, takes?: (i: number, car: Car, soon?: boolean) => boolean, waits?: (car: Car) => boolean) {
  const { counters } = c, g = host(c), a = g.s.army, v = a.view;
  const sway = new Map<number, [number, number]>();
  for (const car of g.s.vehicles) {
    const k = 'car/' + car.id, yaw = counters[k + '/yaw'] ?? car.yaw, speed = counters[k + '/speed'] ?? car.speed;
    // To the side, and against the windscreen. In metres per second, per second.
    // Real tyres hold less than half of what cars without them did.
    const hard = hasTyres(car.kind) ? 64 : 30;
    sway.set(car.id, [wrap(car.yaw - yaw) * hard * car.speed, (Math.abs(speed) - Math.abs(car.speed)) * hard]);
    counters[k + '/yaw'] = car.yaw;
    counters[k + '/speed'] = car.speed;
  }
  for (let i = 0; i < v.count; i++) {
    const id = v.id[i], k = 'on/' + id;
    if (counters[k] === undefined) continue;
    const car = g.s.vehicles[counters[k] - 1], slot = counters[k + '/s'], t = (c.tick - counters[k + '/t']) / 30;
    if (!(a.hp[i] > 0)) {
      forget(c, id);
      a.deck[i] = 0;
      continue;
    }
    const mine = ours(c, car), wheel = slot === 0;
    // Somebody opened the door and sat down where he was sitting.
    if (wheel && car.occupants.length && car.occupants[0] !== THIEF) {
      thrown(c, i, car, -1);
      continue;
    }
    const walks = c.players.some((p) => p.health > 0 && p.vehicle === null && Math.hypot(p.position[0] - car.position[0], p.position[2] - car.position[2]) < 14);
    if (counters[k + '/off'] === undefined && (!(car.health > 0) || (Math.abs(car.speed) < 1.2 && walks && t > 2 && !(wheel && car.occupants[0] === THIEF)))) {
      counters[k + '/off'] = c.tick;
      [counters[k + '/ax'], counters[k + '/ay'], counters[k + '/az']] = [v.x[i], v.y[i], v.z[i]];
      const side = slot % 2 ? 2 : -2, spots = ([[side, -1, 0], [-side, -1, 0], [side, 1, 0], [-side, 1, 0]] as Vec3[]).map((q) => { const [x, , z] = point(car, q); return [x, g.world.groundHeight(x, z, car.position[1] + 1), z] as Vec3; });
      [counters[k + '/bx'], counters[k + '/by'], counters[k + '/bz']] = spots.find((q) => !g.world.blocked(q[0], q[1] + 0.3, q[2], 0.3, 1.5)) ?? spots[0];
    }
    // Over the side and down, in a third of a second. He was two metres further in one step.
    if (counters[k + '/off'] !== undefined) {
      const u = Math.min(1, (c.tick - counters[k + '/off']) / DOWN), to = (q: string) => counters[k + '/a' + q] + (counters[k + '/b' + q] - counters[k + '/a' + q]) * u;
      // placed: one curve from the bed to the street, a third of a second long.
      [v.x[i], v.y[i], v.z[i]] = [to('x'), to('y') + ARC(DOWN) * u * (1 - u), to('z')];
      a.vy[i] = 0;
      own(g, i);
      if (wheel) v.pose[i] = 0;
      v.anim[i] = anim.climb;
      v.phase[i] = 0;
      if (u < 1) continue;
      forget(c, id);
      a.deck[i] = 0;
      loose(g, i);
      continue;
    }
    const at = seat(car, slot), rise = Math.min(1, t / CLIMB);
    // placed: the car carries him on his seat.
    [v.x[i], v.y[i], v.z[i]] = [at[0], at[1] - (1 - rise) * 0.45, at[2]];
    // The first moments he is on his way to it, in an arc from where he was. Everything else about him has already begun.
    const jumps = (c.tick - counters[k + '/t']) / JUMPS;
    if (jumps < 1 && counters[k + '/x'] !== undefined) {
      const from = point(car, [counters[k + '/x'], counters[k + '/f'], counters[k + '/y']]), u = jumps;
      // placed: on the car that carries him, in an arc to his seat.
      [v.x[i], v.y[i], v.z[i]] = [from[0] + (v.x[i] - from[0]) * u, from[1] + (v.y[i] - from[1]) * u + (wheel ? 0.2 : ARC(JUMPS)) * u * (1 - u), from[2] + (v.z[i] - from[2]) * u];
    }
    a.deck[i] = car.id + 1;
    a.vy[i] = 0;
    own(g, i);
    v.yaw[i] = car.yaw;
    v.phase[i] = 0;
    v.anim[i] = wheel ? (car.occupants[0] === THIEF && c.tick - (counters['wheel/ducks'] ?? -99) < DUCKS ? anim.cower : anim.operate) : rise < 1 ? anim.climb : anim.kneel;
    // A standing guard puts his head through the roof. The seated pose
    // overrides reactions, so release it while he ducks under fire.
    if (wheel) v.pose[i] = poses.indexOf(v.anim[i] === anim.cower ? 'guard' : 'sit');
    if (wheel || t < CLIMB) {
      if (wheel) continue;
    }
    if (!mine) {
      // Still theirs: they shoot at whoever comes after them, one after the other, and you see it coming.
      // Has somebody shot at the one at the wheel? Then it is his turn now, and the next one is not cut short by it.
      const since = counters['wheel/by'] === slot ? c.tick - counters['wheel/answer'] : 9999, usual = (c.tick + slot * 47) % BEAT;
      const beat = since < BEAT ? since : since - usual < BEAT ? BEAT : usual;
      // `nearest` asks for the way on foot, and from a truck that drives there often is none. Whoever has just shot at them is seen all the same.
      const p = since < BEAT ? close(c, v.x[i], v.z[i]) : c.nearest([v.x[i], v.y[i], v.z[i]]);
      if (!p || t < 4) continue;
      const d = Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]);
      if (d > 48 || d < 3) continue;
      if (beat < 34) {
        v.yaw[i] = Math.atan2(v.x[i] - p.position[0], v.z[i] - p.position[2]);
        v.anim[i] = beat < 26 ? anim.brace : anim.shoot;
        // Only at the one who has been warned: whoever is nearer by then has seen nobody aim at him.
        const at = 'bed/aims/' + v.id[i], whom = 'bed/whom/' + v.id[i];
        if (beat === 0) { c.act({ signal: 'crew/aims' }); counters[at] = c.tick; counters[whom] = p.id; callShot(host(c), i, p, 26); }
        if (beat === 26 && c.tick - (counters[at] ?? -99) === 26 && counters[whom] === p.id) bolt(c, [v.x[i], v.y[i] + 1.3, v.z[i]], p, ((v.look[i] * 7 + c.tick) % 5) - 2);
      }
      continue;
    }
    const [side, brake] = sway.get(car.id)!, hold = t < CLIMB ? 1.4 : 1;
    const pull = Math.max(0, Math.abs(side) - 9) * 0.0027 + (brake > 18 ? 0.11 : 0);
    const grip = (counters[k + '/g'] = Math.min(1 - Math.max(0, t - TIRED) / SPENT, counters[k + '/g'] - pull * hold + (pull ? 0 : 0.006)));
    if (grip <= 0) {
      thrown(c, i, car, side > 0 ? 1 : -1);
      continue;
    }
    // He has both hands full.
    if (grip < 0.62) {
      v.anim[i] = anim.stagger;
      if (mark(c, `on/${id}/sways`)) c.act({ signal: 'bed/sways' });
      continue;
    }
    if (t < CLIMB || c.tick < (counters['air/until'] ?? 0)) continue;
    if (t > 4 && mark(c, 'said/shake')) c.act(lines.shake);
    if (t > REACHES - 5 && takes?.(i, car, t <= REACHES)) continue;
    if (t > REACHES && waits?.(car)) continue;
    // One after the other. Three axes at once are nothing anybody could answer.
    const turn = `car/${car.id}/blow`;
    if (counters[k + '/b'] === undefined || c.tick - counters[k + '/b'] > 77) {
      // Four people have eight eyes and four guns. Alone he needs his hands for the wheel.
      if (c.tick - (counters[turn] ?? -99) < (c.players.length > 2 ? 40 : c.players.length > 1 ? 54 : 78)) continue;
      counters[k + '/b'] = counters[turn] = c.tick;
    }
    const beat = c.tick - counters[k + '/b'];
    // One hears him before he strikes: he gets up, his boot goes onto the roof of the cab, and then there is a second to brake or to turn.
    if (beat < STRIKES - 5) v.anim[i] = anim.brace;
    else if (beat < STRIKES + 5) v.anim[i] = anim.attackHigh;
    if (beat === 0) c.act({ signal: 'bed/steps' });
    if (beat === 9) c.act({ signal: 'bed/raises' });
    if (beat === STRIKES) {
      const sits = c.players.filter((q) => q.vehicle === car.id && q.health > 0), wheel = sits.find((q) => q.id === car.occupants[0]);
      // With three or four in it he takes one after the other. Whoever does not drive has a gun in his hand, and gets more of it.
      const p = c.players.length > 2 ? sits[Math.floor(c.tick / 40) % Math.max(1, sits.length)] : wheel ?? sits[0];
      // Where the thief has the wheel nobody of yours can shake him off. So he hurts there, but he beats nobody down.
      const rides = car.occupants[0] === THIEF;
      if (p && !(rides && p.health <= (c.players.length > 2 ? SPARED_CREW : SPARED))) hurt(g, p, p === wheel || c.players.length < 3 ? 7 : 14, [v.x[i], v.y[i], v.z[i]], true, true);
    }
  }
}
