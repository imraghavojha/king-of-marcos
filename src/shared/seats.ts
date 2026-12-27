import type { VehicleId, VehicleState } from './types.ts';

/**
 * Who sits where. The place in `occupants` is the seat, and nobody changes it in one picture: a free seat between two people is `FREE`,
 * free ones at the end are cut off. So an empty list still means nobody aboard, and `occupants[0] === me` still means that I drive.
 * Ids that belong to no player (the men of a mission at the wheel) count as people.
 */
export const FREE = -1;
/** Ticks the passenger needs to get behind a wheel that has come free: hand over, then the hips, 0.77 s. */
export const SLIDES = 23;
type Seats = Pick<VehicleState, 'kind' | 'occupants'>;
/** Only cars with side-by-side front seats can pass the wheel across the cab. */
const gaps = (kind: VehicleId) => kind === 'pickup' || kind === 'sedan' || kind === 'suburban' || kind === 'golfCart';

/** How many are aboard. Not the length of the list: that counts free seats too. */
export function aboard(v: Pick<VehicleState, 'occupants'>): number {
  let n = 0;
  for (const id of v.occupants) if (id >= 0) n++;
  return n;
}
/** The wheel is free and the passenger beside it is on his way there. */
export const passengerCrosses = (v: Seats) => v.occupants[0] === FREE && v.occupants[1] >= 0;
/** The passenger first braces a hand, then shifts his weight and finally sits. */
export function across(ticks: number) {
  const u = Math.max(0, Math.min(1, (ticks - 2) / (SLIDES - 3)));
  return u * u * (3 - 2 * u);
}
/** The seat the next one gets, or -1. Never the wheel somebody is sliding to. */
export function freeSeat(v: Seats, seats: number): number {
  for (let i = passengerCrosses(v) ? 1 : 0; i < seats; i++) if (!(v.occupants[i] >= 0)) return i;
  return -1;
}
export function sit(v: Seats, id: number, seat: number) {
  while (v.occupants.length < seat) v.occupants.push(FREE);
  v.occupants[seat] = id;
}
function cut(v: Seats) {
  while (v.occupants.length && !(v.occupants[v.occupants.length - 1] >= 0)) v.occupants.pop();
}
/** He is out of his seat. Nobody else moves. Returns which one it was, or -1. */
export function vacate(v: Seats, id: number): number {
  const seat = v.occupants.indexOf(id);
  if (seat < 0) return -1;
  if (gaps(v.kind)) { v.occupants[seat] = FREE; cut(v); }
  else v.occupants.splice(seat, 1);
  return seat;
}
/** A mission's own people take the first seats. Whoever of the others sits there moves to the next free one, everybody else stays. */
export function staffed(v: Seats, staff: readonly number[], others: readonly number[]) {
  const now = [...staff], late: number[] = [];
  for (const id of others) {
    const seat = v.occupants.indexOf(id);
    if (seat >= staff.length) { while (now.length < seat) now.push(FREE); now[seat] = id; } else late.push(id);
  }
  for (const id of late) { const gap = now.indexOf(FREE); if (gap >= 0) now[gap] = id; else now.push(id); }
  v.occupants = now;
  cut(v);
}
