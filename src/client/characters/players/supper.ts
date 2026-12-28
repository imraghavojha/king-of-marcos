import type { Line } from '../../../shared/course.ts';
import { B } from './data.ts';
import { clamp, mix, qeuler, qturn, smooth } from './maths.ts';
import type { Pose, Rig } from './skeleton.ts';
import type { StuntFrame, Stunts } from './stunts.ts';

/** The two paths run between the pedestals and the cushions. Distances along
 * the straight part start at the street end of the first booth (depth -7.75). */
export function booth(line: Line | undefined, at: ArrayLike<number>) {
  if (line?.id !== 'bench/left' && line?.id !== 'bench/right') return;
  const [, a, b] = line.points, dx = b[0] - a[0], dz = b[2] - a[2], length = Math.hypot(dx, dz);
  const side = line.id === 'bench/left' ? 1 : -1;
  const along = ((at[0] - a[0]) * dx + (at[2] - a[2]) * dz) / length;
  const back = ((at[0] - a[0]) * dz - (at[2] - a[2]) * dx) * side / length;
  // The two middle seats on the right have been taken out to make an aisle.
  const seat = smooth(0, 0.52, along) * smooth(5.2, 4.75, along) *
    (side === 1 ? 1 : Math.max(smooth(1.3, 0.8, along), smooth(3.9, 4.4, along)));
  return { yaw: Math.atan2(side * dz, -side * dx), seat, back: clamp(back, -0.1, 0.45) };
}

const q = new Float32Array(4);

/** The vinyl is 55 cm high, the tabletop 82 cm. Keep both feet underneath the
 * edge, move the hips back to the cushion and rest the hands beside the bowl. */
export function supper(stunts: Stunts, rig: Rig, pose: Pose, f: StuntFrame, metres: number) {
  const { seat, back } = f.booth!, moving = smooth(0.05, 0.9, Math.abs(f.side));
  const step = metres * Math.PI / 0.36, breath = Math.sin(f.time * 2.2);
  const sit = seat * (1 - 0.24 * moving), lean = mix(-0.13, -0.055, sit);
  stunts.effort = 0.12 + 0.3 * moving;
  pose.root[0] = 0.025 * moving * Math.sin(step);
  pose.root[1] = mix(0.91, 0.65, sit) - rig.rest[1] + 0.014 * moving * Math.cos(2 * step);
  pose.root[2] = mix(0.49, 0.4, sit) - back;
  qeuler(q, 0, 0, lean, 0);
  pose.local.set(q, 0);
  qeuler(q, 0, clamp(f.look, -1, 1) * 0.11, -0.025 + breath * 0.005, 0);
  for (const b of [B.spine1, B.spine2, B.chest]) pose.local.set(q, b * 4);
  rig.solve(pose, 0, B.chest + 1);
  for (const S of ['L', 'R'] as const) {
    const s = S === 'L' ? -1 : 1, foot = S === 'L' ? B.footL : B.footR;
    const swing = s * Math.sin(step), lift = Math.max(0, swing) * moving;
    rig.joint(pose, foot - 2);
    rig.reach(pose, foot - 2, foot - 1, foot, 'leg', S,
      s * 0.16 - s * Math.sign(f.side) * 0.095 * moving * Math.cos(step), 0.085 + 0.055 * lift, mix(0.45, 0.09, sit) - back,
      s * 0.2, 0.35, -1);
    qeuler(q, 0, -s * 0.12, 0, 0);
    rig.place(pose, foot, q, 0);
    rig.joint(pose, foot);
    rig.joint(pose, foot + 1);
    const h = stunts.hands[S];
    qturn(h.q, 0, rig.forward[S], rig.fist[S], -s * 0.25, -0.06, -1, 0, -1, 0);
    h.p[0] = s * 0.25;
    h.p[1] = 0.88 + 0.05 * lift;
    h.p[2] = 0.08 - back;
    h.on = 1;
    h.wall = 0;
    h.fist = 0.16;
  }
}
