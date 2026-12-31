// A seat as players/index.ts builds it (ride), and the driver's hands as car.ts turns them with the wheel.
import type { Vec3 } from '../../../src/shared/types.ts';
import { SPECS, type Seat, type SpecId } from '../../../src/client/vehicles/specs.ts';
import { HORSE } from '../../../src/client/characters/players/boarding.ts';
import { SEATED, type Shown } from '../../../src/client/characters/players/animator.ts';
export const KINDS = [...Object.keys(SPECS), 'horse'] as (SpecId | 'horse')[];
export const seatsOf = (kind: SpecId | 'horse'): Seat[] => (kind === 'horse' ? HORSE : SPECS[kind].seats);
/** `steer` from -1 to 1. */
export function seated(kind: SpecId | 'horse', index: number, steer: number): NonNullable<Shown['seat']> {
  const seat = seatsOf(kind)[index], near = (p: readonly number[]): Vec3 => [p[0] - seat.hip[0] + SEATED[0], p[1] - seat.hip[1] + SEATED[1], p[2] - seat.hip[2] + SEATED[2]];
  const hands = seat.hands.map((h) => {
    if (kind === 'horse' || index) return near(h); const { center: c, tilt, kind: k } = SPECS[kind].steering; const a = k === 'bars' ? 0 : Math.max(-1.1, Math.min(1.1, -steer * 1.1));
    if (k === 'bars') { const b = -steer * 0.45, x = h[0] - c[0], z = h[2] - c[2]; return near([c[0] + x * Math.cos(b) + z * Math.sin(b), h[1], c[2] - x * Math.sin(b) + z * Math.cos(b)]); }
    const ax = [0, Math.sin(tilt), Math.cos(tilt)], v = h.map((x, i) => x - c[i]), d = v[1] * ax[1] + v[2] * ax[2], cr = [ax[1] * v[2] - ax[2] * v[1], ax[2] * v[0], -ax[1] * v[0]], co = Math.cos(a), si = Math.sin(a);
    return near(v.map((x, i) => c[i] + x * co + cr[i] * si + ax[i] * d * (1 - co)));
  }) as [Vec3, Vec3];
  return { hands, feet: [near(seat.feet[0]), near(seat.feet[1])], pose: seat.pose, drives: index === 0, window: seat.pose === 'sit' && seat.door ? Math.sign(seat.hip[0]) : 0, recline: seat.lean, ...(seat.pose === 'sit' && kind !== 'horse' && { room: SPECS[kind].size[1] - 0.06 - seat.hip[1] }) };
}
