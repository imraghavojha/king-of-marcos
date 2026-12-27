import * as T from 'three/webgpu';
import { qblend, smooth } from '../../characters/players/maths.ts';
import { BONES } from './data.ts';
import type { Body } from './body.ts';

/** Over a shoulder: hips on it, arms and legs hanging down on either side. */
export function drape(b: Body, time: number) {
  const sway = 0.061 * Math.sin(time * 4.5),
    q = new T.Quaternion(),
    e = new T.Euler(),
    set = (i: number, x: number, y = 0, z = 0) => q.setFromEuler(e.set(x, y, z, 'XYZ')).toArray(b.local, i * 4);
  for (let i = 0; i < BONES; i++) b.local.set([0, 0, 0, 1], i * 4);
  // Body.joint adds the standing rest position to root. The socket is
  // already at waist height on the passenger, not at his feet.
  for (let k = 0; k < 3; k++) b.root[k] = -b.motion.rest[k];
  set(0, -0.85);
  set(1, -0.62);
  set(2, -0.39);
  set(3, -0.165 + sway * 0.35);
  set(4, -0.57);
  set(5, 0, 0.47);
  for (const side of [-1, 1]) {
    const i = side < 0 ? 7 : 14;
    set(i, 2.06 + sway, 0, -side * 0.59);
    set(i + 1, -0.24, 0.29 * side);
    set(side < 0 ? 20 : 24, 1.14 + side * 0.09 + sway);
    set(side < 0 ? 21 : 25, -0.46);
  }
  b.again();
}
/** A change of support, starting with the exact pose that was last drawn.
 * The target is live: the rescuer can turn or take a step during the lift.
 * A new observer who first sees the pair together needs no transition. */
export class Transfer {
  private elapsed = 0;
  private readonly start = new T.Vector3();
  private readonly facing = new T.Quaternion();
  private readonly root: Float32Array;
  private readonly joints: Float32Array;
  private readonly up: boolean;
  private readonly fall: number;
  private readonly floor: number;

  constructor(body: Body, world: T.Matrix4, up: boolean, falling = 0) {
    world.decompose(this.start, this.facing, scale);
    this.up = up;
    this.fall = !up && falling > 1 ? Math.min(falling, 5) : 0;
    this.floor = this.start.y + Math.min(0.015, body.tall * Math.min(body.p[23 * 3 + 1], body.p[27 * 3 + 1]));
    this.root = Float32Array.from(body.root);
    this.joints = Float32Array.from(body.local);
  }

  step(body: Body, world: T.Matrix4, dt: number, floor = world.elements[13]) {
    this.elapsed += dt;
    world.decompose(at, turn, scale);
    const t = this.elapsed / (this.up ? 0.94 : 0.79);
    // A checkpoint change is not a hand-off.
    if (t >= 1 || at.distanceToSquared(this.start) > 25) return true;
    const weight = this.up ? smooth(0.09, 0.84, t) : smooth(0, 0.94, t);
    // He can be released in mid jump. Keep falling at the speed of
    // the shoulder and bring his feet under him before his back straightens.
    const down = this.fall * this.elapsed + 4.905 * this.elapsed ** 2;
    const fold = this.up ? smooth(0.17, 0.93, t) : this.fall ? smooth(0, 0.8, t) : smooth(0.09, 1, t);
    at.lerp(this.start, 1 - weight);
    turn.slerp(this.facing, 1 - fold);
    world.compose(at, turn, scale);
    for (let i = 0; i < BONES * 4; i += 4)
      qblend(body.local, i, this.joints, i, body.local, i, fold);
    for (let k = 0; k < 3; k++) body.root[k] = this.root[k] + (body.root[k] - this.root[k]) * weight;
    body.again();
    if (this.fall) {
      const hip = at.y + body.p[1] * body.tall;
      const toe = at.y + Math.min(body.p[23 * 3 + 1], body.p[27 * 3 + 1]) * body.tall;
      world.elements[13] += Math.max(Math.min(0, this.start.y - down - hip), floor - toe);
    }
    if (this.up) {
      // As the knees fold, his shoes still have the floor they started on.
      const toe = body.tall * Math.min(body.p[23 * 3 + 1], body.p[27 * 3 + 1]);
      if (at.y + toe < this.floor) world.elements[13] += this.floor - at.y - toe;
    }
    return false;
  }
}
const scale = new T.Vector3(), at = new T.Vector3(), turn = new T.Quaternion();
