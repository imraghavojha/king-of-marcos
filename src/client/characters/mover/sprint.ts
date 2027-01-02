import type { Pose, Rig } from '../players/skeleton.ts';
import { ease, qaxis, qmul, smooth, type Flat } from '../players/maths.ts';

// What tells a sprint from a jog in a single picture from behind, over the recorded sprint: the heel folds up behind him and the back is calm. Measured in films with
// one ruler, in per cent of his height: heel up to 39 in GTA V (the recording: 27 and 20), pack 2.3 to the side there (the recording: 5). The timing of the stride and where the
// shoes stand are the recording's.

/** Radians the left and the right knee fold further at the highest place of the shoe: the runner of the recording has his right heel 13 cm lower. How much of the turn of the shoulders goes. Seconds over which their middle is taken: he may carry a gun aslant. */
const FOLDS = [0.8, 1.12], CALM = 0.52, MIDDLE = 0.6;
/** The shoulder of the arm that is behind is the high one, in all of the films: radians it tips for each radian the chest turns. The recording holds them level. */
const TIPS = 0.4, COUNTERS = 1.4;
/** By how much more the shoulders turn at a jog than in the recording, whose runner holds them still: 11 degrees against the hips, 34 to 43 in the films. */
const SWINGS = 0.5;
/** Metres the ball of the foot may hang under the ankle: a level shoe has 0.063. */
const TOE = 0.05;
/** Radians both elbows bend further: free arms swing at a right angle, the runner of the recording holds his at 88 to 103 degrees. A gun in both hands decides for itself. */
const ELBOW = 0.07;
/** Radians by which the back is straighter in a jog: the recording bends it 15 degrees forward, more than its sprint with 11. */
const STRAIGHT = 0.14;
/** The runner of that recording also hangs 2.7 degrees to his left. And by how much one keeps his shoulder from a wall that he is pushed along. */
const HANGS = 0.053, KEEPS = 0.075;
/** Radians the trunk goes into a flight of stairs or a steep slope upwards. The recordings were all made on a flat floor: he went up as upright as he walked. */
const CLIMBS = 0.27;
/** Into a bend: radians for each m/s² that turns him aside, and at most. The straight runs that he is drawn with know of no bend. */
const BENDS = 0.042, BANKS = 0.3;
/** Radians the trunk goes back behind a hard brake. Out of a sprint he stands after 0.2 s, and stood there bent 10 degrees forward as if nothing held him. And seconds it goes on going back after the brake of a sprint: his feet stand at once, his weight does not. */
const BRAKES = 0.34, CARRIES = 0.17;
const turn = new Float32Array(4), chest = new Float32Array(4), neck = new Float32Array(4), arms = new Float32Array(8);
const yaw = (q: Flat, i: number) => Math.atan2(2 * (q[i] * q[i + 2] + q[i + 3] * q[i + 1]), 1 - 2 * (q[i] * q[i] + q[i + 1] * q[i + 1]));

