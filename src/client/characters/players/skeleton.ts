import * as THREE from 'three/webgpu';
import { B, BONES, FRAME, STORED, type Clip, type Grip, type Motion } from './data.ts';
import { clamp, qaxis, qblend, qinvmul, qmul, qturn, rotate, type Flat } from './maths.ts';

/** three.js reads bone matrices from here. We write them ourselves, so there are no Bone objects to walk. */
export class DirectSkeleton extends THREE.Skeleton {
  constructor() { super(Array.from({ length: BONES }, () => new THREE.Bone())); for (let i = 0; i < BONES; i++) new THREE.Matrix4().toArray(this.boneMatrices!, i * 16); }
  private drawn?: Float32Array;

  override update() {
    // Three saves boneMatrices just before update(). Our rig has already
    // written this pose for hands and clothing. Use the last drawn pose for
    // motion vectors or a turning head gathers cheek colour over the eyes.
    const current = this.boneMatrices!, previous = this.previousBoneMatrices;
    if (previous) {
      if (this.drawn?.length === current.length) {
        previous.set(this.drawn);
        this.drawn.set(current);
      } else {
        this.drawn = current.slice();
      }
    }
    if (this.boneTexture) this.boneTexture.needsUpdate = true;
  }
}

export class Pose {
  /** Rotation of each bone relative to its parent, and of each bone in the body's own frame. */
  readonly local: Flat = new Float32Array(BONES * 4);
  readonly q: Flat = new Float32Array(BONES * 4);
  readonly p: Flat = new Float32Array(BONES * 3);
  readonly root: Flat = new Float32Array(3);
  constructor() { for (let i = 0; i < BONES; i++) this.local[i * 4 + 3] = this.q[i * 4 + 3] = 1; }
  copy(from: Pose) { this.local.set(from.local); this.root.set(from.root); }
}

const t0 = new Float32Array(4), t1 = new Float32Array(4), v0 = new Float32Array(3);

/** Everything about the skeleton that never changes, worked out once from the rest pose. */
export class Rig {
  readonly parent: number[]; readonly rest: Flat; readonly offset: Flat = new Float32Array(BONES * 3); readonly motion: Motion;
  readonly bone: Record<string, Flat> = {};
  readonly length: Record<string, number> = {};
  readonly fist: Record<'L' | 'R', Flat>; readonly forward: Record<'L' | 'R', Flat>; readonly grip: Record<'L' | 'R', Flat>;
  readonly bend: Record<'L' | 'R', Flat>;
  /** For each gait, the part of the cycle in which a foot carries weight: start and length for the left, then for the right. */
  readonly contact: Record<string, [number, number, number, number]> = {};

  readonly grips: Record<string, Grip>;

