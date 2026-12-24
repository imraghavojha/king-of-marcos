// Getting up from any pose. There is one clip in which somebody gets up, and it starts from one pose; bodies end up in all others.
// What games do with that (the ragdoll recoveries of the last twenty years, and motion matching on a small set): look for the moment in the clips,
// and for the way to turn them, that fits the body as it lies; begin there; and let the rest of the difference die away while he is already getting up.
// How long that takes depends on how large it is, so nobody snaps.

/** Joints that decide what a pose looks like: hips, chest, head, elbows, hands, knees, feet. */
export const TELLING = [0, 3, 5, 8, 9, 15, 16, 21, 22, 25, 26] as const;
const N = TELLING.length;

/** Moments of clips in which somebody gets up, as places of the telling joints. Built once. */
export class Risings {
  readonly places: Float32Array; readonly clip: Uint8Array; readonly at: Float32Array; count = 0; private middle: Float32Array;
  constructor(most = 128) { this.places = new Float32Array(most * N * 3); this.clip = new Uint8Array(most); this.at = new Float32Array(most); this.middle = new Float32Array(most * 2); }
  /** `p` holds all joints of one moment, x y z each, on a floor at 0. `at` is the time in the clip in seconds. */
  add(p: ArrayLike<number>, clip: number, at: number) {
    const i = this.count++, o = i * N * 3; let x = 0, z = 0; for (let k = 0; k < N; k++) { x += p[TELLING[k] * 3] / N; z += p[TELLING[k] * 3 + 2] / N; }
    for (let k = 0; k < N; k++) { const j = TELLING[k] * 3; this.places[o + k * 3] = p[j] - x; this.places[o + k * 3 + 1] = p[j + 1]; this.places[o + k * 3 + 2] = p[j + 2] - z; } this.middle[i * 2] = x; this.middle[i * 2 + 1] = z; this.clip[i] = clip; this.at[i] = at;
  }
  /**
   * The best moment for a body that lies like `p` (joints in the world, `floor` under it). A later moment costs nothing by itself, but he must
   * not appear half risen: the hips may not be more than a hand higher than they are. Fills `out` and returns it.
   */
  find(p: ArrayLike<number>, floor: number, out: Rising): Rising {
    let cx = 0, cz = 0, best = Infinity; for (let k = 0; k < N; k++) { cx += p[TELLING[k] * 3] / N; cz += p[TELLING[k] * 3 + 2] / N; }
    for (let i = 0; i < this.count; i++) {
      // The turn about the vertical that brings both sets of points closest to each other has a closed form.
      const o = i * N * 3; let a = 0, b = 0, up = 0, own = 0; for (let k = 0; k < N; k++) { const j = TELLING[k] * 3, x = p[j] - cx, y = p[j + 1] - floor, z = p[j + 2] - cz, u = this.places[o + k * 3], v = this.places[o + k * 3 + 1], w = this.places[o + k * 3 + 2]; a += u * x + w * z; b += w * x - u * z; up += (y - v) ** 2; own += x * x + z * z + u * u + w * w; }
      const l = Math.hypot(a, b), high = Math.max(0, this.places[o + 1] - (p[1] - floor) - 0.1), cost = Math.max(0, own - 2 * l) + up + high * high * N * 4; if (cost >= best) continue;
      best = cost; out.clip = this.clip[i]; out.at = this.at[i]; out.yaw = Math.atan2(b, a); const c = Math.cos(out.yaw), s = Math.sin(out.yaw), mx = this.middle[i * 2], mz = this.middle[i * 2 + 1]; out.x = cx - (mx * c + mz * s); out.z = cz - (mz * c - mx * s);
    }
    out.gap = Math.sqrt(best / N); out.seconds = Math.max(0.2, Math.min(0.75, out.gap / 0.9)); return out;
  }
}
export interface Rising {
  /** Which clip, and where in it, in seconds. */ clip: number; at: number;
  /** Where to put the clip's own frame: its origin on the floor and its yaw. */ x: number; z: number; yaw: number;
  /** Mean distance of the joints in metres, and for how long the difference should fade. */ gap: number; seconds: number;
}
export const newRising = (): Rising => ({ clip: 0, at: 0, x: 0, z: 0, yaw: 0, gap: 0, seconds: 0.2 });

/** The simulation says where he is and where he looks. He begins where he lies and is there by the time he stands: this is the share that is left of the difference. */
export const left = (t: number, whole: number) => { const u = Math.min(1, Math.max(0, t / Math.max(whole, 0.01))); return 1 - u * u * (3 - 2 * u); };
