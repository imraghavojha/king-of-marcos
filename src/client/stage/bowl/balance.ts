// The shared animator owns the moving deck. Only the initial ladder grip is mission-specific.
import { Quaternion, Vector3, type Group } from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import type { Animator } from '../../characters/players/animator.ts';
import { B } from '../../characters/players/data.ts';
import { mix, qaxis, qmul, smooth } from '../../characters/players/maths.ts';
import type { Rig } from '../../characters/players/skeleton.ts';
import { toWorld, type Course } from '../../../shared/course.ts';
import { drawnAt, phaseOf } from '../../world/buildings/carry.ts';
import type { Stunt } from '../../../shared/stunts.ts';

const inverse = new Quaternion(), direction = new Vector3(), delta = new Vector3();
const hands = new Float32Array(6), rotations = new Float32Array(4);

export function balance(ctx: ClientContext, id: number, a: Animator, rig: Rig, group: Group) {
  const c = ctx.level?.world.course;
  if (!c) return;
  const i = c.piece('tower');
  const p = ctx.local?.state.id === id ? ctx.local.state : ctx.snapshot?.players.find(q => q.id === id);
  if (p?.stunt?.kind === 'climb' && !p.aiming) {
    mount(c, i, p.stunt, drawnAt(ctx, c), phaseOf(ctx), a, rig, group, id);
    return;
  }
}

// Wrist orientation is unchanged. The mount is a sibling in world space.
function carryWeapon(a: Animator, group: Group, id: number) {
  if (a.armed) {
    delta.fromArray(a.pose.p, B.handR * 3).sub(direction.fromArray(hands, 3)).applyQuaternion(group.quaternion);
    group.parent?.children.find(o => o.name === `weaponMount:${id}`)?.position.add(delta);
  }
}

// Take the fourth and fifth rungs before the first upward stroke. Their
// centres follow siege/recipe.ts, including the lean of the two uprights.
function mount(c: Course, i: number, s: Stunt, tick: number, phase: number, a: Animator, rig: Rig, group: Group, id: number) {
  const line = c.def.lines?.[s.on], hold = line?.mount?.ticks;
  if (!hold || line?.id !== 'ladder' || s.u > 0.5 || s.t > hold + 6) return;
  const t = s.t + phase, weight = smooth(0, hold, t) * (1 - smooth(hold + 1, hold + 6, t));
  if (!weight) return;
  const { pose } = a, { p } = pose;
  inverse.copy(group.quaternion).invert();
  hands.set(p.subarray(B.handR * 3, B.handR * 3 + 3), 3);
  // The ordinary climb already raises both boots. Lean into the ladder and
  // leave one boot on the grass until both hands have taken the load.
  const plant = 1 - smooth(hold, hold + 4, t);
  pose.root[2] -= weight * 0.055;
  qaxis(rotations, 0, 1, 0, 0, -0.23 * weight);
  qmul(pose.local, B.spine1 * 4, rotations, 0, pose.local, B.spine1 * 4);
  rig.solve(pose);
  if (plant > 0) {
    const f = B.footR, k = f * 3;
    rotations.set(pose.q.subarray(f * 4, f * 4 + 4));
    rig.reach(pose, f - 2, f - 1, f, 'leg', 'R', mix(p[k], 0.15, plant),
      mix(p[k + 1], 0.073, plant), mix(p[k + 2], 0, plant), 0.25, 0, -1);
    rig.place(pose, f, rotations, 0);
  }
  const tower = c.poseAt(i, tick);
  for (const S of ['L', 'R'] as const) {
    const n = S === 'L' ? 5 : 4, sign = S === 'L' ? -1 : 1;
    const h = B[`hand${S}`], k = h * 3;
    const rung = toWorld(tower, [2.52 - 0.02 * n / 42, 14.4 * n / 42, -sign * 0.17]);
    direction.fromArray(rung).sub(group.position).applyQuaternion(inverse);
    rotations.set(pose.q.subarray(h * 4, h * 4 + 4));
    rig.reach(pose, h - 2, h - 1, h, 'arm', S, mix(p[k], direction.x, weight),
      mix(p[k + 1], direction.y, weight), mix(p[k + 2], direction.z + 0.05, weight), sign * 0.63, -0.8, 0);
    rig.place(pose, h, rotations, 0);
  }
  rig.solve(pose);
  carryWeapon(a, group, id);
}
