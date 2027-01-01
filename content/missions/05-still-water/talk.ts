import { mark, since } from '../06-home-court/host.ts';
import type { C } from '../06-home-court/small.ts';
import { lines } from './lines.ts';

// One voice at a time. A sentence belongs to the moment it is about: it waits until the one before it can have been read, and if its
// moment is over by then nobody says it. Where the lake speaks for itself nobody does.
type Key = keyof typeof lines;
interface How {
  /** Seconds it may wait for its turn. Later than that it would be about something that is over. */
  fresh?: number;
  /** Shouted: it waits a second at most, and nobody minds the bell. */
  shout?: true;
}
/** Seconds until a sentence has been read and heard, whichever is later, and a breath after it. After tools/lab/words.ts. */
export const lasts = (text: string) => Math.max(0.33 + text.length / 17, 0.3 + 0.044 * text.length + 0.07 * (text.match(/[.!?…]/g)?.length ?? 0)) + 0.5;
/** The bell in the hall: one stroke every twenty seconds, and for five seconds nothing else makes itself heard. */
export const tolls = (c: C) => (c.id === 'shore' || c.id === 'coats' || c.id === 'hall') && c.big === '' && (c.tick + 570) % 600 < 150;
export const busy = (c: C) => c.tick < (c.counters['voice/until'] ?? 0);
/** Nobody speaks for so long. Whatever was to be said meanwhile is not said afterwards either, unless it can wait. */
export function still(c: C, seconds: number) { const k = c.counters; k['voice/still'] = Math.max(k['voice/still'] ?? 0, c.tick + Math.round(seconds * 30)); }
/** Ask every tick for as long as it is true. True in the tick in which it is said, and it is said once. */
export function say(c: C, key: Key, { fresh = 3, shout }: How = {}): boolean {
  const k = c.counters, id = 'say/' + key;
  if (lines[key].speaker === 'student' && k['shore/round'] !== undefined) return false;
  if (k[id] !== undefined || (c.big !== '' && c.big !== 'over')) return false;
  if (c.tick - (k['asks/' + key] ?? -9) > 1) k['wants/' + key] = c.tick;
  k['asks/' + key] = c.tick;
  if ((c.tick - k['wants/' + key]) / 30 > fresh || c.tick < (k['voice/still'] ?? 0)) return false;
  if (shout ? c.tick - (k['voice/at'] ?? -99) < 30 : busy(c) || tolls(c)) return false;
  mark(c, id);
  speak(c, key);
  return true;
}
function speak(c: C, key: Key) {
  c.counters['voice/at'] = c.tick;
  c.counters['voice/until'] = c.tick + Math.round(lasts(lines[key].line) * 30);
  c.act(lines[key]);
}
/** The same as something that lives in an act. */
export const when = (key: Key, is: (c: C) => boolean, how?: How) => (c: C) => { if (is(c)) say(c, key, how); };
/** Whether it has been said, and nobody can still be reading it. */
export const told = (c: C, key: Key) => since(c, 'say/' + key) > lasts(lines[key].line);
/** For somebody who has been stuck for a while. Never into a sentence, and never into the silence. */
export function hint(c: C, key: Key) {
  if (lines[key].speaker === 'student' && c.counters['shore/round'] !== undefined) return undefined;
  if (!busy(c) && c.tick >= (c.counters['voice/still'] ?? 0) && mark(c, 'say/' + key)) speak(c, key);
  return undefined;
}
