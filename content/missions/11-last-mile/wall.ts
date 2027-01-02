import type { MissionContext } from '../../../src/sim/mission.ts';
import { host, mark } from '../06-home-court/host.ts';
import { her } from './guest.ts';
import { areas, HALVES, OUT, WAGONS, WALL, wagon } from './places.ts';
import { lines } from './lines.ts';

// Five wagons, chained twice. A single one is firewood if you are fast enough. These are not, until somebody opens them from inside: wagons.ts.
type C = MissionContext;
/** Metres past the wall, the way out of town. */
export const past = (at: readonly number[]) => (at[0] - areas.wall.center[0]) * OUT[0] + (at[2] - areas.wall.center[2]) * OUT[1];
export const stands = (c: C, [x, , z]: readonly number[]) => {
  const { world } = host(c);
  for (const j of world.around(x, z, 1.5)) if (world.boxes[j].b >= WALL && Math.hypot(world.boxes[j].panel.center[0] - x, world.boxes[j].panel.center[2] - z) < 0.5) return world.hp[j] > 0;
  return false;
};
const ALL = [...WAGONS.map((s) => wagon(s)), ...HALVES.map(([x, y, z]): [number, number, number] => [x, y, z])];
/** Half a wagon in the street stops whoever is careless, and nobody for long: with a bumper against it for two seconds it gives way. */
function leans(c: C) {
  const g = host(c);
  HALVES.forEach(([x, y, z], k) => {
    const key = 'half/' + k, by = g.s.vehicles.some((v) => v.occupants.length && v.health > 0 && Math.abs(v.speed) < 5 && Math.hypot(v.position[0] - x, v.position[2] - z) < 5.4);
    if (!by || !stands(c, [x, y, z])) return void (c.counters[key] !== undefined && (c.counters[key] = Math.max(0, c.counters[key] - 1)));
    if ((c.counters[key] = (c.counters[key] ?? 0) + 1) < 60) return;
    for (const j of g.world.around(x, z, 1.5)) {
      const { b, panel } = g.world.boxes[j], base = g.world.panelBase(b);
      if (b >= WALL && base !== undefined && g.world.hp[j] > 0 && Math.hypot(panel.center[0] - x, panel.center[2] - z) < 0.5) c.act({ collapse: b, panels: [j - base] });
    }
  });
}
/** Every wagon that has become firewood, once: `wagon/<number>/gone`. The first five are the wall. */
export function wagons(c: C) {
  leans(c);
  ALL.forEach((at, k) => {
    if (c.counters['wagon/' + k] !== undefined || !c.near(at as [number, number, number], 14) || stands(c, at)) return;
    mark(c, 'wagon/' + k);
    c.act({ signal: `wagon/${k}/gone` });
    c.act({ signal: 'wagon/breaks' });
  });
}
export function wall(c: C) {
  if (mark(c, 'wall')) {
    WAGONS.forEach((s, k) => {
      const [x, , z] = wagon(s), yaw = Math.atan2(OUT[0], OUT[1]);
      c.act({ spawn: { unit: k % 2 ? 'spearman' : 'crossbowman', at: [x + OUT[0] * 2.6, 19.8, z + OUT[1] * 2.6], yaw, group: 'wall', pose: 'guard', fixed: true, wakes: 'seen' } });
    });
    c.act({ spawn: { unit: 'drummer', at: [wagon(0)[0] + OUT[0] * 8, 19.8, wagon(0)[2] + OUT[1] * 8], group: 'wall', pose: 'work', fixed: true, wakes: 'seen' } });
  }
  const near = c.near('wall', 90);
  if (near && mark(c, 'wall/drum')) {
    c.act({ signal: 'wall/drum' });
    c.act(lines.wall);
  }
  // Three seconds later, always. It is the whole idea of the place.
  if (c.tick - (c.counters['wall/drum'] ?? c.tick) === 90 && mark(c, 'said/yards')) c.act({ speaker: 'dhruv', line: 'Through the yards. Get behind the wagons.' });
  const up = WAGONS.map((_, k) => c.counters['wagon/' + k] === undefined), was = c.counters['wall/left'] ?? WAGONS.length, left = up.filter(Boolean).length;
  c.counters['wall/left'] = left;
  if (left < was) {
    c.act({ signal: 'wall/breaks' });
    if (mark(c, 'said/through')) c.act(lines.through);
  }
}
/** She counts, not the car and not you. */
export const through = (c: C) => past(her(c)) > 14;
