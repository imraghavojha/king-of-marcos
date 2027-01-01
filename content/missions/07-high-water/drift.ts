import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { ANIMS } from '../../../src/shared/constants.ts';
import { handling, vehicleHeight, withinVehicle, type DrivingState } from '../../../src/shared/vehicle.ts';
import { knock } from '../../../src/sim/pressure.ts';
import { pose } from '../../../src/sim/roles.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { LAKE } from './basin.ts';
import { DOWN } from './lakeside.ts';
import { bus, busPassengers, floats, height, keep, put } from './lake.ts';
import { COMES, CREW, FLIES, HOOKS, LONG, pontoon, RAFT, RING_UP, RINGS } from './pontoon.ts';
import { RIVER } from './basin.ts';

/**
 * They want the bus as well: across the weir, so that the water stays. Their pontoon comes down behind it, goes past, throws two hooks and
 * pulls. While a rope holds, the bus goes faster and nobody up there lets go to take a hand. Each rope that comes off makes it turn.
 *
 * One of them shoots, and when he has fallen, or a little later, the next. Whoever loses his rope to a knife throws his hook at the boat, once in a while: that is the engine's own hookman.
 *
 * Three ways: cut them, from the boat or from the roof, at the nose and at the tail. Shoot whoever holds them, and somebody else takes over, once. Or run the
 * boat into the pontoon, and one of them loses his rope. Whoever does nothing sees the bus arrive where it would have arrived anyway.
 *
 * Nobody on the pontoon ever gets off it. When they have no rope any more they shoot after the boat until it is past, and then they have had enough.
 */
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** Is rope `k` tight? */
const tight = (c: C, k: number) => since(c, 'drift/on/' + k) >= 0 && since(c, 'drift/off/' + k) < 0;
export const ropes = (c: C) => (tight(c, 0) ? 1 : 0) + (tight(c, 1) ? 1 : 0);
/** Both have been on it, and are off again. */
export const loose = (c: C) => since(c, 'drift/free') >= 0;
/** One of them shoots, or is about to. */
export const shoots = (c: C) => since(c, 'drift/shoots') >= 0 && since(c, 'drift/enough') < 0;
/** How far it has turned, because of the ropes. */
export const swings = (c: C) => c.counters['drift/turned'] ?? 0;
/** The end of the bus where rope `k` is, above the water. */
function ring(v: DrivingState, k: number): Vec3 {
  const yaw = 2 * Math.atan2(v.rotation[1], v.rotation[3]);
  return [v.position[0] + Math.sin(yaw) * RINGS[k], v.position[1] + 1.55 + RING_UP, v.position[2] + Math.cos(yaw) * RINGS[k]];
}
/** For the arrow: the rope that is nearest to the boat. */
export function end(c: C): Vec3 {
  const v = bus(c)!, b = host(c).s.vehicles.find((o) => o.tag === 'glass')!, ends = [0, 1].filter((k) => tight(c, k)).map((k) => ring(v, k));
  return ends.sort((p, q) => flat(p, b.position) - flat(q, b.position))[0];
}
/** Where the boat has to lie beside the bus so that one reaches a rope from her deck: the nearest one that is tight, `w` is where she lies now. */
export const pulled = (c: C, w: number) => [0, 1].filter((k) => tight(c, k)).map((k) => RINGS[k] * 0.8).sort((p, q) => Math.abs(p - w) - Math.abs(q - w))[0] as number | undefined;
/** Those on the pontoon, by their place in CREW. -1: not there, or dead. */
function crew(c: C): number[] {
  const a = host(c).s.army, group = a.groups.indexOf('pontoon'), n = c.counters['drift/men'] ?? 0, them: number[] = [];
  if (group < 0) return [];
  for (let i = 0; i < a.view.count; i++) if (a.group[i] === group) them.push(a.hp[i] > 0 ? i : -1);
  return them.slice(0, n || undefined);
}
/** They are there from the beginning of the lake, upstream, and wait like everybody. */
export function ready(c: C) {
  if (!mark(c, 'drift/there')) return;
  const at = pontoon(0, 0), men = CREW.filter((m) => c.players.length >= m.least);
  c.counters['drift/men'] = men.length;
  for (const m of men) { const [x, z] = spot(at, m.at); c.act({ spawn: { unit: m.unit, at: [x, LAKE + RAFT.up, z], pose: 'guard', wakes: 'hurt', fixed: true, held: true, group: 'pontoon', contingent: 'redBoar' } }); }
}
const spot = (at: { x: number; z: number; yaw: number }, [u, w]: readonly [number, number]): [number, number] => [at.x + u * Math.cos(at.yaw) + w * Math.sin(at.yaw), at.z - u * Math.sin(at.yaw) + w * Math.cos(at.yaw)];
/** One rope less. */
function off(c: C, k: number, why: 'cut' | 'slips') {
  if (!tight(c, k)) return;
  mark(c, 'drift/off/' + k);
  c.act({ setProp: 'drift/rope' + k, active: false });
  c.act(cue(`drift/${why}/${k}`));
}

