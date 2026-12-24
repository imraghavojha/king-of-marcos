import * as THREE from 'three/webgpu';
import type { BuildId } from '../../../shared/city.ts';
import type { TierName, Vec3 } from '../../../shared/types.ts';
import type { WorldQuery } from '../../core/context.ts';
import { particleLight, softEdge, surfaceNoise } from '../../render/api.ts';
import { tsl, type Node } from '../../render/tsl.ts';
import { SHAPES, cutPanel, type PanelSpec, type Shape, type Slab } from './chunks.ts';
import { seeded } from './wounds.ts';

// Loose pieces of buildings. They fall, topple, pile up and stay. Looks only: the sim never sees them.

const LIMIT: Record<TierName, { pieces: number; puffs: number; detail: number; perFrame: number }> = {
  low: { pieces: 3000, puffs: 90, detail: 0.62, perFrame: 350 }, medium: { pieces: 8000, puffs: 160, detail: 0.8, perFrame: 600 }, high: { pieces: 16000, puffs: 260, detail: 1, perFrame: 900 },
};
/** How the pieces are shared out between the shapes. */
const SHARE: Record<Shape, number> = { block: 0.09, rough: 0.15, board: 0.2, flake: 0.21, shard: 0.17, brick: 0.12, courses: 0.06 };
/** Cells of the height map of the rubble. */
const CELL = 0.4;
const NEAR = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
/** Values per piece: position 3, velocity 3, turn 4, spin 3, size 3, floor, weight class, bounces, seconds it has been toppling (0: it falls), turn it topples to 4, height it topples to, height it cannot rise above. */
const STRIDE = 26;

/** Called when something heavy comes down, for sound: at most a few in a picture, the heaviest first. The position is borrowed. */
export type Knock = (what: 'wood' | 'stone' | 'brick' | 'plaster' | 'glass' | 'metal', at: Vec3, kilograms: number, speed: number) => void;
export const knocks = new Set<Knock>();
const SOUND: Record<Shape, Parameters<Knock>[0]> = { block: 'metal', rough: 'stone', board: 'wood', flake: 'plaster', shard: 'glass', brick: 'brick', courses: 'brick' };
const DENSITY: Record<Shape, number> = { block: 1600, rough: 2200, board: 550, flake: 750, shard: 2500, brick: 1800, courses: 1800 };

/** What comes out of a wall when it breaks. */
function dustOf(build: BuildId): Vec3 {
  switch (build) {
    case 'brick': case 'studBrick': return [0.5, 0.36, 0.29];
    case 'limestone': case 'studStone': return [0.62, 0.56, 0.46];
    case 'block': case 'concrete': case 'tiltUp': case 'slab': case 'steelDeck': return [0.5, 0.485, 0.455];
    case 'woodDoor': case 'woodPost': case 'woodFloor': case 'trussShingle': case 'trussTile': case 'trussMetal': return [0.42, 0.36, 0.28];
    default: return [0.6, 0.575, 0.53];
  }
}

/** Unit shapes, about one metre across, with irregular edges so scaled copies do not look like boxes. Boards run along y. */
function shape(name: Shape): THREE.BufferGeometry {
  if (name === 'block') return new THREE.BoxGeometry(1, 1, 1);
  const r = seeded(name.length * 977);
  if (name === 'rough' || name === 'brick') {
    // A cube cut into 2 x 2 faces, corners knocked in, flat shaded. A brick only loses a little at its corners.
    const parts = name === 'brick' ? 1 : 2, k0 = name === 'brick' ? 0.3 : 1;
    const g = new THREE.BoxGeometry(1, 1, 1, parts, parts, parts), p = g.attributes.position, moved = new Map<string, Vec3>();
    for (let i = 0; i < p.count; i++) {
      const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(2)).join(), edges = [p.getX(i), p.getY(i), p.getZ(i)].filter((v) => Math.abs(v) > 0.4).length;
      let v = moved.get(key);
      if (!v) { const k = 1 - k0 * (edges === 3 ? 0.12 + r() * 0.26 : edges === 2 ? r() * 0.16 : -r() * 0.05); moved.set(key, (v = [p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k])); }
      p.setXYZ(i, ...v);
    }
    const flat = g.toNonIndexed();
    flat.computeVertexNormals();
    return flat;
  }
  const line: [number, number][] = [];
  if (name === 'board') {
    // Snapped across the grain: long splinters at both ends, clean edges along it.
    for (const [x, y] of [[-0.5, -0.47], [-0.34, -0.485], [-0.26, -0.455], [0.08, -0.5], [0.16, -0.462], [0.5, -0.478], [0.5, 0.462], [0.22, 0.448], [0.1, 0.5], [-0.02, 0.47], [-0.36, 0.488], [-0.5, 0.455]]) line.push([x, y]);
  } else if (name === 'flake') {
    // Almost a rectangle, so that neighbours still fit, with an edge that wanders.
    for (let side = 0; side < 4; side++) for (let k = 0; k < 3; k++) {
      // Corners go first, so each one is cut off by a different amount.
      const t = k ? -0.5 + (k + (r() - 0.5) * 0.5) / 3 : -0.5 + 0.05 + r() * 0.13, o = 0.5 - (k ? r() * 0.055 : r() * 0.03);
      line.push(side === 0 ? [t, -o] : side === 1 ? [o, t] : side === 2 ? [-t, o] : [-o, -t]);
    }
  } else if (name === 'courses') {
    // Three courses, each set off by half a brick.
    for (const [x, y] of [[-0.46, -0.5], [0.29, -0.5], [0.29, -0.17], [0.5, -0.17], [0.5, 0.17], [0.24, 0.17], [0.24, 0.5], [-0.5, 0.5], [-0.5, 0.17], [-0.27, 0.17], [-0.27, -0.17], [-0.46, -0.17]]) line.push([x, y]);
  } else for (const [x, y] of [[-0.5, -0.38], [0.36, -0.5], [0.5, 0.16], [-0.12, 0.5]]) line.push([x, y]);
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(line.map(([x, y]) => new THREE.Vector2(x, y))), { depth: 1, bevelEnabled: false });
  g.translate(0, 0, -0.5);
  return g;
}

