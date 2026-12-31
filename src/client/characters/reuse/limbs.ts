// An experiment, not the game: docs/audit/reuse-animation.md. Loaded only for `?limbs=ccd|chain|lean`.
// The driver's arms are too short for most of our wheels, and two bones cannot help that: shoulders and back have to come along. Three ways to do it,
// all with the same wish: both wrists where the rim is, elbows bent, the head still, the hips where the seat is.
//   ccd    CCDIKSolver of three.js (MIT) brings the shoulders with the back; the arms are ours, because its elbow jerks (TUNE.ours = false shows it)
//   chain  closed-chain-ik (Apache-2.0), back and both arms as one system with limits and a pose it likes to keep
//   lean   no library: the back turns as one piece until the shoulders are near enough, then our own two bones. The yardstick for the other two.
import { Bone, Euler, Quaternion, Vector3, type SkinnedMesh } from 'three/webgpu';
import { CCDIKSolver, type IK } from 'three/addons/animation/CCDIKSolver.js';
import { Goal, Joint, Link, Solver } from 'closed-chain-ik/src/core/index.js';
import { B } from '../players/data.ts';
import { clamp, ease, qaxis, qblend, qinvmul, qmul, rotate } from '../players/maths.ts';
import { Pose, type Rig } from '../players/skeleton.ts';

export type Held = Record<'L' | 'R', Float32Array>;
export type Way = 'ccd' | 'chain' | 'lean';
/** DOF of closed-chain-ik: its types declare them so that this compiler may not read them. */
const X = 0, Y = 1, Z = 2, EX = 3, EY = 4, EZ = 5;
const SIDES = ['L', 'R'] as const, BACK = [B.spine1, B.spine2, B.chest] as const;
/** How much of a straight arm he likes to use: 0.93 is an elbow bent by 43 degrees. */
const EASY = 0.93;
/** Radians a bone of the back, and a shoulder blade, may leave the pose of the clip: forwards and backwards, round, aside. */
const GIVES = [0.24, 0.12, 0.1] as const, BLADE = 0.24;

/** What was tried while tuning the two libraries, see tools/reuse/animation/tune.ts. */
export const TUNE = { rounds: 4, back: 6, step: 0.06, arm: 40, ours: true, iterations: 12, damping: 0.03, rest: 0.12, elbow: 0.75, least: 0.5, shoulder: false };

abstract class Reaching {
  protected readonly rig: Rig; private readonly was = new Pose(); private readonly head = new Float32Array(8); private much = 0;
  protected readonly turn = new Float32Array(4); private readonly low = new Float32Array(4); private readonly v = new Float32Array(3);
  constructor(rig: Rig) { this.rig = rig; }
  /** Radians an elbow is bent while all turns are nothing: the arms of the rest pose are not straight. */
  protected bent(S: 'L' | 'R') { const a = this.rig.bone[`upper${S}`], b = this.rig.bone[`fore${S}`]; return Math.acos(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]); }
  abstract solve(pose: Pose, held: Held): void;
  /** Metres from the shoulder to where the wrist shall be. */
  protected far(pose: Pose, S: 'L' | 'R', held: Held) { const u = B[`upperarm${S}`] * 3, h = held[S], { p } = pose; return Math.hypot(h[0] - p[u], h[1] - p[u + 1], h[2] - p[u + 2]); }
  protected long(S: 'L' | 'R') { return this.rig.length[`upper${S}`] + this.rig.length[`fore${S}`]; }
  step(pose: Pose, held: Held, dt: number) {
    const both = held.L[7] && held.R[7]; this.much = ease(this.much, both ? 1 : 0, 12, dt); if (this.much < 0.002 || !both) return;
    const { rig, was, head, turn, low } = this; rig.solve(pose, 0, 28); was.copy(pose); head.set(pose.q.subarray(B.neck * 4, B.neck * 4 + 8));
    this.solve(pose, held); rig.solve(pose, 0, 28);
    // Neck and head look where they looked.
    qblend(turn, 0, pose.q, B.neck * 4, head, 0, 0.6); rig.place(pose, B.neck, turn, 0); rig.joint(pose, B.neck); rig.place(pose, B.head, head, 4);
    if (this.much < 0.998) for (const i of [...BACK, B.neck, B.head, ...SIDES.flatMap((S) => [B[`clav${S}`], B[`upperarm${S}`], B[`forearm${S}`]])]) qblend(pose.local, i * 4, was.local, i * 4, pose.local, i * 4, this.much);
    rig.solve(pose, 0, 28);
    for (const S of SIDES) {
      const i = B[`hand${S}`], f = B[`forearm${S}`], u = B[`upperarm${S}`], q = held[S], ax = rig.bone[`fore${S}`], up = rig.bone[`upper${S}`]; rig.place(pose, i, q, 3); rig.joint(pose, i);
      // The skin of the forearm and the top of the arm, as in Animator.arms.
      qinvmul(low, 0, pose.q, f * 4, q, 3); const d = low[0] * ax[0] + low[1] * ax[1] + low[2] * ax[2], n = Math.hypot(d, low[3]) || 1, sign = low[3] < 0 ? -1 : 1; qaxis(pose.local, B[`twist${S}`] * 4, ax[0], ax[1], ax[2], clamp(1.5 * Math.atan2((d * sign) / n, (low[3] * sign) / n), -1.6, 1.6));
      const w = pose.local[u * 4] * up[0] + pose.local[u * 4 + 1] * up[1] + pose.local[u * 4 + 2] * up[2]; qaxis(low, 0, up[0], up[1], up[2], -2 * Math.atan2(w, pose.local[u * 4 + 3])); qmul(pose.local, B[`rootarm${S}`] * 4, pose.local, u * 4, low, 0);
    }
    rig.solve(pose);
  }
  protected arm(pose: Pose, S: 'L' | 'R', held: Held) {
    const { v, rig } = this, h = held[S]; rotate(v, 0, pose.q, B.chest * 4, (S === 'R' ? 1 : -1) * 0.5, -0.85, 0.2);
    rig.reach(pose, B[`upperarm${S}`], B[`forearm${S}`], B[`hand${S}`], 'arm', S, h[0], h[1], h[2], v[0], v[1], v[2]);
  }
}