/** Who is on its roof, and where on it: across, along, and how far below it he still is. Whoever tries to get in is given a hand up there: inside there is water. */
interface Rider { p: PlayerState; u: number; w: number; low: number }
const PULLS = 0.4;
export function riders(c: C, v: DrivingState): Rider[] {
  const s = Math.sin(v.yaw), k = Math.cos(v.yaw), top = v.position[1] + vehicleHeight.bus, m = c.counters;
  return host(c).s.players.flatMap((p) => {
    if (p.vehicle === v.id) { p.vehicle = null; p.stance = 'stand'; p.velocity = [0, 0, 0]; v.occupants.length = 0; p.position = [v.position[0], top, v.position[2]]; }
    if (p.vehicle !== null || p.health <= 0) return [];
    const dx = p.position[0] - v.position[0], dz = p.position[2] - v.position[2], u = dx * k - dz * s, w = dx * s + dz * k, y = p.position[1] - top, id = 'drift/pull/' + p.id;
    // From the boat it is a hand's breadth too high for a jump. Four people up there have hands.
    if (p.deck === undefined && p.stance === 'air' && y < -0.02 && y > -0.75 && withinVehicle(v, p.position[0], p.position[2], 0.95) && !(since(c, id) >= 0 && since(c, id) < 1.5)) m[id] = c.tick;
    const t = since(c, id);
    if (t >= 0 && t < PULLS) {
      const left = Math.max(1, Math.round((PULLS - t) * 30)), edge = (a: number, half: number) => a + (Math.max(-half, Math.min(half, a)) - a) / left;
      p.velocity = [0, 0, 0];
      return [{ p, u: edge(u, handling.bus.width - 0.4), w: edge(w, handling.bus.length - 0.4), low: y - y / left }];
    }
    return p.deck === undefined && Math.abs(y) < 0.3 && p.velocity[1] <= 0.1 && withinVehicle(v, p.position[0], p.position[2], 0.1) ? [{ p, u, w, low: 0 }] : [];
  });
}
/** And with the bus they go, round and down the river. */
export function carries(v: DrivingState, on: Rider[]) {
  const s = Math.sin(v.yaw), k = Math.cos(v.yaw);
  for (const { p, u, w, low } of on) p.position = [v.position[0] + u * k + w * s, v.position[1] + vehicleHeight.bus + low, v.position[2] - u * s + w * k];
}

/**
 * Twelve metres of bus drive the water before them, and it takes whoever swims there along the side of it. Without this it went over them, and they looked out of it
 * from inside for a second and a half. Whoever is on the roof, or deep enough to pass beneath, is left alone.
 */
