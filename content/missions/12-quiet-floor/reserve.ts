import type { MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId } from '../../../src/shared/types.ts';
import { since } from '../06-home-court/host.ts';
import { come, many } from '../nearer.ts';

// Three and four players. The same six who come to the bell, but not in one row from the seal, two or three floors below: three at once by the
// nearest stairs, and the other three from another side a little later. With one or two nothing here runs.
type C = MissionContext;
/** Seconds between the two halves, and how long the second one looks for another side before it takes any way there is. */
const LATER = 9, LOOKS = 5;
const half = (wave: UnitId[], n: number) => wave.filter((_, i) => i % 2 === n);
const row = (c: C, units: UnitId[]) => c.act({ send: units, from: 'seal', group: 'column', contingent: 'lantern' });

/** Who comes to the bell. False: with one or two, all of them at once and from the seal, as before. */
export function called(c: C, wave: UnitId[]): boolean {
  if (!many(c)) return false;
  const n = c.counters, at = come(c, half(wave, 0), 'column', 'lantern');
  if (!at) row(c, half(wave, 0));
  n['reserve/at'] = c.tick;
  if (at) [n['reserve/x'], , n['reserve/z']] = at;
  else delete n['reserve/x'];
  return true;
}
/** The other half. If the candles burn again by then, they stay where they are. */
export function follows(c: C, wave: UnitId[]) {
  const n = c.counters, t = since(c, 'reserve/at');
  if (t < LATER || c.tick % 15) return;
  if (n.alarm !== undefined) {
    const not = n['reserve/x'] === undefined ? undefined : [n['reserve/x'], 0, n['reserve/z']];
    if (!come(c, half(wave, 1), 'column', 'lantern', not)) {
      if (t < LATER + LOOKS) return;
      if (!come(c, half(wave, 1), 'column', 'lantern')) row(c, half(wave, 1));
    }
  }
  delete n['reserve/at'];
}
