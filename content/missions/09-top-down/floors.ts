import type { MissionContext } from '../../../src/sim/mission.ts';
import { host, mark } from '../06-home-court/host.ts';
import { building, levels } from './places.ts';

const WEST = -1.0, EAST = 1.9, SOUTH = 0.1;
/** The direction each floor gets its daylight from, as seen from the middle of the tower. Floors without one keep all or none. */
export const floors: Record<number, number | undefined> = { 10: WEST, 8: EAST, 6: WEST, 4: SOUTH };

/** The glass on that side is already gone when the party arrives. Found by position, because panel numbers change with the model. */
export function open(c: MissionContext) {
  if (!mark(c, 'floors/open')) return;
  const w = host(c).world, panels: number[] = [];
  for (const q of w.boxes) {
    if (q.b !== building || q.panel.kind !== 'window') continue;
    const [x, y, z] = q.panel.center, level = levels.findIndex((h, i) => y > h && y < (levels[i + 1] ?? Infinity)) + 1, from = floors[level];
    if (from !== undefined && Math.cos(Math.atan2(x - 143, z - 61) - from) > 0.9) panels.push(q.id);
  }
  if (panels.length) c.act({ collapse: building, panels });
}
