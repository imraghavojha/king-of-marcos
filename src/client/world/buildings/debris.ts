import * as THREE from 'three/webgpu';
import type { TierName, Vec3 } from '../../../shared/types.ts';
import type { WorldQuery } from '../../core/context.ts';
import { particleLight, softEdge } from '../../render/api.ts';
import { tsl, type Node } from '../../render/tsl.ts';
import { SHAPES, cutPanel, type PanelSpec, type Slab } from './chunks.ts';
import { seeded } from './wounds.ts';

// Loose pieces of buildings. They fall, bounce, pile up and stay. Looks only: the sim never sees them.

const LIMIT: Record<TierName, { pieces: number; puffs: number; detail: number; perFrame: number }> = {
  low: { pieces: 3000, puffs: 90, detail: 0.62, perFrame: 350 }, medium: { pieces: 7000, puffs: 160, detail: 0.8, perFrame: 600 }, high: { pieces: 14000, puffs: 260, detail: 1, perFrame: 900 },
};
const CELL = 0.5;
const NEAR = [[CELL, 0], [-CELL, 0], [0, CELL], [0, -CELL], [CELL, CELL], [-CELL, CELL], [CELL, -CELL], [-CELL, -CELL]] as const;

/** Unit shapes, about one metre across, with some irregular edges so scaled copies do not look like boxes. */
function shape(name: (typeof SHAPES)[number]): THREE.BufferGeometry {
  if (name === 'block') return new THREE.BoxGeometry(1, 1, 1);
  const r = seeded(name.length * 977);
  if (name === 'rough') {
    // A cube cut into 2 x 2 faces, corners knocked in, flat shaded.
    const g = new THREE.BoxGeometry(1, 1, 1, 2, 2, 2), p = g.attributes.position, moved = new Map<string, Vec3>();
    for (let i = 0; i < p.count; i++) {
      const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(2)).join(), edges = [p.getX(i), p.getY(i), p.getZ(i)].filter((v) => Math.abs(v) > 0.4).length;
      let v = moved.get(key);
      if (!v) { const k = 1 - (edges === 3 ? 0.12 + r() * 0.26 : edges === 2 ? r() * 0.16 : -r() * 0.05); moved.set(key, (v = [p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k])); }
      p.setXYZ(i, ...v);
    }
    const flat = g.toNonIndexed();
    flat.computeVertexNormals();
    return flat;
  }
  const sides = name === 'shard' ? 4 : 7, ring = Array.from({ length: sides }, (_, i) => { const t = ((i + (r() - 0.5) * 0.5) / sides) * Math.PI * 2, k = name === 'shard' ? 0.45 + r() * 0.2 : 0.5 + r() * 0.12; return new THREE.Vector2(Math.cos(t) * k, Math.sin(t) * k); });
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(ring), { depth: 1, bevelEnabled: false });
  g.translate(0, 0, -0.5);
  return g;
}

export class Debris {
  private readonly meshes: THREE.InstancedMesh[];
  private readonly capacity: number;
  private readonly next = SHAPES.map(() => 0);
  private readonly used = SHAPES.map(() => 0);
  // One slot per piece: position 3, velocity 3, turn 4, spin 3, size 3, floor, delay, rest 1.
  private readonly state: Float32Array[];
  private readonly live: Set<number>[];
  private readonly appearance = SHAPES.map(() => false);
  private readonly slabsOf: (readonly Slab[])[][];
  /** 1 once a piece knows the floor it lies on. */
  private readonly landed: Uint8Array[];
  private readonly piles = new Map<number, number>();
  private readonly queue: { spec: PanelSpec; seed: number; delay: number; push: Vec3; from: Vec3 | null; detail: number }[] = [];
  private readonly limit: (typeof LIMIT)[TierName];
  private readonly puffs: THREE.InstancedMesh;
  private readonly puffData: Float32Array;
  private puffNext = 0;
  private puffLive = 0;
  private readonly world: () => WorldQuery;
  private readonly gone: (building: number, panel: number) => boolean;
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly q2 = new THREE.Quaternion();
  private readonly v = new THREE.Vector3();
  private readonly s = new THREE.Vector3();

