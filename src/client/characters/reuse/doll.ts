// Trial, never loaded by the game: the ragdoll as Rapier's documentation makes one. Thirteen bodies, a ball or a hinge at every joint, its limits, a motor that
// holds the last pose and gets tired, limbs that touch each other, the ground and things. No line in it knows what a fall is. Set beside `physical/body.ts` by
// tools/reuse/animation/dolls.ts. Weights, limits and strengths are those of `physical/parts.ts`, so that only the way of doing it differs.
import type RAPIER from '@dimforge/rapier3d-compat';
import { qinvmul, qmulinv, rotate } from '../players/maths.ts';
import type { Thing } from '../physical/ground.ts';
import { BONES, HANGS, J, LIMIT, LIMP, MASS, MUSCLE, newPose, P, PARENT, PARTS, PLACE, TURN, type Bones, type Place, type Pose } from '../physical/parts.ts';

interface Raw { jointSetLimits(h: number, axis: number, lo: number, hi: number): void; jointConfigureMotorModel(h: number, axis: number, model: number): void; jointConfigureMotorPosition(h: number, axis: number, to: number, stiff: number, damp: number): void; jointSetMotorMaxForce(h: number, axis: number, most: number): void }
const raw = (j: RAPIER.ImpulseJoint) => (j as unknown as { rawSet: Raw }).rawSet, f = (n: number) => new Float32Array(n), v3 = (x = 0, y = 0, z = 0) => ({ x, y, z });
const ELBOW = [-0.75, 1.8], KNEE = [-2.45, 0.03], WIDE = [0, 0, 0, 0.047, 0.041, 0.047, 0.041, 0.074, 0.054, 0, 0.074, 0.054, 0], END = [0, 0, 0, J.foreL, J.handL, J.foreR, J.handR, J.calfL, J.footL, 0, J.calfR, J.footR, 0];
export const DOLL = { /** Seconds in which the strength goes. */ tires: 0.35, /** What is left of it: in somebody who is alive, as a share. */ left: 0.12, /** How hard the hips are drawn to where the game has them, 1/s². 0: not at all. */ pull: 0, /** Extra rounds of the solver for his joints. */ rounds: 4 };

