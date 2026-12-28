// Support under a body or dropped kit. Work in world X,Z and never ask for
// the highest floor in the building. At an open edge keep the one-sided
// derivative of the floor that is still there.
import { Quaternion, Vector3 } from 'three/webgpu';
import type { WorldQuery } from '../../core/context.ts';
import type { Ground } from '../physical/ground.ts';

type Floor = Pick<WorldQuery, 'groundHeight' | 'floorBelow'> | Pick<Ground, 'floor'>;
export function below(w: Floor, x: number, z: number, max: number) {
  return 'floor' in w ? w.floor(x, z, max) : w.floorBelow?.(x, z, max) ?? w.groundHeight(x, z);
}
function grade(a: number, b: number, r: number) {
  const left = Math.abs(a) <= r * 1.1, right = Math.abs(b) <= r * 1.1;
  return left && right ? (b - a) / (2 * r) : left ? -a / r : right ? b / r : 0;
}
// A ledge is not a ramp. When one side rises much more than the
// other falls, check the floor immediately under the centre. A flight
// with open space beside it still gives the correct one-sided grade.
function axis(w: Floor, x: number, y: number, z: number, dx: number, dz: number) {
  const r = 0.48, high = y + r * 1.1;
  const a = below(w, x - r * dx, z - r * dz, high) - y;
  const b = below(w, x + r * dx, z + r * dz, high) - y;
  if (Math.abs(a + b) <= 0.1) return grade(a, b, r);
  const near = 0.12, max = y + near * 1.1;
  return grade(below(w, x - near * dx, z - near * dz, max) - y,
    below(w, x + near * dx, z + near * dz, max) - y, near);
}

const up = new Vector3(0, 1, 0), normal = new Vector3();
export class Incline {
  x = Infinity; y = 0; z = 0;
  dx = 0; dz = 0; lift = 0;
  readonly turn = new Quaternion();

  moved(x: number, y: number, z: number) {
    return (x - this.x) ** 2 + (y - this.y) ** 2 + (z - this.z) ** 2 > 0.16 ** 2;
  }

  read(w: Floor, x: number, y: number, z: number) {
    this.x = x; this.y = y; this.z = z;
    const floor = below(w, x, z, y + 0.16);
    this.lift = this.dx = this.dz = 0;
    if (Math.abs(y - floor) < 0.36) {
      this.dx = axis(w, x, floor, z, 1, 0);
      this.dz = axis(w, x, floor, z, 0, 1);
      this.lift = Math.max(0, floor - y);
    }
    this.turn.setFromUnitVectors(up, normal.set(-this.dx, 1, -this.dz).normalize());
  }

  // A straight flight can meet a level landing under his head or boots.
  // Measure any rise above the tangent, ignoring floors across a void.
  support(w: Floor, x: number, z: number) {
    const h = this.y + this.dx * x + this.dz * z;
    const rise = below(w, this.x + x, this.z + z, h + 0.55) - h;
    if (!(rise > this.lift && rise <= 0.55)) return;
    // Beside a rail the first few centimetres already climb half a
    // metre. A toe reaching a level landing gains that height gradually.
    if (rise > 0.28) {
      const under = below(w, this.x + x, this.z + z, h + 0.18) - h;
      if (Math.abs(under) < 0.08) {
        this.lift = Math.max(this.lift, under);
        return;
      }
      const t = Math.min(0.25, 0.17 / Math.hypot(x, z));
      const near = this.y + (h - this.y) * t;
      if (below(w, this.x + x * t, this.z + z * t, near + 0.55) > near + 0.24) return;
    }
    this.lift = rise;
  }
}

// The ends of a surcoat, the prop of a pack and a sword on the belt can
// extend 40 cm below their bone. Keep the support plane with a sleeping
// palette, after the zero that terminates the list of parts. Bit 31 of
// word 43 marks it. Do not reinterpret a kit that needs that space.
export const RESTING = 0x80000000;
export function clothFloor(dress: Uint32Array, count: number, bed?: Incline) {
  if (count >= 29) return false;
  if (!bed) {
    if (!(dress[43] & RESTING)) return false;
    dress[43] &= ~RESTING;
    return true;
  }
  const plane = new Float32Array(dress.buffer, dress.byteOffset + 29 * 4, 3);
  plane[0] = bed.dx;
  plane[1] = bed.dz;
  plane[2] = bed.y + bed.lift - bed.x * plane[0] - bed.z * plane[1];
  dress[43] |= RESTING;
  return true;
}

// The long axis of a horse runs along local Z. At the break of a slope
// the tangent under the saddle alone can miss the ground at the cheek.
export function animalFloor(bed: Incline, world: WorldQuery, at: readonly number[], yaw: number, dog: boolean) {
  const [x, y, z] = at;
  if (!bed.moved(x, y, z)) return false;
  bed.read(world, x, y, z);
  const s = Math.sin(yaw), c = Math.cos(yaw);
  bed.support(world, -s * (dog ? 0.6 : 1.45), -c * (dog ? 0.6 : 1.45));
  bed.support(world, s * (dog ? 0.5 : 1.05), c * (dog ? 0.5 : 1.05));
  return true;
}