interface Spot { ground: number; pile: number; /** From this height down it is known that nothing lies in between. */ seen: number }

export class Debris {
  private readonly meshes: THREE.InstancedMesh[];
  private readonly capacity: number[];
  private readonly next = SHAPES.map(() => 0);
  private readonly used = SHAPES.map(() => 0);
  private readonly state: Float32Array[];
  private readonly live: Set<number>[];
  private readonly appearance = SHAPES.map(() => false);
  private readonly slabsOf: (readonly Slab[])[][];
  /** What lies under each cell: the ground, a floor or the roof of a car, and how high the rubble reaches on it. One entry for every storey. */
  private readonly cells = new Map<number, Spot[]>();
  private probes = 0;
  private readonly queue: { spec: PanelSpec; seed: number; delay: number; push: Vec3; from: Vec3 | null; detail: number }[] = [];
  private readonly limit: (typeof LIMIT)[TierName];
  private readonly puffs: THREE.InstancedMesh;
  private readonly puffData: Float32Array;
  private puffNext = 0;
  private puffLive = 0;
  private readonly world: () => WorldQuery;
  private readonly gone: (building: number, panel: number) => boolean;
  /** Next resting piece to be asked whether its floor is still there. */
  private sweep = 0;
  private readonly loud: { k: Shape; at: Vec3; kg: number; speed: number }[] = [];
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly q2 = new THREE.Quaternion();
  private readonly v = new THREE.Vector3();
  private readonly s = new THREE.Vector3();
  private readonly u = new THREE.Vector3();
  private readonly w = new THREE.Vector3();
  private readonly n = new THREE.Vector3();

