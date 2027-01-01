import { FIELDS } from '../shared/car-grid.ts';
import { CARS } from '../shared/car-specs.ts';
import { strike } from '../shared/movement.ts';
import { Button as B, type PlayerState, type Vec3 } from '../shared/types.ts';
import { contactPlayer } from './body.ts';
import { bruise, hurt } from './combat.ts';
import { bails, fell, RUNS } from './felled.ts';
import type { Game } from './index.ts';
import { counter, type Car } from './state.ts';
import { exit } from './vehicles.ts';

/**
 * People on the bed of a pickup. He holds the gun, or he holds the rail: whoever aims or shoots there stands loose, and a hard bend, a
 * jump or a blow shakes him. How loose he is stands in the car's own state (`looseL`, `looseR`, `looseBack`), so everybody sees him sway for two
 * seconds before he goes. Three ways out: he takes his finger off, he ducks, or the driver opens the corner.
 */
const field = (which: string) => FIELDS.findIndex(([name]) => name === which);
const LOOSE = [field('looseL'), field('looseR'), field('looseBack')], ROLL = field('roll'), MOST = 63;
/** What he stands without trouble, in g: with a gun in both hands, with a hand on the rail, and down behind the cab. */
const FREE = 0.45, HOLDS = 1, DUCKS = 1.6;
/** Share of all he can bear, per second and g above that. */
const SHAKEN = 1.6, CATCHES = 0.9;
/** So long he counts as shooting after a shot, in ticks. */
const BUSY = 20;
/** From here on one sees it, and hears him. */
const TELL = 26;

/** After a car has moved. `was` is how fast it went before, `steps` how many steps of its driver this tick had. */
export function riders(g: Game, v: Car, was: Vec3, steps: number) {
  const lost = blow(g, v, was, steps);
  if (v.kind === 'dirtBike') { overTheBars(g, v, lost); return; }
  if (v.kind !== 'horse') jolted(g, v, lost);
  const c = v.chassis;
  if (!c) return;
  // It comes down hard: the springs take four metres a second, the rest goes into the frame.
  const down = v.velocity[1] - was[1];
  if (was[1] < -4 && down > 4) v.health = Math.max(Math.min(1, v.health), v.health - (down - 4) * 12);
  if (v.kind !== 'pickup') return;
  for (let k = 0; k < LOOSE.length; k++) {
    const id = v.occupants[2 + k];
    if (id === undefined) { c[LOOSE[k]] = 0; continue; }
    const p = g.s.players[g.playerIndex(id)], kit = g.s.kit[g.playerIndex(id)];
    if (!p || !steps || !v.health) continue;
    const seconds = steps / 30, ax = (v.velocity[0] - was[0]) / seconds / 9.81, ay = (v.velocity[1] - was[1]) / seconds / 9.81, az = (v.velocity[2] - was[2]) / seconds / 9.81;
    const over = Math.abs(c[ROLL] / FIELDS[ROLL][1]) > 1.1, ducks = !!(kit.frame.buttons & B.crouch), busy = p.aiming || (kit.fireTick >= 0 && g.s.time - kit.fireTick < BUSY);
    // Up and down he has his knees for.
    const felt = Math.sqrt(ax * ax + az * az) + Math.max(0, Math.abs(ay) - 1) * 0.5, bears = ducks ? DUCKS : busy ? FREE : HOLDS;
    const old = c[LOOSE[k]] ?? 0;
    // No single tick throws anybody, however hard: there is always the moment in which one sees it.
    let now = old / MOST + (felt > bears ? Math.min(0.3, (felt - bears) * SHAKEN * seconds) : -CATCHES * seconds);
    c[LOOSE[k]] = Math.max(0, Math.min(MOST, Math.round(now * MOST)));
    // Rounding must not hold him loose for ever.
    if (felt <= bears && old > 0 && c[LOOSE[k]] === old) c[LOOSE[k]]--;
    if (old < TELL && c[LOOSE[k]] >= TELL && !over) {
      contactPlayer(g, p, { what: 'shove', cause: 'vehicle', push: [-ax * 3, 0, -az * 3], ticks: 10 });
      counter(g.s, 'bed/loose');
    }
    if (c[LOOSE[k]] >= MOST || over) { thrown(g, v, k, [-ax, 0, -az]); return; }
  }
}

