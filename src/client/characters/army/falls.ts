import { Quaternion, Vector3 } from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import type { Vec3 } from '../../../shared/types.ts';
import type { Crowd } from './crowd.ts';
import { BONES } from './data.ts';
import type { Man } from './march.ts';
import { bone, quaternions, Rig, vectors } from './rig.ts';

// Joint centres with frictional ground contacts. The diagonal links keep the ribcage and pelvis rigid.
const points = [0, 3, 4, 5, 7, 8, 9, 14, 15, 16, 20, 21, 22, 24, 25, 26, 30, 31];
const radius = [
  0.135, 0.135, 0.105, 0.121, 0.102, 0.066, 0.053, 0.102, 0.066, 0.053, 0.105, 0.08, 0.079, 0.105, 0.08, 0.079, 0.045, 0.071,
];
const links = [
  [0, 3],
  [3, 4],
  [4, 5],
  [3, 5],
  [0, 4],
  [7, 14],
  [7, 4],
  [14, 4],
  [7, 3],
  [14, 3],
  [0, 7],
  [0, 14],
  [7, 8],
  [8, 9],
  [14, 15],
  [15, 16],
  [0, 20],
  [0, 24],
  [20, 24],
  [3, 20],
  [3, 24],
  [20, 21],
  [21, 22],
  [24, 25],
  [25, 26],
  [7, 20],
  [14, 24],
  [7, 24],
  [14, 20],
];
const child = [3, -1, -1, 4, 5, -1, -1, 8, 9, -1, -1, -1, -1, -1, 15, 16, -1, -1, -1, -1, 21, 22, -1, -1, 25, 26];
const anchor = [
  0, 0, 0, 3, 4, 5, 3, 7, 8, 9, 9, 9, 9, 3, 14, 15, 16, 16, 16, 16, 20, 21, 22, 22, 24, 25, 26, 26, 5, 5, 30, 31, 0, 0, 0, 0, 3, 3, 3, 3,
];
const delta = new Vector3(),
  direction = new Vector3(),
  v = new Vector3(),
  q = new Quaternion(),
  axis = new Vector3(1, 0, 0);
const step = 1 / 60;
const flatShaft = new Quaternion().setFromUnitVectors(new Vector3(-0.38009, 0.4492, -0.80855).normalize(), new Vector3(0, 0, 1));
const flatShield = new Quaternion().setFromUnitVectors(new Vector3(-0.73, 0.68, 0.05).normalize(), new Vector3(0, 1, 0));
const restTurn = new Quaternion(),
  vertical = new Vector3(0, 1, 0);
const cell = (x: number, z: number) => Math.floor(x * 3) * 65536 + Math.floor(z * 3);

