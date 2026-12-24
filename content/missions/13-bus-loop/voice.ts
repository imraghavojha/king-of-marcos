import type { Action, Beat, MissionContext } from '../../../src/sim/mission.ts';
import { mark, since } from '../06-home-court/host.ts';

// One sentence at a time. A sentence belongs to the moment it is about: it waits until nobody else is speaking, and if its moment has
// gone by then it is not said at all. The game's own rule for lines (client/core/turns.ts) comes after this one and has less to do.
type C = MissionContext;
/** Seconds until it has been said and can have been read by somebody who also looks at the street. The same measure as in client/core/turns.ts. */
export const takes = (text: string) => Math.max(0.45 + 0.044 * text.length + 0.07 * (text.match(/[.!?…]/g)?.length ?? 0), 0.33 + text.length / 17, 0.8);
export const free = (c: C) => c.tick >= (c.counters['voice/until'] ?? 0);
/** Nobody speaks for so many seconds: a picture stands alone, or an action of a step is saying something. */
export const hold = (c: C, seconds: number) => { c.counters['voice/until'] = Math.max(c.counters['voice/until'] ?? 0, c.tick + Math.ceil(seconds * 30)); };
export function speak(c: C, line: Action) {
  c.act(line);
  if ('line' in line) c.counters['voice/until'] = c.tick + Math.ceil((takes(line.line) + 0.4) * 30);
}
/** Asked again every tick for as long as it would be true. Said once, `within` seconds after it was first true, or never. True when it is said. */
export function once(c: C, key: string, line: Action, within = 2.5): boolean {
  if (c.counters['said/' + key] !== undefined) return false;
  mark(c, 'want/' + key);
  const late = since(c, 'want/' + key) > within;
  if (!late && !free(c)) return false;
  mark(c, 'said/' + key);
  if (!late) speak(c, line);
  return !late;
}
/** The same as a beat. It is never "true", so it does not count as progress and does not hold back the hint for somebody who is lost. */
export const says = (id: string, when: (c: C) => unknown, line: Action, within?: number): Beat => ({ id, when: (c) => { if (c.counters['said/' + id] === undefined && when(c)) once(c, id, line, within); return false; }, actions: [] });