/** When a seat is vacated, the balance belongs to the rider who moves up with it. */
export function leaveSeat(v: Car, index: number) {
  if (v.kind !== 'pickup' || !v.chassis || index >= 2 + LOOSE.length) return;
  for (let k = Math.max(0, index - 2); k < LOOSE.length - 1; k++)
    v.chassis[LOOSE[k]] = v.chassis[LOOSE[k + 1]] ?? 0;
  v.chassis[LOOSE[LOOSE.length - 1]] = 0;
}

/** Over the side he goes, with the speed of the car, and lies there for a moment. It costs him, but never his life. */
function thrown(g: Game, v: Car, k: number, way: Vec3) {
  const p = g.s.players[g.playerIndex(v.occupants[2 + k])], s = CARS[v.kind]!, seat = s.seats[2 + k], dx = -Math.sin(v.yaw), dz = -Math.cos(v.yaw);
  const push = Math.hypot(way[0], way[2]) || 1, speed = Math.hypot(v.velocity[0], v.velocity[2]), W = g.world;
  // To the side the car leaves, unless a wall is there.
  const side = Math.sign(-way[0] * dz + way[2] * dx) || (k ? 1 : -1);
  exit(g, p);
  for (const out of [side, -side]) {
    const x = v.position[0] + dx * seat[0] - dz * out * (s.wide + 0.7), z = v.position[2] + dz * seat[0] + dx * out * (s.wide + 0.7), y = W.groundHeight(x, z, v.position[1] + 0.6);
    if (y < v.position[1] - 3 || W.blocked(x, y, z, 0.31, 1.75)) continue;
    p.position = [x, y, z];
    break;
  }
  const fast = Math.min(9, speed * 0.6), n = speed || 1;
  strike(p, (v.velocity[0] / n) * fast + (way[0] / push) * 2.5, (v.velocity[2] / n) * fast + (way[2] / push) * 2.5, 2.2);
  p.floored = 26;
  p.reloading = false;
  hurt(g, p, Math.min(p.health - 1, 6 + speed * 0.9), [...v.position]);
  contactPlayer(g, p, { what: 'fall', cause: 'vehicle', push: [...p.velocity], ticks: 26, metres: fast * 0.2 });
  counter(g.s, 'bed/thrown');
}

/** What brakes and a hard bend take in a step at most, metres a second: 1.3 g. Only what goes beyond that is a blow. */
const BRAKES = 0.43;
/**
 * How hard this crash is, metres a second. `from`: how fast it went before it. That follows how fast it goes now, but no faster than brakes and bends could do it, and the blow is what lies
 * between the two: at its greatest, once. Every change of speed used to be added up. What a car pushes ahead of it judders, 27, 19 and 27 km/h again, and so a pickup with a parked bike before
 * it paid thirty times over, until its driver had one health left. A dip of a single tick is none either: the engine takes the speed from a car as it meets another, and gives it back
 * with that one's turn. On a bike nothing holds him, and there it counts at once. In the state of the game, so a saved game and a replay go on with it.
 */