class Fall {
  man?: Man;
  private start = vectors();
  private p = vectors();
  private prev = vectors();
  private initial = quaternions();
  private turn = quaternions();
  private lengths = new Float32Array(links.length);
  private matrices = new Float32Array(BONES * 12);
  private floor = new Float32Array(BONES);
  private time = 0;
  private due = 0;
  private limb = -1;
  begin(m: Man, rig: Rig, time: number, impulse: Vec3, sever: boolean) {
    this.man = m;
    this.time = this.due = 0;
    this.limb = sever ? (m.id % 2 ? 21 : 25) : -1;
    rig.sample(m, time);
    for (let i = 0; i < BONES; i++) {
      this.start[i].copy(rig.p[i]);
      this.initial[i].copy(rig.q[i]);
      this.p[i].copy(rig.p[i]);
      this.turn[i].identity();
      const kick = i === this.limb ? 1.65 : i === 30 || i === 31 ? 1.15 : 0.65;
      const speed = Math.min(1, 7 / Math.max(1, Math.hypot(...impulse)));
      v.fromArray(impulse).multiplyScalar(kick * speed);
      v.z += Math.cos(m.yaw) * (0.25 + this.p[i].y - m.position[1]) * 0.55;
      v.x += Math.sin(m.yaw) * (0.25 + this.p[i].y - m.position[1]) * 0.55;
      const recoil = m.recoil;
      if (recoil.active > 0) {
        const side =
          i === 7 || i === 8 || i === 9 || i === 20 || i === 21 || i === 22
            ? -1
            : i === 14 || i === 15 || i === 16 || i === 24 || i === 25 || i === 26
              ? 1
              : 0;
        const torque = side * recoil.spin * (i === 7 || i === 14 ? 0.18 : 0.1);
        const snap = i === 5 ? recoil.neckSpeed * 0.24 : 0;
        v.x += Math.sin(m.yaw) * (snap + torque);
        v.z += Math.cos(m.yaw) * (snap + torque);
        v.y -= recoil.buckle * (i === 0 || i === 20 || i === 24 ? 0.46 : 0.09);
      }
      if (i === 30 || i === 31) v.x += i === 30 ? 1.8 : -1.8;
      this.prev[i].copy(this.p[i]).addScaledVector(v, -step);
    }
    for (let i = 0; i < links.length; i++) this.lengths[i] = this.p[links[i][0]].distanceTo(this.p[links[i][1]]);
    m.physics = true;
    if (this.limb >= 0) {
      // Omit the mixed triangles at the knee. Vertices below it stay bound to the detached calf.
      m.outfit.dress[63] = 7 << this.limb;
      m.outfit.dress[62] |= 4;
      const stamp = new Float32Array(m.outfit.dress.buffer);
      stamp[55] = rig.rest[this.limb].x;
      stamp[56] = rig.rest[this.limb].y;
      stamp[57] = rig.rest[this.limb].z;
      stamp[58] = 0.19;
    }
  }
  advance(dt: number, ctx: ClientContext, c: Crowd, rig: Rig, pile: Map<number, number>) {
    const m = this.man;
    if (!m) return;
    if (m.alive && this.time > 0.15) {
      m.physics = false;
      this.man = undefined;
      return;
    }
    const p = this.p,
      h = m.outfit.look.height;
    this.due += Math.min(0.067, dt);
    for (let j = 0; j < points.length; j++) {
      const i = points[j],
        a = p[i],
        ground = ctx.world.groundHeight(a.x, a.z);
      const base = Math.abs(ground - m.position[1]) < 1.15 ? ground : m.position[1],
        top = pile.get(cell(a.x, a.z)) ?? -Infinity;
      this.floor[i] = Math.max(base, top > base + 0.75 ? base : top) + radius[j] * h;
    }
    while (this.due >= step) {
      this.due -= step;
      this.time += step;
      for (const i of points) {
        const a = p[i],
          old = this.prev[i];
        delta.subVectors(a, old).multiplyScalar(0.989);
        old.copy(a);
        a.add(delta);
        a.y -= 9.81 * step * step;
      }
      for (let pass = 0; pass < 6; pass++) {
        for (let j = 0; j < links.length; j++) {
          const link = links[j];
          if (link[1] === this.limb) continue;
          const a = p[link[0]],
            b = p[link[1]];
          delta.subVectors(b, a);
          delta.multiplyScalar(0.5 * (1 - this.lengths[j] / Math.max(0.0001, delta.length())));
          a.add(delta);
          b.sub(delta);
        }
        for (const i of points) {
          const a = p[i],
            old = this.prev[i];
          if (a.y < this.floor[i]) {
            a.y = this.floor[i];
            old.x += (a.x - old.x) * 0.34;
            old.z += (a.z - old.z) * 0.34;
            old.y = a.y;
          }
        }
      }
    }
    for (let i = 0; i < BONES; i++) {
      const index = anchor[i],
        end = child[i];
      if (end >= 0 && end !== this.limb) {
        direction.subVectors(this.start[end], this.start[i]).normalize();
        this.turn[i].setFromUnitVectors(direction, delta.subVectors(p[end], p[i]).normalize());
      } else if (i === 30 || i === 31) {
        this.turn[i].setFromAxisAngle(axis, this.time * 4).slerp(
          restTurn
            .setFromAxisAngle(vertical, m.yaw + m.offset * 2)
            .multiply(i === 30 ? flatShaft : flatShield)
            .multiply(q.copy(this.initial[i]).invert()),
          Math.min(1, this.time * 1.7)
        );
      } else if (index === i && i > 0) this.turn[i].copy(this.turn[rig.parents[i]]);
      const rot = this.turn[index];
      v.subVectors(this.start[i], this.start[index]).applyQuaternion(rot).add(p[index]);
      q.multiplyQuaternions(rot, this.initial[i]);
      bone(this.matrices, i * 12, q, v, rig.rest[i], h);
    }
    p[5].toArray(m.head);
    p[3].toArray(m.chest);
    const done = this.time > 2.15;
    c.setBones(m.slot, this.matrices, done);
    if (done) {
      m.physics = false;
      m.frozen = true;
      this.man = undefined;
      for (const i of [0, 3, 4, 20, 24]) {
        const a = p[i],
          k = cell(a.x, a.z);
        pile.set(k, Math.max(pile.get(k) ?? -Infinity, a.y + 0.09));
      }
    }
  }
}

