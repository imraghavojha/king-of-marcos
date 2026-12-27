import type { Vec3 } from '../../shared/types.ts';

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
