import { drive, gait, PACE } from '../../shared/gait.ts';
import { WAS } from '../../shared/stride.ts';

// THE RULE for everybody at the head of the army. A fight with one of them is time and distance, and all of it was measured by a player who was at
// 7.65 m/s within a tenth of a second. Seeing and deciding take as long as ever. Only the way takes longer, and how much longer depends on the way:
//   a warning is longer by as much as today's player needs more to go as far as the blow reaches, from standing;
//   an opening is longer by the same, because he has to come back over the same way.
// So a blow that one could just escape is still one that one can just escape. Nobody writes such a number down: `more(reach)`.
// Without `gait` everything here is what it was. Only + - * / and Math.sqrt.

const dt = 1 / 30;
/** Ticks from standing until he is so many metres away, by today's legs and by those from before. */
export function needs(way: number, today = true): number {
  const v: [number, number, number] = [0, 0, 0];
  let far = 0, n = 0;
  for (; far < way && n < 900; n++) {
    if (today) drive(v, PACE.sprint, 0, 1, dt);
    else v[0] += (WAS.sprint - v[0]) * 0.49;
    far += v[0] * dt;
  }
  return n;
}
const known = new Map<number, number>();
/** Ticks that a way of so many metres takes longer than it did. */
export function more(way: number): number {
  if (!gait.on) return 0;
  let n = known.get(way);
  if (n === undefined) known.set(way, (n = needs(way) - needs(way, false)));
  return n;
}

/** Metres per second and second at which a horse gathers speed for a ride. */
const GATHER = 10;
/** Metres per second of a horse so many ticks after the first stride of a ride. She used to spring, and now she gathers herself. */
export const gallop = (speed: number, ticks: number) => (gait.on ? Math.min(speed, (ticks + 1) * GATHER * dt) : speed * Math.min(1, 0.45 + ticks / 18));
/**
 * Ticks by which she is later for it, wherever somebody stands who is not right in front of her. They can be seen, so they are part of the warning:
 * the line stands still for so much less before she starts.
 */
export function later(speed: number): number {
  if (!gait.on) return 0;
  let lost = 0;
  for (let n = 0; n < 90; n++) lost += Math.min(1, 0.45 + n / 18) - gallop(speed, n) / speed;
  return Math.round(lost);
}
