import * as T from 'three/webgpu';
import { surface } from '../../render/api.ts';
import { B } from '../../characters/players/data.ts';
import { clamp } from '../../characters/players/maths.ts';

/** Limbs that hold a blanket up, with their thickness. */
const LIMBS: [number, number, number][] = [
  [B.pelvis, B.chest, 0.17], [B.upperarmL, B.upperarmR, 0.1], [B.thighL, B.calfL, 0.095], [B.thighR, B.calfR, 0.095], [B.calfL, B.footL, 0.065], [B.calfR, B.footR, 0.065], [B.footL, B.toeL, 0.06], [B.footR, B.toeR, 0.06], [B.upperarmL, B.forearmL, 0.06], [B.forearmL, B.handL, 0.05],
];
const NX = 34, NZ = 40;
/** A duvet over whoever lies under it: a sheet of heights that rests on the body and sinks when the body leaves. */
export class Blanket {
  readonly mesh: T.Mesh;
  private height = new Float32Array(NX * NZ).fill(-1); private next = new Float32Array(NX * NZ); private at: Float32Array; private bed: { x0: number; x1: number; z1: number; top: number };
  constructor(bed: { x0: number; x1: number; z1: number; top: number }, color: number) {
    this.bed = bed;
    const g = new T.PlaneGeometry(1, 1, NX - 1, NZ - 1); this.at = g.attributes.position.array as Float32Array;
    this.mesh = new T.Mesh(g, surface(new T.MeshStandardNodeMaterial({ color, roughness: 0.95, side: T.DoubleSide }), { porosity: 0.9, sheltered: true }));
    this.mesh.material = this.mesh.material as T.Material; (this.mesh.material as T.Material).userData.nearFade = false;
    this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.name = 'Blanket';
  }
  /** The next frame takes the shape at once instead of sinking into it. */
  reset() { this.height.fill(-1); }
  /** Nobody is under it any more: flat at once, the hem at `edge`. */
  leave(edge: number) { this.update(new Float32Array((Math.max(...LIMBS.flat()) + 1) * 3), edge, 10); }
  /** `edge` is where the top hem lies, along the bed. */
  update(joints: Float32Array, edge: number, dt: number) {
    const { bed, height, next, at } = this, x0 = bed.x0 - 0.13, x1 = bed.x1 + 0.03, fresh = height[0] < 0;
    // Someone who sits up has thrown it off his chest, and a leg over the side has left it.
    const sat = joints[B.chest * 3 + 1] > joints[B.pelvis * 3 + 1] + 0.07, under = LIMBS.filter(([a, b], n) => !(sat && (n < 2 || n > 7)) && (joints[a * 3] + joints[b * 3]) / 2 > bed.x0 - 0.02);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const x = x0 + ((x1 - x0) * i) / (NX - 1), z = edge + ((bed.z1 - edge) * j) / (NZ - 1);
      // Over the side it hangs.
      const over = Math.max(0, bed.x0 + 0.02 - x); let y = bed.top - Math.min(0.3, over * 2.6);
      for (const [a, b, r] of under) {
        const ax = joints[a * 3], az = joints[a * 3 + 2], bx = joints[b * 3] - ax, bz = joints[b * 3 + 2] - az, t = clamp(((x - ax) * bx + (z - az) * bz) / Math.max(bx * bx + bz * bz, 1e-5));
        const d = Math.hypot(x - ax - bx * t, z - az - bz * t), up = joints[a * 3 + 1] + (joints[b * 3 + 1] - joints[a * 3 + 1]) * t;
        if (up > bed.top + 0.42) continue;
        const rest = up + (d < r ? Math.sqrt(r * r - d * d) : -(d - r) * 1.5) + 0.025; if (rest > y) y = rest;
      }
      const fold = Math.sin(x * 23 + z * 9 + Math.sin(z * 14) * 1.6) * 0.007 + Math.sin(z * 31 - x * 12) * 0.005; next[j * NX + i] = y + fold;
    }
    // Cloth bridges the gaps between limbs.
    for (let pass = 0; pass < 3; pass++) for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const o = j * NX + i, l = next[i ? o - 1 : o], r = next[i < NX - 1 ? o + 1 : o], u = next[j ? o - NX : o], v = next[j < NZ - 1 ? o + NX : o]; next[o] = Math.max(next[o] * 0.4 + (l + r + u + v) * 0.15, next[o] - 0.004);
    }
    const sink = fresh ? 1 : 1 - Math.exp(-dt * 7), rise = fresh ? 1 : 1 - Math.exp(-dt * 30);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const o = j * NX + i, hem = j === 0 || i === 0 || i === NX - 1 ? 0.03 : 0; height[o] += (next[o] - height[o]) * (next[o] > height[o] ? rise : sink);
      const ragged = j === 0 ? Math.sin(i * 0.7) * 0.02 : 0;
      at[o * 3] = x0 + ((x1 - x0) * i) / (NX - 1); at[o * 3 + 1] = height[o] - hem; at[o * 3 + 2] = edge + ragged + ((bed.z1 - edge) * j) / (NZ - 1);
    }
    this.mesh.geometry.attributes.position.needsUpdate = true; this.mesh.geometry.computeVertexNormals();
  }
}
