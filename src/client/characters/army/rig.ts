import { board } from './board.ts';
import { Matrix4, Quaternion, Vector3 } from 'three/webgpu';
import type { Man } from './march.ts';
import { rigLegs } from '../motion/army.ts';
import { LEANS, OVER, SEAT, thighs } from './seated.ts';
import { BONES, type MotionData, type Clip } from './data.ts';

const up = new Vector3(0, 1, 0),
  x = new Vector3(1, 0, 0),
  z = new Vector3(0, 0, 1);
const from = new Quaternion(),
  to = new Quaternion(),
  local = new Quaternion(),
  other = new Quaternion(),
  arm = new Quaternion();
const root = new Vector3(),
  second = new Vector3(),
  temp = new Vector3();
const matrix = new Matrix4();
/** The seats at which the hands are free. */ const LAYS = new Set([1, 2, 5, 6, 8, 10]);
/** A shaft along the ground, and a pavise upright on its foot. */ const FLAT = new Quaternion().setFromUnitVectors(new Vector3(-0.38009, 0.4492, -0.80855).normalize(), z), STANDS = new Quaternion(-0.069, 0.7213, -0.5156, -0.4573).normalize();
export const vectors = () => Array.from({ length: BONES }, () => new Vector3());
export const quaternions = () => Array.from({ length: BONES }, () => new Quaternion());

export class Sample {
  a = 0;
  b = 0;
  t = 0;
  set(clip: Clip, phase: number) {
    const f = clip.loop ? (phase - Math.floor(phase)) * clip.count : Math.min(1, Math.max(0, phase)) * (clip.count - 1);
    const i = f | 0;
    this.a = (clip.start + i) * 128;
    this.b = (clip.start + (i + 1 < clip.count ? i + 1 : clip.loop ? 0 : i)) * 128;
    this.t = f - i;
  }
  joint(q: Quaternion, raw: Int16Array, b: number) {
    if (b >= 32 || b === 28 || b === 29) return q.identity();
    const k = (b > 29 ? b - 2 : b) * 4;
    from.fromArray(raw, this.a + k).normalize();
    to.fromArray(raw, this.b + k).normalize();
    return q.slerpQuaternions(from, to, this.t);
  }
  hips(p: Vector3, raw: Float32Array) {
    return p.fromArray(raw, this.a / 2 + 60).lerp(temp.fromArray(raw, this.b / 2 + 60), this.t);
  }
}

