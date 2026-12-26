import * as THREE from 'three/webgpu';
import type { Vec3 } from '../../shared/types.ts';

export interface DecalOptions { kind: DecalKind; position: Vec3; normal: Vec3; size: number; amount?: number; seed?: number; turn?: number; /** Which way it was thrown, ran or was dragged: the picture's own upwards. Goes before `turn`. */ along?: Vec3; owner?: string | number }
export const DECAL_KINDS = ['bullet', 'crack', 'blood', 'bloodPool', 'scorch', 'mud', 'soot', 'bloodSpray', 'bloodRun', 'bloodSmear'] as const;
export type DecalKind = (typeof DECAL_KINDS)[number];

const PARTS = 12, MOST = 8192;
const DEPTH: Record<DecalKind, number> = { bullet: 0.5, crack: 0.5, blood: 0.6, bloodPool: 0.35, scorch: 0.5, mud: 0.5, soot: 0.7, bloodSpray: 0.5, bloodRun: 0.3, bloodSmear: 0.4 };

/** Marks on the world: where they are and what they look like. Drawn by DecalPass. */
export class Decals {
  readonly data = new Float32Array(MOST * PARTS);
  private readonly owners: (string | number | null)[] = Array(MOST).fill(null);
  capacity = MOST; private next = 0; count = 0; version = 0;
  private readonly normal = new THREE.Vector3(); private readonly up = new THREE.Vector3(); private readonly turnAxis = new THREE.Quaternion(); private readonly q = new THREE.Quaternion(); private readonly side = new THREE.Vector3(); private readonly basis = new THREE.Matrix4();

  add(options: DecalOptions): number {
    const i = this.next;
    this.next = (this.next + 1) % this.capacity; this.count = Math.max(this.count, i + 1);
    const seed = options.seed ?? Math.random() * 1000, o = i * PARTS, d = this.data;
    this.normal.fromArray(options.normal).normalize();
    const along = options.along && this.up.fromArray(options.along).addScaledVector(this.normal, -this.up.dot(this.normal));
    if (along && along.lengthSq() > 1e-4) this.q.setFromRotationMatrix(this.basis.makeBasis(this.side.crossVectors(along.normalize(), this.normal), along, this.normal));
    else {
      this.q.setFromUnitVectors(this.up.set(0, 0, 1), this.normal);
      this.q.multiply(this.turnAxis.setFromAxisAngle(this.up, options.turn ?? seed * 7.31 % (Math.PI * 2)));
    }
    d[o] = options.position[0]; d[o + 1] = options.position[1]; d[o + 2] = options.position[2]; d[o + 3] = options.size / 2;
    d[o + 4] = this.q.x; d[o + 5] = this.q.y; d[o + 6] = this.q.z; d[o + 7] = this.q.w;
    d[o + 8] = DECAL_KINDS.indexOf(options.kind); d[o + 9] = seed % 1000; d[o + 10] = options.amount ?? 1; d[o + 11] = Math.max(DEPTH[options.kind] * options.size / 2, 0.03);
    this.owners[i] = options.owner ?? null;
    this.version++;
    return i;
  }
  remove(i: number): void { this.data[i * PARTS + 3] = 0; this.owners[i] = null; this.version++; }
  /** Drops every mark on something that is gone, such as a broken wall. */
  removeOwner(owner: string | number): void { for (let i = 0; i < this.count; i++) if (this.owners[i] === owner) this.remove(i); }
  clear(): void { this.data.fill(0); this.owners.fill(null); this.count = this.next = 0; this.version++; }
}
export const DECAL_PARTS = PARTS;
