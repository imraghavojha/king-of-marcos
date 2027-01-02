import type { Quat, Vec3 } from '../../shared/types.ts';

/**
 * Who and what rides in a vehicle tips with it. `at`: a place of the vehicle in the world. `turned`: how somebody is turned there who looks
 * `turn` to the left of its nose, as a note wants it (yaw, then pitch, then roll).
 */
export function aboard(position: Readonly<Vec3>, [x, y, z, w]: Readonly<Quat>) {
  const a: Vec3 = [1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y)], b: Vec3 = [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)], c: Vec3 = [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)];
  return {
    at: (dx: number, dy: number, dz: number): Vec3 => [0, 1, 2].map((k) => position[k] + a[k] * dx + b[k] * dy + c[k] * dz) as Vec3,
    turned(turn = 0) {
      const s = Math.sin(turn), o = Math.cos(turn);
      return { tips: true as const, yaw: Math.atan2(a[0] * s + c[0] * o, a[2] * s + c[2] * o), pitch: Math.asin(Math.max(-1, Math.min(1, -(a[1] * s + c[1] * o)))), roll: Math.atan2(a[1] * o - c[1] * s, b[1]) };
    },
  };
}
