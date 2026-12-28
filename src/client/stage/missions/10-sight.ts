import { hides, type Cover } from '../../core/surface.ts';
import type { Vec3 } from '../../../shared/types.ts';

// Square NE interior, panel 965. The folded canvas is attached to the
// stage floor in square-kit/trades.py, so a wall ray misses its full width.
// The two open doors are likewise drawn with their frames (913 and 914).
const backdrop = [-24.73, -21.73] as const, doors = [-24.59, -22.42] as const;
const cloth: Cover = (x, z) => {
  const dx = x + 170.4, dz = z - 642.04;
  if (Math.abs(dx * 0.9894 - dz * 0.1452) < 3.9 && Math.abs(dx * 0.1452 + dz * 0.9894) < 0.18) return backdrop;
  // Each leaf opens out towards the bar. Keep the gap beside it clear.
  if (z > 653.04 && z < 654.49 && Math.abs(x + 183.005 + 0.075 * (z - 653.13)) < 0.14) return doors;
  if (z > 652.43 && z < 653.88 && Math.abs(x + 178.849 + 0.075 * (z - 652.52)) < 0.14) return doors;
  return null;
};
let clear: (() => void) | undefined;
export function taproomSight(eye: Vec3 | undefined) {
  if (eye && Math.abs(eye[0] + 175) < 18 && Math.abs(eye[2] - 648) < 16 && eye[1] < -17) clear ??= hides(cloth);
  else if (clear) { clear(); clear = undefined; }
}