export interface Blow { now: number; old: number; from: [x: number, z: number] }
function blow(g: Game, v: Car, was: Vec3, steps: number): Blow {
  const n = g.s.counters, key = 'blow/' + v.id, over = n[key] !== undefined, old = n[key] ?? 0, from: [number, number] = over ? [n[key + '/x'], n[key + '/z']] : [was[0], was[2]], ends = () => { if (over) for (const k of ['', '/x', '/z', '/off']) delete n[key + k]; };
  if (!v.occupants.length) { ends(); return { now: 0, old: 0, from }; }
  const takes = BRAKES * Math.max(1, steps), [x, y, z] = v.velocity;
  let dx = from[0] - x, dz = from[1] - z, off = Math.hypot(dx, dz);
  // It has got over it as far as it goes on at that pace.
  const k = off > takes ? 1 - takes / off : 0;
  dx *= k; dz *= k; off *= k;
  // Down on its wheels from high up: that is over in one tick.
  const down = Math.max(0, y - was[1] - 4), felt = v.health && v.kind !== 'dirtBike' ? Math.min(off, over ? n[key + '/off'] : 0) : off, now = Math.max(old - takes, Math.hypot(felt, down));
  if (off > 0 || now > 0) { n[key] = Math.max(0, now); n[key + '/x'] = x + dx; n[key + '/z'] = z + dz; n[key + '/off'] = off; } else ends();
  return { now, old, from };
}
/** What a body in a seat takes without harm: 32 km/h lost at once. And health for every metre a second beyond that. A wall at 51 km/h costs 12, at 80 it is 30. */
const BELTED = 9, BREAKS = 2.3;
/** The crash reaches whoever sits in it: once for all of it, as it comes in, and it never takes his life. The picture jolts with it, as with everything that hurts him. */
function jolted(g: Game, v: Car, lost: Blow) {
  const costs = (k: number) => Math.round(Math.max(0, k - BELTED) * BREAKS), more = costs(lost.now) - costs(lost.old), [x, z] = lost.from, speed = Math.hypot(x, z) || 1;
  if (more <= 0) return;
  for (const id of v.occupants) {
    const p = g.s.players[g.playerIndex(id)];
    // From where it met something, not from the car.
    if (p && p.health > 1) bruise(g, p, Math.min(p.health - 1, more), [v.position[0] + (x / speed) * 3, v.position[1] + 1, v.position[2] + (z / speed) * 3]);
  }
  counter(g.s, 'crash/felt');
}

/** Ticks after which it is hot in a car that burns, and from then on: ticks between two burns, and health for each. He has about eight seconds. */
const HEATS = 60, SCORCHES = 15, BURNS = 8;
/** Ticks after it broke, and metres a second, at which whoever sits in it climbs out without being told. */
const CLIMBS_OUT = 40, STANDS = 0.6;
/**
 * It is broken. Whoever sat in a car was set on his feet beside it in that tick, unhurt, at 0 km/h, while it rolled on for 30 m. He stays where he is, it rolls out with him in it and burns, and
 * he gets out when he wants to: by the key, and at speed that is a fall (felled.ts). Who only sat on it, on a bike or a horse, goes on as fast as it went, and falls.
 * Once it stands he climbs out by himself: there is nothing left to do in it. He sat there and burned to death without a word, and every mission that waits for a wreck to be left waited for him
 * (mission 3). The one rule for all of them: a wreck that stands is empty.
 */
export function broken(g: Game, v: Car, was: Vec3) {
  const n = g.s.counters, key = 'burns/' + v.id;
  if (!v.occupants.length) { delete n[key]; return; }
  const pit = g.world.course?.def.pit;
  // On the water, down in the depths, or where a mission holds it: out, as before.
  if (v.kind === 'glassBoat' || pit !== undefined && v.position[1] < pit) { for (const id of [...v.occupants]) { const p = g.s.players[g.playerIndex(id)]; if (p) exit(g, p); } return; }
  if (v.kind === 'horse' || v.kind === 'dirtBike') {
    const fast = Math.hypot(was[0], was[2]) > Math.hypot(v.velocity[0], v.velocity[2]) ? was : v.velocity;
    for (const id of [...v.occupants]) { const p = g.s.players[g.playerIndex(id)]; if (!p) continue; exit(g, p); if (Math.hypot(fast[0], fast[2]) > RUNS) bails(g, p, fast[0], fast[2], [...v.position]); }
    return;
  }
  const since = g.s.time - (n[key] ??= g.s.time);
  if (since >= CLIMBS_OUT && Math.hypot(v.velocity[0], v.velocity[2]) < STANDS) { for (const id of [...v.occupants]) { const p = g.s.players[g.playerIndex(id)]; if (p) { exit(g, p, true); if (p.vehicle === null) shies(p, v); } } if (!v.occupants.length) delete n[key]; return; }
  if (since < HEATS || (since - HEATS) % SCORCHES) return;
  for (const id of [...v.occupants]) { const p = g.s.players[g.playerIndex(id)]; if (p) hurt(g, p, BURNS, [v.position[0] - Math.sin(v.yaw) * 1.5, v.position[1] + 1, v.position[2] - Math.cos(v.yaw) * 1.5]); }
}

