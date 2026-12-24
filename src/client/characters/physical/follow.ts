// The other way of doing it, for comparison: every limb is pulled to where the animation has it. This is the method of active-ragdoll-rs by
// Brandon Hubbard (MIT or Apache 2.0, see CREDITS.md), a port of ashleve/ActiveRagdoll, written again for the engine we ship, because the original needs a second physics engine in
// WebAssembly. A proportional and differential pull on the middle of each limb, a spring on its turn, strength that is lost while a limb is touched and
// comes back slowly. It has no feet of its own, no steps and no hands that look for anything; whoever loses his balance is caught by the pull.
import type RAPIER from '@dimforge/rapier3d-compat';
import { clamp, qinvmul, qmulinv, rotate } from '../players/maths.ts';
import { BONES, HANGS, J, MASS, newPose, P, PARENT, PARTS, PLACE, TURN, type Bones, type Place, type Pose } from './parts.ts';

const f = (n: number) => new Float32Array(n), t3 = f(3), q0 = f(4), T = { x: 0, y: 0, z: 0 }, Q = { x: 0, y: 0, z: 0, w: 1 };
/** Pull towards the place, its damping, the most it gives, the spring of the turn and its damping, strength lost and won back per second. */
const PULL = 8, DAMP = 0.01, MOST = 10, SPRING = 2000, TURNS = 0.6, LOSE = 1, WIN = 0.05, LEAST = 0.1;

