import { flankedAsleep } from './truck.ts';
import type { Game } from './index.ts';
import type { PlayerState, Vec3, VehicleState } from '../shared/types.ts';
import { strike } from '../shared/movement.ts';
import { outline, reach, vehicleHeight, withinVehicle } from '../shared/vehicle.ts';
import { hasTyres } from '../shared/car.ts';
import { cars, STANDS, CAR_BODY as BODY, PUSH_AHEAD as AHEAD } from '../shared/solid.ts';
import { contact, contactPlayer } from './body.ts';
import { helpless, resting } from './control.ts';
import { fell } from './felled.ts';
import { hurt } from './combat.ts';
import { topple } from './kick.ts';
import { pushed } from './pressure.ts';
import { behindBy } from './space.ts';
import { counter } from './state.ts';
import { carMeets } from './vehicles.ts';

// A car is solid and heavy for players on foot. Slowly it pushes them aside, faster they stumble, fast it knocks them
// down, throws them along and hurts them by its speed, though it takes nobody's life: a friend may be at the wheel. The host decides. A player's own machine
// learns it through what it obeys anyway: `swept` moves him, `floored` lays him down, strike() is the blow. The car's side of it,
// its brakes, dents and what it pays, is in vehicles.ts, which says in every tick whom it touches: carMeets(). With tyres it asks bump().

/** Metres per second from which he stumbles, and from which he goes down: 15 km/h, THROWS in vehicles.ts. */
export const STUMBLE = 2.5,
  DOWN = 15 / 3.6;