class Lean extends Reaching {
  solve(pose: Pose, held: Held) {
    const { rig, turn } = this, { p, q } = pose; let left = GIVES[0] * 3;
    for (let k = 0; k < 4 && left > 0; k++) {
      let dx = 0, dy = 0, dz = 0; for (const S of SIDES) { const u = B[`upperarm${S}`] * 3, h = held[S], d = this.far(pose, S, held), by = Math.max(0, d - this.long(S) * EASY) / d / 2; dx += (h[0] - p[u]) * by; dy += (h[1] - p[u + 1]) * by; dz += (h[2] - p[u + 2]) * by; }
      const o = B.spine1 * 3, a = B.upperarmL * 3, b = B.upperarmR * 3, x = (p[a] + p[b]) / 2 - p[o], y = (p[a + 1] + p[b + 1]) / 2 - p[o + 1], z = (p[a + 2] + p[b + 2]) / 2 - p[o + 2];
      const ax = y * dz - z * dy, ay = z * dx - x * dz, az = x * dy - y * dx, n = Math.hypot(ax, ay, az), r = Math.hypot(x, y, z); if (n < 1e-6) break; const by = Math.min(left, 1.25 * n / (r * r)); left -= by;
      qaxis(turn, 0, ax / n, ay / n, az / n, by / 3); for (const i of BACK) { rig.joint(pose, i); const t = new Float32Array(4); qmul(t, 0, turn, 0, q, i * 4); rig.place(pose, i, t, 0); rig.joint(pose, i); }
      rig.solve(pose, B.neck, B.thighL);
    }
    for (const S of SIDES) this.arm(pose, S, held);
  }
}

