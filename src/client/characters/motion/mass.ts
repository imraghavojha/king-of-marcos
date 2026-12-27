// His hips weigh something. Whatever wants them somewhere else, the edge of a stair, another take, a short leg, may push them only as hard as legs can:
// what moves softly passes through unchanged, a jolt is spread over the next pictures. One for both planners of the feet, so that a change of hands cannot
// drop him either. Measured in films with the same ruler (tools/characters/locomotion/leaps.ts), the hardest picture: RDR2 sprinting 3.4 g, GTA V 4.5 g.
import { B } from '../players/data.ts';
import { qmul } from '../players/maths.ts';
import type { Pose, Rig } from '../players/skeleton.ts';
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** The most his legs push or let go, in g, and how soon he is where he should be again, per second. */
export const PUSH = 2.6, BACK = 16;

export class Mass {
  private readonly most: number; private readonly back: number; private readonly room: number; constructor(most = PUSH, back = BACK, room = ROOM) { this.most = most; this.back = back; this.room = room; }
  private y = 0; private v = 0; private to = 0; private set = false;
  /** He is somewhere else, or something else carries him: the next picture is taken as it is. */
  forget() { this.set = false; }
  /** `to`: height in the world his hips should have. Returns how much of it is left out in this picture. */
  step(dt: number, to: number) {
    if (dt <= 0) return this.set ? this.y - to : 0; if (!this.set || Math.abs(to - this.to) > 0.6) { this.set = true; this.y = this.to = to; this.v = 0; return 0; }
    const most = this.most * 9.81 * dt, late = this.to - this.y, /* The further he hangs behind, the harder he is pulled after: there is no wall at the end of his room. */ goes = (to - this.to) / dt + late * this.back * (1 + 2 * (late / this.room) ** 2); this.to = to;
    this.v += clamp(goes - this.v, -most, most); this.y += this.v * dt; const off = clamp(this.y - to, -1.6 * this.room, 1.6 * this.room); this.y = to + off; return off;
  }
}
/** Metres he may be off, and a little more: a knee has room for that. */
const ROOM = 0.14;
/** The same for all three ways: up in the world, and across the place the game has him, which moves by itself. */
export class Hips {
  readonly up = new Mass(); private x = new Mass(1.4); private z = new Mass(1.4);
  forget() { this.up.forget(); this.x.forget(); this.z.forget(); }
  /** He is thrown: only his way up and down is still his legs' work. */
  across() { this.x.forget(); this.z.forget(); }
  /** `root`: the hips of the pose in his own frame, which is turned by `yaw`; `y`: where the game has his feet. */
  step(dt: number, root: Float32Array, yaw: number, y: number) {
    const c = Math.cos(yaw), s = Math.sin(yaw), X = this.x.step(dt, root[0] * c + root[2] * s), Z = this.z.step(dt, root[2] * c - root[0] * s); root[0] += X * c - Z * s; root[2] += X * s + Z * c; root[1] += this.up.step(dt, y + root[1]);
  }
}
/** And his shoulders weigh something: neck against hips, so that no lean, blow or change of clip throws them there in one picture. The small of his back makes up for it.
 * In his own frame: turning round he takes his lean along. Left behind in the world it threw him over backwards when he turned bowed, after a blast. */
export class Trunk {
  private readonly ways = [0, 1, 2].map(() => new Mass(BEND, 18, 0.15)); private readonly q = new Float32Array(4); private readonly turn = new Float32Array(4);
  forget() { for (const w of this.ways) w.forget(); }
  step(dt: number, rig: Rig, pose: Pose) {
    rig.solve(pose, 1, B.neck + 1); const { p, q } = pose, h = B.spine1 * 3, n = B.neck * 3, x = p[n] - p[h], y = p[n + 1] - p[h + 1], z = p[n + 2] - p[h + 2], dx = this.ways[0].step(dt, x), Y = this.ways[1].step(dt, y), dz = this.ways[2].step(dt, z); if (Math.abs(dx) + Math.abs(Y) + Math.abs(dz) < 1e-4) return;
    const a = x + dx, b = y + Y, d = z + dz, l = Math.hypot(x, y, z) * Math.hypot(a, b, d) || 1, t = this.turn; t[0] = (y * d - z * b) / l; t[1] = (z * a - x * d) / l; t[2] = (x * b - y * a) / l; t[3] = 1 + (x * a + y * b + z * d) / l; const m = Math.hypot(t[0], t[1], t[2], t[3]) || 1; for (let i = 0; i < 4; i++) t[i] /= m;
    qmul(this.q, 0, t, 0, q, B.spine1 * 4); rig.place(pose, B.spine1, this.q, 0); rig.solve(pose, B.spine1, B.neck + 1);
  }
}
/** In g, the neck against the hips. */
const BEND = 1.7;

/** Metres the hips may be off the soles that carry, across his way; along it, standing, and more for every metre a second; how many of those beyond he takes back at most; and how soon. */
const OFF = [0.1, 0.1, 0.2, 0.14] as const, SOON = 15;
/**
 * His legs stay under him. Whatever a take or a plan does with the feet when he stops, turns back or is sent somewhere else, his hips go over the foot that carries,
 * as far as they would not be there anyway: a stride leans, a man who stands does not. In the world, not in his own frame, for he may turn while he does it.
 */
export class Balance {
  /** Metres the hips are moved, x and z. */ x = 0; z = 0; private vx = 0; private vz = 0; /** Radians the legs still lean, x and z: the trunk goes along with that, see Animator. */ legs = [0, 0]; /** Somebody else keeps his balance: two that do it never come to rest. */ yields = false;
  forget() { this.x = this.z = this.vx = this.vz = 0; this.legs[0] = this.legs[1] = 0; }
  /** `hx hz`: his hips without this. `feet`: middle of the sole, x and z, and how much of him it carries, for both. `much` 0 to 1. */
  step(dt: number, hx: number, hz: number, feet: readonly number[], vx: number, vz: number, much: number) {
    if (this.yields) much = 0;
    const [ax, az, a, bx, bz, b] = feet, all = a + b, on = Math.min(1, all), v = Math.hypot(vx, vz), ux = v > 0.2 ? vx / v : 0, uz = v > 0.2 ? vz / v : 1, dx = all > 0.05 ? hx - (ax * a + bx * b) / all : 0, dz = all > 0.05 ? hz - (az * a + bz * b) / all : 0;
    const over = (d: number, free: number) => (Math.abs(d) > free ? d - Math.sign(d) * free : 0), along = over(dx * ux + dz * uz, OFF[1] + OFF[2] * v), across = over(dx * -uz + dz * ux, OFF[0]), l = Math.hypot(along, across), k = l > 1e-4 ? (-OFF[3] * Math.tanh(l / OFF[3])) / l * on * much : 0, tx = (along * ux - across * uz) * k, tz = (along * uz + across * ux) * k, e = Math.exp(-SOON * dt);
    { const r = this.x - tx, j = this.vx + r * SOON; this.x = tx + (r + j * dt) * e; this.vx = (this.vx - j * SOON * dt) * e; } { const r = this.z - tz, j = this.vz + r * SOON; this.z = tz + (r + j * dt) * e; this.vz = (this.vz - j * SOON * dt) * e; }
    const rest = Math.max(0, l - Math.hypot(this.x, this.z)) / 0.88; this.legs[0] = l > 1e-4 ? rest * (along * ux - across * uz) / l * much : 0; this.legs[1] = l > 1e-4 ? rest * (along * uz + across * ux) / l * much : 0;
  }
}
