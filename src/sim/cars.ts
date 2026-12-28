import { horseCars } from './horse-car.ts';
import { flankedAsleep } from './truck.ts';
import type { Game } from './index.ts';
import type { PlayerState, Vec3, VehicleState } from '../shared/types.ts';
import { strike } from '../shared/movement.ts';
import { handling, vehicleHeight } from '../shared/vehicle.ts';
import { cars, STANDS } from '../shared/solid.ts';
import { contact, contactPlayer } from './body.ts';
import { helpless, resting } from './control.ts';
import { fell } from './felled.ts';
import { topple } from './kick.ts';
import { pushed } from './pressure.ts';
import { behindBy } from './space.ts';
import { counter } from './state.ts';
import { carMeets } from './vehicles.ts';

// A car is solid and heavy for players on foot. Slowly it pushes them aside, faster they stumble, fast it knocks them
// down and throws them along. It costs him no health: a friend may be at the wheel. The host decides. A player's own machine
// learns it through what it obeys anyway: `swept` moves him, `floored` lays him down, strike() is the blow. The car's side of it,
// its brakes, dents and what it pays, is in vehicles.ts, which says in every tick whom it touches: carMeets(). With tyres it asks bump().

/** Metres per second from which he stumbles, and from which he goes down: 15 km/h, THROWS in vehicles.ts. */
export const STUMBLE = 2.5,
  DOWN = 15 / 3.6;
const BODY = 0.31,
  /** Ticks a soldier is on the ground after it, about: what kick.ts makes of it. */
  LAIN = 36,
  /** Metres a tick a soldier gets off to the side while a slow car pushes him. */
  ASIDE = 0.07,
  /** Ticks before the same player can be hit again. Until then it only pushes. */
  AGAIN = 120,
  /** A blow along the side counts a third. */
  GRAZE = 1 / 3,
  /** Seconds before a car that comes from behind makes itself heard. */
  HEARD = 1.1,
  FASTEST = 9,
  /** Metres in front of it where it begins to push. His own machine carries on with the last push until it hears of the
   * next one, 80 to 150 ms later. So a push grows and fades instead of coming and going. */
  AHEAD = 0.3,
  /** Ticks after getting out in which no car touches him, as in vehicles.ts. */
  LEFT = 21,
  /** Ticks on its way after which a car throws whom it hits, and metres a second below which one without a driver only pushes: 10 km/h. */
  WARNS = 60,
  ROLLS = 10 / 3.6,
  /** Whoever lies beside a car that stands, or rolls slower than so many metres a second, crawls clear of it before he gets up: so far from its side, for him and what he has on his back, so many metres a tick, and not in the first ticks, in which he still falls. */
  SLOW = 2,
  ROOM = 0.8,
  CRAWLS = 0.04,
  FALLS = 10,
  /** Metres a tick a soldier gets out of a car that stands: lying, and on his feet. */
  OUT = [0.05, 0.1],
  /** Metres that nobody runs in one tick, with a push from the men beside him. Who was not in it a tick ago and is no deeper now has just run into it, and stands at its side. */
  SHUT = 0.4;
/** Has it only just started? A stolen truck once stood there with two of them at its bonnet and went at 25 km/h in the next tick. */
const young = (g: Game, v: VehicleState) => g.s.time - (g.s.counters[`car/off/${v.id}`] ?? g.s.time) < WARNS;
const eighth = (n: number) => Math.round(n * 8) / 8;

