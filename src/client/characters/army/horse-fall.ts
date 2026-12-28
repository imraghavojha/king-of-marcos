import { Quaternion, Vector3 } from 'three/webgpu';
import type { MotionData } from './data.ts';
import { vectors, quaternions } from './rig.ts';

/** Metres by which the round of his belly gives way under his weight. */
export const SPREADS = 0.035;

/** Share the amended clip between cavalry compute and the mounted CPU solver.
 * Keep the animated stumble, impact and bounce. Let gravity bring each free
 * limb down separately after impact instead of leaving all four legs tucked. */
export function settleHorses(data: MotionData) {
  const sk = data.skeletons[1],
    rest = vectors(),
    target = quaternions(),
    world = quaternions();
  if (!sk) return;
  rest.forEach((p, b) => p.fromArray(sk.rest, b * 3));
  const raw = new Int16Array(data.frames.buffer, data.frames.byteOffset, data.frames.length * 2);
  const roots = new Float32Array(data.frames.buffer, data.frames.byteOffset, data.frames.length);
  const Z = new Vector3(0, 0, 1),
    Y = new Vector3(0, 1, 0);
  const turn = new Quaternion(),
    q = new Quaternion(),
    a = new Vector3(),
    d = new Vector3();
  for (const side of [1, -1]) {
    const clip = data.clip.get(side > 0 ? 'horse_death' : 'horse_death_b');
    if (!clip) continue;
    const roll = target[0].setFromAxisAngle(Z, side * Math.PI * 0.5);
    world[0].copy(roll);
    world[1].copy(roll);
    world[2].copy(roll);
    function point(b: number, child: number, x: number, y: number, z: number) {
      a.subVectors(rest[child], rest[b]).applyQuaternion(roll);
      d.set(side * x, y, z).normalize();
      world[b].setFromUnitVectors(a.normalize(), d).multiply(roll);
      target[b].copy(world[sk.parents[b]]).invert().multiply(world[b]);
    }
    // Lay the cheek flat, with a slight turn toward the chest.
    point(3, 4, 0.11, -0.12, -0.37);
    point(4, 5, 0.18, -0.111, -0.27);
    point(5, 31, 0.37, -0.046, -0.125);
    // Lower pair extended, upper pair slack at knee and hock. Keep the two
    // fetlocks on each side well apart on the ground.
    const low = side > 0 ? 7 : 14,
      high = 21 - low;
    point(low, low + 1, 0.266, -0.013, -0.102);
    point(low + 1, low + 2, 0.29, -0.046, -0.273);
    point(low + 2, low + 3, 0.24, -0.031, -0.176);
    point(high, high + 1, 0.226, -0.116, 0.14);
    point(high + 1, high + 2, 0.274, -0.2, -0.21);
    point(high + 2, high + 3, 0.205, -0.145, 0.164);
    const back = side > 0 ? 20 : 24,
      top = 44 - back;
    point(back, back + 1, 0.29, -0.012, 0.024);
    point(back + 1, back + 2, 0.301, -0.053, 0.313);
    point(back + 2, back + 3, 0.401, -0.019, 0.101);
    point(top, top + 1, 0.198, -0.092, -0.19);
    point(top + 1, top + 2, 0.345, -0.229, 0.186);
    point(top + 2, top + 3, 0.341, -0.134, -0.186);
    for (const b of [low + 3, high + 3, back + 3, top + 3]) {
      target[b]
        .copy(world[b - 1])
        .invert()
        .multiply(q.setFromAxisAngle(Y, side * (b === low + 3 ? 0.875 : b === back + 3 ? -0.91 : b === high + 3 ? -0.28 : 0.42)))
        .multiply(roll);
    }
    target[side > 0 ? 18 : 19].setFromAxisAngle(Z, -side * 0.66);
    target[11].setFromAxisAngle(Y, -side * 0.21);
    target[12].setFromAxisAngle(Y, -side * 0.4);
    target[13].setFromAxisAngle(Y, -side * 0.24);
    for (let i = 0; i < clip.count; i++) {
      const t = i / (clip.count - 1),
        frame = clip.start + i;
      if (t < 0.42) continue;
      for (let b = 0; b < 28; b++) {
        const start = b === 0 ? 0.67 : b < 6 ? 0.49 : b === 10 || b === 17 || b === 23 || b === 27 ? 0.58 : 0.42;
        const f = Math.max(0, Math.min(1, (t - start) / (0.94 - start)));
        if (f === 0) continue;
        const k = frame * 128 + b * 4;
        q.fromArray(raw, k)
          .normalize()
          .slerp(target[b], f * f * (3 - 2 * f));
        raw[k] = Math.round(q.x * 32767);
        raw[k + 1] = Math.round(q.y * 32767);
        raw[k + 2] = Math.round(q.z * 32767);
        raw[k + 3] = Math.round(q.w * 32767);
      }
      // Spread the legs a little across the camera axis as momentum runs out.
      const u = Math.max(0, Math.min(1, (t - 0.45) / 0.43));
      q.fromArray(raw, frame * 128)
        .normalize()
        .premultiply(turn.setFromAxisAngle(Y, side * 0.27 * u * u * (3 - 2 * u)));
      q.toArray().forEach((n, k) => (raw[frame * 128 + k] = Math.round(n * 32767)));
      // A dead weight lies broad: on the widest point of a hard barrel his chest and croup were 6 to 13 cm over the ground, and one saw
      // light under him. What this lays under the ground the crowd's shader puts on it (`RESTING` in incline.ts).
      roots[frame * 64 + 61] -= SPREADS * u;
    }
  }
}