export class Doll {
  readonly out: Pose = newPose(); on = false; limp = 0; time = 0; dead = false; readonly parts: RAPIER.RigidBody[] = []; readonly joints: (RAPIER.ImpulseJoint | null)[] = [null];
  private readonly bones: Bones; private readonly was = f(BONES * 3); private readonly turned = f(BONES * 4); /** What his limbs had before the blow: the picture of the blow already holds the way the game moves him. */ private readonly v = f(PARTS * 3); private readonly w = f(PARTS * 3); private seen = false; private readonly hold = f(PARTS * 4); private readonly own = f(BONES).fill(-1); private readonly boxes: RAPIER.RigidBody[] = []; private readonly api: typeof RAPIER; private readonly world: RAPIER.World;
  constructor(api: typeof RAPIER, world: RAPIER.World, bones: Bones) {
    this.bones = bones; this.api = api; this.world = world; const r = bones.rest, C = api.ColliderDesc, across = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }, up = r[J.neck * 3 + 1] - r[J.spine2 * 3 + 1];
    for (let i = 0; i < PARTS; i++) {
      this.own[TURN[i]] = i; const b = world.createRigidBody(api.RigidBodyDesc.dynamic().setLinearDamping(0.05).setAngularDamping(0.5).setAdditionalSolverIterations(DOLL.rounds).setCcdEnabled(true).setEnabled(false)), a = HANGS[i] * 3; let c: RAPIER.ColliderDesc;
      if (i === P.pelvis) c = C.capsule(0.065, 0.118).setRotation(across); else if (i === P.chest) c = C.capsule(0.09, 0.13).setTranslation(0, up * 0.5, 0); else if (i === P.head) c = C.ball(0.108).setTranslation(0, 0.165, -0.035);
      else if (i === P.footL || i === P.footR) c = C.cuboid(0.043, 0.03, 0.125).setTranslation(0, -r[a + 1] + 0.032, -0.055);
      else { const e = END[i] * 3, d = [r[e] - r[a], r[e + 1] - r[a + 1], r[e + 2] - r[a + 2]], more = i === P.foreL || i === P.foreR ? 0.12 : 0, l = Math.hypot(...d), x = d[0] / l, y = d[1] / l, z = d[2] / l, w = Math.sqrt(Math.max(0, (1 + y) / 2)), L = l + more; c = C.capsule(Math.max(0.01, L / 2 - WIDE[i] * 0.6), WIDE[i]).setTranslation(x * L / 2, y * L / 2, z * L / 2).setRotation(w < 1e-3 ? { x: 1, y: 0, z: 0, w: 0 } : { x: z / (2 * w), y: 0, z: -x / (2 * w), w }); }
      world.createCollider(c.setMass(MASS[i]).setFriction(0.75).setRestitution(0.02).setCollisionGroups(0x00040006), b); this.parts.push(b);
      if (i) this.joints.push(this.tie(i));
    }
  }
  private tie(i: number) {
    const { api, world } = this, r = this.bones.rest, a = HANGS[PARENT[i]] * 3, b = HANGS[i] * 3, at = v3(r[b] - r[a], r[b + 1] - r[a + 1], r[b + 2] - r[a + 2]), elbow = i === P.foreL || i === P.foreR, knee = i === P.calfL || i === P.calfR;
    const j = world.createImpulseJoint(elbow || knee ? api.JointData.revolute(at, v3(), knee ? v3(1) : this.bend(i)) : api.JointData.spherical(at, v3()), this.parts[PARENT[i]], this.parts[i], true), R = raw(j); j.setContactsEnabled(false);
    for (let k = 0; k < (elbow || knee ? 1 : 3); k++) { const L = elbow ? ELBOW : knee ? KNEE : [LIMIT[i][k * 2], LIMIT[i][k * 2 + 1]]; R.jointSetLimits(j.handle, 3 + k, L[0], L[1]); R.jointConfigureMotorModel(j.handle, 3 + k, 1); }
    return j;
  }
  /** The axis an elbow turns about: across the plane of upper arm and forearm at rest. */
  bend(i: number) { const r = this.bones.rest, U = HANGS[PARENT[i]] * 3, E = HANGS[i] * 3, H = END[i] * 3, a = [r[E] - r[U], r[E + 1] - r[U + 1], r[E + 2] - r[U + 2]], b = [r[H] - r[E], r[H + 1] - r[E + 1], r[H + 2] - r[E + 2]], x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2], z = a[0] * b[1] - a[1] * b[0], l = Math.hypot(x, y, z) || 1; return v3(x / l, y / l, z / l); }
  /** Every picture before he falls: a body begins with the speed that its limbs had. */
  sees(pose: Pose, dt = 1 / 60) {
    if (this.on) return; const c = (x: number) => Math.max(-8, Math.min(8, x)), q = f(4), p = pose.p;
    if (this.seen) for (let i = 0; i < PARTS; i++) { const j = HANGS[i] * 3, t = TURN[i] * 4; for (let k = 0; k < 3; k++) this.v[i * 3 + k] = c((p[j + k] - this.was[j + k]) / dt); qmulinv(q, 0, pose.q, t, this.turned, t); const s = (q[3] < 0 ? -2 : 2) / dt; for (let k = 0; k < 3; k++) this.w[i * 3 + k] = c(q[k] * s); }
    this.was.set(p.subarray(0, this.was.length)); this.turned.set(pose.q.subarray(0, this.turned.length)); this.seen = true;
  }
  /** He falls: `v` is the speed the game gives him, `part` the place he is met at. */
  hit(pose: Pose, part: Place, vx: number, vy: number, vz: number) {
    if (!this.on) { this.on = true; this.time = 0;
      for (let i = 0; i < PARTS; i++) { const b = this.parts[i], j = HANGS[i] * 3, t = TURN[i] * 4, o = i * 3, p = pose.p; b.setEnabled(true); b.setTranslation(v3(p[j], p[j + 1], p[j + 2]), true); b.setRotation({ x: pose.q[t], y: pose.q[t + 1], z: pose.q[t + 2], w: pose.q[t + 3] }, true); b.setLinvel(v3(this.v[o], this.v[o + 1], this.v[o + 2]), true); b.setAngvel(v3(this.w[o], this.w[o + 1], this.w[o + 2]), true);
        if (i) qinvmul(this.hold, i * 4, pose.q, TURN[PARENT[i]] * 4, pose.q, t); } }
    // Two thirds go to all of him, a third to the place he is met at: together the speed the game gives his weight.
    for (const b of this.parts) { const v = b.linvel(); b.setLinvel(v3(v.x + vx * 2 / 3, v.y + vy * 2 / 3, v.z + vz * 2 / 3), true); }
    const m = 80 / 3; this.parts[PLACE[part]].applyImpulseAtPoint(v3(vx * m, vy * m, vz * m), this.parts[PLACE[part]].worldCom(), true);
  }
  /** What is near: things that stand are fixed, cars push. */
  near(things: readonly Thing[]) {
    things.forEach((t, i) => { const at = v3(t.x, t.y, t.z), q = { x: 0, y: Math.sin(t.yaw / 2), z: 0, w: Math.cos(t.yaw / 2) }; if (!this.boxes[i]) { const b = this.world.createRigidBody(this.api.RigidBodyDesc.kinematicPositionBased().setTranslation(at.x, at.y, at.z).setRotation(q)); this.world.createCollider(this.api.ColliderDesc.cuboid(t.hx, t.hy, t.hz).setFriction(0.5).setCollisionGroups(0x00020004), b); this.boxes[i] = b; } this.boxes[i].setNextKinematicTranslation(at); this.boxes[i].setNextKinematicRotation(q); });
  }
  before(h: number, x: number, z: number) {
    if (!this.on) return; this.time += h; const left = this.dead ? LIMP : DOLL.left, s = Math.max(left, 1 - this.time / DOLL.tires);
    for (let i = 1; i < PARTS; i++) { const j = this.joints[i]!, R = raw(j), o = i * 4, w = this.hold[o + 3] < 0 ? -1 : 1, m = MUSCLE[i], hinge = i === P.foreL || i === P.foreR || i === P.calfL || i === P.calfR;
      const go = (k: number, to: number) => { R.jointConfigureMotorPosition(j.handle, 3 + k, to, m[0] * s, m[1] * (0.12 + 0.88 * Math.sqrt(s))); R.jointSetMotorMaxForce(j.handle, 3 + k, m[2] * Math.max(s, 0.05)); }, angle = (v: number) => 2 * Math.asin(Math.max(-1, Math.min(1, v * w)));
      if (hinge) { const e = i < P.thighL ? this.bend(i) : v3(1); go(0, angle(this.hold[o] * e.x + this.hold[o + 1] * e.y + this.hold[o + 2] * e.z)); } else for (let k = 0; k < 3; k++) go(k, angle(this.hold[o + k])); }
    if (DOLL.pull) { const b = this.parts[0], t = b.translation(), v = b.linvel(), k = 80 * DOLL.pull, d = 80 * 2 * Math.sqrt(DOLL.pull); for (const c of [b, this.parts[P.chest]]) c.applyImpulse(v3((k * (x - t.x) - d * v.x) * h * 0.5, 0, (k * (z - t.z) - d * v.z) * h * 0.5), true); }
  }
  show(pose: Pose) {
    if (!this.on) return; const { out, own } = this, r = this.bones.rest, a4 = f(4), t3 = f(3), t = this.parts[0].translation(); out.p[0] = t.x; out.p[1] = t.y; out.p[2] = t.z;
    for (let b = 0; b < BONES; b++) { const a = this.bones.parent[b], o = b * 4, q = out.q; if (own[b] >= 0) { const w = this.parts[own[b]].rotation(); q[o] = w.x; q[o + 1] = w.y; q[o + 2] = w.z; q[o + 3] = w.w; } else { qinvmul(a4, 0, pose.q, a * 4, pose.q, o); const x = q[a * 4], y = q[a * 4 + 1], z = q[a * 4 + 2], w = q[a * 4 + 3]; q[o] = x * a4[3] + w * a4[0] + y * a4[2] - z * a4[1]; q[o + 1] = y * a4[3] + w * a4[1] + z * a4[0] - x * a4[2]; q[o + 2] = z * a4[3] + w * a4[2] + x * a4[1] - y * a4[0]; q[o + 3] = w * a4[3] - x * a4[0] - y * a4[1] - z * a4[2]; }
      if (b) { rotate(t3, 0, q, a * 4, r[b * 3] - r[a * 3], r[b * 3 + 1] - r[a * 3 + 1], r[b * 3 + 2] - r[a * 3 + 2]); for (let k = 0; k < 3; k++) out.p[b * 3 + k] = out.p[a * 3 + k] + t3[k]; } }
  }
}