/** Out of a fire he takes two steps away from it. He stood half a metre from it with the flames at his arm (mission 3). */
function shies(p: PlayerState, v: Car) {
  const s = Math.sin(v.yaw), c = Math.cos(v.yaw), right = (p.position[0] - v.position[0]) * c - (p.position[2] - v.position[2]) * s, side = Math.abs(right) < 0.2 ? 0 : Math.sign(right) * SHIES;
  if (side) strike(p, side * c, -side * s, 0, 9);
}
/** Metres a second. */
const SHIES = 4.6;
/** Metres per second in one blow that nobody holds on to a handlebar against: 25 km/h. */
const HOLDS_ON = 7;
/** A bike that stops dead does not stop its rider. He goes on the way it went, and lies: by the one rule for falls (felled.ts), so not through what stopped it. It costs him, but never his life. */
function overTheBars(g: Game, v: Car, { now: lost, from }: Blow) {
  if (lost < HOLDS_ON || !v.occupants.length) return;
  // The way it went, and not only shoved from the side at a standstill.
  let x = from[0] - v.velocity[0], z = from[1] - v.velocity[2];
  const l = Math.hypot(x, z) || 1;
  x *= lost / l; z *= lost / l;
  if (Math.hypot(...from) + lost < HOLDS_ON * 1.5) return;
  for (const k of ['', '/x', '/z', '/off']) delete g.s.counters['blow/' + v.id + k];
  for (const id of [...v.occupants]) {
    const p = g.s.players[g.playerIndex(id)];
    if (!p) continue;
    exit(g, p);
    const away = { x: x * 0.8, z: z * 0.8, up: Math.min(4, 2.2 + lost * 0.08) };
    if (!fell(g, p, { ...away, cause: 'vehicle', at: [...v.position] }, 'car')) strike(p, away.x * 0.4, away.z * 0.4);
    hurt(g, p, Math.min(p.health - 1, 6 + lost * 0.9), [...v.position]);
    counter(g.s, 'bike/thrown');
  }
}

const SILENT = new Set(['knife', 'poleaxe', 'grenade', 'dynamite', 'propane', 'firework', 'grenadeLauncher']);
const FLAT = field('flat');
/** Tyres that this tick's shots and blasts have reached. The picture asks the same events (client/vehicles/impacts.ts). */
export function punctures(g: Game) {
  for (const e of g.events) {
    const shot = e.type === 'shot' && !SILENT.has(e.weapon);
    if (!shot && e.type !== 'explosion') continue;
    for (const v of g.s.vehicles) {
      const s = CARS[v.kind];
      if (!s || !v.chassis || v.held !== undefined || (shot && v.occupants.includes(e.shooter))) continue;
      const o = e.type === 'shot' ? e.origin : e.position, X = v.position[0] - o[0], Z = v.position[2] - o[2], flat = v.chassis[FLAT];
      if (flat === 15 || X * X + Z * Z > (shot ? 6400 : 400)) continue;
      const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
      let bits = 0, near = Infinity;
      for (let i = 0; i < 4; i++) {
        const a = i < 2 ? s.base : -s.base, b = i % 2 ? s.track : -s.track, x = X + fx * a - fz * b, y = v.position[1] + s.radius - o[1], z = Z + fz * a + fx * b;
        if (e.type === 'explosion') { if (x * x + y * y + z * z < (e.radius * 0.45) ** 2) bits |= 1 << i; continue; }
        if (e.type !== 'shot') continue;
        // Only from the side on which one sees the wheel.
        const d = e.direction, t = x * d[0] + y * d[1] + z * d[2], out = i % 2 ? 1 : -1;
        if (t < 0.4 || t >= near || (x * -fz + z * fx) * out > 0) continue;
        if ((x - d[0] * t) ** 2 + (y - d[1] * t) ** 2 + (z - d[2] * t) ** 2 > (s.radius * 0.95) ** 2) continue;
        const panel = g.world.ray(o[0], o[1], o[2], d[0], d[1], d[2], t);
        if (panel >= 0 || g.world.terrainRay(o, d, t) < t - 0.6) continue;
        near = t; bits = 1 << i;
      }
      if (bits & ~flat) { v.chassis[FLAT] = flat | bits; counter(g.s, 'tyre/flat'); }
    }
  }
}