class Ccd extends Reaching {
  private readonly bones: Bone[] = []; private readonly solver: CCDIKSolver; private readonly iks: IK[]; private readonly aims: Record<'L' | 'R', [Bone, Bone]>;
  private readonly free: { i: number; min: Vector3; max: Vector3; by: readonly [number, number, number] }[] = []; private readonly e = new Euler(); private readonly bend: Record<'L' | 'R', Quaternion>;
  constructor(rig: Rig) {
    super(rig); const { bones } = this;
    for (let i = 0; i < 28; i++) { const b = new Bone(); b.position.fromArray(rig.offset, i * 3); bones.push(b); if (rig.parent[i] >= 0) bones[rig.parent[i]].add(b); }
    const aim = () => { const b = new Bone(); bones.push(b); return b; }; this.aims = { L: [aim(), aim()], R: [aim(), aim()] };
    const link = (i: number, by: readonly [number, number, number]) => { let f = this.free.find((x) => x.i === i); if (!f) this.free.push((f = { i, min: new Vector3(), max: new Vector3(), by })); return { index: i, rotationMin: f.min, rotationMax: f.max }; };
    const back = [...BACK].reverse().map((i) => link(i, GIVES));
    this.iks = [
      ...SIDES.map((S, n) => ({ effector: B[`upperarm${S}`], target: 28 + n * 2, iteration: TUNE.back, maxAngle: TUNE.step, links: [link(B[`clav${S}`], [BLADE, BLADE, BLADE]), ...back] })),
      ...SIDES.map((S, n) => ({ effector: B[`hand${S}`], target: 29 + n * 2, iteration: TUNE.arm, links: [{ index: B[`forearm${S}`], limitation: new Vector3().fromArray(rig.bend[S]) }, { index: B[`upperarm${S}`] }] })),
    ];
    this.solver = new CCDIKSolver({ skeleton: { bones } } as unknown as SkinnedMesh, this.iks);
    this.bend = { L: new Quaternion().setFromAxisAngle(new Vector3().fromArray(rig.bend.L), TUNE.elbow - this.bent('L')), R: new Quaternion().setFromAxisAngle(new Vector3().fromArray(rig.bend.R), TUNE.elbow - this.bent('R')) };
  }
  solve(pose: Pose, held: Held) {
    const { bones, rig, aims, solver, iks, free, e } = this; for (let i = 0; i < 28; i++) bones[i].quaternion.fromArray(pose.local, i * 4); for (let k = 0; k < 3; k++) bones[0].position.setComponent(k, rig.rest[k] + pose.root[k]);
    for (const { i, min, max, by } of free) { e.setFromQuaternion(bones[i].quaternion); min.set(e.x - by[0], e.y - by[1], e.z - by[2]); max.set(e.x + by[0], e.y + by[1], e.z + by[2]); }
    for (const S of SIDES) { bones[B[`forearm${S}`]].quaternion.copy(this.bend[S]); aims[S][1].position.fromArray(held[S]); aims[S][1].updateMatrixWorld(true); } bones[0].updateMatrixWorld(true);
    // One back for two arms: turn about, until both shoulders are near enough.
    for (let k = 0; k < TUNE.rounds; k++) for (const [n, S] of SIDES.entries()) {
      const u = bones[B[`upperarm${S}`]], a = aims[S][0], wrist = aims[S][1].position; a.position.setFromMatrixPosition(u.matrixWorld); const d = a.position.distanceTo(wrist), easy = this.long(S) * EASY; if (d <= easy + 0.002) continue;
      a.position.lerp(wrist, 1 - easy / d); a.updateMatrixWorld(true); solver.updateOne(iks[n]);
    }
    if (!TUNE.ours) { solver.updateOne(iks[2]); solver.updateOne(iks[3]); } for (const i of [...BACK, ...SIDES.flatMap((S) => [B[`clav${S}`], B[`upperarm${S}`], B[`forearm${S}`]])]) bones[i].quaternion.toArray(pose.local, i * 4);
    if (TUNE.ours) { rig.solve(pose, 0, 28); for (const S of SIDES) this.arm(pose, S, held); }
  }
}