/** CPU mirror of the local clip sampler. Used at physics handoff and for the WebGL bone texture. */
export class Rig {
  readonly p = vectors();
  readonly q = quaternions();
  readonly rest = vectors();
  readonly parents: number[];
  private a = new Sample();
  private b = new Sample();
  private u = new Sample();
  private v = new Sample();
  private rot: Int16Array;
  private pos: Float32Array;
  constructor(data: MotionData) {
    const rig = data.skeletons[0];
    this.parents = rig.parents;
    for (let i = 0; i < BONES; i++) this.rest[i].fromArray(rig.rest, i * 3);
    this.rot = new Int16Array(data.frames.buffer, data.frames.byteOffset, data.frames.length * 2);
    this.pos = new Float32Array(data.frames.buffer, data.frames.byteOffset, data.frames.length);
  }
  sample(m: Man, time: number) {
    const { a, b, u, v, q, p, rest, rot, pos } = this,
      t = m.blend * m.blend * (3 - 2 * m.blend),
      h = m.outfit.look.height,
      tread = m.alive && m.tread?.on ? m.tread : undefined;
    const ready = m.recovery ?? (m.anim === 4 ? m.wall : m.ready);
    a.set(m.body, m.cycle);
    b.set(m.old, m.oldCycle);
    const first = m.cover && m.coverFromReady ? ready : m.arms, secondArm = m.cover ?? ready, r = m.nearby;
    u.set(first, m.offset + time / first.seconds);
    v.set(secondArm, m.recovery ? m.recoveryPhase : m.offset + time / secondArm.seconds);
    const overlay = Math.max(m.coverWeight, (m.body.layer === 'body' ? t : 0) + (m.old.layer === 'body' ? 1 - t : 0));
    a.hips(root, pos)
      .lerp(b.hips(second, pos), 1 - t)
      .add(rest[0]);
    if (!m.alive && m.dying && m.dying.age > 0) {
      root.x = rest[0].x + (root.x - rest[0].x) * (1 - t);
      root.z = rest[0].z + (root.z - rest[0].z) * (1 - t);
    }
    const seat = m.alive ? m.staging : 0,
      seated = seat === 1 || seat === 2 || seat === 6;
    const high = m.sits?.seat ?? SEAT, bend = seated ? thighs(high, m.sits?.foot ?? 0) : 0;
    if (seated) root.copy(rest[0]).y += high + OVER - rest[20].y;
    if (seat === 10) root.copy(rest[0]).y -= 0.782;
    if ((r || m.gives) && !seated && m.alive) root.y -= Math.max(r?.drop ?? 0, m.gives);
    for (let i = 0; i < BONES; i++) {
      const parent = this.parents[i];
      a.joint(local, rot, i);
      if (t < 1) local.slerp(b.joint(other, rot, i), 1 - t);
      if (overlay && ((i >= 6 && i <= 19) || i === 30 || i === 31)) {
        u.joint(arm, rot, i).slerp(v.joint(other, rot, i), m.cover ? m.coverWeight / overlay : m.armMix);
        local.slerp(arm, overlay);
      }
      if (i === 4 || i === 5) local.multiply(other.setFromAxisAngle(up, (m.gaze + (r?.away ?? 0)) * 0.4)).multiply(other.setFromAxisAngle(x, (m.pitch - (r?.nod ?? 0)) * 0.4));
      if (i >= 1 && i <= 3)
        local
          .premultiply(other.setFromAxisAngle(z, (-(tread ? tread.right : m.turn) - m.side * m.flinch) / 3))
          .premultiply(other.setFromAxisAngle(x, (m.outfit.look.posture * 0.065 - (tread ? tread.forward : 0) + m.push * m.flinch) / 3));
      if (r && i >= 1 && i <= 3) local.premultiply(other.setFromAxisAngle(up, r.turn / 3))
        .premultiply(other.setFromAxisAngle(x, -r.tip / 3)).premultiply(other.setFromAxisAngle(z, r.roll / 3));
      if (tread && i >= 1 && i <= 3) local.premultiply(other.setFromAxisAngle(up, tread.twist / 3));
      if (i === 5) local.premultiply(other.setFromAxisAngle(x, m.recoil.head));
      if (i === 3) local.premultiply(other.setFromAxisAngle(up, m.squeeze + m.recoil.shoulder));
      if (seated) {
        if (i === 0) local.setFromAxisAngle(x, LEANS);
        if (i === 20 || i === 24) local.setFromAxisAngle(x, bend - LEANS);
        if (i === 21 || i === 25) local.setFromAxisAngle(x, -bend);
        if (i === 22 || i === 26) local.identity();
      }
      if (i === 0 && seat === 10) local.setFromAxisAngle(z, m.offset > 0.5 ? 1.57 : -1.57);
      if (parent < 0) {
        q[0].setFromAxisAngle(up, tread ? tread.hips : m.yaw);
        p[0].copy(root).multiplyScalar(h).applyQuaternion(q[0]).add(temp.fromArray(m.position));
        p[0].x += m.seatX + m.staggerX;
        p[0].y += m.seatY;
        p[0].z += m.seatZ + m.staggerZ;
        q[0].multiply(local);
      } else {
        p[i].subVectors(rest[i], rest[parent]).multiplyScalar(h).applyQuaternion(q[parent]).add(p[parent]);
        q[i].multiplyQuaternions(q[parent], local);
      }
    }
    if (!m.alive && m.bed && !m.dying?.splash) {
      restKnee(p, q, 21, m.position[1] + 0.055 * h);
      restKnee(p, q, 25, m.position[1] + 0.055 * h);
      const w = settle(m), bed = m.bed;
      const turn = other.setFromUnitVectors(up, temp.set(-bed.dx * w, 1, -bed.dz * w).normalize());
      const origin = second.fromArray(m.position);
      for (let i = 0; i < BONES; i++) {
        p[i].sub(origin);
        if (i < 28) p[i].y = Math.max(0.035 * h, p[i].y);
        p[i].applyQuaternion(turn).add(origin);
        p[i].y += w * bed.lift;
        q[i].premultiply(turn);
      }
      if (m.dropped) for (let i = 0; i < 2; i++) {
        const k = m.dropped[i];
        if (!Number.isFinite(k.x)) continue;
        const t = Math.min(1, m.dying ? m.dying.age / (i ? 0.72 : 0.93) : m.elapsed * 1.8);
        p[30 + i].lerp(temp.set(k.x, k.y + k.lift + k.height, k.z), m.dying ? t : t * t);
        q[30 + i].slerp(k.rotation, t);
      }
    }
    // As in the shader: what he carried lies beside his seat. A pavise, as high as he is when he sits, stands on its foot: behind a seat, and before him when he stands.
    const face = other.setFromAxisAngle(up, m.yaw), put = (i: number, r: Quaternion, w: number, k: number, X: number, Y: number, Z: number) => {
      q[i].slerp(arm.copy(face).multiply(r), w); temp.set(X, Y, Z).multiplyScalar(k).applyQuaternion(face);
      temp.x += m.position[0] + m.seatX; temp.y += m.position[1] + m.seatY; temp.z += m.position[2] + m.seatZ; p[i].lerp(temp, w);
    }, pavise = m.outfit.look.shield === 'pavise';
    if (!m.boarding && LAYS.has(seat)) {
      put(30, FLAT, 1, 1, 0.35, 0.09, 0.08);
      if (pavise) put(31, STANDS, 1, h, 0, 0.905, 0.47); else put(31, local.identity(), 1, 1, -0.36, 0.38, 0.1);
    } else if (!m.boarding && pavise && m.planted > 0) put(31, STANDS, m.planted, h, -0.145, 0.905, -0.615);
    if (m.boarding) board(this, m);
    else if (tread) rigLegs(p, q, rest, tread, m.position[0] + m.seatX + m.staggerX, m.position[1] + m.seatY, m.position[2] + m.seatZ + m.staggerZ, h);
  }
}

