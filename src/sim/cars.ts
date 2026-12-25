import type { Game } from './index.ts';
import type { PlayerState, Vec3, VehicleState } from '../shared/types.ts';
import { strike } from '../shared/movement.ts';
import { handling, vehicleHeight } from '../shared/vehicle.ts';
import { cars, STANDS } from '../shared/solid.ts';
import { contactPlayer } from './body.ts';
import { hurt } from './combat.ts';
import { helpless, took } from './control.ts';
import { pushed } from './pressure.ts';
import { behindBy } from './space.ts';
import { counter } from './state.ts';

// A car is solid and heavy for players on foot. Slowly it pushes them aside, faster they stumble, fast it knocks them
// down and throws them along. It never kills: a friend may be at the wheel. The host decides. A player's own machine
// learns it through what it obeys anyway: `swept` moves him, `floored` lays him down, strike() is the blow. How the car
// pays for it is up to whoever owns cars, who asks bump().

/** Metres per second from which he stumbles, and from which he goes down. */
export const STUMBLE = 3,
  DOWN = 7;
const BODY = 0.31,
  /** Ticks before the same player can be hit again. Until then it only pushes. */
  AGAIN = 120,
  LIES = 36,
  /** A blow along the side counts a third. */
  GRAZE = 1 / 3,
  /** Seconds before a car that comes from behind makes itself heard. */
  HEARD = 1.1,
  FASTEST = 9,
  /** Metres in front of it where it begins to push. His own machine carries on with the last push until it hears of the
   * next one, 80 to 150 ms later. So a push grows and fades instead of coming and going. */
  AHEAD = 0.3;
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
  for (const p of s.players) {
    const pushed = `car/push/${p.id}`;
    // Usually herd.ts has done it. Before the fight begins nobody else does.
    const lately = s.counters[pushed] === s.time - 1,
      was = lately ? [s.counters[`${pushed}/x`], s.counters[`${pushed}/z`]] : [0, 0];
    if (lately && s.openingHold) delete p.swept;
    if (!cars.on || s.softCars || away(g, p)) continue;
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
        flank = h.width + BODY - Math.abs(side);
      if (front <= (speed < STUMBLE ? -AHEAD : 0) || flank <= 0 || along < -h.length - BODY) {
        if (speed > DOWN && front <= 0 && flank > -0.3 && -front / speed < HEARD && p.health > 0 && behindBy(p, -ox, -oz) > 0.3) warn(g, v, p);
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
        blow = head ? speed - (p.floored ? 0 : own) : speed * GRAZE,
        clear = (p.motion?.ticks && (p.motion.action === 'dive' || p.motion.action === 'roll')) || p.stance === 'air',
        last = s.counters[`car/hit/${p.id}`] ?? -AGAIN;
      if (blow >= STUMBLE && !clear && s.time - last >= AGAIN && p.health > 0 && p.stance !== 'downed' && !p.carrying && !helpless(g, p)) {
        s.counters[`car/hit/${p.id}`] = s.time;
        hit(g, v, p, blow, [vx, 0, vz], [sx, 0, sz], [x - sx * BODY - (head ? fx * BODY : 0), y + 0.8, z - sz * BODY - (head ? fz * BODY : 0)]);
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
      // It was too fast for that, or it was put on top of him. Then he is set beside it.
      const deep = Math.min(front, flank);
      if (deep > 0.35 && (beside || other)) {
        const way = beside ? 1 : -1,
          step = Math.min(0.45, beside ? flank : h.width + BODY + Math.abs(side));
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
  if (cars.on) for (const v of s.vehicles) s.carsWere[v.id] = [v.position[0], v.position[2]];
}
function hit(g: Game, v: VehicleState, p: PlayerState, blow: number, to: Vec3, out: Vec3, at: Vec3) {
  const s = g.s,
    down = blow >= DOWN,
    speed = Math.max(0.1, Math.hypot(to[0], to[2])),
    // The faster the farther, from two metres up to four or five.
    along = (Math.min(blow, 16) * 0.95) / speed,
    aside = down ? 2.6 : 1.8,
    push: Vec3 = [to[0] * along + out[0] * aside, down ? Math.min(5, 3 + (blow - DOWN) * 0.2) : 0, to[2] * along + out[2] * aside];
  strike(p, push[0], push[2], push[1]);
  if (down) {
    p.floored = LIES;
    p.reloading = false;
    const kit = s.kit[g.playerIndex(p.id)];
    kit.reload = kit.stage = 0;
    took(g, p);
  }
  pushed(g, p);
  contactPlayer(g, p, { what: down ? 'fall' : 'stagger', part: 'torso', cause: 'vehicle', at, push, ticks: down ? LIES : 11, metres: Math.hypot(push[0], push[2]) * (down ? 0.4 : 0.1) });
  s.counters[`brush/${p.id}`] = s.time;
  const amount = Math.min(p.health - 1, down ? Math.min(20, 10 + (blow - DOWN)) : 5);
  if (amount > 0) hurt(g, p, amount, [...v.position], true);
  pays(g, v, down ? 0.12 : 0.08);
  counter(s, down ? 'car/down' : 'car/stumble');
}
function warn(g: Game, v: VehicleState, p: PlayerState) {
  const s = g.s,
    key = `car/warned/${p.id}`;
  if (s.time - (s.counters[key] ?? -AGAIN) < AGAIN) return;
  s.counters[key] = s.time;
  g.events.push({ type: 'mission', id: g.mission.id, phase: 'car/warns', at: [...v.position] });
}
