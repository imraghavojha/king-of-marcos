import type { MissionContext } from '../../../src/sim/mission.ts';
import { exit } from '../../../src/sim/vehicles.ts';
import { carryDeck } from '../../../src/sim/water.ts';
import { hidden } from '../../../src/sim/director.ts';
import { gesture } from '../../../src/sim/gesture.ts';
import { host } from '../06-home-court/host.ts';
import { cue, move } from '../06-home-court/small.ts';
import { BEAM, house, inHouse, LAKE, POCKETS } from './places.ts';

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
/** Those who lie on the ground of the lake where somebody dives. The stage draws them, and they stay. */
// Four players bring 26 singers. Three escape, and the ushers and the men at the doors can go under too.
// Keep one place per body until the players have left, including when the whole choir sinks together.
export const SUNK = Array.from({ length: 32 }, (_, i) => 'sunk' + i);
function lies(c: C, x: number, y: number, z: number) {
  const g = host(c), k = c.counters;
  if (hidden(g, x, y, z) || !g.s.players.some((p) => Math.hypot(p.position[0] - x, p.position[2] - z) < 60)) return;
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