/** Ticks a soldier is on the ground after it, about: what kick.ts makes of it. */
const LAIN = 36,
  /** Metres a tick a soldier gets off to the side while a slow car pushes him. */
  ASIDE = 0.07,
  /** Ticks before the same player can be hit again. Until then it only pushes. */
  AGAIN = 120,
  /** A blow along the side counts a third. */
  GRAZE = 1 / 3,
  /** Seconds before a car that comes from behind makes itself heard. */
  HEARD = 1.1,
  FASTEST = 9,
  /** Ticks after getting out in which no car touches him, as in vehicles.ts. */
  LEFT = 21,
  /** Ticks on its way after which a car throws whom it hits, and metres a second below which one without a driver only pushes: 10 km/h. */
  WARNS = 60,
  /** Metres a tick at which somebody who lies gets out from under a car that stands. */
  CRAWLS = 0.12,
  ROLLS = 10 / 3.6;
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
    let push = [0, 0],
      most = 0.5;
    for (const v of s.vehicles) {
      const [vx, , vz] = v.velocity,
        speed = Math.hypot(vx, vz);
      if (v.kind === 'glassBoat' || v.held !== undefined || speed < STANDS) continue;
      const { wide } = outline[v.kind],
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
        front = reach(v.kind, back) + BODY - along,
        flank = wide + BODY - Math.abs(side),
        // The car's side has stopped it where it only touches him, so there is nothing to be seen of it from here.
        met = carMeets(g).find((m) => m.player === p.id && m.car === v.id && (m.side === 'front' || m.side === 'back'));
      if (!met && (front <= (p.floored ? -2 * AHEAD : speed < DOWN ? -AHEAD : 0) || flank <= 0 || along < -reach(v.kind, -back) - BODY)) {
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
        soft = young(g, v) || (v.kind === 'horse' && !v.occupants.length) || (!v.occupants.length && !v.route?.length && speed < ROLLS),
        clear = (p.motion?.ticks && (p.motion.action === 'dive' || p.motion.action === 'roll')) || p.stance === 'air',
        last = s.counters[`car/hit/${p.id}`] ?? -AGAIN;
      if (blow >= STUMBLE && (met || front > 0) && !clear && s.time - last >= AGAIN && p.health > 0 && p.stance !== 'downed' && !p.carrying && !helpless(g, p) && !resting(g, p)) {
        s.counters[`car/hit/${p.id}`] = s.time;
        hit(g, v, p, blow, [vx, 0, vz], [sx, 0, sz], [x - sx * BODY - (head ? fx * BODY : 0), y + 0.8, z - sz * BODY - (head ? fz * BODY : 0)], Math.min(1, Math.abs(side) / wide), soft);
      }
      // Whatever else: nobody stands in a car. It takes him along in front of it, or he slides off its side.
      const free = (dx: number, dz: number, far: number) => {
        // All the way, not only at its end.
        for (let r = Math.min(0.4, far); ; r = Math.min(far, r + 0.4)) {
          const X = x + dx * r,
            Z = z + dz * r,
            Y = w.groundHeight(X, Z, y + 0.42);
          // Whoever flies does not mind how deep it is under him.
          if (Y - y > 0.9 || (y - Y > 0.9 && !p.floored) || w.blocked(X, Math.max(Y, y), Z, BODY - 0.03, 1.5, true)) return false;
          if (r >= far) return true;
        }
      };
      let go: readonly [number, number] = [0, 0];
      const beside = free(sx, sz, flank + 0.05),
        other = !beside && free(-sx, -sz, wide + BODY + Math.abs(side) + 0.05),
        ahead = head && free(fx, fz, 0.35),
        // What he already has from the blow is not given twice.
        carry = ahead ? Math.max(0, speed - Math.max(0, p.velocity[0] * fx + p.velocity[2] * fz)) : 0,
        off = beside ? (head ? (speed > DOWN ? 4 : 1.2) : 0.8 + flank * 6) : other ? -3 : 0;
      go = [fx * carry + sx * off, fz * carry + sz * off];
      if (!ahead && !beside && !other) pays(g, v, 1);
      // Whoever has been thrown has cost it his weight already.
      else if (!p.floored) pays(g, v, 0.04);
      const len = Math.hypot(go[0], go[1]),
        k = (len > FASTEST ? FASTEST / len : 1) * (front < 0 ? 1 + front / AHEAD : 1);
      if (!p.floored) push = [go[0] * k, go[1] * k];
      // Whoever is thrown flies by himself, and as long as the car is faster it has him before it and throws him off to the side. His own machine has to know that as well.
      else if (head) { const more = Math.max(0, speed - Math.max(0, p.velocity[0] * fx + p.velocity[2] * fz)), off = beside ? 2.5 + Math.max(0, more - 5) * 0.4 : 0; push = [fx * more + sx * off, fz * more + sz * off]; /* The same as long as it is about the same: each change is one that his machine did not expect. */ if (Math.hypot(push[0] - was[0], push[1] - was[1]) < 2) push = was; }
      // The blow is told at once and in one go.
      most = p.floored ? 99 : Math.max(0.5, speed * 0.25);
      break;
    }
    const dx = push[0] - was[0],
      dz = push[1] - was[1],
      // Nothing pushes him any more: that is soon over, however fast it was.
      k = Math.min(1, Math.max(most, push[0] || push[1] ? 0 : (Math.hypot(was[0], was[1]) - 4) * 0.5) / (Math.hypot(dx, dz) || 1)),
      x = eighth(was[0] + dx * k),
      z = eighth(was[1] + dz * k);
    if (x || z) {
      // In a crowd that pushes him too, the car is the stronger one.
      p.swept = [x, z];
      s.counters[pushed] = s.time;
      s.counters[`${pushed}/x`] = x;
      s.counters[`${pushed}/z`] = z;
    }
    outOfCars(g, p);
  }
  for (const v of s.vehicles) s.carsWere[v.id] = [v.position[0], v.position[2]];
}
/** Whatever has become of him: he is in no car. The engine says which way is the shortest out of it, past walls and everybody's bodywork. If there is none, the car has not come that far. */
function outOfCars(g: Game, p: PlayerState) {
  const [x, y, z] = p.position, near = g.s.vehicles.filter((v) => { const o = outline[v.kind]; return v.kind !== 'glassBoat' && v.held === undefined && (v.position[0] - x) ** 2 + (v.position[2] - z) ** 2 < (Math.max(o.front, o.back) + o.wide + BODY) ** 2 && Math.abs(v.position[1] - y) < 3.5; });
  if (!near.length) return;
  // Whoever lies is as broad as he is, and cars stand high above the road.
  const tall = p.floored || p.stance === 'downed' ? 0.9 : p.stance === 'crouch' || p.stance === 'slide' ? 1.25 : 1.75;
  let out = g.world.clear(p, BODY - 0.01, tall);
  if (!out) {
    for (const v of near) {
      const was = g.s.carsWere[v.id], t = g.s.bumps.find((b) => b[0] === v.id);
      // Only one that is coming at him.
      if (!was || !withinVehicle(v, x, z, BODY + 0.05) || !(Math.hypot(v.position[0] - was[0], v.position[2] - was[1]) < 2) || Math.hypot(v.velocity[0], v.velocity[2]) < STANDS || (v.position[0] - was[0]) * (x - v.position[0]) + (v.position[2] - was[1]) * (z - v.position[2]) <= 0) continue;
      v.position[0] = was[0]; v.position[2] = was[1];
      if (!hasTyres(v.kind)) v.speed = v.driveSpeed = Math.sign(v.speed) * Math.min(Math.abs(v.speed), 0.5);
      if (t) t[1] = 1; else pays(g, v, 1);
    }
    out = g.world.clear(p, BODY - 0.01, tall);
    if (!out) return;
  }
  const far = Math.hypot(out[0], out[2]);
  if (!far) return;
  // Whoever lies crawls out, as fast as the car comes after him and a little faster.
  const goes = Math.max(...near.map((v) => { const was = g.s.carsWere[v.id]; return was ? Math.min(1.5, Math.hypot(v.position[0] - was[0], v.position[2] - was[1])) : 0; })), k = p.floored ? Math.min(1, (CRAWLS + goes * 1.1) / far) : 1;
  // Out of one that stands his own step eases him (movement.ts, SQUIRMS). In one go it was a jump of the whole picture by more than a metre.
  if (goes < 0.004 && !p.floored) return;
  p.position[0] += out[0] * k; p.position[2] += out[2] * k;
  const floor = g.world.groundHeight(p.position[0], p.position[2], y + 0.42);
  if (floor > p.position[1]) p.position[1] = floor;
}
/** `wide`: 0 in the middle of its nose, 1 at its corner. From the middle he goes the way it goes, from a corner less far and more to the side. */
function hit(g: Game, v: VehicleState, p: PlayerState, blow: number, to: Vec3, out: Vec3, at: Vec3, wide = 0, soft = false) {
  const s = g.s,
    speed = Math.max(0.1, Math.hypot(to[0], to[2])),
    // The faster the farther, from two metres up to four or five.
    along = (Math.min(blow, 16) * (1.02 - 0.3 * wide * wide)) / speed,
    // A fast car is faster than he flies. From the middle of its bonnet he has to come off to the side, or it would drive on through him.
    aside = Math.max(1.4 + 4 * wide, along * speed * (0.3 + 0.35 * wide) * Math.max(0, Math.min(1, (blow - 6) / 6)));
  s.counters[`brush/${p.id}`] = s.time;
  pushed(g, p);
  if (!soft && speed > DOWN && blow >= DOWN && fell(g, p, { x: to[0] * along + out[0] * aside, z: to[2] * along + out[2] * aside, up: Math.min(4, 2.4 + (blow - DOWN) * 0.2), cause: 'vehicle', at }, 'car')) {
    pays(g, v, 0.12);
    // At 60 km/h it is 28. He stood up after fourteen metres without a scratch.
    hurt(g, p, Math.max(0, Math.min(p.health - 1, Math.round((blow - DOWN) * BRUISES))), at);
    return;
  }
  // Slowly, or because he has only just been thrown: he keeps his feet and is out of its way.
  const push: Vec3 = [to[0] * along * 0.8 + out[0] * 1.8, 0, to[2] * along * 0.8 + out[2] * 1.8];
  strike(p, push[0], push[2]);
  contactPlayer(g, p, { what: 'stagger', part: 'torso', cause: 'vehicle', at, push, ticks: 11, metres: Math.hypot(push[0], push[2]) * 0.1 });
  pays(g, v, 0.08);
  counter(s, 'car/stumble');
}
/** Health for each metre a second above that at which he goes down. */
const BRUISES = 2.2;
/** Ticks somebody of the story is on the ground, and how many of them he needs to get up: as the picture has it (client/stage/score.ts). */
const FLAT = 112;
/**
 * People of the story. The engine only pushes them (authority.ts), and so a car had the father of mission 1 before its bumper at 31 km/h, on his feet, and a prisoner for 31 m at 60 km/h.
 * Whoever is hit is thrown off to the side he is on, lies there and gets up again. He has no health to lose, for the story still needs him. Below 15 km/h he steps aside.
 */
