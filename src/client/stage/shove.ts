// A ladder that leans against a wall is pushed off it with both hands: in 13 and in 16.
import type { Handled } from '../core/uses.ts';

/** Metres its head goes out in his hands. An arm is no longer. */
const GIVES = 0.22;
/** Radians from where it leans, at 0 to 1 of the push. `far`: metres from its foot to his hands. */
export const gives = (far: number, k: number) => (GIVES / far) * k;
/** Both hands, `far` up from its foot and `wide` to each side of its middle. Without `wide` on the rung that is nearest. */
export function shoved(height: number, far: number, wide?: number): Pick<Handled, 'hold' | 'round' | 'part' | 'seconds'> {
  const rung = 0.28 + 0.303 * Math.round((Math.min(far, height) - 0.28) / 0.303), y = wide ? far : rung, x = wide ?? 0.2;
  return { hold: [[-x, y, 0], [x, y, 0]], round: wide ? [0, 1, 0] : [1, 0, 0], part: 0.5, seconds: 0.25 };
}