export class Sprint {
  private much = 0; private jogs = 0; private aside = 0; private middle = 0; private up = 0; private bank = 0; private bends = 0; private back = 0; private pull = 0; private held = 0; private turns = false;
  /** He has braked out of a sprint, and his weight is still on its way. */ get heavy() { return this.held > 0; }
  reset() { this.much = this.jogs = this.aside = this.up = this.bank = this.bends = this.back = this.pull = this.held = 0; this.turns = false; }
  /** Bent from the hips up, a little at each of the two lower joints of the back. The head stays as it was. `wall`: on his right 1, on his left -1, or 0. */
  straightens(dt: number, rig: Rig, pose: Pose, jogs: boolean, wall: number) {
    this.jogs = ease(this.jogs, jogs ? 1 : 0, 7, dt); this.aside = ease(this.aside, wall * KEEPS - HANGS, 6, dt); if (this.jogs < 0.002) { this.jogs = 0; return; }
    const { q } = pose; rig.solve(pose, 0, 28); for (let k = 0; k < 4; k++) { neck[k] = q[16 + k]; arms[k] = q[28 + k]; arms[4 + k] = q[56 + k]; }
    for (const [j, part] of [[1, 0.5], [2, 1]]) { qaxis(turn, 0, 1, 0, 0, STRAIGHT * part * this.jogs); qmul(chest, 0, turn, 0, q, j * 4); qaxis(turn, 0, 0, 0, 1, this.aside * part * this.jogs); qmul(chest, 0, turn, 0, chest, 0); rig.place(pose, j, chest, 0); rig.joint(pose, j); }
    // The arms swing as far as before, whatever the back does.
    rig.joint(pose, 3); rig.place(pose, 4, neck, 0); for (const [j, o] of [[7, 0], [14, 4]]) { rig.joint(pose, j - 1); rig.place(pose, j, arms, o); }
  }
  /** `slope`: metres up for each metre on. `aside`: m/s² to his right by which his way bends. His back goes with both, his face and his arms stay as they were. `slows`: m/s² by which he brakes. */
  leans(dt: number, rig: Rig, pose: Pose, slope: number, aside: number, slows = 0) {
    this.up = ease(this.up, smooth(0.15, 0.5, slope), 6, dt); this.bank = ease(this.bank, /* The simulation turns him thirty times a second: every other picture tells of no bend. */ Math.max(-BANKS, Math.min(BANKS, (this.bends = ease(this.bends, aside, 14, dt)) * BENDS)), 10, dt); 
    // Twice eased: his weight goes back and comes up again, it does not jump.
    this.held = slows > 12 && (this.held || this.much > .5) ? CARRIES : Math.max(0, this.held - dt);
    this.pull = ease(this.pull, BRAKES * (this.held ? 1 : .7 * smooth(4, 12, slows)), 18, dt); this.back = ease(this.back, this.pull, 18, dt);
    if (this.up < 0.002 && Math.abs(this.bank) < 0.002 && this.back < 0.002) return;
    const { q } = pose; rig.solve(pose, 0, 28); for (let k = 0; k < 4; k++) { neck[k] = q[16 + k]; arms[k] = q[28 + k]; arms[4 + k] = q[56 + k]; }
    for (const [j, part] of [[1, 0.5], [2, 1]]) { qaxis(turn, 0, 1, 0, 0, (this.back - CLIMBS * this.up) * part); qmul(chest, 0, turn, 0, q, j * 4); qaxis(turn, 0, 0, 0, 1, -this.bank * part); qmul(chest, 0, turn, 0, chest, 0); rig.place(pose, j, chest, 0); rig.joint(pose, j); }
    rig.joint(pose, 3); rig.place(pose, 4, neck, 0); for (const [j, o] of [[7, 0], [14, 4]]) { rig.joint(pose, j - 1); rig.place(pose, j, arms, o); }
  }
  /** `runs`: he sprints and nothing else has his legs. The joints under `pose.local` are changed and solved. */
  step(dt: number, rig: Rig, pose: Pose, runs: boolean) {
    if (!runs && this.much < 0.002) this.much = 0;
    if (!runs && !this.much && this.jogs < 0.002) { this.turns = false; return; }
    const fresh = !this.turns; this.turns = true; if (runs || this.much) this.much = ease(this.much, runs ? 1 : 0, runs ? 9 : 16, dt);
    const { q } = pose, w = this.much, jogs = this.jogs * (1 - w); rig.solve(pose, 0, 28);
    const now = yaw(q, 12); this.middle = fresh ? now : ease(this.middle, now, 1 / MIDDLE, dt);
    // The shoulders turn less, and the head stays where it looks.
    for (let k = 0; k < 4; k++) { chest[k] = q[12 + k]; neck[k] = q[16 + k]; }
    qaxis(turn, 0, 0, 1, 0, (now - this.middle) * (SWINGS * jogs - CALM * w)); qmul(chest, 0, turn, 0, chest, 0);
    // The loins bend the other way, so that head and pack stay over the road.
    const tips = (now - this.middle) * TIPS * (w + jogs * (1 + SWINGS)); qaxis(turn, 0, 0, 0, 1, -tips); qmul(chest, 0, turn, 0, chest, 0);
    qaxis(turn, 0, 0, 0, 1, tips * COUNTERS); qmul(turn, 0, turn, 0, q, 4); rig.place(pose, 1, turn, 0); rig.joint(pose, 1); rig.joint(pose, 2);
    rig.place(pose, 3, chest, 0); rig.joint(pose, 3); rig.place(pose, 4, neck, 0);
    if (w) for (const j of [8, 15]) {
      const { p } = pose, o = j * 3, u = [0, 1, 2].map((k) => p[o - 3 + k] - p[o + k]), v = [0, 1, 2].map((k) => p[o + 3 + k] - p[o + k]);
      const x = v[1] * u[2] - v[2] * u[1], y = v[2] * u[0] - v[0] * u[2], z = v[0] * u[1] - v[1] * u[0], l = Math.hypot(x, y, z);
      if (l < 1e-4) continue;
      qaxis(turn, 0, x / l, y / l, z / l, ELBOW * w); qmul(chest, 0, turn, 0, q, j * 4); rig.place(pose, j, chest, 0);
    }
  }

  /** After the legs are solved: a shoe this near to the hip would leave the solver without a way for the knee. The higher the shoe is on its way forward, the further it folds, and it opens again while it passes the hip: any later and the knee could not follow the stride. */
  folds(rig: Rig, pose: Pose, down: readonly boolean[]) {
    if (!this.much) return;
    const { p, local } = pose;
    for (const [n, j] of [21, 25].entries()) {
      if (down[n]) continue;
      const foot = (j + 1) * 3, ahead = p[2] - p[foot + 2], by = FOLDS[n] * this.much * smooth(0.17, 0.36, p[foot + 1]) * (1 - smooth(-0.3, 0.12, ahead));
      if (by) { qaxis(turn, 0, 1, 0, 0, -by); qmul(local, j * 4, local, j * 4, turn, 0); for (let k = j; k < j + 3; k++) rig.joint(pose, k); }
      // Before the hips he lifts the toe: the runner of the recording lets it hang and it skims the road.
      const hangs = p[foot + 1] - p[foot + 4] - TOE, up = hangs > 0 ? this.much * smooth(0, 0.25, p[2] - p[foot + 2]) * Math.min(0.7, hangs / 0.13) : 0;
      if (up) { qaxis(turn, 0, 1, 0, 0, up); qmul(local, (j + 1) * 4, local, (j + 1) * 4, turn, 0); rig.joint(pose, j + 1); rig.joint(pose, j + 2); }
    }
  }
}
