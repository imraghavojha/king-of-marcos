import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { mark, since } from '../06-home-court/host.ts';
import { head } from './bed.ts';
import { inBed, WAGON } from './places.ts';

/**
 * All three are out, and the plan is wrong: the dam stands, because three hundred men stand against it with their shoulders.
 * They stand exactly where the last pin is. But they came here by the drum, stopped by the drum and turned by it, and the
 * big one is on the war wagon behind their backs, and nobody is at it.
 *
 * It is beaten by holding on. At each stroke their last rank goes a pace towards whoever beats it, and past him, on both
 * sides of the wagon, and nobody looks at him: he has the drum. Whoever lets go too soon loses them again after a while.
 * Once they have heard enough of it they go on by themselves, and he may leave.
 */
type C = MissionContext;
/** On the dam's side of the wagon, where the drum is. */
export const SKIN: Vec3 = inBed(WAGON - 2.2, 0, -42.9);
/** Seconds of drumming, and how far from the dam their rear is then. */
export const BEATS = 14, CLEAR = 31;
/** Somebody beats it, now. */
export const calls = (c: C) => since(c, 'drum/stroke') >= 0 && since(c, 'drum/stroke') < 1.2 && c.id === 'drum';
export const beaten = (c: C) => since(c, 'drum/done') >= 0;
/** They have it in their legs now. */
export const enough = (c: C) => c.id === 'drum' && (c.counters['work/bigDrum'] ?? 0) >= (BEATS - 0.5) * 30;
/** For as long as they are in the drum's hands they fight nobody, and they wait for the next stroke before they do anything else. It lets go of them when they see somebody at the pin. */
const HEARS = 11;
export const tame = (c: C) => enough(c) || (c.id === 'drum' && since(c, 'drum/stroke') >= 0 && since(c, 'drum/stroke') < HEARS) || (beaten(c) && (c.big === '' || c.big === 'over'));
const cue = (signal: string): Action => ({ signal });

export function drum(c: C) {
  const m = c.counters, now = m['work/bigDrum'] ?? 0;
  if (c.id !== 'drum') return;
  if (now > (m['drum/was'] ?? 0)) { m['drum/stroke'] = c.tick; mark(c, 'drum/begun'); if (c.tick - (m['drum/last'] ?? -99) >= 45) { m['drum/last'] = c.tick; c.act(cue('drum/beat')); } }
  // Not by the clock alone. It is over when there is room, and that needs nobody's hand any more.
  if (enough(c) && c.prop('bigDrum')?.active) m['work/bigDrum'] = (head(c) < CLEAR - 3 ? BEATS - 0.5 : BEATS) * 30;
  // After that, or a hand that is held there would not be heard any more.
  m['drum/was'] = m['work/bigDrum'] ?? 0;
  if (c.used('bigDrum') && !c.prop('bigDrum')?.active && mark(c, 'drum/done')) c.act(cue('drum/turns'));
}
