import { MOST_MISSED } from '../shared/constants.ts';
import type { Course } from '../shared/course.ts';
import type { Vec3 } from '../shared/types.ts';

/** So far behind the game somebody's own ground may be: as many steps as the room makes up for. And so far ahead. Pieces are told 12 ticks before they move. */
const BEHIND = MOST_MISSED + 2, AHEAD = 3,
  /** A few of his steps always wait their turn in the room, see QUEUE_LIMIT there. That is no arrears. */
  SLACK = 8;

/**
 * Online a player's steps come late, several at once, or not at all for a moment. On ground that moves each step belongs to a tick, and
 * his own machine counts them one after the other. If the count here ever skipped one, the floor would be ahead of him by what it has
 * moved in that tick, 40 cm under a galloping horse, and he would be pulled there. So his steps are counted on, whatever the time is.
 * Returns the tick before his next step. `last` is the tick of his last one, `now` the time of the game.
 */
export function ownTick(last: number | undefined, now: number, course: Course, at: Vec3): number {
  if (last === undefined) return now - 1;
  const late = now - 1 - last;
  // Steps that never came leave him behind for good. He makes up for that slowly, and all at once when it is too much.
  let next = late > BEHIND || late < -AHEAD ? now - 1 : late > SLACK && now % 30 === 0 ? last + 1 : last;
  // The tick in which something carries people off is never passed over.
  for (const s of [...course.state.sweeps, ...(course.state.throws ?? [])]) if (s.at > last && s.at <= next) next = s.at - 1;
  if (next === last) return last;
  // However far his clock is put, he goes with what he stands on.
  const on = course.under(at, last);
  if (on >= 0) course.carry(on, at, next, last);
  return next;
}