export class Follow {
  readonly out: Pose = newPose(); on = false; limp = 0; time = 0;
  readonly strength = f(PARTS).fill(1); private readonly parts: RAPIER.RigidBody[] = []; private readonly lens = f(PARTS * 3); private readonly was = f(PARTS * 3); private readonly err = f(PARTS * 3); private bones: Bones; private touched = f(PARTS);
  constructor(api: typeof RAPIER, world: RAPIER.World, bones: Bones, size = 1) {
    this.bones = bones; const r = bones.rest, C = api.ColliderDesc, end = [0, 0, 0, J.foreL, J.handL, J.foreR, J.handR, J.calfL, J.footL, J.toeL, J.calfR, J.footR, J.toeR], wide = [0.12, 0.13, 0.105, 0.047, 0.041, 0.047, 0.041, 0.074, 0.054, 0.04, 0.074, 0.054, 0.04];
    for (let i = 0; i < PARTS; i++) {
      const b = world.createRigidBody(api.RigidBodyDesc.dynamic().setAngularDamping(0.5).setCanSleep(false).setEnabled(false)), a = HANGS[i] * 3, m = this.lens.subarray(i * 3, i * 3 + 3); let d: RAPIER.ColliderDesc;
      if (i < 3) { m[1] = (i === P.chest ? 0.2 : i === P.head ? 0.16 : 0) * size; d = C.ball(wide[i] * size).setTranslation(0, m[1], 0); }
      else { const e = end[i] * 3; for (let k = 0; k < 3; k++) m[k] = (r[e + k] - r[a + k]) * 0.5 * size; const l = Math.hypot(m[0], m[1], m[2]), x = m[0] / l, y = m[1] / l, z = m[2] / l, w = Math.sqrt(Math.max(0, (1 + y) / 2)) || 1e-3; d = C.capsule(Math.max(0.01, l - wide[i] * 0.6), wide[i] * size).setTranslation(m[0], m[1], m[2]).setRotation(y < -0.999 ? { x: 1, y: 0, z: 0, w: 0 } : { x: z / (2 * w), y: 0, z: -x / (2 * w), w }); }
      world.createCollider(d.setMass(MASS[i]).setFriction(0.7).setCollisionGroups(0x00040002), b); this.parts.push(b);
      if (i) { const p = HANGS[PARENT[i]] * 3, j = world.createImpulseJoint(api.JointData.spherical({ x: (r[a] - r[p]) * size, y: (r[a + 1] - r[p + 1]) * size, z: (r[a + 2] - r[p + 2]) * size }, { x: 0, y: 0, z: 0 }), this.parts[PARENT[i]], b, true); j.setContactsEnabled(false); }
    }
  }
  begin(pose: Pose) { if (this.on) return; this.on = true; this.time = 0; this.strength.fill(1); this.err.fill(0); this.was.fill(0); for (let i = 0; i < PARTS; i++) { const b = this.parts[i], j = HANGS[i] * 3, t = TURN[i] * 4; b.setEnabled(true); T.x = pose.p[j]; T.y = pose.p[j + 1]; T.z = pose.p[j + 2]; b.setTranslation(T, true); Q.x = pose.q[t]; Q.y = pose.q[t + 1]; Q.z = pose.q[t + 2]; Q.w = pose.q[t + 3]; b.setRotation(Q, true); T.x = T.y = T.z = 0; b.setLinvel(T, true); b.setAngvel(T, true); } }
  hit(pose: Pose, part: Place, vx: number, vy: number, vz: number, all = 51) { this.begin(pose); const i = PLACE[part]; T.x = vx * all; T.y = vy * all; T.z = vz * all; this.parts[i].applyImpulse(T, true); this.touched[i] = 0.35; for (let n = 0; n < PARTS; n++) if (PARENT[n] === i || PARENT[i] === n) this.touched[n] = 0.2; }
  before(h: number, pose: Pose) {
    if (!this.on) return; this.time += h; this.limp = Math.max(0, this.limp - h);
    for (let i = 0; i < PARTS; i++) {
      this.touched[i] = Math.max(0, this.touched[i] - h); this.strength[i] = clamp(this.strength[i] + (this.touched[i] ? -LOSE : WIN) * h); if (this.limp) continue; const c = LEAST + (1 - LEAST) * this.strength[i], b = this.parts[i], m = i * 3, t = TURN[i] * 4, j = HANGS[i] * 3;
      rotate(t3, 0, pose.q, t, this.lens[m], this.lens[m + 1], this.lens[m + 2]); const x = pose.p[j] + t3[0], y = pose.p[j + 1] + t3[1], z = pose.p[j + 2] + t3[2]; b.rotation(Q); q0[0] = Q.x; q0[1] = Q.y; q0[2] = Q.z; q0[3] = Q.w; b.translation(T); rotate(t3, 0, q0, 0, this.lens[m], this.lens[m + 1], this.lens[m + 2]);
      const e = [x - T.x - t3[0], y - T.y - t3[1], z - T.z - t3[2]]; let fx = 0, fy = 0, fz = 0; { fx = PULL * (e[0] + DAMP * (e[0] - this.err[m]) / h) * 60 * h; fy = PULL * (e[1] + DAMP * (e[1] - this.err[m + 1]) / h) * 60 * h; fz = PULL * (e[2] + DAMP * (e[2] - this.err[m + 2]) / h) * 60 * h; } this.err[m] = e[0]; this.err[m + 1] = e[1]; this.err[m + 2] = e[2]; const l = Math.hypot(fx, fy, fz), most = MOST * c, k = l > most ? most / l : 1;
      b.linvel(T); T.x = T.x * 0.82 + fx * k * 0.5 * c; T.y = T.y * 0.82 + fy * k * 0.5 * c + 9.81 * h * c; T.z = T.z * 0.82 + fz * k * 0.5 * c; b.setLinvel(T, true);
      qmulinv(q0, 0, pose.q, t, q0, 0); const s = q0[3] < 0 ? -2 : 2; b.angvel(T); const g = SPRING * c * h / 60, d = 1 - TURNS * c * 0.5; T.x = T.x * d + q0[0] * s * g * 0.35; T.y = T.y * d + q0[1] * s * g * 0.35; T.z = T.z * d + q0[2] * s * g * 0.35; b.setAngvel(T, true);
    }
  }
  show(pose: Pose) {
    if (!this.on) return; const { out, bones } = this, r = bones.rest; let still = 0;
    const own = f(BONES); own.fill(-1); for (let i = 0; i < PARTS; i++) own[TURN[i]] = i; this.parts[0].translation(T); out.p[0] = T.x; out.p[1] = T.y; out.p[2] = T.z;
    for (let b = 0; b < BONES; b++) { const a = bones.parent[b], i = own[b]; if (i >= 0) { this.parts[i].rotation(Q); out.q[b * 4] = Q.x; out.q[b * 4 + 1] = Q.y; out.q[b * 4 + 2] = Q.z; out.q[b * 4 + 3] = Q.w; } else { qinvmul(q0, 0, pose.q, a * 4, pose.q, b * 4); const x = out.q[a * 4], y = out.q[a * 4 + 1], z = out.q[a * 4 + 2], w = out.q[a * 4 + 3]; out.q[b * 4] = x * q0[3] + w * q0[0] + y * q0[2] - z * q0[1]; out.q[b * 4 + 1] = y * q0[3] + w * q0[1] + z * q0[0] - x * q0[2]; out.q[b * 4 + 2] = z * q0[3] + w * q0[2] + x * q0[1] - y * q0[0]; out.q[b * 4 + 3] = w * q0[3] - x * q0[0] - y * q0[1] - z * q0[2]; } if (b) { rotate(t3, 0, out.q, a * 4, r[b * 3] - r[a * 3], r[b * 3 + 1] - r[a * 3 + 1], r[b * 3 + 2] - r[a * 3 + 2]); for (let k = 0; k < 3; k++) out.p[b * 3 + k] = out.p[a * 3 + k] + t3[k]; } still = Math.max(still, Math.abs(out.p[b * 3] - pose.p[b * 3]) + Math.abs(out.p[b * 3 + 2] - pose.p[b * 3 + 2])); }
    void still;
  }
}