export function meetFolk(g: Game) {
  const s = g.s, n = s.counters, w = g.world;
  for (const h of s.people) {
    const key = `folk/${h.id}`, pos = h.position, ends = () => { delete h.down; delete h.toward; for (const k of ['x', 'y', 'z', 'vx', 'vz']) delete n[`${key}/${k}`]; };
    const held = h.mode === 'carry' || h.mode === 'drag' || h.kind === 'wounded' || !!h.hang || h.grip !== undefined || h.health === 0 || s.climbs.has(h.id) || pos[1] < -800;
    if (h.down && (held || !--h.down)) ends();
    if (held || s.softCars) continue;
    // His mission has put him somewhere else meanwhile.
    if (h.down && Math.hypot(pos[0] - n[`${key}/x`], pos[2] - n[`${key}/z`]) > 2.5) ends();
    for (const v of s.vehicles) {
      const [vx, , vz] = v.velocity, speed = Math.hypot(vx, vz);
      if (v.kind === 'glassBoat' || v.held !== undefined || speed < STANDS) continue;
      const ox = pos[0] - v.position[0], oz = pos[2] - v.position[2];
      if (ox * ox + oz * oz > 100 || pos[1] > v.position[1] + vehicleHeight[v.kind] - 0.35 || pos[1] < v.position[1] - 1.2) continue;
      const back = -Math.sin(v.yaw) * vx - Math.cos(v.yaw) * vz < 0 ? -1 : 1, fx = -Math.sin(v.yaw) * back, fz = -Math.cos(v.yaw) * back, along = ox * fx + oz * fz, side = -ox * fz + oz * fx,
        front = reach(v.kind, back) + BODY - along, wide = outline[v.kind].wide, flank = wide + BODY - Math.abs(side);
      // As far as it comes in the next tick: by then he has to be on his way.
      if (front < -Math.max(AHEAD, speed / 30) || flank <= 0 || along < -reach(v.kind, -back) - BODY) continue;
      // Deep inside it already: he rides in it, and it did not run into him.
      if (Math.min(front, flank) > Math.max(0.35, speed / 30) + 0.15 || (Math.min(front, flank) > 0.3 && pos[1] > v.position[1] + 0.3)) continue;
      const right = side === 0 ? (h.id.length & 1 ? 1 : -1) : Math.sign(side), sx = -fz * right, sz = fx * right;
      if (h.down) { n[`${key}/vx`] += sx * 0.8; n[`${key}/vz`] += sz * 0.8; continue; }
      if (speed < DOWN || front > flank + 0.5) { if (front < flank + 0.5) { const x = pos[0] + sx * ASIDE, z = pos[2] + sz * ASIDE; if (!w.blocked(x, pos[1], z, BODY - 0.03, 1.5, true)) { pos[0] = x; pos[2] = z; } } continue; }
      const off = Math.min(1, Math.abs(side) / wide), blow = Math.min(speed, 16), go = blow * (0.75 - 0.25 * off), out = 2 + 2 * off + blow * 0.3;
      h.down = FLAT; n[`${key}/x`] = pos[0]; n[`${key}/y`] = pos[1]; n[`${key}/z`] = pos[2]; n[`${key}/vx`] = fx * go + sx * out; n[`${key}/vz`] = fz * go + sz * out;
      h.toward = Math.atan2(n[`${key}/vx`], n[`${key}/vz`]); // On his back, his feet to the car.
      pays(g, v, 0.12); counter(s, 'car/folk');
    }
    if (!h.down) continue;
    // Whatever his scene would have him do meanwhile: he slides to a stop, and before a wall.
    let x = n[`${key}/x`], y = n[`${key}/y`], z = n[`${key}/z`]; const vx = n[`${key}/vx`], vz = n[`${key}/vz`], free = (X: number, Z: number) => !w.blocked(X, w.groundHeight(X, Z, y + 0.42), Z, BODY - 0.03, 0.8, true) && y - w.groundHeight(X, Z, y + 0.42) < 1;
    if (free(x + vx / 30, z + vz / 30)) { x += vx / 30; z += vz / 30; } else if (free(x + vx / 30, z)) x += vx / 30; else if (free(x, z + vz / 30)) z += vz / 30;
    y += Math.max(-0.2, Math.min(0.2, w.groundHeight(x, z, y + 0.42) - y));
    n[`${key}/x`] = pos[0] = x; n[`${key}/y`] = pos[1] = y; n[`${key}/z`] = pos[2] = z;
    n[`${key}/vx`] = vx * 0.88; n[`${key}/vz`] = vz * 0.88;
  }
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
    const o = outline[v.kind], [X, Y, Z] = v.position, fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), far = (Math.max(o.front, o.back) + BODY) ** 2 + (o.wide + BODY) ** 2;
    for (let i = 0; i < b.count; i++) {
      const ox = b.x[i] - X, oz = b.z[i] - Z;
      if ((b.flags[i] & 8) || ox * ox + oz * oz > far || !(a.hp[i] > 0) || a.drag[i] || a.deck[i] || a.climb[i] || b.engine[i] || a.aboard[i] || (alone && (b.pose[i] || a.herd[i] || a.boss[i])) || b.y[i] > Y + vehicleHeight[v.kind] - 0.35 || b.y[i] < Y - 1.2) continue;
      const side = oz * fx - ox * fz, along = ox * fx + oz * fz, flank = o.wide + BODY - Math.abs(side), front = reach(v.kind, along) + BODY - Math.abs(along);
      if (flank <= 0 || front <= 0) continue;
      const right = side === 0 ? (b.look[i] & 1 ? 1 : -1) : Math.sign(side);
      // The engine pushes him out of its way (authority.ts). Before its nose he is not pushed along for ever, but off to the side he is on.
      if (front < flank && !a.thrown[i]) { b.x[i] -= fz * right * ASIDE; b.z[i] += fx * right * ASIDE; a.coast[i] = 0; }
      const key = `car/aside/${b.id[i]}`;
      if (!a.stun[i] && !a.thrown[i] && s.time - (s.counters[key] ?? -30) >= 30) {
        s.counters[key] = s.time;
        contact(g, i, { what: 'shove', cause: 'vehicle', push: [v.velocity[0] * 0.5 - fz * right * 1.5, 0, v.velocity[2] * 0.5 + fx * right * 1.5] });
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
