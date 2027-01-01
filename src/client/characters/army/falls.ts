import { Cloth } from './cloth.ts';
import { panelContact, splash, contactSound } from './land.ts';
import { clamp01, floorAt, type DeathMotion } from './impact.ts';
import { Matrix4, Quaternion, Vector3 } from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import { PartFlag } from './outfit.ts';
import type { Vec3 } from '../../../shared/types.ts';
import type { Crowd } from './crowd.ts';
import { BONES } from './data.ts';
import type { Man, Ride } from './march.ts';
import { Dropped } from './dropped.ts';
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
/** Hips, chest, neck, shoulders and thighs: one stiff piece, as it is drawn. */
const TRUNK = [0, 3, 4, 7, 14, 20, 24];
/** Neck, shoulder, elbow, wrist, and hip, knee, ankle: links from the trunk outwards. */
const LIMBS = [[4, 5], [7, 8], [8, 9], [14, 15], [15, 16], [20, 21], [21, 22], [24, 25], [25, 26]].map(([a, b]) => links.findIndex((l) => l[0] === a && l[1] === b));
const child = [3, -1, -1, 4, 5, -1, -1, 8, 9, -1, -1, -1, -1, -1, 15, 16, -1, -1, -1, -1, 21, 22, -1, -1, 25, 26];
const anchor = [
  0, 0, 0, 0, 4, 5, 0, 7, 8, 9, 9, 9, 9, 0, 14, 15, 16, 16, 16, 16, 20, 21, 22, 22, 24, 25, 26, 26, 5, 5, 30, 31, 0, 0, 0, 0, 0, 0, 0, 0,
];
// The chest is drawn from the hips, with the turn both have. Its own point keeps its distances to hips, neck and shoulders, but it may do that on either side of them,
// and there it was 12 to 14 cm away from the waist.
const delta = new Vector3(),
  direction = new Vector3(),
  v = new Vector3(),
  q = new Quaternion(),
  middle = new Vector3(),
  before = new Vector3(),
  axis = new Vector3(1, 0, 0);
const step = 1 / 60;
const restTurn = new Quaternion();
const cell = (x: number, z: number) => Math.floor(x * 3) * 65536 + Math.floor(z * 3);

const trunk = [0, 3, 5];
const closest = (a: Man, b: Man) => a.distance - b.distance;
type Rest = Ride & {
  next?: number; support?: number; missed?: number;
  base?: number;
  footprint?: Map<number, number>;
  release?: Vec3;
  free?: Vec3;
};

/** Where his bones are in this picture, for his cloth. */ const at = vectors(), way = quaternions();
class Fall {
  man?: Man;
  private start = vectors();
  private p = vectors();
  private prev = vectors();
  private initial = quaternions();
  private turn = quaternions();
  private lengths = new Float32Array(links.length);
  private matrices = new Float32Array(BONES * 12); private readonly cloth = new Cloth();
  private floor = new Float32Array(BONES);
  private time = 0;
  private quiet = 0;
  private readonly gear = [new Dropped(), new Dropped()];

