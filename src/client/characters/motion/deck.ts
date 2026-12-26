// He stands on something that drives: the bed of a truck, the aisle of a bus, the stern of a boat. His feet belong to that floor and not to the road, so
// he is worked out in its frame, where it stands still, and drawn with it. What the drive does to him comes in here: the floor is pulled away under his
// feet, his trunk stays behind, he takes a step to catch it, and then he leans against the pull until it is over.
import { clamp, smooth } from '../players/maths.ts';

/** How much of the lean that would balance him he takes; radians the trunk stays behind for every metre a second squared that is new; the most of both together. */
const LEANS = 0.42, STAYS = 0.05, MOST = 0.3;
/** Seconds after which a pull is not new any more, and how soon the trunk goes where it is sent. */
const NEW = 0.35, SOON = 11;
/** Metres his knees give while it drives, for every metre a second squared that is new, and at most. */
const KNEES = [0.025, 0.012, 0.09] as const;
/** Radians from which he takes a step, metres of it for every radian, and at most: beside him stands the load. */
const CATCH = [0.1, 1.1, 0.17] as const;
const G = 9.81;
type Three = ArrayLike<number>;

export class Deck {
  /** He stands on one now. */ on = false;
  /** Radians his trunk leans, right and back, in the frame of the floor; metres his hips go down; metres his feet stand further out, each. */ x = 0; z = 0; drop = 0; wide = 0;
  /** Metres a second squared the floor pulls at him, right, up and back in its own frame. */ readonly pull = [0, 0, 0];
  /** Metres one foot goes out to catch him, right and back, and which: 0 left, 1 right, -1 none. */ readonly out = [0, 0]; foot = -1;
  /** What stands round him on it, in its own frame: from and to on the right, from and to at the back. No shoe goes through that. */ readonly walls = [-Infinity, Infinity, -Infinity, Infinity];
  private vx = 0; private vz = 0; private readonly old = [0, 0, 0]; private readonly speed = [0, 0, 0]; private readonly pace = [0, 0, 0]; private readonly slow = [0, 0, 0]; private fresh = 0; private held = 0;
  forget() { this.on = false; this.x = this.z = this.vx = this.vz = this.drop = this.wide = this.out[0] = this.out[1] = this.held = 0; this.foot = -1; }
  /** Once a picture. `at`: where he stands, in the world; `X Y Z`: the right, the up and the back of the floor there. */
  step(dt: number, at: Three, X: Three, Y: Three, Z: Three, yaw = 0) {
    const { old, speed, pace, slow, pull } = this; if (dt <= 0) return;
    if (!this.on || Math.hypot(at[0] - old[0], at[1] - old[1], at[2] - old[2]) > Math.max(3, dt * 60)) { this.forget(); this.on = true; this.fresh = 0; for (let i = 0; i < 3; i++) { old[i] = at[i]; speed[i] = pace[i] = slow[i] = pull[i] = 0; } return; }
    // The game moves it thirty times a second and the picture lies between two of them: its speed goes in stairs, and is smoothed before anybody asks how it changes.
    const n = Math.max(1, Math.ceil(dt * 60 - 0.01)), h = Math.min(dt, 0.25) / n, v = [0, 1, 2].map((i) => (at[i] - old[i]) / dt); for (let i = 0; i < 3; i++) { old[i] = at[i]; if (!this.fresh) speed[i] = pace[i] = v[i]; }
    for (let s = 0; s < n; s++) {
      const k = 1 - Math.exp(-14 * h), a = [0, 0, 0]; this.fresh = Math.min(1, this.fresh + h * 4); for (let i = 0; i < 3; i++) { speed[i] += (v[i] - speed[i]) * k; const was = pace[i]; pace[i] += (speed[i] - pace[i]) * k; a[i] = clamp((pace[i] - was) / h, -14, 14); }
      const on = (A: Three) => a[0] * A[0] + a[1] * A[1] + a[2] * A[2]; pull[0] = on(X); pull[1] = on(Y); pull[2] = on(Z);
      // A floor that tips pulls like one that speeds up.
      const ax = pull[0] + G * X[1], az = pull[2] + G * Z[1], e = 1 - Math.exp(-h / NEW); slow[0] += (ax - slow[0]) * e; slow[2] += (az - slow[2]) * e; const nx = ax - slow[0], nz = az - slow[2];
      const goal = (old_: number, fresh: number) => clamp(LEANS * Math.atan2(old_, G) - STAYS * fresh, -MOST, MOST), gx = goal(slow[0], nx), gz = goal(slow[2], nz); this.vx += ((gx - this.x) * SOON * SOON - 1.3 * SOON * this.vx) * h; this.vz += ((gz - this.z) * SOON * SOON - 1.3 * SOON * this.vz) * h; this.x += this.vx * h; this.z += this.vz * h;
      const drives = smooth(0.8, 5, Math.hypot(speed[0], speed[2])), low = KNEES[0] * drives + Math.min(KNEES[2], KNEES[1] * Math.hypot(nx, nz)); this.drop += (low - this.drop) * (1 - Math.exp(-9 * h)); this.wide += (0.05 * drives - this.wide) * (1 - Math.exp(-3 * h));
      // The foot on the side he falls to goes there, and stays until he has himself again.
      const c = Math.cos(yaw), sn = Math.sin(yaw), fx = -STAYS * nx, fz = -STAYS * nz, far = Math.hypot(fx, fz); this.held = Math.max(0, this.held - h);
      if (far > CATCH[0] && this.held <= 0) { const right = fx * c - fz * sn, m = Math.min(CATCH[2], (far * CATCH[1])) / far; this.foot = Math.abs(right) > 0.4 * far ? (right > 0 ? 1 : 0) : this.foot < 0 ? 1 : 1 - this.foot; this.out[0] = fx * m; this.out[1] = fz * m; this.held = 0.7; }
      else if (this.held <= 0 && far < CATCH[0] * 0.5) { this.out[0] = this.out[1] = 0; }
    }
  }
}
