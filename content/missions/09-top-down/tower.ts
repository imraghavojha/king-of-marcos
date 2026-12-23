import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import { mark, since } from '../06-home-court/host.ts';
import { building, levels } from './places.ts';
import { stages } from './stages.ts';

export const fall = (n: number): Action[] => [{ collapse: building, panels: stages[n] }, { signal: 'kellam/fall/' + n }];

/** Highest level somebody must have left before each stage may go. The first two and the last run on their own cues. */
const above: [stage: number, level: number][] = [[2, 11], [3, 9], [4, 7], [5, 6]];

/** Height is the timer. Once the whole party is below a stage it is hit, sheds dust, and falls close above their heads. */
export function follow(c: MissionContext) {
  const live = c.players.filter((p) => p.health > 0);
  for (const [n, level] of above) {
    if (since(c, 'fell/' + n) >= 0) continue;
    if (!live.length || live.some((p) => p.position[1] > levels[level - 1] - 3)) return;
    if (mark(c, 'warn/' + n)) { c.act({ signal: 'stone/hit' }); c.act({ signal: 'kellam/warn/' + n }); }
    // A cut sling costs the engines the time of another stone.
    if (since(c, 'warn/' + n) > (c.used('sling') ? 16 : 7) && mark(c, 'fell/' + n)) for (const a of fall(n)) c.act(a);
    return;
  }
}