  constructor(scene: THREE.Object3D, material: THREE.Material, tier: TierName, world: () => WorldQuery, gone: (building: number, panel: number) => boolean) {
    this.world = world; this.gone = gone; this.limit = LIMIT[tier];
    this.capacity = SHAPES.map((name) => Math.floor(this.limit.pieces * SHARE[name]));
    this.state = this.capacity.map((n) => new Float32Array(n * STRIDE));
    this.live = SHAPES.map(() => new Set());
    this.slabsOf = SHAPES.map(() => []);
    // Glass is nothing but edges and reflections. It lies there and glitters.
    const glass = new THREE.MeshStandardMaterial({ name: 'loose glass', color: 0xa8c0ba, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.36, depthWrite: false, side: THREE.DoubleSide });
    this.meshes = SHAPES.map((name, k) => {
      const g = shape(name), n = this.capacity[k], mesh = new THREE.InstancedMesh(g, name === 'shard' ? glass : material, n);
      g.setAttribute('look', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4));
      g.setAttribute('size', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3));
      mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = tier !== 'low' && name !== 'shard' && name !== 'brick'; mesh.receiveShadow = true;
      // The version is advanced once per moving shape below.
      scene.add(mesh);
      return mesh;
    });
    const n = this.limit.puffs, g = new THREE.PlaneGeometry(1, 1);
    // Position and size, then age, life, tone and turn. The colour of what broke comes by itself.
    this.puffData = new Float32Array(n * 6);
    g.setAttribute('place', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4));
    g.setAttribute('age', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4));
    g.setAttribute('stuff', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3));
    this.puffs = new THREE.InstancedMesh(g, puffMaterial(), n);
    // The shader places the puffs itself, so their matrices only have to be valid.
    for (let i = 0; i < n; i++) this.puffs.setMatrixAt(i, this.m.identity());
    this.puffs.count = 0; this.puffs.frustumCulled = false; this.puffs.renderOrder = 20;
    scene.add(this.puffs);
  }

  get moving() { return this.queue.length + this.live.reduce((n, l) => n + l.size, 0); }
  get settledCount() { return this.used.reduce((a, b) => a + b, 0) - this.live.reduce((n, l) => n + l.size, 0); }

  /** Breaks panels. `from` is where the blow landed; without it they simply fall, lowest first. */
  spawn(specs: PanelSpec[], seed: number, push: Vec3, from: Vec3 | null, dusty = true) {
    const r = seeded(seed), low = Math.min(...specs.map((s) => s.center[1]));
    // A whole building goes to larger pieces, so its rubble fits and stays instead of pushing itself out.
    const detail = Math.min(this.limit.detail, Math.max(0.34, (this.limit.pieces * 0.4) / (specs.length * 95)));
    specs.forEach((spec, i) => this.queue.push({ spec, seed: (seed + i * 7919) >>> 0, push, from, detail, delay: from ? 0 : 0.05 + (spec.center[1] - low) * 0.07 + r() * 0.18 }));
    this.queue.sort((a, b) => a.delay - b.delay);
    // Dust sized to what broke, a few puffs per panel at most.
    const every = Math.max(1, Math.ceil(specs.length / (this.limit.puffs * 0.3)));
    if (dusty) specs.forEach((s, i) => { if (i % every === 0 && s.build !== 'glass' && s.build !== 'railing') this.puff(s.center, Math.min(Math.max(...s.half) * (from ? 0.8 : 1.2), 3), r, dustOf(s.build)); });
  }

  /** The same, for a wall that only loses some of its skin: `share` of the pieces nearest to a point. It stands on. */
  shed(spec: PanelSpec, seed: number, at: Vec3, out: Vec3, most: number) { this.release({ spec, seed, delay: 0, push: out, from: at, detail: 1 }, most); }

  private puff(at: Vec3, size: number, r: () => number, stuff: Vec3, count = 2, up = 1) {
    for (let k = 0; k < count; k++) {
      const i = this.puffNext++ % this.limit.puffs, g = this.puffs.geometry;
      (g.attributes.place.array as Float32Array).set([at[0] + (r() - 0.5) * size, at[1] + (r() - 0.5) * size * 0.6, at[2] + (r() - 0.5) * size, size * (0.8 + r() * 0.8)], i * 4);
      // Thick for a second, then one sees through it. What stays standing is the point of the picture.
      (g.attributes.age.array as Float32Array).set([0.001, 1.9 + r() * 2.1 + size * 0.5, 1, r() * 6.28], i * 4);
      (g.attributes.stuff.array as Float32Array).set(stuff, i * 3);
      this.puffData.set([(r() - 0.5) * 2.6 * up, (0.25 + r() * 0.6) * up, (r() - 0.5) * 2.6 * up, 0, 0, 0], i * 6);
      this.puffs.count = Math.min(this.limit.puffs, Math.max(this.puffs.count, i + 1));
    }
    this.puffLive = 8;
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

  private release(job: (typeof this.queue)[number], most = Infinity) {
    const { spec, push, from } = job, r = seeded(job.seed ^ 0x5bd1e995), turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(spec.pitch, spec.yaw, 0, 'YXZ'));
    let chunks = cutPanel(spec, job.seed, job.detail);
    const force = Math.hypot(...push), { v, q, q2 } = this, flat = spec.kind === 'floor' || spec.kind === 'roof' || spec.kind === 'stair';
    if (chunks.length > most && from) {
      // Only the skin round the blow.
      v.set(from[0] - spec.center[0], from[1] - spec.center[1], from[2] - spec.center[2]).applyQuaternion(q.copy(turn).invert());
      const { x, y, z } = v; chunks = chunks.map((c) => ({ c, d: Math.hypot(c.x - x, c.y - y, (c.z - z) * 6) })).sort((a, b) => a.d - b.d).slice(0, most).map(({ c }) => c);
    }
    // One look down for the whole panel. The pile map does the rest.
    const ground = this.floorAt(spec.center, spec.slabs);
    // A roof or an upper floor close above the wall. Nothing flies up through it.
    const crown = spec.center[1] + (flat ? 0 : spec.half[1]), sx0 = Math.sin(spec.yaw) * 0.6, sz0 = Math.cos(spec.yaw) * 0.6, over = Math.max(this.floorAt([spec.center[0] + sx0, crown + 2.4, spec.center[2] + sz0], spec.slabs), this.floorAt([spec.center[0] - sx0, crown + 2.4, spec.center[2] - sz0], spec.slabs)), lid = !flat && over > crown - 0.15 ? Math.max(crown, over - 0.2) : Infinity;
    const lx = (r() - 0.5) * 1.4, lz = (r() - 0.5) * 1.4, tx = (r() - 0.5) * 1.1, ty = (r() - 0.5) * 0.5, tz = (r() - 0.5) * 1.1;
    for (const c of chunks) {
      const k = SHAPES.indexOf(c.shape), i = this.next[k]++ % this.capacity[k], at = i * STRIDE, a = this.state[k], mesh = this.meshes[k];
      this.used[k] = Math.max(this.used[k], i + 1);
      v.set(c.x, c.y, c.z).applyQuaternion(turn);
      a[at] = spec.center[0] + v.x; a[at + 1] = spec.center[1] + v.y; a[at + 2] = spec.center[2] + v.z;
      if (from) {
        const dx = a[at] - from[0], dy = a[at + 1] - from[1], dz = a[at + 2] - from[2], d = Math.hypot(dx, dy, dz) + 0.35, blow = Math.min(force / 40, 9) / (c.heavy * d) + 0.5;
        a[at + 3] = (push[0] / (force || 1)) * blow * (0.6 + r() * 0.8) + (dx / d) * blow * 0.35; a[at + 4] = (push[1] / (force || 1)) * blow * 0.6 + r() * 1.4 / c.heavy; a[at + 5] = (push[2] / (force || 1)) * blow * (0.6 + r() * 0.8) + (dz / d) * blow * 0.35;
      } else { a[at + 3] = lx + tz * -v.y * 0.5; a[at + 4] = -0.4; a[at + 5] = lz + tx * v.y * 0.5; }
      // Shapes are thin along z and boards long along y, in walls and floors alike.
      let sx = c.w, sy = flat ? c.d : c.h, sz = flat ? c.h : c.d;
      q.copy(turn);
      if (flat) q.multiply(q2.set(Math.SQRT1_2, 0, 0, Math.SQRT1_2));
      let spin = c.spin;
      if (c.shape === 'board' && sx > sy) { spin += Math.PI / 2; [sx, sy] = [sy, sx]; }
      if (spin) q.multiply(q2.set(0, 0, Math.sin(spin / 2), Math.cos(spin / 2)));
      a[at + 6] = q.x; a[at + 7] = q.y; a[at + 8] = q.z; a[at + 9] = q.w;
      const loose = from ? 7 / c.heavy : 1.1;
      a[at + 10] = tx + (r() - 0.5) * loose; a[at + 11] = ty + (r() - 0.5) * loose; a[at + 12] = tz + (r() - 0.5) * loose;
      a[at + 13] = sx; a[at + 14] = sy; a[at + 15] = sz; a[at + 16] = ground; a[at + 17] = c.heavy; a[at + 18] = a[at + 19] = 0; a[at + 25] = lid;
      const look = mesh.geometry.attributes.look.array as Float32Array, size = mesh.geometry.attributes.size.array as Float32Array;
      look[i * 4] = c.tint[0]; look[i * 4 + 1] = c.tint[1]; look[i * 4 + 2] = c.tint[2]; look[i * 4 + 3] = c.layer;
      size[i * 3] = sx; size[i * 3 + 1] = sy; size[i * 3 + 2] = sz;
      this.appearance[k] = true;
      this.live[k].add(i); this.slabsOf[k][i] = spec.slabs;
      this.write(k, i);
    }
    return chunks.length;
  }

  private write(k: number, i: number) {
    const a = this.state[k], at = i * STRIDE, e = this.meshes[k].instanceMatrix.array as Float32Array, o = i * 16;
    const x = a[at + 6], y = a[at + 7], z = a[at + 8], w = a[at + 9], sx = a[at + 13], sy = a[at + 14], sz = a[at + 15];
    e[o] = (1 - 2 * (y * y + z * z)) * sx; e[o + 1] = 2 * (x * y + z * w) * sx; e[o + 2] = 2 * (x * z - y * w) * sx; e[o + 3] = 0;
    e[o + 4] = 2 * (x * y - z * w) * sy; e[o + 5] = (1 - 2 * (x * x + z * z)) * sy; e[o + 6] = 2 * (y * z + x * w) * sy; e[o + 7] = 0;
    e[o + 8] = 2 * (x * z + y * w) * sz; e[o + 9] = 2 * (y * z - x * w) * sz; e[o + 10] = (1 - 2 * (x * x + y * y)) * sz; e[o + 11] = 0;
    e[o + 12] = a[at]; e[o + 13] = a[at + 1]; e[o + 14] = a[at + 2]; e[o + 15] = 1;
    if (this.meshes[k].count <= i) this.meshes[k].count = i + 1;
  }

  /** Takes every piece away, for a checkpoint. */
  clear() {
    this.queue.length = 0; this.cells.clear(); this.puffLive = 0; this.sweep = 0;
    this.meshes.forEach((m, k) => { m.count = 0; this.next[k] = this.used[k] = 0; this.live[k].clear(); });
  }

  update(dt: number) {
    let budget = this.limit.perFrame;
    for (const job of this.queue) job.delay -= dt;
    while (this.queue.length && this.queue[0].delay <= 0 && budget > 0) budget -= this.release(this.queue.shift()!);
    const step = Math.min(dt, 1 / 30);
    this.probes = this.limit.perFrame;
    this.loud.length = 0;
    this.undermined();
    for (let k = 0; k < SHAPES.length; k++) {
      if (!this.live[k].size) continue;
      const mesh = this.meshes[k];
      if (this.appearance[k]) {
        mesh.geometry.attributes.look.needsUpdate = mesh.geometry.attributes.size.needsUpdate = true;
        this.appearance[k] = false;
      }
      const a = this.state[k], light = SHAPES[k] === 'flake' || SHAPES[k] === 'shard', slow = Math.exp(-(light ? 0.5 : 0.08) * step);
      let first = this.capacity[k], last = 0;
      for (const i of this.live[k]) {
        const at = i * STRIDE;
        if (i < first) first = i;
        if (i > last) last = i;
        if (a[at + 19] > 0) { if (this.topple(a, at, step)) this.live[k].delete(i); this.write(k, i); continue; }
        a[at + 4] -= 9.81 * step;
        a[at + 3] *= slow; a[at + 5] *= slow;
        a[at] += a[at + 3] * step; a[at + 1] += a[at + 4] * step; a[at + 2] += a[at + 5] * step;
        // Turn by the spin.
        const wx = a[at + 10] * step * 0.5, wy = a[at + 11] * step * 0.5, wz = a[at + 12] * step * 0.5, x = a[at + 6], y = a[at + 7], z = a[at + 8], w = a[at + 9];
        a[at + 6] += wx * w + wy * z - wz * y; a[at + 7] += wy * w + wz * x - wx * z; a[at + 8] += wz * w + wx * y - wy * x; a[at + 9] -= wx * x + wy * y + wz * z;
        const l = 1 / Math.hypot(a[at + 6], a[at + 7], a[at + 8], a[at + 9]);
        for (let n = 6; n < 10; n++) a[at + n] *= l;
        // It touches down with its lowest corner, not with its middle.
        const tall = this.tall(a, at);
        if (a[at + 4] > 0 && a[at + 1] + tall > a[at + 25]) { a[at + 1] = Math.min(a[at + 1], Math.max(a[at + 25] - tall, a[at + 1] - a[at + 4] * step)); a[at + 4] = 0; }
        const low = a[at + 1] - tall;
        // High above everything known there is nothing to ask.
        if (a[at + 4] < 0 && low < a[at + 16] + 3) {
          // Only what was under it a moment ago can stop it. The edge of the roof above a falling wall is not its floor.
          const spot = this.spot(a[at], a[at + 2], low - a[at + 4] * step + 0.06, this.slabsOf[k][i]), floor = spot.ground + spot.pile;
          a[at + 16] = spot.ground;
          if (low >= floor) { this.write(k, i); continue; }
          const speed = -a[at + 4], kg = a[at + 13] * a[at + 14] * a[at + 15] * DENSITY[SHAPES[k]];
          a[at + 1] = Math.max(a[at + 1], floor + tall);
          if (speed > 2.5 && kg > 6 && this.loud.length < 64) this.loud.push({ k: SHAPES[k], at: [a[at], floor, a[at + 2]], kg, speed });
          if (speed > 2.6 && a[at + 18] < 2) {
            a[at + 18]++; a[at + 4] = speed * (0.08 + 0.1 / a[at + 17]); a[at + 3] *= 0.6; a[at + 5] *= 0.6;
            // The end that hit is held, the rest goes on: it begins to turn over.
            for (let n = 10; n < 13; n++) a[at + n] *= 0.7;
            a[at + 10] += a[at + 5] * 0.5; a[at + 12] -= a[at + 3] * 0.5;
          } else this.settle(a, at, this.slabsOf[k][i]);
        }
        this.write(k, i);
      }
      // Upload the dirty interval in one operation, including slots which
      // came to rest on this frame. Gaps contain their unchanged matrices.
      mesh.instanceMatrix.addUpdateRange(first * 16, (last - first + 1) * 16);
      mesh.instanceMatrix.needsUpdate = true;
    }
    this.report();
    this.updatePuffs(dt);
  }

  /** Dust and noise of the heaviest landings in this picture. */
  private report() {
    if (!this.loud.length) return;
    this.loud.sort((a, b) => b.kg * b.speed - a.kg * a.speed);
    for (let i = 0; i < Math.min(5, this.loud.length); i++) {
      const { k, at, kg, speed } = this.loud[i];
      for (const hear of knocks) hear(SOUND[k], at, kg, speed);
      if (i < 2 && kg > 14) this.puff([at[0], at[1] + 0.15, at[2]], Math.min(1.3, 0.35 + kg * 0.008), Math.random, k === 'board' ? [0.46, 0.4, 0.32] : k === 'brick' || k === 'courses' ? [0.5, 0.38, 0.31] : [0.56, 0.535, 0.49], 1, 0.7);
    }
  }

  /** The surface under a point. Asks the world only once for each cell and storey. */
  private spot(x: number, z: number, y: number, slabs: readonly Slab[]): Spot {
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL), id = (cx * 73856093) ^ (cz * 19349663);
    let list = this.cells.get(id), best: Spot | null = null;
    if (list) for (const s of list) if (s.ground <= y && (!best || s.ground > best.ground)) best = s;
    if (best && (y <= best.seen || this.probes <= 0)) return best;
    this.probes--;
    // In the middle of the cell, so that whoever asks first does not matter.
    const mx = (cx + 0.5) * CELL, mz = (cz + 0.5) * CELL, found = this.floorAt([mx, y + 0.2, mz], slabs), ground = Number.isFinite(found) ? found : this.world().groundHeight(mx, mz);
    if (best && Math.abs(best.ground - ground) < 0.1) { best.seen = y; return best; }
    const made = { ground, pile: 0, seen: y };
    if (!list) this.cells.set(id, (list = []));
    list.push(made);
    return made;
  }

  /** Half the height a piece takes up as it is turned now. */
  private tall(a: Float32Array, at: number, o = 6) {
    const x = a[at + o], y = a[at + o + 1], z = a[at + o + 2], w = a[at + o + 3];
    return 0.5 * (Math.abs(2 * (x * y + z * w)) * a[at + 13] + Math.abs(1 - 2 * (x * x + z * z)) * a[at + 14] + Math.abs(2 * (y * z - x * w)) * a[at + 15]);
  }

  /** How high the ground or the rubble reaches there, for something at height y. A step of a foot is still in reach. */
  private top(x: number, z: number, y: number, slabs: readonly Slab[]) { const s = this.spot(x, z, y + 0.35, slabs); return s.ground + s.pile; }

  /** How something is carried along one line through its middle: height there and slope. It lies on the two points that hold it on either side. */
  private bear(x: number, z: number, y: number, ux: number, uz: number, reach: number, slabs: readonly Slab[], out: [height: number, slope: number]) {
    const h0 = this.top(x, z, y, slabs), lift = h0 + 0.25 + reach * 0.8;
    out[0] = h0; out[1] = 0;
    if (reach < CELL * 0.6) return;
    const n = Math.min(5, Math.ceil(reach / CELL)), part = reach / n, h = this.line;
    for (let i = -n; i <= n; i++) h[i + n] = i ? this.top(x + ux * part * i, z + uz * part * i, lift, slabs) : h0;
    let held = false;
    for (let i = -n; i < 0; i++) for (let j = 1; j <= n; j++) {
      const slope = (h[j + n] - h[i + n]) / ((j - i) * part), middle = h[i + n] - slope * i * part;
      if (middle > out[0] - 1e-4) { out[0] = middle; out[1] = slope; held = true; }
    }
    // Balanced on one point it tips to the lower side until something there stops it.
    if (!held) {
      let left = -Infinity, right = -Infinity;
      for (let i = 1; i <= n; i++) { left = Math.max(left, (h[n - i] - h0) / (i * part)); right = Math.max(right, (h[n + i] - h0) / (i * part)); }
      out[1] = left < right ? -left : right;
      if (left < right) out[1] = -left;
    }
    out[1] = Math.max(-1.3, Math.min(1.3, out[1]));
  }
  private readonly line = new Float64Array(11);
  private readonly along: [number, number] = [0, 0];
  private readonly across: [number, number] = [0, 0];

  /** Finds how a piece will lie, and lets it topple there. What it adds to the pile counts from now on. */
  private settle(a: Float32Array, at: number, slabs: readonly Slab[]) {
    const { q, u, v, w, n } = this, size = [a[at + 13], a[at + 14], a[at + 15]], thin = size.indexOf(Math.min(...size)), long = size.indexOf(Math.max(...size)) === thin ? (thin + 1) % 3 : size.indexOf(Math.max(...size)), mid = 3 - thin - long;
    q.set(a[at + 6], a[at + 7], a[at + 8], a[at + 9]);
    u.set(long === 0 ? 1 : 0, long === 1 ? 1 : 0, long === 2 ? 1 : 0).applyQuaternion(q);
    const seed = Math.sin(at * 12.9898 + a[at]) * 43758.5453, dice = seed - Math.floor(seed);
    if (Math.hypot(u.x, u.z) < 0.15) u.set(Math.cos(dice * 6.28), 0, Math.sin(dice * 6.28));
    u.y = 0; u.normalize();
    const vx = -u.z, vz = u.x, L = size[long] / 2, M = size[mid] / 2, y = a[at + 1];
    // Rubble does not stand in towers: something small slides down the side of a steep heap first.
    if (L < 0.5) {
      const here = this.top(a[at], a[at + 2], y, slabs); let low = here, sx = 0, sz = 0;
      for (const [dx, dz] of NEAR) { const h = this.top(a[at] + dx * CELL, a[at + 2] + dz * CELL, here + 0.3, slabs); if (h < low - 0.1) { low = h; sx = dx; sz = dz; } }
      if ((sx || sz) && a[at + 18] < 6) { a[at + 3] = sx * 1.6; a[at + 5] = sz * 1.6; a[at + 4] = -0.4; a[at + 18]++; a[at + 1] += 0.02; a[at + 10] = sz * 5; a[at + 12] = -sx * 5; return; }
    }
    this.bear(a[at], a[at + 2], y, u.x, u.z, L * 0.96, slabs, this.along);
    this.bear(a[at], a[at + 2], y, vx, vz, M * 0.96, slabs, this.across);
    const height = Math.max(this.along[0], this.across[0]), rough = L < 0.6 ? 0.22 : 0.05, su = this.along[1] + (dice - 0.5) * rough, sv = this.across[1] + (((dice * 7.3) % 1) - 0.5) * rough;
    // Its own axes when it lies: along, up and across.
    u.set(u.x, su, u.z).normalize(); w.set(vx, sv, vz); n.crossVectors(w, u).normalize(); if (n.y < 0) n.negate(); w.crossVectors(u, n);
    // Whichever of its two faces is nearer goes down.
    v.set(thin === 0 ? 1 : 0, thin === 1 ? 1 : 0, thin === 2 ? 1 : 0).applyQuaternion(q);
    if (v.dot(n) < 0) { n.negate(); w.negate(); }
    const axes: THREE.Vector3[] = []; axes[long] = u; axes[thin] = n; axes[mid] = w;
    // Three axes in this order must be right-handed, or the piece would be turned inside out.
    if (this.s.crossVectors(axes[0], axes[1]).dot(axes[2]) < 0) w.negate();
    this.q2.setFromRotationMatrix(this.m.makeBasis(axes[0], axes[1], axes[2]));
    if (this.q2.dot(q) < 0) this.q2.set(-this.q2.x, -this.q2.y, -this.q2.z, -this.q2.w);
    a[at + 20] = this.q2.x; a[at + 21] = this.q2.y; a[at + 22] = this.q2.z; a[at + 23] = this.q2.w;
    a[at + 24] = height + size[thin] / 2; a[at + 19] = 0.001;
    a[at + 3] *= 0.4; a[at + 5] *= 0.4;
    this.heap(a[at], a[at + 2], u.x, u.z, L, M, height, size[0] * size[1] * size[2], slabs);
  }

  /** Spreads a volume over what a piece covers. Whatever gets steeper than rubble can stand runs down, off the roof of a car as well. */
  private heap(x: number, z: number, ux: number, uz: number, L: number, M: number, height: number, volume: number, slabs: readonly Slab[]) {
    const nu = Math.max(1, Math.round((2 * L) / CELL)), nv = Math.max(1, Math.round((2 * M) / CELL)), each = (volume / (nu * nv * CELL * CELL)) * 1.7, l = Math.hypot(ux, uz) || 1, ax = ux / l, az = uz / l;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const s = ((i + 0.5) / nu - 0.5) * 2 * L, t = ((j + 0.5) / nv - 0.5) * 2 * M;
      let cx = x + ax * s - az * t, cz = z + az * s + ax * t, more = each, y = height + 0.3 + L;
      for (let n = 0; n < 6; n++) {
        const here = this.spot(cx, cz, y + 0.35, slabs), h = here.ground + here.pile + more; let low = h, dx = 0, dz = 0;
        for (const [ex, ez] of NEAR) { const o = this.top(cx + ex * CELL, cz + ez * CELL, h, slabs); if (o < low) { low = o; dx = ex; dz = ez; } }
        const spill = Math.min(here.pile + more, h - low > 0.28 ? (h - low - 0.28) / 2 : 0);
        here.pile += more - spill;
        if (spill < 0.01) break;
        cx += dx * CELL; cz += dz * CELL; more = spill; y = h;
      }
    }
  }

  /** One step of falling over onto its face. True once it lies. */
  private topple(a: Float32Array, at: number, dt: number) {
    const { q, q2 } = this, age = (a[at + 19] += dt);
    q.set(a[at + 6], a[at + 7], a[at + 8], a[at + 9]); q2.set(a[at + 20], a[at + 21], a[at + 22], a[at + 23]);
    // Slowly at first and then faster, as anything does that tips over. What is long takes longer.
    const long = Math.max(a[at + 13], a[at + 14], a[at + 15]), rate = (3 + age * 46) / Math.sqrt(0.5 + long);
    q.slerp(q2, 1 - Math.exp(-rate * dt));
    const left = 1 - Math.abs(q.dot(q2)), done = left < 0.00004 || age > 1.6;
    if (done) q.copy(q2);
    a[at + 6] = q.x; a[at + 7] = q.y; a[at + 8] = q.z; a[at + 9] = q.w;
    a[at + 3] *= Math.exp(-7 * dt); a[at + 5] *= Math.exp(-7 * dt);
    a[at] += a[at + 3] * dt; a[at + 2] += a[at + 5] * dt;
    // Its lowest corner stays on the ground the whole way.
    a[at + 1] = a[at + 24] + Math.max(0, this.tall(a, at) - this.tall(a, at, 20));
    if (done) a.fill(0, at + 3, at + 6), a.fill(0, at + 10, at + 13), (a[at + 19] = 0);
    return done;
  }

  /** Looks at a few resting pieces in every picture. If the floor under one has gone, it falls on. */
  private undermined() {
    const total = this.used.reduce((n, u) => n + u, 0);
    for (let n = Math.min(24, total); n > 0; n--) {
      let i = this.sweep++ % total, k = 0;
      while (i >= this.used[k]) i -= this.used[k++];
      if (this.live[k].has(i)) continue;
      const a = this.state[k], at = i * STRIDE, floor = this.floorAt([a[at], a[at + 1] + 0.3, a[at + 2]], this.slabsOf[k][i]);
      if (floor > a[at + 16] - 0.2 || !Number.isFinite(floor)) continue;
      this.cells.delete((Math.floor(a[at] / CELL) * 73856093) ^ (Math.floor(a[at + 2] / CELL) * 19349663));
      a[at + 16] = floor; a[at + 18] = a[at + 19] = 0; a[at + 4] = -0.1;
      this.live[k].add(i);
    }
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
    place.needsUpdate = age.needsUpdate = this.puffs.geometry.attributes.stuff.needsUpdate = true;
  }
}

