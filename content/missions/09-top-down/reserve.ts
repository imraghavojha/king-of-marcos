import type { MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId } from '../../../src/shared/types.ts';
import { mark, since } from '../06-home-court/host.ts';
import { come, many } from '../nearer.ts';

// Three and four players. The groups the beats send are the same men as before, but `send` looks at the plan only and may
// set them down on another floor. Now half of them start on the stairs next to the players, and the other half a little later on another side.
// With one or two nothing here runs.
type C = MissionContext;
/** Seconds between the two halves; how long the second looks for another side; and when nobody waits for a way any more. */
const LATER = 9, LOOKS = 6, OVER = 40;
/** Who is sent, by the beat that sends them (index.ts). */
const GROUPS = {
  climbs: ['climber', 'climber', 'levy'],
  climbs2: ['climber', 'levy', 'climber', 'manAtArms'],
  after: ['climber', 'manAtArms', 'levy', 'climber'],
  watch: ['manAtArms', 'levy', 'spearman', 'levy'],
  'pull-in': ['manAtArms', 'climber', 'spearman', 'levy', 'levy'],
} satisfies Record<string, UnitId[]>;
export type Sent = keyof typeof GROUPS;
const NAMES = Object.keys(GROUPS) as Sent[];
const half = (k: Sent, n: number): UnitId[] => GROUPS[k].filter((_, i) => i % 2 === n);

/** The beat asks here first. True: they come this way, and it does not have to send them. */
export function brought(c: C, k: Sent): boolean {
  if (!many(c)) return false;
  // One hears them before one sees them, as before.
  if (mark(c, 'reserve/' + k) && k === 'pull-in') c.act({ signal: 'horn' });
  return true;
}
/** Runs in every act. */
export function reserve(c: C) {
  if (!many(c) || c.tick % 15) return;
  const n = c.counters;
  for (const k of NAMES) {
    const t = since(c, 'reserve/' + k), one = `reserve/${k}/1`, two = `reserve/${k}/2`, x = `reserve/${k}/x`, z = `reserve/${k}/z`;
    if (t < 0 || t > OVER || n[two] !== undefined) continue;
    if (n[one] === undefined) {
      const at = come(c, half(k, 0), 'sent');
      if (at) mark(c, one), ([n[x], , n[z]] = at);
      continue;
    }
    const later = since(c, one);
    if (later > LATER && (come(c, half(k, 1), 'sent', undefined, [n[x], 0, n[z]]) || (later > LATER + LOOKS && come(c, half(k, 1), 'sent')))) mark(c, two);
  }
}