  private sounded = 0;
  private water = false;
  private motion!: DeathMotion;
  private contacted = new Uint8Array(BONES);
  private chestTurn = new Quaternion();
  private grounded = 0;
  private due = 0;
  private limb = -1;
  /** Resume the solver from the palette he came to rest in. No new hit,
   * starting pose, delay or random impulse. Give every joint the speed
   * of the support at the moment it let him go. */
  resume(m: Man, rig: Rig, rows: Float32Array, speed: Vec3) {
    this.man = m; this.cloth.forget();
    this.motion = m.dying!;
    this.time = this.due = this.grounded = this.quiet = 0;
    this.sounded = 0;
    this.water = false;
    this.limb = -1;
    const matrix = new Matrix4();
    for (let i = 0; i < BONES; i++) {
      const j = i * 12;
      matrix.set(rows[j], rows[j+1], rows[j+2], rows[j+3],
        rows[j+4], rows[j+5], rows[j+6], rows[j+7],
        rows[j+8], rows[j+9], rows[j+10], rows[j+11], 0, 0, 0, 1);
      const p = this.p[i].copy(rig.rest[i]).applyMatrix4(matrix);
      this.start[i].copy(p);
      this.initial[i].setFromRotationMatrix(matrix.extractRotation(matrix));
      this.turn[i].identity();
      this.prev[i].set(p.x - speed[0]*step, p.y - speed[1]*step, p.z - speed[2]*step);
    }
    for (let i = 0; i < links.length; i++) this.lengths[i] = this.p[links[i][0]].distanceTo(this.p[links[i][1]]);
    this.chestTurn.identity();
    this.resumed = m.physics = true;
    m.frozen = false;
    m.ride = undefined;
  }
  private resumed = false;
  begin(m: Man, rig: Rig, time: number, motion: DeathMotion) {
    this.man = m; this.cloth.forget();
    this.resumed = false;
    this.gear[0].x = this.gear[1].x = Infinity;
    this.time = this.due = 0;
    this.motion = motion;
    this.sounded = this.quiet = 0;
    this.water = false;
    this.grounded = 0;
    this.limb = motion.sever ? (motion.struck === 21 || motion.struck === 25 ? motion.struck : m.id % 2 ? 21 : 25) : -1;
    rig.sample(m, time);
    for (let i = 0; i < BONES; i++) {
      this.start[i].copy(rig.p[i]);
      this.initial[i].copy(rig.q[i]);
      this.p[i].copy(rig.p[i]);
      this.turn[i].identity();
      const { vx, vy, vz, dx, dz, spin, pitch, random, struck } = motion;
      // v = vCentre + angularVelocity × (joint - centre). The feet trail
      // the hit while the shoulders rotate around the mass of the pelvis.
      const pivot = rig.p[0],
        h = this.p[i].y - pivot.y - 0.09;
      const x = this.p[i].x - pivot.x,
        z = this.p[i].z - pivot.z;
      const whip = (i === struck ? 1.04 : i === 5 || i === 16 || i === 9 ? 0.43 : 0) * (motion.heavy ? 0.72 : 1) * motion.transfer;
      const twist = spin * (motion.blast ? 1.3 : 1);
      v.set(vx + dx * (pitch * h + whip) + twist * z, vy - pitch * (dx * x + dz * z), vz + dz * (pitch * h + whip) - twist * x);
      if (motion.roll) {
        v.x += dz * motion.roll * h;
        v.z -= dx * motion.roll * h;
        v.y -= motion.roll * (dz * x - dx * z);
      }
      if (motion.struck === 21 || motion.struck === 25) {
        if (i === struck || i === struck + 1) v.multiplyScalar(-0.32);
        else if (i === 0) v.y -= 1.05;
      }
      if (i === 9 || i === 16) v.y += 0.5 + random * 2.3;
      if (i === 30 || i === 31) {
        v.multiplyScalar(i === 30 ? 0.81 : 0.6);
        v.x += (i === 30 ? 1 : -1) * (1 + random * 1.5) * Math.cos(m.yaw);
        v.z -= (i === 30 ? 1 : -1) * (1 + random * 1.5) * Math.sin(m.yaw);
        v.y += i === 30 ? 2.8 : 1.5;
      }
      if (i === this.limb) v.multiplyScalar(1.34);
      this.prev[i].copy(this.p[i]).addScaledVector(v, -step);
    }
    for (let i = 0; i < links.length; i++) this.lengths[i] = this.p[links[i][0]].distanceTo(this.p[links[i][1]]);
    this.chestTurn.identity();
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
  /** The links alone let the trunk give: a hip came a hand's breadth off the pelvis. This is the turn that fits all of its points best (Müller 2016), and they go there. */
  private stiff() {
    const { p, start, chestTurn: turn } = this, m = this.fits.fill(0);
    middle.set(0, 0, 0); before.set(0, 0, 0);
    for (const i of TRUNK) { middle.add(p[i]); before.add(start[i]); }
    middle.divideScalar(TRUNK.length); before.divideScalar(TRUNK.length);
    for (const i of TRUNK) {
      const a = p[i], b = start[i], x = b.x - before.x, y = b.y - before.y, z = b.z - before.z, X = a.x - middle.x, Y = a.y - middle.y, Z = a.z - middle.z;
      m[0] += X * x; m[1] += Y * x; m[2] += Z * x; m[3] += X * y; m[4] += Y * y; m[5] += Z * y; m[6] += X * z; m[7] += Y * z; m[8] += Z * z;
    }
    for (let n = 0; n < 6; n++) {
      let on = 1e-9; delta.set(0, 0, 0);
      for (let k = 0; k < 3; k++) {
        v.set(k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0).applyQuaternion(turn);
        direction.set(m[k * 3], m[k * 3 + 1], m[k * 3 + 2]);
        on += v.dot(direction); delta.add(v.cross(direction));
      }
      delta.divideScalar(Math.abs(on) + 1e-9);
      const by = delta.length();
      if (by < 1e-5) break;
      turn.premultiply(q.setFromAxisAngle(delta.divideScalar(by), Math.min(by, 1.5))).normalize();
    }
    for (const i of TRUNK) p[i].subVectors(start[i], before).applyQuaternion(turn).add(middle);
  }
  private readonly fits = new Float64Array(9);
  /** The passes above leave a leg on rubble a few centimetres too long or too short, and one saw the gap at the knee. From the trunk outwards every
   * joint comes to exactly as far as the bone is long; where the ground is in the way the bone lies on it. */
  private limbs() {
    const { p } = this;
    for (const j of LIMBS) {
      const [i, k] = links[j], a = p[i], b = p[k], long = this.lengths[j];
      if (k === this.limb) continue;
      delta.subVectors(b, a);
      b.copy(a).addScaledVector(delta, long / Math.max(0.0001, delta.length()));
      const up = this.floor[k] - a.y;
      if (b.y >= this.floor[k] || Math.abs(up) >= long) continue;
      const flat = Math.hypot(b.x - a.x, b.z - a.z), wide = Math.sqrt(long * long - up * up);
      if (flat < 0.001) continue;
      b.set(a.x + ((b.x - a.x) * wide) / flat, this.floor[k], a.z + ((b.z - a.z) * wide) / flat);
    }
  }
  collide(other: Fall) {
    if (this.p[0].distanceToSquared(other.p[0]) > 2.56) return;
    for (const i of trunk)
      for (const k of trunk) {
        const a = this.p[i],
          b = other.p[k],
          d2 = a.distanceToSquared(b);
        if (d2 >= 0.14 || d2 < 1e-7) continue;
        const d = Math.sqrt(d2),
          depth = (i === 5 || k === 5 ? 0.283 : 0.37) - d;
        if (depth <= 0) continue;
        const weight = this.motion.heavy === other.motion.heavy ? 0.5 : this.motion.heavy ? 0.36 : 0.64;
        delta.subVectors(a, b).multiplyScalar(Math.min(0.046, depth * 0.6) / d);
        a.addScaledVector(delta, weight);
        b.addScaledVector(delta, weight - 1);
        this.prev[i].addScaledVector(delta, 0.75 * weight);
        other.prev[k].addScaledVector(delta, 0.75 * (weight - 1));
      }
  }
  advance(dt: number, ctx: ClientContext, c: Crowd, rig: Rig, pile: Map<number, number>) {
    const m = this.man;
    if (!m) return;
    if ((m.alive && this.time > 0.15) || (c.outfits && c.outfits[m.slot] !== m.outfit)) {
      m.physics = false;
      this.man = undefined;
      return;
    }
    const p = this.p,
      h = m.outfit.look.height;
    const hit = this.motion;
    this.due += Math.min(0.1, dt);
    const wet = hit.wet;
    const world = ctx.level?.world;
    while (this.due >= step) {
      this.due -= step;
      this.time += step;
      const holding = !this.resumed && this.time < hit.delay,
        progress = holding ? this.time / hit.delay : 0;
      const water = world?.waterHeight(p[0].x, p[0].z) ?? -Infinity;
      if (!this.water && p[0].y <= water + 0.05) {
        this.water = true;
        splash(ctx, p[0].x, water, p[0].z, Math.max(2, Math.abs(p[0].y - this.prev[0].y) / step), m.id);
      }
      this.contacted.fill(0);
      for (let j = 0; j < points.length; j++) {
        const i = points[j],
          a = p[i],
          old = this.prev[i],
          r = radius[j] * h;
        const submerged = a.y < water;
        delta.subVectors(a, old).multiplyScalar(submerged ? 0.88 : 0.996);
        old.copy(a);
        a.add(delta);
        a.y -= (submerged ? -2.4 : this.resumed ? 9.81 : hit.heavy ? 12.5 : 10.6) * step * step;
        if (holding && i < 30) {
          // Two or three fading recovery steps, one hand drawn to the hit.
          const phase = progress * hit.stepCount,
            foot = i === 22 || i === 26;
          const swing = Math.sin(Math.PI * phase + (i === 26 || i === 25 ? Math.PI : 0));
          const pace = foot ? Math.max(0, swing) : 0;
          const travel = this.time * (1 - progress * 0.25) + (foot ? -0.135 * Math.cos(phase * Math.PI + (i === 26 ? Math.PI : 0)) : 0);
          const target = this.start[i];
          const clutch = i === (hit.side > 0 ? 9 : 16);
          const px = clutch ? this.start[3].x - Math.sin(m.yaw) * 0.19 : target.x;
          const pz = clutch ? this.start[3].z - Math.cos(m.yaw) * 0.19 : target.z;
          const py = clutch ? hit.startY + Math.max(0.96, Math.min(hit.hitHeight, 1.41)) : target.y;
          const stretch = foot
            ? 0.11 * pace
            : i === 21 || i === 25
              ? 0.075 * swing
              : -progress * 0.13 + 0.025 * Math.sin(phase * Math.PI * 2);
          const k = clutch ? 0.22 : foot ? 0.45 : 0.17;
          a.x += (px + hit.vx * travel - a.x) * k;
          a.y += (py + stretch - a.y) * k;
          a.z += (pz + hit.vz * travel - a.z) * k;
          old.lerp(a, 0.36);
        }
        const ground = floorAt(ctx, a.x, old.y + 0.1, a.z);
        const top = pile.get(cell(a.x, a.z)) ?? -Infinity;
        this.floor[i] = Math.max(ground, top > ground + 0.85 ? ground : top) + r;
        panelContact(ctx, a, old, r);
      }
      let energy = 0;
      this.grounded = 0;
      for (let pass = 0; pass < 4; pass++) {
        for (let j = 0; j < links.length; j++) {
          const link = links[j];
          if (link[1] === this.limb) continue;
          const a = p[link[0]],
            b = p[link[1]];
          delta.subVectors(b, a).multiplyScalar(0.5 * (1 - this.lengths[j] / Math.max(0.0001, delta.length())));
          a.add(delta);
          b.sub(delta);
        }
        for (let j = 0; j < points.length; j++) {
          const i = points[j],
            a = p[i];
          if (a.y < this.floor[i]) {
            a.y = this.floor[i];
            this.contacted[i] = 1;
          }
        }
        this.stiff();
      }
      this.limbs();
      // Friction and restitution run once per time step, independent of the
      // constraint iteration count. A wet impact has a much longer slide.
      for (let j = 0; j < points.length; j++) {
        const i = points[j],
          a = p[i],
          old = this.prev[i];
        if (this.contacted[i]) {
          const equipment = i >= 30;
          const friction = (equipment ? (i === 30 ? 0.075 : 0.105) : hit.heavy ? 0.25 : 0.195) * (1 - wet * 0.73);
          const velocity = old.distanceTo(a) / step;
          const mask = i === 30 ? 1 : i === 31 ? 2 : i === 0 || i === 3 ? 4 : 0;
          if (
            mask &&
            !(this.sounded & mask) &&
            velocity > 0.42 &&
            (i !== 30 || m.outfit.heldAt >= 0) &&
            (i !== 31 || m.outfit.shieldAt >= 0)
          ) {
            contactSound(ctx, i === 30 ? 'weapon' : i === 31 ? 'shield' : 'body', a.x, a.y, a.z, velocity);
            this.sounded |= mask;
          }
          if (!equipment) this.grounded++;
          old.x += (a.x - old.x) * friction;
          old.z += (a.z - old.z) * friction;
          old.y = a.y - Math.max(0, old.y - a.y) * (equipment ? 0.32 : hit.heavy ? 0.035 : 0.11);
        }
        energy += old.distanceToSquared(a);
      }
      this.quiet = energy < 0.00019 && this.grounded > 3 ? this.quiet + 1 : 0;
    }
    const done = (this.time > 1.05 && this.quiet >= 12) || (this.time > 2.45 && (this.grounded > 2 || this.water)) || this.time > 7;
    for (let i = 0; i < BONES; i++) {
      const index = anchor[i],
        end = child[i];
      if (i === 0 || i === 3) this.turn[i].copy(this.chestTurn);
      else if (end >= 0 && end !== this.limb) {
        direction.subVectors(this.start[end], this.start[i]).normalize();
        this.turn[i].setFromUnitVectors(direction, delta.subVectors(p[end], p[i]).normalize());
      } else if (i === 30 || i === 31) {
        const k = this.gear[i - 30], a = p[i], board = i === 31;
        const floor = floorAt(ctx, a.x, a.y + 0.2, a.z);
        if (done || k.moved(a.x, floor, a.z)) {
          k.fit(ctx.world, a.x, floor, a.z, m.yaw + m.offset * 2, board, board ? m.outfit.look.shield : m.outfit.look.held, h);
        }
        const t = done ? 1 : clamp01((this.time - 0.2) * (board ? 1.2 : 1.45));
        if (this.resumed) this.turn[i].identity();
        else this.turn[i].setFromAxisAngle(axis, this.time * (board ? 5 : 9));
        this.turn[i].slerp(restTurn.copy(k.rotation).multiply(q.copy(this.initial[i]).invert()), t);
      } else if (index === i && i > 0) this.turn[i].copy(this.turn[rig.parents[i]]);
      const rot = this.turn[index];
      v.subVectors(this.start[i], this.start[index]).applyQuaternion(rot).add(p[index]);
      q.multiplyQuaternions(rot, this.initial[i]);
      if (i === 30 || i === 31) {
        const k = this.gear[i - 30];
        v.y = Math.max(v.y, k.y + k.lift + k.height);
      }
      bone(this.matrices, i * 12, q, v, rig.rest[i], h);
      at[i].copy(v); way[i].copy(q);
    }
    this.cloth.step(rig.rest, rig.parents, at, way, h, dt, 1, ctx.environment.wind, (x, z, max) => floorAt(ctx, x, max, z));
    for (let i = 32; i < 39; i++) bone(this.matrices, i * 12, way[i], at[i], rig.rest[i], h);
    p[5].toArray(m.head);
    v.subVectors(this.start[3], this.start[0]).applyQuaternion(this.turn[0]).add(p[0]).toArray(m.chest);
    m.position[0] = p[0].x;
    m.position[1] = p[0].y - 0.135;
    m.position[2] = p[0].z;
    c.setBones(m.slot, this.matrices, done);
    if (done) {
      m.physics = false;
      m.frozen = true;
      this.man = undefined;
      if (world?.course) {
        m.ride = { bones: this.matrices.slice(), moving: false, gone: false };
        // ride() never lets his chest come lower than this. Drawn it may lie a little lower, and the first move would lift him by that.
        m.chest[1] = Math.max(m.chest[1], floorAt(ctx, m.chest[0], m.chest[1] + 0.5, m.chest[2]) + 0.1);
      }
      const rest: Rest | undefined = m.ride;
      if (rest) {
        rest.footprint = new Map();
        // Only a pile already there before he landed can support him.
        const [x, y, z] = m.chest, ground = floorAt(ctx, x, y + 0.1, z);
        const top = pile.get(cell(x, z)) ?? -Infinity;
        if (top > ground && top <= ground + 0.85 && Math.abs(y - top) <= 0.25) rest.base = ground;
      }
      for (const i of [0, 3, 4, 20, 24]) {
        const a = p[i],
          k = cell(a.x, a.z);
        if ((pile.get(k) ?? -Infinity) < a.y + 0.09) {
          pile.set(k, a.y + 0.09);
          rest?.footprint?.set(k, a.y + 0.09);
        }
      }
    }
  }
}

/** The body where it is drawn: his chest, or the place his prepared pose is worked out from. */
const lies = (m: Man): Vec3 | undefined => (m.ride?.bones ? [m.chest[0], m.chest[1], m.chest[2]] : m.dying && [m.dying.x, m.dying.y, m.dying.z]);
/**
 * Does he lie apart from where the game has him, and not on the same moving piece? A truck threw him off, and the game's man rides on with it.
 * How high he lies over the floor says nothing: bodies pile up, and none of them ever rests on a truck, for the solver knows none.
 */
export function strayed(m: Man, ctx: ClientContext) {
  const at = lies(m), [x, y, z] = m.position;
  if (!at || Math.hypot(at[0] - x, at[2] - z) < 4) return false;
  const course = ctx.level!.world.course!, on = (p: Vec3) => course.under([p[0], floorAt(ctx, p[0], p[1] + 0.1, p[2]), p[2]], course.now), piece = on(at);
  return piece < 0 || !course.moving(piece) || on([x, y, z]) !== piece;
}
/** Fixed-cost client-only particles. Sleeping poses remain in both halves of the shared GPU palette. */
export class Falls {
  readonly rig: Rig;
  private helmets = Array.from({ length: 96 }, () => new Helmet());
  private count = 0;
  private pool: Fall[];
  private pending: Man[] = [];
  queue(m: Man) {
    this.pending.push(m);
  }
  launch(c: Crowd, time: number) {
    if (!this.pending.length) return;
    this.pending.sort(closest);
    for (const m of this.pending) {
      const motion = m.dying!;
      const helmet = m.outfit.helmet;
      if (
        m.distance < 35 &&
        helmet >= 0 &&
        !(m.outfit.dress[helmet] & PartFlag.hidden) &&
        (motion.blast || motion.weapon === 'fiftyCal' || motion.random > 0.72)
      ) {
        const impulse: Vec3 = [
          motion.vx + motion.dz * motion.side * 1.8,
          motion.vy * 0.65 + 1,
          motion.vz - motion.dx * motion.side * 1.8,
        ];
        if (this.drop(m, c, time, impulse))
          for (let j = 0; j < m.outfit.parts.length; j++) if (m.outfit.flags[j] & PartFlag.helmet) c.hide(m.slot, j);
      }
      if (motion.linger || m.distance > 24) continue;
      this.start(m, c, time, motion);
    }
    this.pending.length = 0;
  }
  private pile = new Map<number, number>();
  // Overflow deaths share the articulated pile. Ease onto the support
  // underneath the pelvis, then leave a footprint for the following ranks.
  support(m: Man, dt: number) {
    const motion = m.dying!;
    const [x, y, z] = m.position;
    const top = this.pile.get(cell(x, z)) ?? y;
    const rise = top > y + 0.8 ? 0 : Math.max(0, Math.min(0.3, top - y));
    motion.support += (rise - motion.support) * Math.min(1, dt * 13);
  }
  rest(m: Man) {
    const [x, y, z] = m.position;
    const k = cell(x, z);
    this.pile.set(k, Math.max(this.pile.get(k) ?? -Infinity, y + m.dying!.support + 0.21));
  }
  /** For bodies that lie down without this file (characters/physical/army.ts): how much higher the dead make the ground, and one more of them. `p`: joints, three numbers each. */
  heap(x: number, z: number, ground: number) {
    const top = this.pile.get(cell(x, z)) ?? -Infinity;
    return top > ground && top < ground + 0.85 ? top - ground : 0;
  }
  lie(p: ArrayLike<number>) {
    for (const i of [0, 3, 4, 20, 24]) {
      const k = cell(p[i * 3], p[i * 3 + 2]);
      this.pile.set(k, Math.max(this.pile.get(k) ?? -Infinity, p[i * 3 + 1] + 0.09));
    }
  }
  constructor(c: Crowd) {
    this.rig = new Rig(c.data);
    this.pool = Array.from({ length: c.budget.near === 60 ? 6 : c.budget.near === 120 ? 10 : 16 }, () => new Fall());
  }
  drop(m: Man, c: Crowd, time: number, impulse: Vec3) {
    const kind = m.outfit.look.helmet;
    // Hoods and coifs have weighted shoulder and collar vertices. They stay
    // attached to the tunic, whereas a rigid helmet uses joint 5 alone.
    if (
      kind === 'hood' ||
      kind === 'leatherHood' ||
      kind === 'coif' ||
      kind === 'bandage' ||
      kind === 'none' ||
      this.count >= this.helmets.length ||
      m.slot < 0
    )
      return false;
    const item = this.helmets[this.count];
    item.start(m, c, this.rig, time, impulse);
    if (item.slot < 0) return false;
    this.count++;
    return true;
  }
  reset() {
    for (let i = 0; i < this.count; i++) this.helmets[i].slot = -1;
    this.count = this.pending.length = this.riders.length = 0;
    this.pile.clear();
    for (const f of this.pool) {
      if (f.man) f.man.physics = false;
      f.man = undefined;
    }
  }
  start(m: Man, c: Crowd, time: number, motion: DeathMotion) {
    if (m.slot < 0 || m.distance > 24 || m.physics || m.frozen) return;
    for (const f of this.pool)
      if (!f.man) {
        f.begin(m, this.rig, time, motion);
        if (motion.sever) c.redress(m.slot);
        return;
      }
  }
  private riders: Man[] = [];
  /** Probe where the body is drawn, even if the simulation anchor hasn't
   * moved. Its hips can still be on a ledge below a projecting chest. */
  private unsupported(m: Man, r: Rest, ctx: ClientContext, at: Vec3) {
    const world = ctx.level!.world, course = world.course!;
    const [x, y, z] = at, floor = floorAt(ctx, x, y + 0.1, z);
    const above = y - floor, high = r.bones ? 0.135 : 0;
    r.high ??= above;
    let contact: Vec3 | undefined;
    if (above <= high + 0.25 || (r.base !== undefined && floor >= r.base - 0.25)) {
      contact = [x, floor, z];
    } else if (r.bones && r.bones.length >= BONES * 12) {
      const rows = r.bones, v = this.rig.rest[0];
      const n = (i: number) => rows[i]*v.x + rows[i+1]*v.y + rows[i+2]*v.z + rows[i+3];
      const a = n(0), b = n(4), c = n(8), under = floorAt(ctx, a, b + 0.1, c);
      if (b - 0.135 - under <= 0.25) contact = [a, under, c];
    }
    if (contact || !Number.isFinite(above) || (world.waterHeight?.(x, z) ?? -Infinity) >= y - high - 0.25) {
      r.support = contact ? course.under?.(contact, course.now) ?? -1 : -1;
      r.release = undefined;
      r.missed = 0;
      return false;
    }
    // Save the speed on the first lost contact. By the time we confirm
    // that the gap persists, the piece may have stopped or disappeared.
    if (!r.missed && r.support !== undefined && r.support >= 0) {
      r.release = course.speedAt(r.support, at, course.now);
    }
    r.missed = (r.missed ?? 0) + 1;
    if (r.missed < 4) return false;
    const speed: Vec3 = r.release ?? [0, 0, 0];
    this.vacate(r);
    if (r.bones && r.bones.length >= BONES * 12 && m.dying && !m.dying.sever && m.slot >= 0) {
      for (const f of this.pool) if (!f.man) {
        f.resume(m, this.rig, r.bones, speed);
        return true;
      }
    }
    // No solver slot, a severed limb, or a prepared pose. Keep the
    // existing pose and integrate the flight once per drawn picture.
    r.free = speed;
    r.high = high;
    return true;
  }