  constructor(scene: THREE.Object3D, material: THREE.Material, tier: TierName, world: () => WorldQuery, gone: (building: number, panel: number) => boolean) {
    this.world = world; this.gone = gone; this.limit = LIMIT[tier];
    this.capacity = Math.floor(this.limit.pieces / SHAPES.length);
    this.state = SHAPES.map(() => new Float32Array(this.capacity * 19));
    this.live = SHAPES.map(() => new Set());
    this.slabsOf = SHAPES.map(() => []); this.landed = SHAPES.map(() => new Uint8Array(this.capacity));
    this.meshes = SHAPES.map((name) => {
      const g = shape(name), mesh = new THREE.InstancedMesh(g, material, this.capacity);
      g.setAttribute('look', new THREE.InstancedBufferAttribute(new Float32Array(this.capacity * 4), 4));
      g.setAttribute('size', new THREE.InstancedBufferAttribute(new Float32Array(this.capacity * 3), 3));
      mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = tier !== 'low' && name !== 'shard'; mesh.receiveShadow = true;
      // The version is advanced once per moving shape below.
      scene.add(mesh);
      return mesh;
    });
    const n = this.limit.puffs, g = new THREE.PlaneGeometry(1, 1);
    // Position and size, then age, life, tone and turn.
    this.puffData = new Float32Array(n * 6);
    g.setAttribute('place', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4));
    g.setAttribute('age', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4));
    this.puffs = new THREE.InstancedMesh(g, puffMaterial(), n);
    // The shader places the puffs itself, so their matrices only have to be valid.
    for (let i = 0; i < n; i++) this.puffs.setMatrixAt(i, this.m.identity());
    this.puffs.count = 0; this.puffs.frustumCulled = false; this.puffs.renderOrder = 20;
    scene.add(this.puffs);
  }

  get moving() { return this.queue.length + this.live.reduce((n, l) => n + l.size, 0); }
  get settledCount() { return this.used.reduce((a, b) => a + b, 0) - this.live.reduce((n, l) => n + l.size, 0); }

  /** Breaks panels. `from` is where the blow landed; without it they simply fall, lowest first. */
  spawn(specs: PanelSpec[], seed: number, push: Vec3, from: Vec3 | null) {
    const r = seeded(seed), low = Math.min(...specs.map((s) => s.center[1]));
    // A whole building goes to larger pieces, so its rubble fits and stays instead of pushing itself out.
    const detail = Math.min(this.limit.detail, Math.max(0.34, (this.capacity * 1.5) / (specs.length * 26)));
    specs.forEach((spec, i) => this.queue.push({ spec, seed: (seed + i * 7919) >>> 0, push, from, detail, delay: from ? 0 : 0.05 + (spec.center[1] - low) * 0.07 + r() * 0.18 }));
    this.queue.sort((a, b) => a.delay - b.delay);
    // Dust sized to what broke, a few puffs per panel at most.
    const every = Math.max(1, Math.ceil(specs.length / (this.limit.puffs * 0.4)));
    specs.forEach((s, i) => { if (i % every === 0 && s.build !== 'glass' && s.build !== 'railing') this.puff(s.center, Math.min(Math.max(...s.half) * (from ? 0.9 : 1.6), 4.5), r, s.build.includes('ood') || s.build.startsWith('truss') ? 0.75 : 1); });
  }

  private puff(at: Vec3, size: number, r: () => number, tone: number) {
    for (let k = 0; k < 2; k++) {
      const i = this.puffNext++ % this.limit.puffs, g = this.puffs.geometry;
      (g.attributes.place.array as Float32Array).set([at[0] + (r() - 0.5) * size, at[1] + (r() - 0.5) * size * 0.6, at[2] + (r() - 0.5) * size, size * (0.8 + r() * 0.8)], i * 4);
      (g.attributes.age.array as Float32Array).set([0.001, 3.5 + r() * 4 + size, tone, r() * 6.28], i * 4);
      this.puffData.set([(r() - 0.5) * 1.6, 0.35 + r() * 0.7, (r() - 0.5) * 1.6, 0, 0, 0], i * 6);
      this.puffs.count = Math.min(this.limit.puffs, Math.max(this.puffs.count, i + 1));
    }
    this.puffLive = 12;
  }

  /** Height of the first floor, roof or deck below a point that is still there. Walls and broken panels do not count. */
  private floorUnder([x, y, z]: Vec3): number {
    for (let from = y, tries = 0; tries < 8; tries++) {
      const hit = this.world().raycast([x, from, z], [0, -1, 0], 60);
      if (!hit) return -Infinity;
      if (hit.normal[1] > 0.5 && !this.gone(hit.building, hit.panel) && hit.point[1] < y - 0.2) return hit.point[1];
      from = hit.point[1] - 0.05;
    }
    return -Infinity;
  }

  /** Where something falling from a point would come to lie. */
  private floorAt(at: Vec3, slabs: readonly Slab[]): number {
    const world = this.world();
    // The live collision grid already knows which floors are intact. The
    // stand-alone building viewer has only a terrain query and raycasts.
    let top = world.floorBelow?.(at[0], at[2], at[1] - 0.2) ?? Math.max(world.groundHeight(at[0], at[2]), this.floorUnder(at));
    for (const s of slabs) { const dx = at[0] - s.x, dz = at[2] - s.z; if (s.top > top && s.top < at[1] && Math.abs(dx * s.cos - dz * s.sin) <= s.w && Math.abs(dx * s.sin + dz * s.cos) <= s.d) top = s.top; }
    return top;
  }

  private release(job: (typeof this.queue)[number]) {
    const { spec, push, from } = job, r = seeded(job.seed ^ 0x5bd1e995), turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(spec.pitch, spec.yaw, 0, 'YXZ'));
    const chunks = cutPanel(spec, job.seed, job.detail), force = Math.hypot(...push), v = new THREE.Vector3();
    // One look down for the whole panel. The pile map does the rest.
    const ground = this.floorAt(spec.center, spec.slabs);
    const lean: Vec3 = [(r() - 0.5) * 1.4, 0, (r() - 0.5) * 1.4], tip: Vec3 = [(r() - 0.5) * 1.1, (r() - 0.5) * 0.5, (r() - 0.5) * 1.1];
    for (const c of chunks) {
      const k = SHAPES.indexOf(c.shape), i = this.next[k]++ % this.capacity, at = i * 19, a = this.state[k], mesh = this.meshes[k];
      this.used[k] = Math.max(this.used[k], i + 1);
      v.set(c.x, c.y, c.z).applyQuaternion(turn);
      a[at] = spec.center[0] + v.x; a[at + 1] = spec.center[1] + v.y; a[at + 2] = spec.center[2] + v.z;
      if (from) {
        const dx = a[at] - from[0], dy = a[at + 1] - from[1], dz = a[at + 2] - from[2], d = Math.hypot(dx, dy, dz) + 0.35, blow = Math.min(force / 40, 9) / (c.heavy * d) + 0.5;
        a[at + 3] = (push[0] / (force || 1)) * blow * (0.6 + r() * 0.8) + (dx / d) * blow * 0.35; a[at + 4] = (push[1] / (force || 1)) * blow * 0.6 + r() * 1.4 / c.heavy; a[at + 5] = (push[2] / (force || 1)) * blow * (0.6 + r() * 0.8) + (dz / d) * blow * 0.35;
      } else { a[at + 3] = lean[0] + tip[2] * -v.y * 0.5; a[at + 4] = -0.4; a[at + 5] = lean[2] + tip[0] * v.y * 0.5; }
      const own = c.spin ? this.q.copy(turn).multiply(this.q2.setFromAxisAngle(this.v.set(0, 0, 1), c.spin)) : turn;
      a[at + 6] = own.x; a[at + 7] = own.y; a[at + 8] = own.z; a[at + 9] = own.w;
      const loose = from ? 7 / c.heavy : 1.1;
      a[at + 10] = tip[0] + (r() - 0.5) * loose; a[at + 11] = tip[1] + (r() - 0.5) * loose; a[at + 12] = tip[2] + (r() - 0.5) * loose;
      a[at + 13] = c.w; a[at + 14] = c.h; a[at + 15] = c.d; a[at + 16] = ground; a[at + 17] = c.heavy; a[at + 18] = 0;
      (mesh.geometry.attributes.look.array as Float32Array).set([...c.tint, c.layer], i * 4);
      (mesh.geometry.attributes.size.array as Float32Array).set([c.w, c.h, c.d], i * 3);
      this.appearance[k] = true;
      this.live[k].add(i); this.slabsOf[k][i] = spec.slabs; this.landed[k][i] = 0;
      this.write(k, i);
    }
    return chunks.length;
  }

  private write(k: number, i: number) {
    const a = this.state[k], at = i * 19, mesh = this.meshes[k];
    // Extruded shapes are thin along z; panels say which way is thin, so swap that axis in.
    this.q.set(a[at + 6], a[at + 7], a[at + 8], a[at + 9]);
    this.s.set(a[at + 13], a[at + 14], a[at + 15]);
    if (k >= 2 && a[at + 14] < a[at + 15]) { this.q.multiply(this.q2.set(Math.SQRT1_2, 0, 0, Math.SQRT1_2)); this.s.set(a[at + 13], a[at + 15], a[at + 14]); }
    mesh.instanceMatrix.array.set(this.m.compose(this.v.set(a[at], a[at + 1], a[at + 2]), this.q, this.s).elements, i * 16);

    mesh.count = Math.max(mesh.count, i + 1);
  }

  /** Takes every piece away, for a checkpoint. */
  clear() {
    this.queue.length = 0; this.piles.clear(); this.puffLive = 0;
    this.meshes.forEach((m, k) => { m.count = 0; this.next[k] = this.used[k] = 0; this.live[k].clear(); });
  }

  update(dt: number) {
    let budget = this.limit.perFrame;
    for (const job of this.queue) job.delay -= dt;
    while (this.queue.length && this.queue[0].delay <= 0 && budget > 0) budget -= this.release(this.queue.shift()!);
    const step = Math.min(dt, 1 / 30);
    let looks = this.limit.perFrame;
    for (let k = 0; k < SHAPES.length; k++) {
      if (!this.live[k].size) continue;
      const mesh = this.meshes[k];
      if (this.appearance[k]) {
        mesh.geometry.attributes.look.needsUpdate = mesh.geometry.attributes.size.needsUpdate = true;
        this.appearance[k] = false;
      }
      const a = this.state[k], slow = Math.exp(-(SHAPES[k] === 'plate' ? 0.5 : 0.08) * step);
      let first = this.capacity, last = 0;
      for (const i of this.live[k]) {
        const at = i * 19;
        a[at + 4] -= 9.81 * step;
        first = Math.min(first, i); last = Math.max(last, i);
        a[at + 3] *= slow; a[at + 5] *= slow;
        a[at] += a[at + 3] * step; a[at + 1] += a[at + 4] * step; a[at + 2] += a[at + 5] * step;
        // Turn by the spin.
        const wx = a[at + 10] * step * 0.5, wy = a[at + 11] * step * 0.5, wz = a[at + 12] * step * 0.5, [x, y, z, w] = [a[at + 6], a[at + 7], a[at + 8], a[at + 9]];
        a[at + 6] += wx * w + wy * z - wz * y; a[at + 7] += wy * w + wz * x - wx * z; a[at + 8] += wz * w + wx * y - wy * x; a[at + 9] -= wx * x + wy * y + wz * z;
        const l = 1 / Math.hypot(a[at + 6], a[at + 7], a[at + 8], a[at + 9]);
        for (let n = 6; n < 10; n++) a[at + n] *= l;
        let cell = this.cell(a[at], a[at + 2], a[at + 16]), pile = this.piles.get(cell) ?? 0;
        const thin = Math.min(a[at + 13], a[at + 14], a[at + 15]), wide = Math.max(a[at + 13], a[at + 14], a[at + 15]), floor = a[at + 16] + pile + thin * 0.5;
        if (a[at + 1] < floor + wide * 0.12 && a[at + 4] < 0) {
          // First touch: the height under the panel may not be the height under this piece. Look again where it is now.
          if (!this.landed[k][i]) {
            if (looks-- <= 0) { a[at + 1] = Math.max(a[at + 1], floor); a[at + 4] = -0.5; this.write(k, i); continue; }
            this.landed[k][i] = 1;
            const real = this.floorAt([a[at], Math.max(a[at + 1], a[at + 16]) + 0.35, a[at + 2]], this.slabsOf[k][i]);
            if (real < a[at + 16] - 0.12) { a[at + 16] = real; this.landed[k][i] = 0; this.write(k, i); continue; }
          }
          const speed = -a[at + 4];
          a[at + 1] = Math.max(a[at + 1], floor);
          if (speed > 2.2 && a[at + 18] < 3) { this.landed[k][i] = 0; a[at + 18]++; a[at + 4] = speed * (0.1 + 0.12 / a[at + 17]); a[at + 3] *= 0.55; a[at + 5] *= 0.55; for (let n = 10; n < 13; n++) a[at + n] *= 0.6; } else {
            // Rubble does not stand in towers: a piece on a steep heap slides to the lowest cell beside it.
            let low = pile, sx = 0, sz = 0;
            for (const [dx, dz] of NEAR) { const h = this.piles.get(this.cell(a[at] + dx, a[at + 2] + dz, a[at + 16])) ?? 0; if (h < low - 0.12) { low = h; sx = dx; sz = dz; } }
            // Only a piece that may still fall is moved, because sideways can mean off the edge.
            if ((sx || sz) && a[at + 18] < 9) { a[at] += sx * (0.7 + ((i * 37) % 10) * 0.06); a[at + 2] += sz * (0.7 + ((i * 53) % 10) * 0.06); a[at + 18]++; a[at + 4] = -0.6; this.landed[k][i] = 0; this.write(k, i); continue; }
            cell = this.cell(a[at], a[at + 2], a[at + 16]); pile = this.piles.get(cell) ?? 0;
            this.rest(a, at, a[at + 16] + pile + thin * 0.5, pile, wide);
            const volume = a[at + 13] * a[at + 14] * a[at + 15];
            this.piles.set(cell, Math.min(pile + (volume / (CELL * CELL)) * 0.95, 2.2));
            this.live[k].delete(i);
          }
        }
        this.write(k, i);
      }
      // Upload the dirty interval in one operation, including slots which
      // came to rest on this frame. Gaps contain their unchanged matrices.
      mesh.instanceMatrix.addUpdateRange(first * 16, (last - first + 1) * 16);
      mesh.instanceMatrix.needsUpdate = true;
    }
    this.updatePuffs(dt);
  }

  private cell(x: number, z: number, floor: number) { return (Math.floor(x / CELL) * 73856093) ^ (Math.floor(z / CELL) * 19349663) ^ (Math.round(floor) * 83492791); }

  /** Lays a piece down on its broadest face, tilted a little by whatever lies under it. */
  private rest(a: Float32Array, at: number, floor: number, pile: number, wide: number) {
    const size = [a[at + 13], a[at + 14], a[at + 15]], thin = size.indexOf(Math.min(...size)), axis = new THREE.Vector3(thin === 0 ? 1 : 0, thin === 1 ? 1 : 0, thin === 2 ? 1 : 0);
    this.q.set(a[at + 6], a[at + 7], a[at + 8], a[at + 9]);
    axis.applyQuaternion(this.q);
    if (axis.y < 0) axis.negate();
    const lean = Math.min(pile * 0.9, 0.55), n = Math.sin(at * 12.9898) * 43758.5453, t = (n - Math.floor(n)) * Math.PI * 2;
    this.v.set(Math.cos(t) * lean, 1, Math.sin(t) * lean).normalize();
    this.q2.setFromUnitVectors(axis, this.v);
    this.q.premultiply(this.q2);
    a[at + 6] = this.q.x; a[at + 7] = this.q.y; a[at + 8] = this.q.z; a[at + 9] = this.q.w;
    a[at + 1] = floor + Math.sin(lean) * wide * 0.2;
    a.fill(0, at + 10, at + 13); a.fill(0, at + 3, at + 6);
  }

  private updatePuffs(dt: number) {
    if (this.puffLive <= 0) { this.puffs.count = 0; this.puffNext = 0; return; }
    this.puffLive -= dt;
    const place = this.puffs.geometry.attributes.place as THREE.InstancedBufferAttribute, age = this.puffs.geometry.attributes.age as THREE.InstancedBufferAttribute, p = place.array as Float32Array, g = age.array as Float32Array;
    for (let i = 0; i < this.puffs.count; i++) {
      if (g[i * 4] >= 1) continue;
      g[i * 4] = Math.min(1, g[i * 4] + dt / g[i * 4 + 1]);
      const slow = Math.exp(-g[i * 4] * 3);
      for (let n = 0; n < 3; n++) p[i * 4 + n] += this.puffData[i * 6 + n] * dt * slow;
      p[i * 4 + 3] += dt * 1.5 * slow;
    }
    place.needsUpdate = age.needsUpdate = true;
  }
}