class Chain extends Reaching {
  private readonly root = new Link(); private readonly joints = new Map<number, Joint>(); private readonly goals: Record<'L' | 'R', Goal>; private readonly solver: Solver; private readonly elbow: Record<'L' | 'R', Quaternion>;
  private fresh = true; private readonly a = new Quaternion(); private readonly b = new Quaternion(); private readonly e = new Euler(); private readonly out: number[] = [0, 0, 0, 1];
  constructor(rig: Rig) {
    super(rig); const links = new Map<number, Link>([[B.pelvis, this.root]]), axis = new Vector3(1, 0, 0);
    this.elbow = { L: new Quaternion().setFromUnitVectors(axis, new Vector3().fromArray(rig.bend.L)), R: new Quaternion().setFromUnitVectors(axis, new Vector3().fromArray(rig.bend.R)) };
    const put = (i: number, S?: 'L' | 'R') => {
      const j = new Joint(), l = new Link(), o = i * 3; j.setPosition(rig.offset[o], rig.offset[o + 1], rig.offset[o + 2]);
      if (S) { const q = this.elbow[S]; j.setQuaternion(q.x, q.y, q.z, q.w); j.setDoF(EX); j.setMinLimits(TUNE.least - this.bent(S)); j.setMaxLimits(2.6 - this.bent(S)); l.setQuaternion(-q.x, -q.y, -q.z, q.w); j.setRestPoseValues(TUNE.elbow - this.bent(S)); } else j.setDoF(EX, EY, EZ);
      (j as unknown as { restPoseSet: boolean }).restPoseSet = TUNE.shoulder || (i !== B.upperarmL && i !== B.upperarmR); links.get(rig.parent[i])!.addChild(j); j.addChild(l); links.set(i, l); this.joints.set(i, j);
    };
    for (const i of BACK) put(i); const goals = {} as Record<'L' | 'R', Goal>;
    for (const S of SIDES) {
      put(B[`clav${S}`]); put(B[`upperarm${S}`]); put(B[`forearm${S}`], S); const h = new Joint(), l = new Link(), o = B[`hand${S}`] * 3; h.setPosition(rig.offset[o], rig.offset[o + 1], rig.offset[o + 2]); links.get(B[`forearm${S}`])!.addChild(h); h.addChild(l);
      const g = new Goal(); g.setGoalDoF(X, Y, Z); g.makeClosure(l); goals[S] = g;
    }
    this.goals = goals; const s = (this.solver = new Solver([this.root])); s.maxIterations = TUNE.iterations; s.dampingFactor = TUNE.damping; s.restPoseFactor = TUNE.rest; s.translationConvergeThreshold = 1e-3; s.divergeThreshold = 0.05; s.stallThreshold = 1e-3;
  }
  solve(pose: Pose, held: Held) {
    const { root, joints, goals, solver, rig, a, b, out } = this; root.setPosition(rig.rest[0] + pose.root[0], rig.rest[1] + pose.root[1], rig.rest[2] + pose.root[2]); root.setQuaternion(pose.local[0], pose.local[1], pose.local[2], pose.local[3]);
    for (const [i, j] of joints) {
      if (i === B.forearmL || i === B.forearmR) { if (this.fresh) j.setDoFValues(TUNE.elbow - this.bent(i === B.forearmL ? 'L' : 'R')); continue; } const o = i * 4, free = j as unknown as { dofRestPose: Float32Array; minDoFLimit: Float32Array; maxDoFLimit: Float32Array };
      const e = this.e.setFromQuaternion(a.fromArray(pose.local, o), 'ZYX'); j.setRestPoseValues(e.x, e.y, e.z); const by = i <= B.chest ? GIVES : i === B.clavL || i === B.clavR ? [BLADE, BLADE, BLADE] : null;
      if (by) for (let k = 0; k < 3; k++) { free.minDoFLimit[3 + k] = free.dofRestPose[3 + k] - by[k]; free.maxDoFLimit[3 + k] = free.dofRestPose[3 + k] + by[k]; }
      if (this.fresh) j.setDoFValues(e.x, e.y, e.z); else if (by) for (let k = 3; k < 6; k++) j.setDoFValue(k, Number(j.getDoFValue(k)));
    }
    for (const S of SIDES) goals[S].setPosition(held[S][0], held[S][1], held[S][2]); this.fresh = false; solver.solve();
    for (const [i, j] of joints) {
      const S = i === B.forearmL ? 'L' : i === B.forearmR ? 'R' : null, o = i * 4;
      if (S) { b.setFromAxisAngle(new Vector3(1, 0, 0), Number(j.getDoFValue(EX))); a.copy(this.elbow[S]).multiply(b).multiply(b.copy(this.elbow[S]).invert()); a.toArray(pose.local, o); } else { a.setFromEuler(this.e.set(Number(j.getDoFValue(EX)), Number(j.getDoFValue(EY)), Number(j.getDoFValue(EZ)), 'ZYX')); a.toArray(out); pose.local.set(out, o); }
    }
  }
}

export function limbs(way: Way, rig: Rig) { const r = way === 'chain' ? new Chain(rig) : way === 'ccd' ? new Ccd(rig) : new Lean(rig); return (_: Rig, pose: Pose, held: Held, dt: number) => r.step(pose, held, dt); }