export function bone(out: Float32Array, o: number, q: Quaternion, p: Vector3, r: Vector3, h: number) {
  const e = matrix.makeRotationFromQuaternion(q).elements;
  for (let i = 0; i < 3; i++, o += 4) {
    out[o] = e[i] * h;
    out[o + 1] = e[i + 4] * h;
    out[o + 2] = e[i + 8] * h;
    out[o + 3] = p.getComponent(i) - out[o] * r.x - out[o + 1] * r.y - out[o + 2] * r.z;
  }
}

const line = new Vector3(), centre = new Vector3(), side = new Vector3(), knee = new Vector3();
// Mirror restKnee in the compute shader for WebGL and CPU contacts.
function restKnee(p: Vector3[], q: Quaternion[], i: number, floor: number) {
  const h = p[i - 1], k = p[i], a = p[i + 1];
  if (k.y >= floor) return;
  line.subVectors(a, h).normalize();
  centre.copy(h).addScaledVector(line, temp.subVectors(k, h).dot(line));
  const s = side.crossVectors(line, up).length();
  if (s < 0.001) return;
  const r = k.distanceTo(centre), y = Math.max(-r, Math.min(r, (floor - centre.y) / s));
  const d = (temp.subVectors(k, centre).dot(side) >= 0 ? 1 : -1) * Math.sqrt(Math.max(0, r * r - y * y));
  knee.copy(centre).addScaledVector(side, d / s).addScaledVector(temp.crossVectors(side, line), y / s);
  q[i - 1].premultiply(other.setFromUnitVectors(temp.subVectors(k, h).normalize(), second.subVectors(knee, h).normalize()));
  q[i].premultiply(other.setFromUnitVectors(temp.subVectors(a, k).normalize(), second.subVectors(a, knee).normalize()));
  k.copy(knee);
}

export function settle(m: Man) {
  const t = Math.max(0, Math.min(1, (m.cycle - 0.23) * 2));
  return t * t * (3 - 2 * t);
}

// End points of a death clip, shared by all the men who play it. The
// ballistic root already travelled, so only an unprepared clip keeps X/Z.
const ends = new WeakMap<Clip, Vector3[]>();
const last = new Sample(), points = vectors(), rotations = quaternions();
const endpoint = new Vector3(), yaw = new Quaternion();
export function supportEnds(data: MotionData, m: Man, world: import('../../core/context.ts').WorldQuery) {
  const bed = m.bed!, clip = m.body;
  let at = ends.get(clip);
  if (!at) {
    const rig = data.skeletons[0], f = data.frames;
    const raw = new Int16Array(f.buffer, f.byteOffset, f.length * 2);
    last.set(clip, 1);
    last.hips(points[0], new Float32Array(f.buffer, f.byteOffset, f.length));
    last.joint(rotations[0], raw, 0);
    for (let i = 1; i < 28; i++) {
      const p = rig.parents[i];
      last.joint(rotations[i], raw, i).premultiply(rotations[p]);
      points[i].fromArray(rig.rest, i * 3).sub(endpoint.fromArray(rig.rest, p * 3)).applyQuaternion(rotations[p]).add(points[p]);
    }
    ends.set(clip, at = [0, 5, 23, 27].map(i => points[i].clone()));
  }
  yaw.setFromAxisAngle(up, m.yaw).premultiply(bed.turn);
  for (const p of at) {
    endpoint.copy(p);
    if (m.dying) endpoint.sub(at[0]);
    endpoint.y = 0;
    endpoint.multiplyScalar(m.outfit.look.height).applyQuaternion(yaw);
    bed.support(world, endpoint.x, endpoint.z);
  }
}
