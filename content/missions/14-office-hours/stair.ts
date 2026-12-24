import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { host, mark } from '../06-home-court/host.ts';
import { lines } from './lines.ts';
import { spoken } from './voice.ts';

// The open stair of the building site, to which the marker leads. As built, seven bullets that miss somebody outside take one column away,
// and with it every landing from the third floor to the roof. While the first act runs its columns and flights hold bullets. A charge still
// brings it down, and then the marker shows the other stair, and somebody says at once that there is one.
type C = MissionContext;
/** Middle of the stair, the columns within so many metres, and the floor on which the marker stands. */
const STAIR: Vec3 = [-795.2, 11, 268], REACH = 8, HOLDS = 6000, MARKED: Vec3 = [-792.6, 25, 269.4];
/** Where the other stair comes out. */
export const OTHER: Vec3 = [-814, 25, 288.5];
const parts = (c: C, kinds: string[]) => { const w = host(c).world; return [...w.around(STAIR[0], STAIR[2], REACH)].filter((j) => w.boxes[j].owner === j && kinds.includes(w.boxes[j].panel.kind)); };
export const gone = (c: C) => c.counters['stair/gone'] !== undefined;
export function stair(c: C) {
  if (c.id !== 'site') return;
  const w = host(c).world;
  if (mark(c, 'stair/firm')) for (const j of parts(c, ['column', 'stair', 'beam'])) if (w.hp[j] > 0) w.hp[j] = Math.max(w.hp[j], HOLDS);
  if (gone(c) || c.tick % 10 || w.groundHeight(MARKED[0], MARKED[2], MARKED[1] + 0.8) > MARKED[1] - 1 && parts(c, ['stair']).every((j) => w.hp[j] > 0)) return;
  // On empty ground there never was one.
  if (!parts(c, ['stair']).length || !mark(c, 'stair/gone') || c.big) return;
  c.act(lines.idleSite); spoken(c, lines.idleSite);
}
