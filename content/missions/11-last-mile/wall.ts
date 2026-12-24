import type { MissionContext } from '../../../src/sim/mission.ts';
import { host, mark } from '../06-home-court/host.ts';
import { her } from './guest.ts';
import { areas, OUT, WAGONS, WALL, wagon } from './places.ts';
import { lines } from './lines.ts';

// Five wagons, chained. Fast enough they are firewood, and there is a lawn on both sides for those who would rather not.
type C = MissionContext;
/** Metres past the wall, the way out of town. */
export const past = (at: readonly number[]) => (at[0] - areas.wall.center[0]) * OUT[0] + (at[2] - areas.wall.center[2]) * OUT[1];
const panels = (c: C) => {
  const { world } = host(c);
  return WAGONS.map((s) => {
    const [x, , z] = wagon(s);
    for (const j of world.around(x, z, 1.5)) if (world.boxes[j].id === WALL || world.boxes[j].panel.health === 130) if (Math.hypot(world.boxes[j].panel.center[0] - x, world.boxes[j].panel.center[2] - z) < 0.5) return world.hp[j] > 0;
    return false;
  });
};
export function wall(c: C) {
  if (mark(c, 'wall')) {
    WAGONS.forEach((s, k) => {
      const [x, , z] = wagon(s), yaw = Math.atan2(OUT[0], OUT[1]);
      c.act({ spawn: { unit: k % 2 ? 'spearman' : 'crossbowman', at: [x + OUT[0] * 2.6, 19.8, z + OUT[1] * 2.6], yaw, group: 'wall', pose: 'guard', fixed: true } });
    });
    c.act({ spawn: { unit: 'drummer', at: [wagon(0)[0] + OUT[0] * 8, 19.8, wagon(0)[2] + OUT[1] * 8], group: 'wall', pose: 'work', fixed: true } });
  }
  const near = c.near('wall', 90);
  if (near && mark(c, 'wall/drum')) {
    c.act({ signal: 'wall/drum' });
    c.act(lines.wall);
  }
  if (near && Math.hypot(near.position[0] - areas.wall.center[0], near.position[2] - areas.wall.center[2]) < 55 && mark(c, 'wall/up')) c.act({ group: 'wall', pose: 'join' });
  const up = panels(c), was = c.counters['wall/left'] ?? WAGONS.length, left = up.filter(Boolean).length;
  c.counters['wall/left'] = left;
  if (left < was) {
    c.act({ signal: 'wall/breaks' });
    if (mark(c, 'said/through')) c.act(lines.through);
  }
  up.forEach((stands, k) => { if (!stands) mark(c, 'wagon/' + k); });
}
/** She counts, not the car and not you. */
export const through = (c: C) => past(her(c)) > 14;
