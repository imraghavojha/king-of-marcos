import { balance } from '../../shared/car.ts';
import { readChassis, type Chassis } from '../../shared/car-grid.ts';
import type { Quat, Vec3, VehicleState } from '../../shared/types.ts';

const chassis = {} as Chassis;
const times = ([x, y, z, w]: Quat, [X, Y, Z, W]: Quat): Quat => [w * X + x * W + y * Z - z * Y, w * Y - x * Z + y * W + z * X, w * Z + x * Y - y * X + z * W, w * W - x * X - y * Y - z * Z];
function axes([x, y, z, w]: Quat): [Vec3, Vec3, Vec3] {
  return [[1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y)], [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)], [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)]];
}
/**
 * Who and what rides in a vehicle tips with it. `at`: a place of the vehicle in the world. `turned`: how somebody is turned there who looks
 * `turn` to the left of its nose, as a note wants it (yaw, then pitch, then roll).
 * `rotation` of one on tyres is only its heading. How it lies is in its chassis, and it tips about its weight, as it is drawn (stand() in client/vehicles/car.ts).
 */
export function aboard(v: VehicleState) {
  let lies = v.rotation as Quat, foot: Vec3 = [...v.position];
  const point = (m: [Vec3, Vec3, Vec3], from: Vec3, x: number, y: number, z: number) => [0, 1, 2].map((k) => from[k] + m[0][k] * x + m[1][k] * y + m[2][k] * z) as Vec3;
  if (v.chassis && v.held === undefined) {
    const { pitch, roll } = readChassis(v.chassis, chassis), { h, ahead } = balance(v), middle = point(axes(lies), foot, 0, h, -ahead);
    lies = times(times(lies, [Math.sin(pitch / 2), 0, 0, Math.cos(pitch / 2)]), [0, 0, Math.sin(roll / 2), Math.cos(roll / 2)]);
    foot = point(axes(lies), middle, 0, -h, ahead);
  }
  const m = axes(lies), [a, b, c] = m;
  return {
    at: (x: number, y: number, z: number): Vec3 => point(m, foot, x, y, z),
    turned(turn = 0) {
      const s = Math.sin(turn), o = Math.cos(turn);
      return { tips: true as const, yaw: Math.atan2(a[0] * s + c[0] * o, a[2] * s + c[2] * o), pitch: Math.asin(Math.max(-1, Math.min(1, -(a[1] * s + c[1] * o)))), roll: Math.atan2(a[1] * o - c[1] * s, b[1]) };
    },
  };
}
