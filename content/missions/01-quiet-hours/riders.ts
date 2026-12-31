import type { Vec3 } from '../../../src/shared/types.ts';
import { hidden } from '../../../src/sim/director.ts';
import { lead, on, type Way } from '../../../src/sim/mover.ts';
import type { MissionContext } from '../../../src/sim/mission.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { RIDE, RIDES, WAYS } from './places.ts';

// Everybody on a horse whom this mission leads by the hand while they are at home. They come from behind a corner, go through the lanes between
// the cars and leave behind the next corner. Nothing is ever put anywhere: src/sim/mover.ts takes each of them one step further, if there is room.
type C = MissionContext;
const Y = -32.2;
/** The living riders of a group, in the order in which they came. */
export function group(c: C, name: string): number[] {
  const a = host(c).s.army, code = a.groups.indexOf(name), list: number[] = [];
  if (code >= 0) for (let i = 0; i < a.view.count; i++) if (a.group[i] === code && a.hp[i] > 0) list.push(i);
  return list;
}
/** Nobody sees them appear. Puts one after the other on a way, each at his metre of it, or says no. */
export function begin(c: C, name: string, w: Way, froms = [0]): boolean {
  const spots = froms.map((s) => on(w, s));
  if (!spots.every(({ x, z }) => hidden(host(c), x, Y + 0.3, z))) return false;
  for (const { x, z, yaw } of spots) c.act({ spawn: { unit: 'cavalry', at: [x, Y, z], fixed: true, group: name, contingent: 'orsola', pose: 'guard', yaw } });
  return true;
}
/** Nobody sees him go either: out of the picture, behind a wall or far away. Until then he is still there. */
export function leaves(c: C, i: number): boolean {
  const g = host(c), v = g.s.army.view, x = v.x[i], z = v.z[i];
  if (!hidden(g, x, v.y[i] + 0.3, z) || c.players.some((p) => Math.hypot(p.position[0] - x, p.position[2] - z) < 95)) return false;
  return c.retire(v.id[i]);
}
/** So long after its time a pair still sets off. After that the others have the yard. */
const LATE = 3;
/** Metres of the way at which the two of a pair begin. The first one has the torch. */
const FROM = [4.2, 0];
/** On the last metres of a way they are out of the yard. */
const LAST = 20;
/** Leave the garden gate in single file. Take the wider lane once past the pool. */
export const crossingPace = (name: keyof typeof WAYS) => name === 'gardenCorner' ? 8.5 : RIDE;
export const crossingSide = (name: keyof typeof WAYS, metres: number, second: boolean) =>
  (second ? 2.3 : 0.6) + (name === 'gardenCorner' ? 1.7 * Math.max(0, Math.min(1, (metres - 12) / 10)) : 0);
/** Whoever has been shut in for so many ticks need not reach the end: he may go where nobody sees him. */
const SHUT = 90;
/** The four pairs of the run, two abreast wherever there is room for two. */
export function crossings(c: C) {
  RIDES.forEach(([key, after, name], n) => {
    const t = since(c, key) - after, w = WAYS[name], id = 'crossing' + n;
    if (since(c, key) < 0 || t < 0 || c.counters['run/rode' + n]) return;
    if (c.counters['run/rides' + n] === undefined) {
      if (t > LATE) c.counters['run/rode' + n] = 1;
      else if (begin(c, id, w, FROM)) { mark(c, 'run/rides' + n); c.act({ signal: 'run/ride' + n }); }
      return;
    }
    const pair = group(c, id);
    pair.forEach((i, k) => {
      const g = host(c), v = g.s.army.view, key = 'led/' + v.id[i],
        // At the last crossing the pair comes from the pool, across the way to the shutter.
        // Pass behind the runners and stay on the outside of the bend, out of their lane.
        pace = crossingPace(name), side = crossingSide(name, c.counters[key + '/s'] ?? 0, k > 0),
        s = lead(g, i, w, key, { pace: (c.counters[key + '/s'] ?? 0) > w.length - 1 ? 0 : pace, side, from: FROM[k] });
      if (c.counters[id + '/pass'] === undefined && s < w.length - 7) {
        // The hoofbeats announce a close pass once per pair, only if a runner is in its path.
        const speed = c.counters[key + '/v'] ?? 0;
        if (speed > 4) {
          const ahead = 0.65, p = on(w, s + speed * ahead, c.counters[key + '/o'] ?? side);
          if (c.players.some(({ position: [x, y, z], health }) => health > 0 && Math.abs(v.y[i] - y) < 1.6 && Math.hypot(p.x - x, p.z - z) < 4)) {
            mark(c, id + '/pass');
            c.act({ blow: [p.x, v.y[i], p.z], out: [v.x[i], v.y[i], v.z[i]], kind: 'floor', in: ahead, force: 0.35, radius: 1 });
          }
        }
      }
      if (s > w.length - LAST || (c.counters[key + '/shut'] ?? 0) > SHUT) {
        // Leave the pair in the world, including behind the camera.
        c.act({ group: id, pose: 'flee' });
        mark(c, 'run/rode' + n);
      }
    });
    if (!pair.length) c.counters['run/rode' + n] = 1;
  });
}
const PASSES = 10.5;
/** Where the rider in the yard is, so many seconds after `flow/rider`, if nothing holds him up. The picture looks for him there, for his torch. */
export const passes = (t: number) => spot(WAYS.gardenCorner, t * PASSES);
export function passer(c: C) {
  const w = WAYS.gardenCorner;
  if (c.counters['passes/clear'] !== undefined) return;
  for (const i of group(c, 'passes')) if (lead(host(c), i, w, 'led/passes', { pace: (c.counters['led/passes/s'] ?? 0) > w.length - 1 ? 0 : PASSES }) > w.length - 1.5) { mark(c, 'passes/clear'); c.act({ group: 'passes', pose: 'flee' }); }
}
/** After so many metres he stops galloping and looks along the rows. */
const GALLOPS = 40, SLOW = 2.4;
export const galloping = (c: C) => (c.counters['led/searcher/s'] ?? 0) < GALLOPS;
/** Where he is so many seconds after `lot/search`, if nothing holds him up, and the way he looks. The picture asks the same. */
export const searcher = (t: number) => spot(WAYS.search, Math.min(WAYS.search.length, Math.min(GALLOPS, t * PASSES) + SLOW * Math.max(0, t - GALLOPS / PASSES)))!;
export function search(c: C, i: number) {
  const w = WAYS.search, at = c.counters['led/searcher/s'] ?? 0;
  lead(host(c), i, w, 'led/searcher', { pace: at > w.length - 0.5 ? 0 : at < GALLOPS ? PASSES : SLOW });
}
function spot(w: Way, s: number): { at: Vec3; yaw: number } | undefined {
  if (s > w.length) return;
  const { x, z, yaw } = on(w, s);
  return { at: [x, Y, z], yaw };
}
