import { droppedHand, holdAt, incline, RELEASE, seam } from '../../../shared/belay.ts';
import { along, type Course } from '../../../shared/course.ts';
import type { Stunt } from '../../../shared/stunts.ts';
import { B } from './data.ts';
import { clamp, mix, qeuler, qturn, rotate, smooth } from './maths.ts';
import type { Pose, Rig } from './skeleton.ts';
import type { Stunts } from './stunts.ts';

const q = new Float32Array(4), offset = new Float32Array(3);

/** Project the interpolated root back onto the slope. Following only the
 * latest network sample would make the fists stop on alternate frames. */
export function drawnStation(course: Course, s: Stunt, root: ArrayLike<number>, shown: ArrayLike<number>) {
  if (s.t < 10 || Math.abs(s.n) > 1) return s.u;
  const l = course.line(s.on), { dir } = along(l.points, l.along, s.u);
  const du = dir[0] * (shown[0] - root[0]) + dir[1] * (shown[1] - root[1]) + dir[2] * (shown[2] - root[2]);
  return Math.max(0, Math.min(l.length, s.u + du));
}

/** A load on the near hip, feet downhill. Hands are solved in world space even as
 * the animator turns the chest and the rendered position moves between two ticks. */
export function rideHem(body: Stunts, rig: Rig, pose: Pose, course: Course, s: Stunt,
  root: ArrayLike<number>, position: ArrayLike<number>, yaw: number, vertical: number, t: number) {
  const l = course.line(s.on), spec = course.def.lines![s.on].belay!;
  const side = Math.sign(s.n), edge = -side, phase = Math.abs(s.n);
  const fall = phase >= RELEASE, air = fall ? phase === RELEASE ? clamp(-vertical / 1.94) : 1 : 0;
  const land = clamp((phase - RELEASE) / 18);
  const u = drawnStation(course, s, root, position);
  const tilt = incline(l, u), bend = droppedHand(u, spec.taut);
  // The near arm leads the drop. His boots stay planted until his shoulder tips.
  const throwArm = Math.sin(Math.PI * smooth(0, 0.34, t));
  const seat = smooth(0.085, 0.35, t), feet = smooth(0.105, 0.58, t);
  const catchUp = smooth(0.15, 0.85, u - spec.taut + 0.4);
  const pull = Math.sin(Math.PI * catchUp), jerk = Math.sin(Math.PI * smooth(0, 0.9, u - spec.taut));
  const hang = smooth(0, 1.55, u - (l.length - spec.tail - 1.55));
  // Catch the weight first, then drive through the knees before the hand comes up.
  const curl = Math.sin(Math.PI * smooth(0, 0.52, land)), rise = smooth(0.24, 1, land);
  const strain = Math.sin(t * 12) * 0.023;
  const pitch = mix(0.08 - 0.51 * throwArm, 1.37 - tilt + strain - 0.21 * jerk, feet);
  const hip = mix(0.91, 0.20 + 0.07 * pull - 0.078 * (1 - feet), seat) + 0.075 * hang - 0.087 * Math.exp(-(((u - 0.96) / 0.25) ** 2));
  const recover = mix(0.36 - curl * 0.11, 0.93, rise);
  pose.root[0] = edge * (0.094 * seat + 0.06 * jerk - 0.055 * bend) * (1 - air);
  pose.root[1] = mix(hip, recover, air * air) - rig.rest[1];
  pose.root[2] = 0.1 * seat - 0.08 * feet + 0.145 * seat * (1 - feet) + 0.06 * pull - 0.1 * throwArm + 0.04 * curl;
  qeuler(q, 0, edge * (0.36 * seat - 0.2 * feet + 0.14 * bend) * (1 - air),
    mix(pitch - hang * 0.24, -0.28 * (1 - rise) - 0.33 * curl, air), -edge * (0.2 + 0.08 * pull) * seat * (1 - air));
  pose.local.set(q, 0);
  // Turn over one shoulder, keeping the chin up and the braking leg bent.
  qeuler(q, 0, -edge * (0.19 * seat + 0.1 * bend) * (1 - air),
    -0.11 * feet - 0.06 * jerk + 0.08 * rise - 0.09 * curl, -edge * (0.042 * seat + 0.11 * throwArm) * (1 - air));
  for (const b of [B.spine1, B.spine2, B.chest]) pose.local.set(q, b * 4);
  rig.solve(pose, 0, B.chest + 1);
  body.effort = 0.5 + 0.3 * bend + 0.2 * hang;
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  for (const S of ['L', 'R'] as const) {
    const sign = S === 'L' ? -1 : 1, near = sign === edge;
    const foot = S === 'L' ? B.footL : B.footR;
    const kick = Math.sin(7 * t + sign * 1.8);
    const trail = Math.sin(Math.PI * smooth(0.32, 0.96, t)) + bend;
    const out = feet * (1 - air), long = (near ? 0.73 : 0.52) + 0.09 * kick + (near ? 0.09 : -0.12) * trail - 0.15 * jerk;
    const toeY = 0.11 - Math.sin(tilt) * long * out + (0.045 * (kick + 1) + (near ? 0 : 0.16) * trail) * out;
    const toeZ = -out * Math.cos(tilt) * long + 0.12 * sign * (1 - out);
    rig.joint(pose, foot - 2);
    rig.reach(pose, foot - 2, foot - 1, foot, 'leg', S,
      sign * (0.17 + (0.11 + 0.11 * trail) * out), toeY, toeZ, sign * 0.45, 0.15 + 0.72 * out, -0.95);
    qeuler(q, 0, -sign * 0.24, 0.56 * out - 0.16 * curl, sign * 0.15 * out);
    rig.place(pose, foot, q, 0); rig.joint(pose, foot); rig.joint(pose, foot + 1);

    const point = seam(l, holdAt(u, near ? 1 : -1), side * spec.half, spec.lift);
    const dx = point[0] - position[0], dz = point[2] - position[2];
    const h = body.hands[S], torn = near ? 0 : bend;
    const reaches = near ? smooth(0, 0.19, t) : smooth(0.12, 0.43, t);
    const opens = smooth(0, 0.7, air);
    qturn(h.q, 0, rig.forward[S], rig.fist[S], edge * 0.66, -0.72, 0.18, -sign * 0.13, 0.1, 1);
    rotate(offset, 0, h.q, 0, rig.grip[S][0], rig.grip[S][1], rig.grip[S][2]);
    const release = Math.max(opens, torn);
    // The low arm takes the last of the impact. Anchor the palm on the floor
    // through compression, the other arm stays out to keep his balance.
    const brace = near ? smooth(0, 0.19, land) * (1 - smooth(0.36, 0.65, land)) : 0;
    const pullBack = sign * (0.37 - 0.06 * rise + (near ? -0.09 : 0.18) * curl);
    const palm = mix(0.51 + 0.31 * rise - 0.05 * curl, 0.03 - offset[1], brace);
    h.p[0] = mix(dx * cy - dz * sy - offset[0], pullBack, release);
    h.p[1] = mix(point[1] - position[1] - offset[1], palm, release);
    h.p[2] = mix(dx * sy + dz * cy - offset[2], -0.23 - 0.10 * curl, release);
    h.pole[0] = sign * 0.77; h.pole[1] = 0.23 - air; h.pole[2] = -0.53;
    h.on = reaches * (1 - rise); h.fist = reaches * (1 - release); h.wall = 0;
  }
}
