import * as THREE from 'three/webgpu';
import { isFlat, type Panel } from '../../shared/city.ts';
import type { Vec3 } from '../../shared/types.ts';

export interface DecalOptions { kind: DecalKind; position: Vec3; normal: Vec3; size: number; amount?: number; seed?: number; turn?: number; /** Which way it was thrown, ran or was dragged: the picture's own upwards. Goes before `turn`. */ along?: Vec3; owner?: string | number }
export const DECAL_KINDS = ['bullet', 'crack', 'blood', 'bloodPool', 'scorch', 'mud', 'soot', 'bloodSpray', 'bloodRun', 'bloodSmear'] as const;
export type DecalKind = (typeof DECAL_KINDS)[number];

const PARTS = 12, MOST = 8192;
const DEPTH: Record<DecalKind, number> = { bullet: 0.5, crack: 0.5, blood: 0.6, bloodPool: 0.35, scorch: 0.5, mud: 0.5, soot: 0.7, bloodSpray: 0.5, bloodRun: 0.3, bloodSmear: 0.4 };

const stackable = (kind: DecalKind) => kind === 'mud' || kind === 'blood' || kind === 'scorch' || kind === 'soot';
const cell = (v: number) => Math.floor(v / 2);
const key = (x: number, z: number) => x * 65536 + z;

/** Marks on the world: where they are and what they look like. Drawn by DecalPass. */
export class Decals {
  readonly data = new Float32Array(MOST * PARTS);
  private readonly owners: (string | number | null)[] = Array(MOST).fill(null);
  capacity = MOST; private next = 0; count = 0; version = 0;
  private readonly normal = new THREE.Vector3(); private readonly up = new THREE.Vector3(); private readonly turnAxis = new THREE.Quaternion(); private readonly q = new THREE.Quaternion(); private readonly side = new THREE.Vector3(); private readonly basis = new THREE.Matrix4();

  private readonly grid = new Map<number, Set<number>>();
  readonly age = new Float64Array(MOST);
  // A translucent box alone proves nothing. Only hide a stamp beneath two later copies
  // of the same pattern. Generations invalidate the links when the ring reuses a slot.
  private readonly above = new Int16Array(MOST).fill(-1);
  private readonly generation = new Float64Array(MOST);
  private cover(i: number): number {
    const j = this.above[i];
    return j >= 0 && this.age[j] === this.generation[i] && this.data[j * PARTS + 3] ? j : -1;
  }
  covered(i: number): boolean {
    const j = this.cover(i);
    return j >= 0 && this.cover(j) >= 0;
  }
  private readonly local = new THREE.Vector3();

  // Index every cell touched by the rotated box, including marks spanning a cell boundary.
  private index(i: number, add: boolean): void {
    const d = this.data, o = i * PARTS, half = d[o + 3];
    if (!half || !stackable(DECAL_KINDS[d[o + 8]])) return;
    const r = Math.hypot(half, half, d[o + 11]), x = d[o], z = d[o + 2];
    for (let a = cell(x - r); a <= cell(x + r); a++) for (let b = cell(z - r); b <= cell(z + r); b++) {
      const k = key(a, b), bucket = this.grid.get(k);
      if (add) {
        if (bucket) bucket.add(i);
        else this.grid.set(k, new Set([i]));
      } else if (bucket?.delete(i) && !bucket.size) this.grid.delete(k);
    }
  }

  private oldest({ position: [x, y, z], owner, kind }: DecalOptions): number {
    const bucket = this.grid.get(key(cell(x), cell(z)));
    if (!bucket || bucket.size < 3) return -1;
    const d = this.data, id = DECAL_KINDS.indexOf(kind);
    let oldest = -1, layers = 0;
    for (const i of bucket) {
      const o = i * PARTS, half = d[o + 3];
      if (d[o + 8] !== id || this.owners[i] !== (owner ?? null)) continue;
      // Test in the old mark's frame. Do not borrow a mark from the other side of a wall.
      this.q.fromArray(d, o + 4).conjugate();
      const p = this.local.set(x - d[o], y - d[o + 1], z - d[o + 2]).applyQuaternion(this.q);
      if (Math.abs(p.x) > half || Math.abs(p.y) > half || Math.abs(p.z) > d[o + 11]) continue;
      if (this.local.copy(this.normal).applyQuaternion(this.q).z < 0.25) continue;
      layers++;
      if (oldest < 0 || this.age[i] < this.age[oldest]) oldest = i;
    }
    return layers >= 3 ? oldest : -1;
  }

  panel?: (building: number, id: number) => Pick<Panel, 'kind' | 'center' | 'half' | 'yaw' | 'pitch'> | undefined;