function puffMaterial(): THREE.Material {
  const { Fn, attribute, cameraViewMatrix, cos, float, positionGeometry, sin, smoothstep, uv, varying, vec2, vec3, vec4, cameraProjectionMatrix } = tsl;
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), place: Node = attribute('place', 'vec4'), age: Node = attribute('age', 'vec4');
  void cameraProjectionMatrix; void vec4;
  const right = vec3(cameraViewMatrix.element(0).x, cameraViewMatrix.element(1).x, cameraViewMatrix.element(2).x), up = vec3(cameraViewMatrix.element(0).y, cameraViewMatrix.element(1).y, cameraViewMatrix.element(2).y);
  m.positionNode = Fn(() => { const c = cos(age.w), s = sin(age.w), q = positionGeometry.xy, t = vec2(q.x.mul(c).sub(q.y.mul(s)), q.x.mul(s).add(q.y.mul(c))).mul(place.w); return place.xyz.add(right.mul(t.x)).add(up.mul(t.y)); })();
  m.userData.lean = { kind: 'dust' };
  const life = varying(age.x), stuff = varying(attribute('stuff', 'vec3')), turn = varying(age.w);
  m.colorNode = particleLight(stuff, { thickness: 0.45 });
  m.opacityNode = Fn(() => {
    // Two sizes of cloud pattern that drift through each other. The thin parts go first.
    const d = uv().sub(0.5).length().mul(2), at = uv().mul(0.42).add(turn), big = surfaceNoise(at.add(life.mul(0.09))).r, small = surfaceNoise(at.mul(3.1).sub(life.mul(0.16))).g;
    const body = big.mul(0.65).add(small.mul(0.35)).add(d.oneMinus().mul(0.9)).sub(0.55), gone = life.mul(0.55);
    return smoothstep(gone, gone.add(0.5), body).mul(smoothstep(1, 0.72, d)).mul(smoothstep(0, 0.03, life)).mul(float(1).sub(life).pow(1.3)).mul(0.62).mul(softEdge(0.8));
  })();
  return m;
}
