import type { MissionContext } from '../../../src/sim/mission.ts';
import { exit } from '../../../src/sim/vehicles.ts';
import { carryDeck } from '../../../src/sim/water.ts';
import { gesture } from '../../../src/sim/gesture.ts';
import { host } from '../06-home-court/host.ts';
import { cue, move } from '../06-home-court/small.ts';
import { BEAM, BELLS, house, inHouse, LAKE, POCKETS } from './places.ts';
import { handling } from '../../../src/shared/vehicle.ts';
import type { Car } from '../../../src/sim/state.ts';

// What the lake takes goes down into it, a man or a boat with everybody in it. Nobody is there in one picture and gone in the next.
type C = MissionContext;
/** Ticks until he is gone, and metres he goes down in each: slowly first, then all at once. */
const TAKES = 27, down = (n: number) => 0.02 + 0.009 * n, SPECTATOR = 6;
export function pull(c: C, id: number) { c.counters['pull/' + id] ??= c.tick; }
export const isPulled = (c: C, id: number) => c.counters['pull/' + id] !== undefined;
/** A boat. It fights no more, nobody can get into it, and the engine leaves it alone. */
export function founder(c: C, tag: string) {
  const g = host(c), v = c.vehicle(tag);
  if (!v) return;
  const { army } = g.s;
  for (let i = 0; i < army.view.count; i++) if (army.deck[i] === v.id + 1) pull(c, army.view.id[i]);
  // Someone can board after the bell. Unseat from the back while the deck is still at the surface.
  // A held boat skips drive(), including its usual release of passengers from a wreck.
  for (let i = v.occupants.length - 1; i >= 0; i--) {
    const p = g.s.players[g.playerIndex(v.occupants[i])];
    if (p) exit(g, p);
  }
  for (const p of g.s.players) if (p.deck === v.id) delete p.deck;
  v.health = 0;
  v.held = 0;
  v.speed = 0;
  c.counters['founder/' + v.id] = c.tick;
}
/** No boat rows through the tin boxes: whoever comes too near is turned aside. Metres from the middle of a box to the middle of a boat. */
const CLEAR = 4.4;
function tin(c: C) {
  for (const v of host(c).s.vehicles) {
    if (v.kind !== 'glassBoat' || !(v.health > 0) || v.held !== undefined || v.occupants.some((id) => id !== null && id >= 0)) continue;
    for (const [x, z] of POCKETS) {
      const [bx, , bz] = inHouse(v.position), dx = bx - x, dz = bz - z, d = Math.hypot(dx, dz);
      if (d >= CLEAR || d < 0.01) continue;
      const by = Math.min(CLEAR - d, 0.2), to = house(bx + (dx / d) * by, 0, bz + (dz / d) * by);
      // Carry the crew through this correction too. Otherwise each nudge slides the deck out from under them.
      const [oldX, y, oldZ] = v.position;
      // placed: a boat without players is turned aside from a tin box, twenty centimetres a step at most, and its crew goes with it.
      v.position = [to[0], y, to[2]];
      carryDeck(host(c), v, oldX, oldZ, v.yaw);
    }
  }
}
/** Half a hull, how much water stays between two of them, metres a step they give way at most, and how far of it aside where they meet with the bow. */
const { width: WIDE, length: LONG } = handling.glassBoat, GAP = 0.12, YIELDS = 0.2, SLIPS = 0.06;
const hit = { deep: 0, x: 0, z: 0, bow: false };
/** Two hulls seen from above: how deep they are in each other, and the shortest way for the first one out of it. With `GAP` around them. */
function hulls(a: Car, b: Car) {
  const dx = a.position[0] - b.position[0], dz = a.position[2] - b.position[2], sa = Math.sin(a.yaw), ca = Math.cos(a.yaw), sb = Math.sin(b.yaw), cb = Math.cos(b.yaw);
  hit.deep = 0;
  if (dx * dx + dz * dz > (2 * (LONG + WIDE)) ** 2) return false;
  const along = Math.abs(sa * sb + ca * cb), aside = Math.abs(ca * sb - sa * cb);
  let least = Infinity;
  for (let k = 0; k < 4; k++) {
    const x = k === 0 ? sa : k === 1 ? ca : k === 2 ? sb : cb, z = k === 0 ? ca : k === 1 ? -sa : k === 2 ? cb : -sb, bow = k % 2 === 0;
    const far = dx * x + dz * z, over = (bow ? LONG + LONG * along + WIDE * aside : WIDE + WIDE * along + LONG * aside) + GAP - Math.abs(far);
    if (over <= 0) return false;
    if (over < least) { least = over; hit.x = far < 0 ? -x : x; hit.z = far < 0 ? -z : z; hit.bow = bow; }
  }
  hit.deep = least;
  return true;
}
/** Whoever a player sits in is moved by nobody: their own machine would not know. A boat on a way of its own gives way only to those and to its like. */
const rank = (v: Car) => (v.occupants.some((id) => id !== null && id >= 0) ? 2 : v.route?.length ? 1 : 0);
/** Moves a boat with everybody on its deck, unless land, a bell, a tin box or a wall is there. `hard`: only land and what stands in the city stops it. */
function shift(c: C, v: Car, dx: number, dz: number, hard: boolean) {
  const g = host(c), W = g.world, [oldX, y, oldZ] = v.position, x = oldX + dx, z = oldZ + dz, sin = Math.sin(v.yaw), cos = Math.cos(v.yaw);
  for (const k of [LONG - WIDE, 0, WIDE - LONG]) {
    const X = x + sin * k, Z = z + cos * k;
    if (W.waterHeight(X, Z) <= W.groundHeight(X, Z, y + 0.64, true) || W.blocked(X, y, Z, WIDE, 1.5, true, true)) return false;
    if (!hard && W.course && W.course.overlap(X, y + 0.25, Z, WIDE, 1.2) > Math.max(0.05, W.course.overlap(X - dx, y + 0.25, Z - dz, WIDE, 1.2) + 0.001)) return false;
  }
  // What stands there already is only not brought nearer.
  const nearer = (px: number, pz: number, r: number) => { const d = Math.hypot(x - px, z - pz); return d < r && d < Math.hypot(oldX - px, oldZ - pz); };
  if (!hard && (BELLS.some(([bx, , bz]) => nearer(bx, bz, 2.6)) || POCKETS.some(([px, pz]) => { const at = house(px, 0, pz); return nearer(at[0], at[2], CLEAR); }))) return false;
  // placed: two boats give way to each other, twenty centimetres a step at most and otherwise no faster than the one that pushes, and everybody aboard goes along.
  v.position = [x, y, z];
  carryDeck(g, v, oldX, oldZ, v.yaw);
  return true;
}
/** Straight out of the other one, or past what is in the way there, or, before the two stay in each other, close along a bell or a box. */
const TURNS = [0, 0.6, -0.6, 1.1, -1.1];
function aside(c: C, v: Car, dx: number, dz: number, last: boolean) {
  for (const hard of last ? [false, true] : [false]) for (const w of TURNS) {
    // As far out of it as straight on, but never a longer way than a boat gives way at once.
    const co = Math.cos(w), si = Math.sin(w), k = Math.min(1 / co, Math.max(1, YIELDS / 2 / Math.hypot(dx, dz)));
    if (shift(c, v, (dx * co - dz * si) * k, (dz * co + dx * si) * k, hard)) return true;
  }
  return false;
}
/** No boat lies in another one. The engine leaves boats out where cars meet, and the rounds over the theatre pass each other three metres apart. */
function abreast(c: C) {
  const boats = host(c).s.vehicles.filter((v) => v.kind === 'glassBoat' && v.health > 0 && v.held === undefined);
  // Twice: whoever has just made room can be in a third one.
  for (let n = 0; n < 2; n++) for (let i = 0; i < boats.length; i++) for (let j = i + 1; j < boats.length; j++) {
    const a = boats[i], b = boats[j], ra = rank(a), rb = rank(b);
    if ((ra === 2 && rb === 2) || !hulls(a, b)) continue;
    const step = Math.min(hit.deep, (YIELDS + (ra === 2 ? Math.abs(a.speed) : rb === 2 ? Math.abs(b.speed) : 0) / 30) / 2);
    let { x, z } = hit;
    // Bow to bow neither would ever get past: they slide off to the side on which they are already.
    if (hit.bow) { const t = ((a.position[0] - b.position[0]) * z - (a.position[2] - b.position[2]) * x < 0 ? -1 : 1) * Math.min(1, SLIPS / 2 / step); [x, z] = [x + z * t, z - x * t]; }
    x *= step; z *= step;
    if (ra === rb && aside(c, a, x / 2, z / 2, false)) { if (!aside(c, b, -x / 2, -z / 2, false)) aside(c, a, x / 2, z / 2, true); continue; }
    // The lesser one makes room, the first of two alike has just found none. The other one helps only if no player sits in it.
    const second = ra >= rb;
    if (second ? aside(c, b, -x, -z, false) : aside(c, a, x, z, false)) continue;
    if (second ? ra < 2 && aside(c, a, x, z, false) : rb < 2 && aside(c, b, -x, -z, false)) continue;
    if (second) aside(c, b, -x, -z, true); else aside(c, a, x, z, true);
  }
  // Whoever still comes too near stops rowing. It is not moved, and goes on as soon as there is room.
  for (let i = 0; i < boats.length; i++) for (let j = i + 1; j < boats.length; j++) if (hulls(boats[i], boats[j]) && hit.deep > GAP / 2) for (const v of [boats[i], boats[j]]) if (rank(v) === 1) v.speed *= 0.6;
}
/** Those who lie on the ground of the lake where somebody dives. The stage draws them, and they stay. */
// Four players bring 26 singers. Three escape, and the ushers and the men at the doors can go under too.
// Keep one place per body until the players have left, including when the whole choir sinks together.
export const SUNK = Array.from({ length: 32 }, (_, i) => 'sunk' + i);
function lies(c: C, x: number, y: number, z: number) {
  const g = host(c), k = c.counters;
  // A diver can turn back at any point during the descent.
  if (!g.s.players.some((p) => Math.hypot(p.position[0] - x, p.position[2] - z) < 60)) return;
  // A place that is free, or one of which nobody sees that it is empty.
  const id = SUNK.find((s) => k['lies/' + s] === undefined) ?? SUNK.find((s) => !g.s.players.some((p) => Math.hypot(p.position[0] - k[`lies/${s}/x`], p.position[2] - k[`lies/${s}/z`]) < 60));
  if (!id) return;
  k['lies/' + id] = c.tick; k[`lies/${id}/x`] = x; k[`lies/${id}/z`] = z;
  k[`lies/${id}/y`] = y;
  move(c, id, [x, y, z]); cue(c, 'lake/lies/' + id);
}
/** Every tick, whatever act it is. */
export function pulls(c: C) {
  const k = c.counters, { army, vehicles } = host(c).s, v = army.view;
  tin(c);
  abreast(c);
  // The last metre to the ground.
  if (c.tick % 3 === 0) for (const id of SUNK) {
    const y = k[`lies/${id}/y`], x = k[`lies/${id}/x`], z = k[`lies/${id}/z`];
    if (y === undefined) continue;
    const ground = host(c).world.groundHeight(x, z, y + 0.3), to = Math.max(ground, y - 0.09);
    if (Math.abs(to - y) > 0.001) { k[`lies/${id}/y`] = to; move(c, id, [x, to, z]); }
  }
  for (const key of Object.keys(k)) {
    if (key.startsWith('pull/')) {
      const id = +key.slice(5), i = v.id.indexOf(id), n = c.tick - k[key];
      // Hand him to the stage on a whole tenth of a second, together with the
      // other bodies settling on the bottom. Keep his last depth until then.
      if (i < 0 || i >= v.count || !(army.hp[i] > 0) || (n > TAKES && c.tick % 3 === 0)) {
        if (i >= 0 && i < v.count) {
          if (army.hp[i] > 0) lies(c, v.x[i], v.y[i], v.z[i]);
          c.retire(id, true);
        }
        delete k['pulled/' + id]; delete k[key];
        continue;
      }
      if (!n) gesture(host(c), i, null);
      v.pose[i] = SPECTATOR;
      army.passive[i] = 1;
      army.deck[i] = 0;
      army.vx[i] = army.vz[i] = army.vy[i] = 0;
      // The boat founders over the proscenium. The current carries the men
      // off the nearer edge while they are still above its crossbeam.
      const [x, , z] = inHouse([v.x[i], v.y[i], v.z[i]]), gap = BEAM.half[2] + 0.36 - Math.abs(z - BEAM.z);
      if (gap > 0 && Math.abs(x) < BEAM.half[0] + 0.36 && v.y[i] > LAKE - 1.05) {
        const to = house(x, 0, z + (z < BEAM.z ? -1 : 1) * Math.min(gap, 0.075));
        // placed: the current takes a sinking man off the nearer edge of the beam, 7.5 centimetres a step at most.
        v.x[i] = to[0]; v.z[i] = to[2];
      }
      k['pulled/' + id] = v.y[i] = Math.max(Math.min(v.y[i], k['pulled/' + id] ?? Infinity) - (n <= TAKES ? down(n) : 0), host(c).world.groundHeight(v.x[i], v.z[i], LAKE - 1.3));
    } else if (key.startsWith('founder/')) {
      const boat = vehicles.find((q) => q.id === +key.slice(8)), n = c.tick - k[key];
      if (!boat) { delete k[key]; continue; }
      // placed: after 27 steps it lies four metres down in the lake, and only then leaves the world.
      if (n > TAKES) { boat.position = [boat.position[0], LAKE - 900, boat.position[2]]; delete k[key]; continue; }
      // placed: it founders straight down, 2 to 26 centimetres a step.
      boat.position = [boat.position[0], boat.position[1] - down(n), boat.position[2]];
    }
  }
}