  constructor(motion: Motion, grips: Record<string, Grip>) {
    this.grips = grips;
    this.motion = motion; this.parent = motion.parent; this.rest = motion.rest;
    for (let i = 0; i < BONES; i++) for (let k = 0; k < 3; k++) this.offset[i * 3 + k] = this.rest[i * 3 + k] - (this.parent[i] < 0 ? 0 : this.rest[this.parent[i] * 3 + k]);
    const between = (a: number, b: number) => { const v = new Float32Array(3); for (let k = 0; k < 3; k++) v[k] = this.rest[b * 3 + k] - this.rest[a * 3 + k]; return v; };
    const make = (name: string, a: number, b: number) => { const v = between(a, b), l = Math.hypot(...v); this.length[name] = l; this.bone[name] = v.map((x) => x / l); };
    const norm = (v: Flat) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, cross = (a: Flat, b: Flat) => norm(Float32Array.of(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]));
    const fist = {} as Rig['fist'], forward = {} as Rig['forward'], grip = {} as Rig['grip'], bend = {} as Rig['bend'];
    for (const S of ['L', 'R'] as const) {
      make(`upper${S}`, B[`upperarm${S}`], B[`forearm${S}`]); make(`fore${S}`, B[`forearm${S}`], B[`hand${S}`]); make(`thigh${S}`, B[`thigh${S}`], B[`calf${S}`]); make(`calf${S}`, B[`calf${S}`], B[`foot${S}`]);
      const pinky = motion.tips[`pinky${S}`], i = B[`indexA${S}`] * 3, h = B[`hand${S}`] * 3, f = B[`fingA${S}`] * 3;
      fist[S] = norm(Float32Array.of(this.rest[i] - pinky[0], this.rest[i + 1] - pinky[1], this.rest[i + 2] - pinky[2]));
      forward[S] = norm(Float32Array.of(this.rest[f] - this.rest[h], this.rest[f + 1] - this.rest[h + 1], this.rest[f + 2] - this.rest[h + 2]));
      // Middle of the closed fist: two thirds of the way to the knuckles, on the palm side.
      const palm = cross(forward[S], fist[S]), side = S === 'R' ? -1 : 1, out = new Float32Array(3);
      for (let k = 0; k < 3; k++) out[k] = (this.rest[f + k] - this.rest[h + k]) * 0.78 + palm[k] * side * 0.026;
      grip[S] = out; bend[S] = cross(this.bone[`upper${S}`], this.bone[`fore${S}`]);
    }
    this.fist = fist; this.forward = forward; this.grip = grip; this.bend = bend;
    const pose = new Pose(), N = 64;
    for (const clip of Object.values(motion.clips)) {
      if (!clip.stride || clip.layer !== 'legs') continue;
      const out: number[] = [];
      for (const toe of [B.toeL, B.toeR]) {
        const y: number[] = [], z: number[] = []; for (let i = 0; i < N; i++) { this.sample(pose, clip, i / N, 1, 0); this.solve(pose, 0, B.toeR + 1); y.push(pose.p[toe * 3 + 1]); z.push(pose.p[toe * 3 + 2]); }
        // Carrying weight: low, and moving back under the body at the walking speed.
        const low = Math.min(...y), belt = clip.stride / N, on = y.map((h, i) => h < low + 0.03 && Math.abs((z[(i + 1) % N] - z[(i + N - 1) % N]) / 2 - belt) < Math.abs(belt) * 0.35); let best = 0, start = 0;
        for (let i = 0; i < N; i++) { let n = 0; while (n < N && on[(i + n) % N]) n++; if (n > best) { best = n; start = i; } }
        out.push(start / N, best / N);
      }
      this.contact[clip.name] = out as [number, number, number, number];
    }
  }

  /** Adds a clip to a pose with a weight. `mixed` is how much weight the pose already holds; 0 starts it. Returns the new total. */
  sample(pose: Pose, clip: Clip, phase: number, weight: number, mixed: number): number {
    if (weight <= 0) return mixed;
    const frames = this.motion.frames, at = clip.loop ? (phase - Math.floor(phase)) * clip.count : clamp(phase) * (clip.count - 1), i = Math.min(at | 0, clip.count - 1), t = at - i;
    const a = (clip.start + i) * FRAME, b = (clip.start + (i + 1 < clip.count ? i + 1 : clip.loop ? 0 : i)) * FRAME, k = weight / (mixed + weight), { local, root } = pose;
    for (let j = 0; j < STORED; j++) {
      const p = a + j * 4, q = b + j * 4;
      for (let c = 0; c < 4; c++) { t0[c] = frames[p + c] / 32767; t1[c] = frames[q + c] / 32767; }
      qblend(t0, 0, t0, 0, t1, 0, t);
      if (mixed > 0) qblend(local, j * 4, local, j * 4, t0, 0, k); else local.set(t0, j * 4);
    }
    for (let c = 0; c < 3; c++) { const v = (frames[a + 112 + c] * (1 - t) + frames[b + 112 + c] * t) / 8192; root[c] = mixed > 0 ? root[c] + (v - root[c]) * k : v; }
    return mixed + weight;
  }

  /** Joint positions and rotations from the local ones, for one bone or for all. */
  joint(pose: Pose, i: number) {
    const p = this.parent[i], { local, q, p: pos, root } = pose;
    if (p < 0) { q.set(local.subarray(0, 4), 0); for (let k = 0; k < 3; k++) pos[k] = this.rest[k] + root[k]; return; }
    qmul(q, i * 4, q, p * 4, local, i * 4);
    rotate(v0, 0, q, p * 4, this.offset[i * 3], this.offset[i * 3 + 1], this.offset[i * 3 + 2]);
    pos[i * 3] = pos[p * 3] + v0[0]; pos[i * 3 + 1] = pos[p * 3 + 1] + v0[1]; pos[i * 3 + 2] = pos[p * 3 + 2] + v0[2];
  }
  solve(pose: Pose, from = 0, to = BONES) { for (let i = from; i < to; i++) this.joint(pose, i); }
  /** Sets a bone's rotation in body space by changing its local one. Its parent must be up to date. */
  place(pose: Pose, i: number, Q: Flat, o: number) { if (this.parent[i] < 0) pose.local.set(Q.subarray(o, o + 4), 0); else qinvmul(pose.local, i * 4, pose.q, this.parent[i] * 4, Q, o); }

  /** Two bones reach for a point, the middle joint pushed towards the pole. Points in body space. */
  reach(pose: Pose, upper: number, lower: number, end: number, name: 'arm' | 'leg', S: 'L' | 'R', x: number, y: number, z: number, px: number, py: number, pz: number) {
    const { p } = pose, a = upper * 3, l1 = this.length[(name === 'arm' ? 'upper' : 'thigh') + S], l2 = this.length[(name === 'arm' ? 'fore' : 'calf') + S];
    let dx = x - p[a], dy = y - p[a + 1], dz = z - p[a + 2]; const d = Math.hypot(dx, dy, dz) || 1e-6, full = l1 + l2;
    // The last few centimetres of a straight limb are eased, so knees and elbows never snap.
    const soft = full * (name === 'leg' ? 0.984 : 0.965), room = full * 0.998 - soft, L = clamp(d > soft ? soft + room * (1 - Math.exp(-(d - soft) / room)) : d, Math.abs(l1 - l2) + 0.02, full);
    dx /= d; dy /= d; dz /= d;
    const k = (l1 * l1 + L * L - l2 * l2) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), s = px * dx + py * dy + pz * dz; px -= dx * s; py -= dy * s; pz -= dz * s; const n = 1 / (Math.hypot(px, py, pz) || 1); px *= n; py *= n; pz *= n;
    const ux = dx * k + px * h, uy = dy * k + py * h, uz = dz * k + pz * h, fx = dx * L - ux, fy = dy * L - uy, fz = dz * L - uz;
    // The hinge: across the bend.
    let hx = uy * fz - uz * fy, hy = uz * fx - ux * fz, hz = ux * fy - uy * fx; if (Math.hypot(hx, hy, hz) < 1e-5) { hx = dy * pz - dz * py; hy = dz * px - dx * pz; hz = dx * py - dy * px; }
    const n0 = name === 'arm' ? this.bend[S] : KNEE, side = name === 'arm' ? 1 : 1;
    qturn(t0, 0, this.bone[(name === 'arm' ? 'upper' : 'thigh') + S], n0, ux, uy, uz, hx * side, hy * side, hz * side); this.place(pose, upper, t0, 0); this.joint(pose, upper);
    qturn(t0, 0, this.bone[(name === 'arm' ? 'fore' : 'calf') + S], n0, fx, fy, fz, hx * side, hy * side, hz * side); this.joint(pose, lower); this.place(pose, lower, t0, 0); this.joint(pose, lower); this.joint(pose, end);
  }

  /** The sleeves: the turn of the wrist is shared with the forearm, and the top of the upper arm swings with it but does not twist. Both follow from the arm
   *  as it is drawn. Whoever poses an arm need not think of them: left to each of them, the sleeve of a man whose arm hangs stayed where another had raised it,
   *  and his shoulders stood out like balls. */
  sleeves(pose: Pose) {
    const { local, q } = pose;
    for (const S of ['L', 'R'] as const) {
      const upper = B[`upperarm${S}`], fore = B[`forearm${S}`], u = this.bone[`upper${S}`], f = this.bone[`fore${S}`], o = upper * 4;
      qinvmul(t0, 0, q, fore * 4, q, B[`hand${S}`] * 4);
      const sign = t0[3] < 0 ? -1 : 1, turn = 2 * Math.atan2((t0[0] * f[0] + t0[1] * f[1] + t0[2] * f[2]) * sign, t0[3] * sign);
      qaxis(local, B[`twist${S}`] * 4, f[0], f[1], f[2], clamp(turn * 0.75, -1.6, 1.6)); this.joint(pose, B[`twist${S}`]);
      qaxis(t1, 0, u[0], u[1], u[2], -2 * Math.atan2(local[o] * u[0] + local[o + 1] * u[1] + local[o + 2] * u[2], local[o + 3]));
      qmul(local, B[`rootarm${S}`] * 4, local, o, t1, 0); this.joint(pose, B[`rootarm${S}`]);
    }
  }

  /** Bone matrices for the shader. Rest rotations are identity, so each is a rotation about the joint's rest position. */
  write(pose: Pose, out: Flat) {
    this.sleeves(pose);
    const { q, p } = pose, r = this.rest;
    for (let i = 0; i < BONES; i++) {
      const o = i * 16, x = q[i * 4], y = q[i * 4 + 1], z = q[i * 4 + 2], w = q[i * 4 + 3], a = i * 3;
      const m0 = 1 - 2 * (y * y + z * z), m1 = 2 * (x * y + z * w), m2 = 2 * (x * z - y * w), m4 = 2 * (x * y - z * w), m5 = 1 - 2 * (x * x + z * z), m6 = 2 * (y * z + x * w), m8 = 2 * (x * z + y * w), m9 = 2 * (y * z - x * w), m10 = 1 - 2 * (x * x + y * y);
      out[o] = m0; out[o + 1] = m1; out[o + 2] = m2; out[o + 3] = 0; out[o + 4] = m4; out[o + 5] = m5; out[o + 6] = m6; out[o + 7] = 0; out[o + 8] = m8; out[o + 9] = m9; out[o + 10] = m10; out[o + 11] = 0;
      out[o + 12] = p[a] - m0 * r[a] - m4 * r[a + 1] - m8 * r[a + 2]; out[o + 13] = p[a + 1] - m1 * r[a] - m5 * r[a + 1] - m9 * r[a + 2]; out[o + 14] = p[a + 2] - m2 * r[a] - m6 * r[a + 1] - m10 * r[a + 2]; out[o + 15] = 1;
    }
  }
}
/** Knees hinge about the body's right. Thigh x shin points that way for a knee bent forwards. */
const KNEE = Float32Array.of(-1, 0, 0);
