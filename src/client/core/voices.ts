import type { SimEvent, Vec3 } from '../../shared/types.ts';

// Who hears a voice can move a mouth to it. The mixer says it for every spoken sound it starts, the army listens. Knows neither of them.

export interface Voiced {
  /** Its name in the pack: `v:boar.beg.00`, `calm:guild.calm.03`, `line.levy.…`. */
  id: string;
  at: Vec3;
  /** Seconds from now until it is heard, and how long it lasts. */
  wait: number;
  seconds: number;
  /** The recording as it was packed, a copy. */
  bytes(): ArrayBuffer | null;
}
type Listener = (voice: Voiced) => void;
const listeners = new Set<Listener>();
/** Sounds that come out of a mouth. */
export const SPOKEN = /^(v:|calm:|line\.)/;
export function onVoice(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export function voiced(voice: Voiced) {
  for (const send of listeners) send(voice);
}

/** A caption lives on the same clock as a successfully scheduled recording.
 * Reusing or stopping the source invalidates it, even before its first sample. */
interface Caption { text: string; clock: BaseAudioContext; start: number; end: number; live: () => boolean }
const captions: Caption[] = [];
export function caption(text: string, clock: BaseAudioContext, start: number, end: number, live: () => boolean) {
  captions.push({ text, clock, start, end, live });
  if (captions.length > 16) captions.shift();
}
export function speaking() {
  let last = '', start = -1;
  for (let i = captions.length - 1; i >= 0; i--) {
    const c = captions[i], now = c.clock.currentTime;
    if (now >= c.end || !c.live()) { captions.splice(i, 1); continue; }
    if (now >= c.start && c.start > start) { last = c.text; start = c.start; }
  }
  return last;
}

// The UI also works with audio disabled or a missing recording. Only an
// explicit expiry suppresses that fallback. Events are shared by reference.
type Line = Extract<SimEvent, { type: 'line' }>;
const expired = new WeakSet<Line>();
export function expireCaption(line: Line) { expired.add(line); }
export function captionAllowed(line: Line) { return !expired.has(line); }