/** Share of its speed this car has lost to somebody on foot in the last tick. 1: he is wedged in front of it. */
export const bump = (g: Game, v: VehicleState) => g.s.bumps.find((b) => b[0] === v.id)?.[1] ?? 0;
function pays(g: Game, v: VehicleState, share: number) {
  const was = g.s.bumps.find((b) => b[0] === v.id);
  if (was) was[1] = Math.max(was[1], share);
  else g.s.bumps.push([v.id, share]);
}
/** Somebody or something else has him already, or he cannot be touched where he is. */
function away(g: Game, p: PlayerState) {
  if (p.vehicle !== null || p.deck !== undefined || p.draggedBy !== undefined || p.hooked !== undefined || p.swimming || p.stance === 'dead' || p.stance === 'mantle') return true;
  if (p.stunt && p.stunt.kind !== 'skid') return true;
  if (g.s.time - (g.s.counters[`car/left/${p.id}`] ?? -LEFT) < LEFT) return true;
  const c = g.world.course;
  if (!c) return false;
  const on = c.under(p.position, g.s.time);
  return on >= 0 && c.age(on) > 0;
}

/** At the end of the tick, when everybody and every car is where it will be seen. */
export function meetCars(g: Game) {
  const s = g.s,
    w = g.world;
  s.bumps.length = 0;
  for (const v of s.vehicles) { const off = `car/off/${v.id}`; if (Math.hypot(v.velocity[0], v.velocity[2]) < 1) delete s.counters[off]; else s.counters[off] ??= s.time; }
  for (const p of s.players) {
    const pushed = `car/push/${p.id}`;
    // Usually herd.ts has done it. Before the fight begins nobody else does.
    const lately = s.counters[pushed] === s.time - 1,
      was = lately ? [s.counters[`${pushed}/x`], s.counters[`${pushed}/z`]] : [0, 0];
    if (lately && s.openingHold) delete p.swept;
    if (s.softCars || away(g, p)) continue;
    if (p.floored && s.time - (s.counters[`fall/last/${p.id}`] ?? -FALLS) >= FALLS) leaves(g, p);
    let push = [0, 0],
      most = 0.5;
    for (const v of s.vehicles) {
      const [vx, , vz] = v.velocity,
        speed = Math.hypot(vx, vz);
      if (v.kind === 'glassBoat' || v.held !== undefined || speed < STANDS) continue;
      const h = handling[v.kind],
        [x, y, z] = p.position,
        ox = x - v.position[0],
        oz = z - v.position[2];
      if (ox * ox + oz * oz > 1600 || y > v.position[1] + vehicleHeight[v.kind] - 0.35 || y < v.position[1] - 1.2) continue;
      // Along the way it goes, which may be backwards, and to its right.
      const back = -Math.sin(v.yaw) * vx - Math.cos(v.yaw) * vz < 0 ? -1 : 1,
        fx = -Math.sin(v.yaw) * back,
        fz = -Math.cos(v.yaw) * back,
        along = ox * fx + oz * fz,
        side = -ox * fz + oz * fx,
        front = h.length + BODY - along,
        flank = h.width + BODY - Math.abs(side),
        // The car's side has stopped it where it only touches him, so there is nothing to be seen of it from here.
        met = carMeets(g).find((m) => m.player === p.id && m.car === v.id && (m.side === 'front' || m.side === 'back'));
      if (!met && (front <= (speed < DOWN ? -AHEAD : 0) || flank <= 0 || along < -h.length - BODY)) {
        if (cars.on && speed > 7 && front <= 0 && flank > -0.3 && -front / speed < HEARD && p.health > 0 && behindBy(p, -ox, -oz) > 0.3) warn(g, v, p);
        continue;
      }
      const right = side === 0 ? (p.id & 1 ? 1 : -1) : Math.sign(side),
        // Out to the side he is on.
        sx = -fz * right,
        sz = fx * right,
        // The steps of a driver on a bad line come in bunches, and then the car goes several in one tick.
        [px, pz] = s.carsWere[v.id] ?? v.position,
        went = (v.position[0] - px) * fx + (v.position[2] - pz) * fz,
        head = front < Math.max(speed / 30, went < 5 ? went : 0) + 0.2 || front < flank,
        own = Math.max(0, p.velocity[0] * fx + p.velocity[2] * fz),
        // As fast as the car's side says it came, before it paid for him.
        blow = met ? met.speed : head ? speed - (p.floored ? 0 : own) : speed * GRAZE,
        // Before it has been on its way for two seconds nobody can have seen it coming, and one with nobody in it that hardly rolls hurts nobody: they push him aside.
        soft = young(g, v) || v.kind === 'horse' || (!v.occupants.length && !v.route?.length && speed < ROLLS),
        clear = (p.motion?.ticks && (p.motion.action === 'dive' || p.motion.action === 'roll')) || p.stance === 'air',
        last = s.counters[`car/hit/${p.id}`] ?? -AGAIN;
      if (blow >= STUMBLE && (met || front > 0) && !clear && s.time - last >= AGAIN && p.health > 0 && p.stance !== 'downed' && !p.carrying && !helpless(g, p) && !resting(g, p)) {
        s.counters[`car/hit/${p.id}`] = s.time;
        hit(g, v, p, blow, [vx, 0, vz], [sx, 0, sz], [x - sx * BODY - (head ? fx * BODY : 0), y + 0.8, z - sz * BODY - (head ? fz * BODY : 0)], Math.min(1, Math.abs(side) / h.width), soft);
      }
      // Whatever else: nobody stands in a car. It takes him along in front of it, or he slides off its side.
      const free = (dx: number, dz: number, far: number) => {
        // All the way, not only at its end.
        for (let r = Math.min(0.4, far); ; r = Math.min(far, r + 0.4)) {
          const X = x + dx * r,
            Z = z + dz * r,
            Y = w.groundHeight(X, Z, y + 0.42);
          if (Math.abs(Y - y) > 0.9 || w.blocked(X, Math.max(Y, y), Z, BODY - 0.03, 1.5, true)) return false;
          if (r >= far) return true;
        }
      };
      let go: readonly [number, number] = [0, 0];
      const beside = free(sx, sz, flank + 0.05),
        other = !beside && free(-sx, -sz, h.width + BODY + Math.abs(side) + 0.05),
        ahead = head && free(fx, fz, 0.35),
        // What he already has from the blow is not given twice.
        carry = ahead ? Math.max(0, speed - Math.max(0, p.velocity[0] * fx + p.velocity[2] * fz)) : 0,
        off = beside ? (head ? (speed > DOWN ? 4 : 1.2) : 0.8 + flank * 6) : other ? -3 : 0;
      go = [fx * carry + sx * off, fz * carry + sz * off];
      if (!ahead && !beside && !other) pays(g, v, 1);
      else pays(g, v, 0.04);
      const len = Math.hypot(go[0], go[1]),
        k = (len > FASTEST ? FASTEST / len : 1) * (front < 0 ? 1 + front / AHEAD : 1);
      // Whoever is thrown flies by himself. A push on top of it his own machine would count twice.
      if (!p.floored) push = [go[0] * k, go[1] * k];
      most = Math.max(0.5, speed * 0.25);
      // He is off in this very tick and not in the next, or the car would have to stop for him: as far as it comes until then.
      if (met && ahead && (speed < DOWN || s.time - (s.counters[`car/hit/${p.id}`] ?? -AGAIN) < 4)) {
        // The push only grows, and of a blow three quarters are left in his next step.
        const pushed = Math.max(0, Math.min(push[0] * fx + push[1] * fz, was[0] * fx + was[1] * fz + most)), goes = Math.max(0, p.velocity[0] * fx + p.velocity[2] * fz) * (p.motion?.thrown && !p.floored ? 0.7 : 1),
          far = Math.min(p.floored ? 0.6 : CRAWLS, Math.max(0, front) + Math.max(0, speed - goes - pushed) / 30 + 0.02);
        if (free(fx, fz, far)) {
          p.position[0] += fx * far;
          p.position[2] += fz * far;
          break;
        }
      }
      // It was too fast for that, or it was put on top of him. Then he is set beside it.
      const deep = Math.min(front, flank);
      if (deep > (p.floored ? 0.2 : 0.35) && (beside || other)) {
        const way = beside ? 1 : -1,
          step = Math.min(p.floored ? 0.45 : CRAWLS, beside ? flank : h.width + BODY + Math.abs(side));
        if (free(sx * way, sz * way, step)) {
          p.position[0] = x + sx * way * step;
          p.position[2] = z + sz * way * step;
          p.position[1] = Math.max(p.position[1], w.groundHeight(p.position[0], p.position[2], y + 0.42));
        }
      }
      break;
    }
    const dx = push[0] - was[0],
      dz = push[1] - was[1],
      k = Math.min(1, most / (Math.hypot(dx, dz) || 1)),
      x = eighth(was[0] + dx * k),
      z = eighth(was[1] + dz * k);
    if (!x && !z) continue;
    // In a crowd that pushes him too, the car is the stronger one.
    p.swept = [x, z];
    s.counters[pushed] = s.time;
    s.counters[`${pushed}/x`] = x;
    s.counters[`${pushed}/z`] = z;
  }
  for (const v of s.vehicles) s.carsWere[v.id] = [v.position[0], v.position[2]];
}
/** The way out of a car's outline and how far it still is to `room` metres from it; null when he is that far. */
function outOf(v: VehicleState & { yaw: number }, x: number, z: number, room: number): { x: number; z: number; far: number }[] | null {
  const h = handling[v.kind], fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), ox = x - v.position[0], oz = z - v.position[2], along = ox * fx + oz * fz, side = oz * fx - ox * fz, a = Math.abs(along) - h.length, b = Math.abs(side) - h.width;
  if ((a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b)) >= room) return null;
  const s = side < 0 ? -1 : 1, on = along < 0 ? -1 : 1, ways = [{ x: -fz * s, z: fx * s, far: room - b }, { x: fx * on, z: fz * on, far: room - a }, { x: fz * s, z: -fx * s, far: room - b + 2 * Math.abs(side) }];
  if (a > b) [ways[0], ways[1]] = [ways[1], ways[0]];
  return ways;
}
/** Nobody gets up inside a car, or with his back in its door: as long as he lies he gets clear of it, by the way that is open. */
function leaves(g: Game, p: PlayerState) {
  const w = g.world, [x, y, z] = p.position;
  for (const v of g.s.vehicles) {
    if (v.kind === 'glassBoat' || v.kind === 'horse' || v.held !== undefined || Math.hypot(v.velocity[0], v.velocity[2]) > SLOW || y > v.position[1] + vehicleHeight[v.kind] - 0.35 || y < v.position[1] - 1.2) continue;
    for (const way of outOf(v, x, z, ROOM) ?? []) {
      const step = Math.min(CRAWLS, way.far), X = x + way.x * step, Z = z + way.z * step, end = Math.min(0.5, way.far), Y = w.groundHeight(X, Z, y + 0.42);
      if (Math.abs(Y - y) > 0.3 || w.blocked(x + way.x * end, y, z + way.z * end, BODY - 0.03, 0.9, true)) continue;
      p.position[0] = X; p.position[2] = Z; p.position[1] = Math.max(y, Y);
      return;
    }
  }
}
/** `wide`: 0 in the middle of its nose, 1 at its corner. From the middle he goes the way it goes, from a corner less far and more to the side. */
function hit(g: Game, v: VehicleState, p: PlayerState, blow: number, to: Vec3, out: Vec3, at: Vec3, wide = 0, soft = false) {
  const s = g.s,
    speed = Math.max(0.1, Math.hypot(to[0], to[2])),
    // The faster the farther, from two metres up to four or five.
    along = (Math.min(blow, 16) * (1.02 - 0.3 * wide * wide)) / speed,
    aside = 1.4 + 3 * wide;
  s.counters[`brush/${p.id}`] = s.time;
  pushed(g, p);
  if (!soft && speed > DOWN && blow >= DOWN && fell(g, p, { x: to[0] * along + out[0] * aside, z: to[2] * along + out[2] * aside, up: Math.min(5, 2.4 + (blow - DOWN) * 0.2), cause: 'vehicle', at }, 'car')) {
    pays(g, v, 0.12);
    return;
  }
  // Slowly, or because he has only just been thrown: he keeps his feet and is out of its way.
  const push: Vec3 = [to[0] * along * 0.8 + out[0] * 1.8, 0, to[2] * along * 0.8 + out[2] * 1.8];
  strike(p, push[0], push[2]);
  contactPlayer(g, p, { what: 'stagger', part: 'torso', cause: 'vehicle', at, push, ticks: 11, metres: Math.hypot(push[0], push[2]) * 0.1 });
  pays(g, v, 0.08);
  counter(s, 'car/stumble');
}
/** Soldiers, after everybody has moved: thrown above 15 km/h if they live, pushed aside below, and nobody stands in a car that a player drives. */
export function meetMen(g: Game) {
  flankedAsleep(g);
  const s = g.s, a = s.army, b = a.view, w = g.world;
  for (const m of carMeets(g)) {
    const i = m.soldier;
    if (i === undefined || !(a.hp[i] > 0) || a.thrown[i] || a.drag[i] || m.speed < DOWN || (m.side !== 'front' && m.side !== 'back')) continue;
    const v = s.vehicles.find((c) => c.id === m.car)!, off = (b.x[i] - v.position[0]) * -m.dir[1] + (b.z[i] - v.position[2]) * m.dir[0], right = Math.abs(off) < 0.05 ? (b.look[i] & 1 ? 1 : -1) : Math.sign(off),
      x = m.dir[0] * Math.min(m.speed, 14) - m.dir[1] * right * 6, z = m.dir[1] * Math.min(m.speed, 14) + m.dir[0] * right * 6, push = Math.hypot(x, z);
    if (!topple(g, i, x / push, z / push, push)) continue;
    contact(g, i, { what: 'fall', cause: 'vehicle', at: m.at, push: [a.vx[i], a.vy[i], a.vz[i]], ticks: LAIN, metres: push * 0.159 });
    counter(s, 'car/threw');
  }
  for (const v of s.vehicles) {
    // One that a mission drives has nobody of ours in it. Its own men get out of its way too, all but those a scene has put somewhere.
    const alone = !v.occupants.length;
    if ((alone && !v.route?.length) || v.held !== undefined || v.kind === 'glassBoat' || Math.hypot(v.velocity[0], v.velocity[2]) < 0.3) continue;
    const h = handling[v.kind], [X, Y, Z] = v.position, fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), reach = (h.length + BODY) ** 2 + (h.width + BODY) ** 2;
    for (let i = 0; i < b.count; i++) {
      const ox = b.x[i] - X, oz = b.z[i] - Z;
      if ((b.flags[i] & 8) || ox * ox + oz * oz > reach || !(a.hp[i] > 0) || a.drag[i] || a.deck[i] || a.climb[i] || b.engine[i] || a.aboard[i] || (alone && (b.pose[i] || a.herd[i] || a.boss[i])) || b.y[i] > Y + vehicleHeight[v.kind] - 0.35 || b.y[i] < Y - 1.2) continue;
      const side = oz * fx - ox * fz, along = ox * fx + oz * fz, flank = h.width + BODY - Math.abs(side), front = h.length + BODY - Math.abs(along);
      if (flank <= 0 || front <= 0) continue;
      // Out by the nearer way, in one step: a car does not wait for him. If there is a wall, by the other.
      const right = side === 0 ? (b.look[i] & 1 ? 1 : -1) : Math.sign(side), on = along < 0 ? -1 : 1, ways = [[-fz * right * flank, fx * right * flank], [fx * on * front, fz * on * front]];
      if (front < flank) {
        ways.reverse();
        // Before its nose he is not pushed along for ever, but off to the side he is on.
        ways.unshift([fx * on * front - fz * right * ASIDE, fz * on * front + fx * right * ASIDE]);
      }
      ways.push([fz * right * (2 * h.width + 2 * BODY - flank), -fx * right * (2 * h.width + 2 * BODY - flank)]);
      for (const [dx, dz] of ways) {
        const x = b.x[i] + dx, z = b.z[i] + dz, y = w.groundHeight(x, z, b.y[i] + 0.42);
        if ((!a.thrown[i] && Math.abs(y - b.y[i]) > 0.9) || w.blocked(x, Math.max(y, b.y[i]), z, 0.26, 1.5)) continue;
        b.x[i] = x;
        b.z[i] = z;
        if (!a.thrown[i]) b.y[i] = y;
        a.coast[i] = 0;
        break;
      }
      const key = `car/aside/${b.id[i]}`;
      if (!a.stun[i] && !a.thrown[i] && s.time - (s.counters[key] ?? -30) >= 30) {
        s.counters[key] = s.time;
        contact(g, i, { what: 'shove', cause: 'vehicle', push: [v.velocity[0] * 0.5 - fz * right * 1.5, 0, v.velocity[2] * 0.5 + fx * right * 1.5] });
      }
    }
  }
  horseCars(g);
}
/** Soldiers who are still in the outline of a car that stands: in which tick they were moved last, and where to. */
const inside = new WeakMap<object, Map<number, [tick: number, x: number, z: number]>>();
/** Nobody stands in a car that has stopped either. One was thrown into its boot and got up in there. He crawls out as long as he lies, and steps out if he already stands. What he runs further into it on his way to somebody does not count: men came in 0.27 m a tick and out 0.1. */
export function stepOut(g: Game) {
  const s = g.s, a = s.army, b = a.view, w = g.world, had = inside.get(a) ?? new Map<number, [number, number, number]>(); if (!had.size) inside.set(a, had);
  for (const v of s.vehicles) {
    if (v.held !== undefined || v.kind === 'glassBoat' || v.kind === 'horse' || Math.hypot(v.velocity[0], v.velocity[2]) >= 0.3) continue;
    const h = handling[v.kind], [X, Y, Z] = v.position, reach = (h.length + BODY) ** 2 + (h.width + BODY) ** 2, alone = !v.occupants.length;
    for (let i = 0; i < b.count; i++) {
      const ox = b.x[i] - X, oz = b.z[i] - Z;
      if (ox * ox + oz * oz > reach || !(a.hp[i] > 0) || a.thrown[i] || a.drag[i] || a.deck[i] || a.climb[i] || b.engine[i] || a.aboard[i] || (alone && (b.pose[i] || a.herd[i] || a.boss[i])) || b.y[i] > Y + vehicleHeight[v.kind] - 0.35 || b.y[i] < Y - 1.2) continue;
      const left = had.get(b.id[i]), was = left && left[0] === s.time - 1 ? left : undefined;
      for (const way of outOf(v, b.x[i], b.z[i], 0.28) ?? []) {
        const deeper = was ? Math.min(SHUT, Math.max(0, (was[1] - b.x[i]) * way.x + (was[2] - b.z[i]) * way.z)) : 0, pace = OUT[a.stun[i] ? 0 : 1],
          step = !was && !a.stun[i] && way.far <= SHUT ? way.far : Math.min(way.far, pace + deeper), x = b.x[i] + way.x * step, z = b.z[i] + way.z * step, y = w.groundHeight(x, z, b.y[i] + 0.42);
        if (Math.abs(y - b.y[i]) > 0.9 || w.blocked(b.x[i] + way.x * way.far, Math.max(y, b.y[i]), b.z[i] + way.z * way.far, 0.26, 1.5, true)) continue;
        b.x[i] = x; b.z[i] = z; b.y[i] = y; a.coast[i] = 0;
        if (step < way.far) had.set(b.id[i], [s.time, x, z]); else had.delete(b.id[i]);
        break;
      }
    }
  }
}
function warn(g: Game, v: VehicleState, p: PlayerState) {
  const s = g.s,
    key = `car/warned/${p.id}`;
  if (s.time - (s.counters[key] ?? -AGAIN) < AGAIN) return;
  s.counters[key] = s.time;
  g.events.push({ type: 'mission', id: g.mission.id, phase: 'car/warns', at: [...v.position] });
}