  // A large stain needs width, not a deep projector. Align its box with
  // the slab so that the far corners stop short of the opposite face too.
  // This runs once per stamp. The grid and the shader use the same box.
  private depth(options: DecalOptions) {
    const depth = Math.max(DEPTH[options.kind] * options.size / 2, 0.03);
    const id = options.owner;
    const p = typeof id === 'number' ? this.panel?.(Math.floor(id / 65536), id & 65535) : undefined;
    if (!p || !isFlat(p.kind)) return id === undefined && Math.abs(this.normal.y) > 0.65 ? Math.min(depth, 0.09) : depth;
    const s = Math.sin(p.pitch);
    const axis = this.local.set(Math.sin(p.yaw) * s, Math.cos(p.pitch), Math.cos(p.yaw) * s);
    const facing = this.normal.dot(axis);
    if (Math.abs(facing) < 0.65) return depth; // The edge of a slab.
    this.normal.copy(axis).multiplyScalar(Math.sign(facing));
    const offset = this.local.fromArray(options.position).sub(this.up.fromArray(p.center)).dot(this.normal);
    return Math.min(depth, Math.max(0.001, p.half[1] + offset - 0.008));
  }

  add(options: DecalOptions): number {
    this.normal.fromArray(options.normal).normalize();
    const depth = this.depth(options);
    let i = stackable(options.kind) ? this.oldest(options) : -1;
    if (i < 0) {
      i = this.next;
      this.next = (this.next + 1) % this.capacity; this.count = Math.max(this.count, i + 1);
    }
    this.index(i, false);
    const seed = options.seed ?? Math.random() * 1000, o = i * PARTS, d = this.data;
    const along = options.along && this.up.fromArray(options.along).addScaledVector(this.normal, -this.up.dot(this.normal));
    if (along && along.lengthSq() > 1e-4) this.q.setFromRotationMatrix(this.basis.makeBasis(this.side.crossVectors(along.normalize(), this.normal), along, this.normal));
    else {
      this.q.setFromUnitVectors(this.up.set(0, 0, 1), this.normal);
      this.q.multiply(this.turnAxis.setFromAxisAngle(this.up, options.turn ?? seed * 7.31 % (Math.PI * 2)));
    }
    d[o] = options.position[0]; d[o + 1] = options.position[1]; d[o + 2] = options.position[2]; d[o + 3] = options.size / 2;
    d[o + 4] = this.q.x; d[o + 5] = this.q.y; d[o + 6] = this.q.z; d[o + 7] = this.q.w;
    d[o + 8] = DECAL_KINDS.indexOf(options.kind); d[o + 9] = seed % 1000; d[o + 10] = options.amount ?? 1; d[o + 11] = depth;
    this.owners[i] = options.owner ?? null;
    this.age[i] = ++this.version;
    this.above[i] = -1;
    if (stackable(options.kind)) {
      const bucket = this.grid.get(key(cell(d[o]), cell(d[o + 2])));
      if (bucket) for (const j of bucket) {
        const b = j * PARTS;
        if (d[b + 9] !== d[o + 9] || this.owners[j] !== this.owners[i] || this.cover(j) >= 0) continue;
        let k = 0;
        while (k < PARTS && d[b + k] === d[o + k]) k++;
        if (k === PARTS) { this.above[j] = i; this.generation[j] = this.age[i]; }
      }
      this.index(i, true);
    }
    return i;
  }
  remove(i: number): void { this.index(i, false); this.data[i * PARTS + 3] = 0; this.owners[i] = null; this.version++; }
  /** Drops every mark on something that is gone, such as a broken wall. */
  removeOwner(owner: string | number): void { for (let i = 0; i < this.count; i++) if (this.owners[i] === owner) this.remove(i); }
  clear(): void { this.grid.clear(); this.data.fill(0); this.owners.fill(null); this.count = this.next = 0; this.version++; }
}
export const DECAL_PARTS = PARTS;

/** Limit repeated surface marks in screen units, leaving impacts, pools and directed streaks alone. */
export class DecalBudget {
  private readonly candidates: number[] = [];
  private readonly area = new Float32Array(MOST);
  private readonly opacity = new Float32Array(MOST);
  private readonly stamp = new Float64Array(MOST);
  private total = 0;

  begin(): void { this.candidates.length = 0; this.total = 0; }

  consider(d: Decals, i: number, ratio: number, lens: number): void {
    if (!stackable(DECAL_KINDS[d.data[i * PARTS + 8]])) { this.opacity[i] = 1; return; }
    const pixels = ratio * ratio * lens;
    if (this.stamp[i] !== d.age[i]) {
      this.stamp[i] = d.age[i]; this.opacity[i] = ratio < 0.003 ? 0 : 1;
    }
    const area = ratio < 0.003 || d.covered(i) ? 0 : Math.min(1, pixels);
    this.candidates.push(i); this.area[i] = area; this.total += area;
  }

  finish(d: Decals, seconds: number): void {
    const limit = 1.25;
    if (this.total > limit) this.candidates.sort((a, b) => d.age[b] - d.age[a]);
    let used = 0;
    for (const i of this.candidates) {
      used += this.area[i];
      const keep = this.area[i] > 0 && used <= limit;
      this.opacity[i] = keep ? Math.min(1, this.opacity[i] + seconds) : Math.max(0, this.opacity[i] - seconds);
    }
  }

  alpha(i: number): number { return this.opacity[i]; }
}