function puffMaterial(): THREE.Material {
  const { Fn, attribute, cameraViewMatrix, cos, float, positionGeometry, sin, smoothstep, uv, varying, vec2, vec3, vec4, cameraProjectionMatrix } = tsl;
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), place: Node = attribute('place', 'vec4'), age: Node = attribute('age', 'vec4');
  void cameraProjectionMatrix; void vec4;
  const right = vec3(cameraViewMatrix.element(0).x, cameraViewMatrix.element(1).x, cameraViewMatrix.element(2).x), up = vec3(cameraViewMatrix.element(0).y, cameraViewMatrix.element(1).y, cameraViewMatrix.element(2).y);
  m.positionNode = Fn(() => { const c = cos(age.w), s = sin(age.w), q = positionGeometry.xy, t = vec2(q.x.mul(c).sub(q.y.mul(s)), q.x.mul(s).add(q.y.mul(c))).mul(place.w); return place.xyz.add(right.mul(t.x)).add(up.mul(t.y)); })();
  const life = varying(age.x), tone = varying(age.z);
  m.colorNode = particleLight(vec3(0.62, 0.57, 0.5).mul(tone), { thickness: 0.45 });
  m.opacityNode = Fn(() => {
    const d = uv().sub(0.5).length().mul(2), a = uv().mul(5.3).add(life.mul(2)), lumps = sin(a.x.mul(2.1).add(sin(a.y.mul(1.7)))).mul(sin(a.y.mul(2.3).add(sin(a.x.mul(1.3))))).mul(0.22).add(0.78);
    return smoothstep(1, 0.15, d.add(lumps.oneMinus())).mul(smoothstep(0, 0.05, life)).mul(float(1).sub(life).pow(1.6)).mul(0.5).mul(softEdge(0.8));
  })();
  return m;
}
