// Whoever holds a wheel, bars or reins that his arms do not reach leans to it: the back turns as one piece until his shoulders are near enough, and the arms do the rest.
// The idea, that the back belongs to the reach, is closed-chain-ik's (docs/audit/reuse-animation.md); nothing of its code is here.
import { B } from './data.ts';
import { ease, qaxis, qblend, qmul, type Flat } from './maths.ts';
import type { Pose, Rig } from './skeleton.ts';

/** How much of a straight arm he likes to use, at 0.93 the elbow is bent by 43 degrees, and how much he can. A blow that throws him back takes the bend out of his arms first. */ const EASY = 0.93, STRAIGHT = 0.99;
/** Radians the whole back may turn for it, and how fast he settles so, per second. */ const MOST = 0.72, SETTLES = 5;
const BACK = [B.spine1, B.spine2, B.chest] as const, SIDES = ['L', 'R'] as const, turn = new Float32Array(4), look = new Float32Array(8), was = new Float32Array(12), way = [0, 0, 0], sum = [0, 0, 0];

export class Leans {
  /** Turn of the back, axis times radians. */
  private readonly kept = [0, 0, 0];
  /** `wrists`: where each of them has to be, in the space of the body, and as the eighth number how much it belongs there; null if he holds nothing. Afterwards his back is turned and his head looks where it looked. */
  step(dt: number, rig: Rig, pose: Pose, wrists: Record<'L' | 'R', Flat> | null) {
    if (!wrists) { this.kept.fill(0); return; }
    const { q, local } = pose, { kept } = this; look.set(q.subarray(B.neck * 4, B.neck * 4 + 8)); was.set(local.subarray(B.spine1 * 4, B.spine1 * 4 + 12));
    this.reach(rig, pose, wrists, EASY); for (let k = 0; k < 3; k++) kept[k] = ease(kept[k], sum[k], SETTLES, dt);
    local.set(was, B.spine1 * 4); rig.solve(pose, B.spine1, B.thighL);
    const by = Math.hypot(kept[0], kept[1], kept[2]); if (by > 1e-4) this.bends(rig, pose, kept[0] / by, kept[1] / by, kept[2] / by, by);
    this.reach(rig, pose, wrists, STRAIGHT); if (by <= 1e-4 && !sum[0] && !sum[1] && !sum[2]) return;
    // The neck comes along a little, the head looks where it looked.
    qblend(turn, 0, q, B.neck * 4, look, 0, 0.6); rig.place(pose, B.neck, turn, 0); rig.joint(pose, B.neck); rig.place(pose, B.head, look, 4); rig.joint(pose, B.head);
  }
  private bends(rig: Rig, pose: Pose, x: number, y: number, z: number, by: number) {
    qaxis(turn, 0, x, y, z, by / 3); for (const i of BACK) { rig.joint(pose, i); qmul(pose.q, i * 4, turn, 0, pose.q, i * 4); rig.place(pose, i, pose.q, i * 4); rig.joint(pose, i); }
    rig.solve(pose, B.neck, B.thighL);
  }
  /** Turns his back until no arm is further from its place than this share of its length. Each round brings the shoulders about as far as is missing; after four nothing is left that a back can do. */
  private reach(rig: Rig, pose: Pose, wrists: Record<'L' | 'R', Flat>, share: number) {
    const { p } = pose; sum.fill(0); let left = MOST;
    for (let round = 0; round < 4 && left > 0; round++) {
      way.fill(0); for (const S of SIDES) { const u = B[`upperarm${S}`] * 3, w = wrists[S], x = w[0] - p[u], y = w[1] - p[u + 1], z = w[2] - p[u + 2], far = Math.hypot(x, y, z), by = Math.max(0, far - (rig.length[`upper${S}`] + rig.length[`fore${S}`]) * share) / far / 2 * w[7]; way[0] += x * by; way[1] += y * by; way[2] += z * by; }
      if (Math.hypot(way[0], way[1], way[2]) < 0.001) break;
      const o = B.spine1 * 3, a = B.upperarmL * 3, b = B.upperarmR * 3, x = (p[a] + p[b]) / 2 - p[o], y = (p[a + 1] + p[b + 1]) / 2 - p[o + 1], z = (p[a + 2] + p[b + 2]) / 2 - p[o + 2], ax = y * way[2] - z * way[1], ay = z * way[0] - x * way[2], az = x * way[1] - y * way[0], n = Math.hypot(ax, ay, az), tall = x * x + y * y + z * z;
      if (n < 1e-6) break; const by = Math.min(left, (1.25 * n) / tall); left -= by; sum[0] += ax / n * by; sum[1] += ay / n * by; sum[2] += az / n * by; this.bends(rig, pose, ax / n, ay / n, az / n, by);
    }
  }
}