  /**
   * The simulation carries the dead on ground that moves and lets them fall when it is gone. A body at rest follows by as much as
   * its place there has changed, without turning. Call it right after Man.sample, while m.position is still that place.
   */
  ride(m: Man, ctx: ClientContext, dt = 1 / 60) {
    if (m.alive || m.physics || !ctx.level?.world.course) return;
    if (!m.ride) {
      if (!m.frozen && !m.dying?.sleeping) return;
      m.ride = { moving: false, gone: false };
    }
    const r: Rest = m.ride, course = ctx.level.world.course, tick = course.now;

    const [x, y, z] = m.position;
    if (r.free) {
      const at = lies(m)!, v = r.free;
      v[1] -= 9.81 * dt;
      const dx = v[0] * dt, dz = v[2] * dt;
      const floor = Math.max(floorAt(ctx, at[0]+dx, at[1]+0.1, at[2]+dz),
        ctx.level.world.waterHeight?.(at[0]+dx, at[2]+dz) ?? -Infinity);
      const gap = at[1] - (r.high ?? 0) - floor;
      r.moving = true;
      this.shift(m, r, dx, Math.max(-Math.max(0, gap), v[1]*dt), dz);
      if (gap <= -v[1]*dt) {
        r.free = r.release = undefined;
        r.at = [x, y, z];
        r.rides = false;
        r.tick = tick;
        r.missed = 0;
        r.support = -1;
        r.next = tick;
      }
      return;
    }
    if (!r.at) {
      r.at = [x, y, z];
      r.tick = tick;
      r.next = tick + 1 + m.id % 8;
      const at = lies(m);
      if (at) this.unsupported(m, r, ctx, at);
      return;
    }
    if (!r.gone && r.rides !== false && tick !== r.tick &&
        (tick >= (r.next ?? 0) || r.missed || (r.support !== undefined && r.support >= 0 && course.moving(r.support)))) {
      r.next = tick + 8;
      const at = lies(m);
      if (at && this.unsupported(m, r, ctx, at)) return;
    }
    // Apart from the game's man only the floor he lies on carries him, and what he lay on may be gone.
    if (r.rides === false) {
      r.at = [x, y, z];
      this.apart(m, r, ctx, dt);
      return;
    }
    const dx = x - r.at[0],
      dz = z - r.at[2];
    let dy = y - r.at[1];
    if (dx * dx + dy * dy + dz * dz < 1e-6) {
      // One more upload after the last move, so that neither half of the palette keeps an older place.
      if (r.moving && r.bones) this.riders.push(m);
      r.moving = false;
      r.tick = ctx.level.world.course.now;
      return;
    }
    // Asked once, at the first move: a truck that comes past him later does not pick him up.
    if (!(r.rides ??= !strayed(m, ctx))) {
      r.at = [x, y, z];
      this.apart(m, r, ctx, dt);
      return;
    }
    r.at[0] = x;
    r.at[1] = y;
    r.at[2] = z;
    r.moving = true;
    // His body may have come to rest lower than the simulation had him then. It must not end up inside the ground.
    r.tick = tick;
    const low = r.bones ? m.chest : m.dying,
      from = r.bones ? m.chest[1] - 0.1 : (m.dying?.y ?? y),
      ground = low ? floorAt(ctx, (r.bones ? m.chest[0] : m.dying!.x) + dx, y + 0.5, (r.bones ? m.chest[2] : m.dying!.z) + dz) : y;
    r.gone = y < floorAt(ctx, x, y + 0.5, z) - 1;
    if (!r.gone && low) dy = Math.max(dy, ground - from);
    this.shift(m, r, dx, dy, dz);
  }
  /** He goes with the piece he lies on. If nothing has been under him for four pictures, he falls to the next floor, and keeps the height he came to rest at: on the ground or on others. */
  private apart(m: Man, r: Ride, ctx: ClientContext, dt: number) {
    const at = lies(m)!, course = ctx.level!.world.course!, high = r.high ?? 0, since = r.tick ?? course.now, was = r.moving;
    r.tick = course.now;
    r.moving = false;
    if (since !== course.now) {
      const i = course.under([at[0], at[1] - high, at[2]], since), to: Vec3 = [...at];
      if (i >= 0 && course.carry(i, to, course.now, since) && Math.hypot(to[0] - at[0], to[1] - at[1], to[2] - at[2]) > 1e-4) {
        r.moving = true;
        this.shift(m, r, to[0] - at[0], to[1] - at[1], to[2] - at[2]);
        at.splice(0, 3, ...to);
      }
    }
    const gap = at[1] - floorAt(ctx, at[0], at[1] + 0.1, at[2]) - high;
    if (!Number.isFinite(gap) || gap < (r.falls ? 0.005 : 0.3)) r.falls = r.empty = 0;
    else if ((r.empty = (r.empty ?? 0) + 1) >= 4) {
      r.falls = (r.falls ?? 0) + 9.8 * dt;
      r.moving = true;
      this.shift(m, r, 0, -Math.min(gap, r.falls * dt), 0);
    }
    // One more upload after the last move, as above.
    if (was && !r.moving && r.bones) this.riders.push(m);
  }
  private vacate(r: Rest) {
    if (!r.footprint) return;
    for (const [k, top] of r.footprint) if (this.pile.get(k) === top) this.pile.delete(k);
    r.footprint = undefined;
    r.base = undefined;
  }
  private shift(m: Man, r: Ride, dx: number, dy: number, dz: number) {
    this.vacate(r);
    if (r.bones) {
      for (const p of [m.head, m.chest]) {
        p[0] += dx;
        p[1] += dy;
        p[2] += dz;
      }
      for (let i = 0; i < r.bones.length; i += 12) {
        r.bones[i + 3] += dx;
        r.bones[i + 7] += dy;
        r.bones[i + 11] += dz;
      }
      this.riders.push(m);
    } else {
      if (m.dying) {
        m.dying.x += dx;
        m.dying.y += dy;
        m.dying.z += dz;
      }
      // The compute pass works a prepared pose out again wherever he is now.
      m.frozen = false;
    }
  }
  update(dt: number, ctx: ClientContext, c: Crowd) {
    for (const m of this.riders) if (m.ride?.bones && m.slot >= 0) c.setBones(m.slot, m.ride.bones, !m.ride.moving);
    this.riders.length = 0;
    for (let i = 0; i < this.count; i++) this.helmets[i].update(dt, c, this.rig, ctx);
    for (let i = 0; i < this.pool.length; i++) {
      const f = this.pool[i];
      if (!f.man) continue;
      for (let j = i + 1; j < this.pool.length; j++) if (this.pool[j].man) f.collide(this.pool[j]);
      f.advance(dt, ctx, c, this.rig, this.pile);
    }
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
  private old = new Vector3();
  private initial = new Quaternion();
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
    this.initial.copy(rig.q[5]);
    // It falls off him. Higher or faster it would hang as a dark disc where the player looks.
    this.velocity.fromArray(impulse).setY(0).clampLength(0, 1.5);
    this.velocity.y = 0.8;
    this.velocity.x += m.vx;
    this.velocity.z += m.vz;
    this.floor = m.position[1];
    this.part = part.id;
    this.angle = 0;
    this.sleeping = false;
    bone(this.matrix, 0, rig.q[5], this.p, rig.rest[5], source.look.height);
    c.setBones(this.slot, this.matrix, true, 5);
  }
  update(dt: number, c: Crowd, rig: Rig, ctx: ClientContext) {
    if (this.slot < 0) return;
    // The floor it came to rest on has tipped or gone.
    if (this.sleeping && ctx.level?.world.course && floorAt(ctx, this.p.x, this.p.y + 0.1, this.p.z) < this.p.y - 0.2) this.sleeping = false;
    if (!this.sleeping) {
      this.old.copy(this.p);
      this.velocity.y -= 9.81 * dt;
      this.p.addScaledVector(this.velocity, dt);
      panelContact(ctx, this.p, this.old, 0.093);
      if (dt > 0) this.velocity.subVectors(this.p, this.old).multiplyScalar(1 / dt);
      this.floor = floorAt(ctx, this.p.x, this.p.y + Math.abs(this.velocity.y) * dt + 0.08, this.p.z);
      this.angle += dt * 7;
      if (this.p.y < this.floor + 0.083) {
        this.p.y = this.floor + 0.083;
        if (this.velocity.y < -0.95) contactSound(ctx, 'helmet', this.p.x, this.p.y, this.p.z, -this.velocity.y);
        this.velocity.y *= -0.26;
        this.velocity.x *= 0.58;
        this.velocity.z *= 0.58;
        if (this.velocity.y < 0.42) this.sleeping = true;
      }
      bone(this.matrix, 0, this.q.setFromAxisAngle(axis, this.angle).multiply(this.initial), this.p, rig.rest[5], 1);
      c.setBones(this.slot, this.matrix, this.sleeping, 5);
    }
    const d = ctx.camera.position.distanceToSquared(this.p);
    if (d < 1500) {
      const lod = d < 64 ? 1 : 2;
      c.solid.add(this.slot, lod, c.data.parts[this.part].lods[lod][1]);
    }
  }
}