/** Fixed-cost client-only particles. Sleeping poses remain in both halves of the shared GPU palette. */
export class Falls {
  readonly rig: Rig;
  private helmets = Array.from({ length: 96 }, () => new Helmet());
  private count = 0;
  private pool: Fall[];
  private pile = new Map<number, number>();
  constructor(c: Crowd) {
    this.rig = new Rig(c.data);
    this.pool = Array.from({ length: c.budget.near === 60 ? 6 : c.budget.near === 120 ? 10 : 16 }, () => new Fall());
  }
  drop(m: Man, c: Crowd, time: number, impulse: Vec3) {
    if (this.count < this.helmets.length && m.slot >= 0) this.helmets[this.count++].start(m, c, this.rig, time, impulse);
  }
  reset() {
    for (let i = 0; i < this.count; i++) this.helmets[i].slot = -1;
    this.count = 0;
    this.pile.clear();
    for (const f of this.pool) f.man = undefined;
  }
  start(m: Man, c: Crowd, time: number, impulse: Vec3, sever: boolean) {
    if (m.slot < 0 || m.distance > 24 || m.physics || m.frozen) return;
    for (const f of this.pool)
      if (!f.man) {
        f.begin(m, this.rig, time, impulse, sever);
        if (sever) c.redress(m.slot);
        return;
      }
  }
  update(dt: number, ctx: ClientContext, c: Crowd) {
    for (let i = 0; i < this.count; i++) this.helmets[i].update(dt, c, this.rig, ctx);
    for (const f of this.pool) if (f.man) f.advance(dt, ctx, c, this.rig, this.pile);
  }
}

// A dislodged helmet reuses the original mesh, colours, wear and fit. One spare draw entry until reset.
class Helmet {
  slot = -1;
  part = -1;
  private p = new Vector3();
  private velocity = new Vector3();
  private q = new Quaternion();
  private matrix = new Float32Array(12);
  private angle = 0;
  private floor = 0;
  sleeping = false;
  start(m: Man, c: Crowd, rig: Rig, time: number, impulse: Vec3) {
    const source = m.outfit,
      i = source.helmet;
    if (i < 0 || this.slot !== -1) return;
    const part = source.parts[i],
      dress = source.dress.slice();
    dress.fill(0, 0, 32);
    dress[0] = source.dress[i];
    const kit = { ...source, parts: [part], dress, flags: [source.flags[i]], solid: part.lods.map((l) => l[1]), cards: [0, 0, 0, 0] };
    this.slot = c.alloc(kit);
    if (this.slot < 0) return;
    rig.sample(m, time);
    this.p.copy(rig.p[5]);
    this.velocity.fromArray(impulse).clampLength(0, 4);
    this.velocity.y += 2.1;
    this.floor = m.position[1];
    this.part = part.id;
    this.angle = 0;
    this.sleeping = false;
    bone(this.matrix, 0, rig.q[5], this.p, rig.rest[5], source.look.height);
    c.setBones(this.slot, this.matrix, true, 5);
  }
  update(dt: number, c: Crowd, rig: Rig, ctx: ClientContext) {
    if (this.slot < 0) return;
    if (!this.sleeping) {
      this.velocity.y -= 9.81 * dt;
      this.p.addScaledVector(this.velocity, dt);
      const y = ctx.world.groundHeight(this.p.x, this.p.z);
      if (Math.abs(y - this.floor) < 1) this.floor = y;
      this.angle += dt * 7;
      if (this.p.y < this.floor + 0.083) {
        this.p.y = this.floor + 0.083;
        this.velocity.y *= -0.26;
        this.velocity.x *= 0.58;
        this.velocity.z *= 0.58;
        if (this.velocity.y < 0.42) this.sleeping = true;
      }
      bone(this.matrix, 0, this.q.setFromAxisAngle(axis, this.angle), this.p, rig.rest[5], 1);
      c.setBones(this.slot, this.matrix, this.sleeping, 5);
    }
    const d = ctx.camera.position.distanceToSquared(this.p);
    if (d < 1500) {
      const lod = d < 64 ? 1 : 2;
      c.solid.add(this.slot, lod, c.data.parts[this.part].lods[lod][1]);
    }
  }
}