const SHOVES = 0.14;
export function aside(c: C, v: DrivingState, on: Rider[]) {
  const s = Math.sin(v.yaw), k = Math.cos(v.yaw), { width, length } = handling.bus, w = host(c).world, { army: a, players } = host(c).s;
  const out = (x: number, y: number, z: number, tall: number): [number, number] | undefined => {
    if (y > v.position[1] + vehicleHeight.bus - 0.7 || y + tall < v.position[1] + 0.2) return;
    const dx = x - v.position[0], dz = z - v.position[2], u = dx * k - dz * s, l = dx * s + dz * k, side = width + 0.34 - Math.abs(u), end = length + 0.34 - Math.abs(l);
    if (side <= 0 || end <= 0) return;
    // To the nearer side, or the other way where that is the bank or a pier.
    for (const [du, dl] of side < end + 1 ? [[Math.sign(u || 1), 0], [-Math.sign(u || 1), 0], [0, Math.sign(l || 1)]] : [[0, Math.sign(l || 1)], [Math.sign(u || 1), 0]]) {
      const by = Math.min(SHOVES, du ? (du * u > 0 ? side : 2 * width + 0.68 - side) : end), X = x + (du * k + dl * s) * by, Z = z + (dl * k - du * s) * by;
      if (!w.blocked(X, y, Z, 0.3, Math.min(1.2, tall), true)) return [X, Z];
    }
  };
  for (const p of players) {
    if (p.vehicle !== null || p.deck !== undefined || p.health <= 0 || on.some((r) => r.p === p)) continue;
    const to = out(p.position[0], p.position[1], p.position[2], 1.7);
    if (to) [p.position[0], p.position[2]] = to;
  }
  // placed: the river does it, a hand's breadth a tick, as with the players.
  for (let i = 0; i < a.view.count; i++) if (a.hp[i] > 0 && !a.deck[i]) { const to = out(a.view.x[i], a.view.y[i], a.view.z[i], 1.7); if (to) [a.view.x[i], a.view.z[i]] = to; } // placed: see above
}

/** `now`: metres the bus has come. Called every tick once it moves. */
export function drift(c: C, v: DrivingState, b: DrivingState | undefined, now: number) {
  const g = host(c), m = c.counters, t = since(c, 'lake/bus');
  if (mark(c, 'drift/comes')) c.act(cue('drift/comes'));
  // Whoever sits at the wheel leans on the horn, again and again, until somebody has come. In the rain that is how one finds him.
  if (t > 6 && c.tick % 210 === 0 && since(c, 'lake/jam') < 0 && m['lake/is/bus'] === undefined) c.act(cue('lake/horn'));
  for (const k of [0, 1]) {
    if (t > HOOKS[k] && mark(c, 'drift/thrown/' + k)) c.act(cue('drift/throws/' + k));
    if (t > HOOKS[k] + FLIES && mark(c, 'drift/on/' + k)) { m['drift/holder/' + k] = k; c.act({ setProp: 'drift/rope' + k, active: true }); }
  }
  const up = g.s.players.filter((p) => p.health > 0), men = crew(c), over = since(c, 'lake/jam') >= 0, both = since(c, 'drift/on/1') >= 0;
  for (const k of [0, 1]) {
    const prop = g.s.props.find((p) => p.id === 'drift/rope' + k);
    if (prop) prop.position = ring(v, k);
    if (tight(c, k) && c.used('drift/rope' + k) && !prop?.active) off(c, k, 'cut');
    if (over) off(c, k, 'slips');
  }
  if (both && !ropes(c) && mark(c, 'drift/free')) {
    m['drift/from'] = Math.round(now);
    c.act(cue('drift/free/' + Math.round(now)));
    if (!over && busPassengers(c) > 0) c.act({ setProp: 'save/bus', active: true });
  }
  // It pulls the nose round first. With one rope less it swings round the other, and with none it goes on turning until the water stops it.
  const gone = [0, 1].filter((k) => since(c, 'drift/off/' + k) >= 0).length, want = both ? -0.35 + 1.2 * gone : 0, was = swings(c), speed = (m['drift/turns'] = Math.max(-0.5, Math.min(0.5, (m['drift/turns'] ?? 0) * 0.96 + (want - was) * 0.05)));
  if (!over) m['drift/turned'] = was + speed / 30;

  const at = pontoon(now, t, since(c, 'drift/free'), m['drift/from'] ?? 0), water = RIVER + height(c), deck = Math.max(g.world.groundHeight(at.x, at.z, water + 0.3) + 0.35, water + RAFT.up);
  theirs(c, at, deck, men, up);
  if (b) hulls(c, v, b, at);
}
/** Whoever holds a rope holds it. Whoever shoots, shoots. The others stand ready. */
function theirs(c: C, at: { x: number; z: number; yaw: number }, deck: number, men: number[], up: PlayerState[]) {
  const g = host(c), a = g.s.army, v = a.view, m = c.counters, holds = [0, 1].map((k) => (tight(c, k) ? m['drift/holder/' + k] : -1));
  for (const k of [0, 1]) {
    if (!tight(c, k) || (men[holds[k]] ?? -1) >= 0) { m['drift/alone/' + k] = c.tick; continue; }
    // Nobody at it. The next one takes it up, and if there is no next one it runs out over the edge.
    if (c.tick - m['drift/alone/' + k] < 75) continue;
    // Whoever has a crossbow puts it down for that, if nobody else is left.
    const free = men.flatMap((i, n) => (i >= 0 && n > 1 && !holds.includes(n) ? [n] : [])), next = since(c, 'drift/taken') >= 0 ? -1 : (free.find((n) => CREW[n].unit !== 'crossbowman') ?? free[0] ?? -1);
    if (next >= 0) { m['drift/taken'] = c.tick; m['drift/holder/' + k] = holds[k] = next; c.act(cue('drift/takes/' + k)); } else off(c, k, 'slips');
  }
  const near = up.length ? Math.min(...up.map((p) => Math.hypot(p.position[0] - at.x, p.position[2] - at.z))) : 999, t = since(c, 'lake/bus');
  if (t > COMES && near < 48 && mark(c, 'drift/aims')) c.act(cue('drift/aims'));
  if (since(c, 'drift/aims') > 1 && mark(c, 'drift/shoots')) c.act({ group: 'pontoon', pose: 'join' });
  // It goes on down the river, and so does whoever has four people to bring home. He stops when they are past him, or after half a minute.
  const free = since(c, 'drift/free');
  if ((free > 30 || (free > 9 && near > 45) || since(c, 'lake/jam') >= 0) && mark(c, 'drift/enough')) c.act(cue('drift/enough'));
  if (shoots(c)) for (const e of g.events) if (e.type === 'projectile' && e.kind === 'bolt' && Math.hypot(e.origin[0] - at.x, e.origin[2] - at.z) < 3.4) aims(c, e, up);
  // Whoever has lost his rope has his hands free. He whirls the hook for two seconds, and then it flies at somebody.
  for (const n of [0, 1]) if ((men[n] ?? -1) >= 0 && !holds.includes(n) && since(c, 'drift/off/' + n) > 1 && since(c, 'drift/enough') < 0 && mark(c, 'drift/whirled/' + n)) c.act(cue('drift/whirls/' + n));
  // One bow after the other, against three and four two at first. The next one stands up when the one before him has fallen, or after nine seconds.
  const bows = men.flatMap((_, n) => (CREW[n].unit === 'crossbowman' ? [n] : [])), fallen = bows.filter((n) => men[n] < 0).length;
  if (fallen > (m['drift/fallen'] ?? 0)) { m['drift/fallen'] = fallen; m['drift/fell'] = c.tick; }
  const turn = (n: number) => { const k = bows.indexOf(n) - (c.players.length > 2 ? 1 : 0); return k <= 0 || since(c, 'drift/shoots') > 9 * k || (fallen >= k && since(c, 'drift/fell') > 2); };
  const armed = (n: number) => (n > 1 ? turn(n) : since(c, 'drift/whirled/' + n) > 2 && !(since(c, 'drift/caught/' + n) > 5));
  // Five seconds on his rope, then the current is stronger than he is. He has that one hook.
  for (const n of [0, 1]) if ((men[n] ?? -1) >= 0 && g.s.players.some((p) => p.hooked === v.id[men[n]]) && mark(c, 'drift/caught/' + n)) c.act(cue('drift/catches/' + n));
  // His eye follows the drifting deck during the wind-up. Once the hook leaves his
  // hand it cannot follow another turn or step. Allow a third of a second in flight.
  const b = g.s.vehicles.find((o) => o.tag === 'glass'), goes = b && !b.occupants.length && m['drift/at/x'] !== undefined ? [b.position[0] - m['drift/at/x'], b.position[2] - m['drift/at/z']] : [0, 0];
  if (b) { m['drift/at/x'] = b.position[0]; m['drift/at/z'] = b.position[2]; }
  for (const n of [0, 1]) { const i = men[n] ?? -1; if (i >= 0 && a.wind[i] > 10 && !a.passive[i]) { a.aimX[i] += goes[0]; a.aimZ[i] += goes[1]; } }
  const lies = since(c, 'lake/jam') > DOWN * 0.8;
  men.forEach((i, n) => {
    if (i < 0) return;
    const [x, z] = spot(at, CREW[n].at), k = holds.indexOf(n), t = since(c, 'drift/rams'), falls = t >= 0 && t < 1.4;
    floats(c, i);
    a.air[i] = 0; v.water[i] = 0; a.vx[i] = a.vy[i] = a.vz[i] = 0;
    if (a.thrown[i]) a.thrown[i] = 0;
    if (shoots(c) && k < 0 && !falls && armed(n)) {
      if (a.passive[i]) { a.steady[i] = 0; pose(g, i, 'join'); }
      // He does what he likes on his square metre. Everywhere else is water.
      v.x[i] = Math.max(x - 0.3, Math.min(x + 0.3, v.x[i])); v.z[i] = Math.max(z - 0.3, Math.min(z + 0.3, v.z[i])); v.y[i] = deck;
      if (v.anim[i] === ANIMS.indexOf('run') || v.anim[i] === ANIMS.indexOf('walk')) v.anim[i] = ANIMS.indexOf('brace');
      return;
    }
    keep(c, i);
    const throws = n < 2 && since(c, 'drift/thrown/' + n) >= 0 && since(c, 'drift/thrown/' + n) < FLIES;
    put(c, i, [x, deck, z], k >= 0 || throws || (n < 2 && since(c, 'drift/thrown/' + n) < 0) ? at.yaw + Math.PI : at.yaw, falls ? 'stagger' : throws ? 'throw' : k >= 0 ? 'grab' : n < 2 && since(c, 'drift/whirled/' + n) >= 0 && since(c, 'drift/whirled/' + n) < 2.2 ? 'cheer' : n > 1 && shoots(c) ? 'kneel' : since(c, 'drift/enough') >= 0 ? (lies || n % 2 ? 'kneel' : 'idle') : 'idle');
  });
}
/** A bolt towards somebody who moves, and the one who shoots moves too. He gives it as much lead as the boat makes way: whoever changes course is missed. */
function aims(c: C, e: { id: number; origin: Vec3; velocity: Vec3 }, up: PlayerState[]) {
  const g = host(c), missile = g.s.missiles.find((o) => o.id === e.id), m = c.counters, k = (m['drift/bolts'] = (m['drift/bolts'] ?? 0) + 1);
  // Never at a head in the water. Nobody on the boat: into her planks.
  const glass = g.s.vehicles.find((o) => o.tag === 'glass'), dry = up.filter((p) => p.position[1] > RIVER + height(c) - 0.8), p = dry.sort((q, r) => flat(q.position, e.origin) - flat(r.position, e.origin))[k % Math.max(1, dry.length)] ?? (glass && { position: glass.position, velocity: glass.velocity, health: 0, stance: 'stand', vehicle: glass.id, deck: glass.id });
  if (!missile || !p) return;
  const boat = g.s.vehicles.find((o) => o.id === (p.vehicle ?? p.deck)), way = boat ? boat.velocity : p.velocity, speed = Math.hypot(...e.velocity), t = flat(p.position, e.origin) / speed;
  // Every second one goes into her planks, a step beside him, and all of them when he is nearly down.
  const low = k % 2 || p.health < 45, dx = p.position[0] - e.origin[0], dz = p.position[2] - e.origin[2], d = Math.hypot(dx, dz) || 1, by = low ? 1.1 : 0;
  const to: Vec3 = [p.position[0] + way[0] * t - (dz / d) * by, p.position[1] + (low ? -0.1 : p.stance === 'crouch' ? 0.75 : 1.15), p.position[2] + way[2] * t + (dx / d) * by];
  e.velocity = [(to[0] - e.origin[0]) / t, (to[1] - e.origin[1]) / t + 0.5 * missile.gravity * t, (to[2] - e.origin[2]) / t];
  missile.velocity = [...e.velocity];
}
/** The boat does not go through the bus, and not through the pontoon either. */
function hulls(c: C, v: DrivingState, b: DrivingState, at: { x: number; z: number; yaw: number }) {
  const g = host(c), m = c.counters;
  const move = (x: number, z: number) => {
    b.position[0] += x; b.position[2] += z;
    for (const p of g.s.players) if (p.deck === b.id || p.vehicle === b.id) { p.position[0] += x; p.position[2] += z; }
  };
  const dx = b.position[0] - at.x, dz = b.position[2] - at.z, d = Math.hypot(dx, dz) || 1, s = Math.sin(at.yaw), k = Math.cos(at.yaw);
  const touches = [-2.4, 0, 2.4].some((w) => { const x = dx + Math.sin(b.yaw) * w, z = dz + Math.cos(b.yaw) * w; return Math.abs(x * k - z * s) < RAFT.half[0] + 1.1 && Math.abs(x * s + z * k) < RAFT.half[1] + 1.1; });
  if (touches) {
    move((dx / d) * 0.12, (dz / d) * 0.12);
    if (Math.abs(b.speed) > 4 && (since(c, 'drift/rams') < 0 || since(c, 'drift/rams') > 5)) {
      m['drift/rams'] = c.tick;
      c.act(cue('drift/rams/' + (m['drift/rammed'] = (m['drift/rammed'] ?? 0) + 1)));
      const k = [0, 1].find((n) => tight(c, n));
      if (k !== undefined) off(c, k, 'slips');
      for (const p of g.s.players) if (p.deck === b.id && p.vehicle === null) knock(p, dx, dz, 2);
      b.speed *= -0.3;
    } else if (Math.abs(b.speed) > 1) b.speed *= 0.85;
  }
  if (flat(v.position, b.position) < 12) {
    // The steering footprint stops short of both ends. Use the full hull
    // (vehicles/specs.ts) and the bus body, including its 20 cm rear offset.
    const sv = Math.sin(v.yaw), cv = Math.cos(v.yaw);
    const x = b.position[0] - v.position[0] - 0.2 * sv, z = b.position[2] - v.position[2] - 0.2 * cv;
    const { depth, nx, nz } = hullContact(b, x, z, v.yaw, handling.bus.width, 6.08);
    if (depth > 0) {
      const step = Math.min(depth, 0.6);
      // The bow sheers to the nearer side when they meet head-on. Keep
      // steerage at low throttle or the bus can pin her for the whole ride.
      const end = nx * sv + nz * cv;
      const side = Math.abs(end) > 0.9 ? Math.sign((x * cv - z * sv) * end) * step * 0.45 : 0;
      move(nx * step + nz * side, nz * step - nx * side);
      const inward = Math.sin(b.yaw) * nx + Math.cos(b.yaw) * nz;
      if (b.speed * inward > 0 && Math.abs(b.speed) > 1.5) b.speed *= 1 - 0.2 * inward * inward;
    }
  }
}

/** Depth and outward normal for the glass boat against another rectangle.
 * x and z are the boat centre relative to its centre. Both sizes are half extents. */
export function hullContact(b: DrivingState, x: number, z: number, yaw: number, width: number, length: number) {
  const sv = Math.sin(yaw), cv = Math.cos(yaw), sb = Math.sin(b.yaw), cb = Math.cos(b.yaw);
  const across = Math.abs(Math.cos(b.yaw - yaw)), along = Math.abs(Math.sin(b.yaw - yaw));
  const beam = 1.45, half = 4.7;
  // Project on the sides and ends of both. Resolve only the shallowest
  // contact so a glancing blow can slide along the side.
  let depth = Infinity, nx = 0, nz = 0;
  const axis = (u: number, w: number, reach: number) => {
    const d = x * u + z * w, overlap = reach - Math.abs(d);
    if (overlap < depth) { depth = overlap; nx = d < 0 ? -u : u; nz = d < 0 ? -w : w; }
  };
  axis(cv, -sv, width + across * beam + along * half);
  axis(sv, cv, length + along * beam + across * half);
  axis(cb, -sb, beam + across * width + along * length);
  axis(sb, cb, half + along * width + across * length);
  return { depth, nx, nz };
}
