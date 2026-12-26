import * as THREE from 'three/webgpu';
import { tsl, type Node } from './tsl.ts';

const { Fn, If, uniform, renderGroup, texture3D, vec3, vec4, float } = tsl;

/**
 * File layout, little endian: 'KMPB', version, counts x y z (uint32), origin x y z, spacing x y z (float32), then per probe
 * 12 half floats: irradiance as three RGB-weighted direction vectors, see `bakeProbes`.
 */
export const PROBE_MAGIC = 0x42504d4b;
export const PROBE_HEADER = 11 * 4;
/** All volumes share one 3D texture: stacked in height, with red, green and blue side by side. */
const SIZE_XZ = 64, SIZE_Y = 128, SLOTS = 4, WIDTH = SIZE_XZ * 3;

interface Volume { name: string; counts: [number, number, number]; origin: THREE.Vector3; spacing: THREE.Vector3; data: Uint16Array; row: number }

const atlas = (name: string): THREE.Data3DTexture => {
  const t = new THREE.Data3DTexture(new Uint16Array(WIDTH * SIZE_Y * SIZE_XZ * 4), WIDTH, SIZE_Y, SIZE_XZ);
  t.type = THREE.HalfFloatType; t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.name = name; t.needsUpdate = true;
  return t;
};

export class Probes {
  private readonly volumes = new Map<string, Volume>();
  private readonly sheet = atlas('Probes');
  /** At most 128 KiB per write, including the largest venues. */
  private readonly packed = new Uint16Array(128 * 1024 / 2);
  private readonly low: Node[] = []; private readonly scale: Node[] = []; private readonly rows: Node[] = [];
  private shown: (Volume | null)[] = Array(SLOTS).fill(null); private dirty = true;
  /** Scales baked light, so a power cut or a new dawn does not need another bake. */
  readonly power: Node = uniform(1).setGroup(renderGroup);

  constructor() {
    for (let i = 0; i < SLOTS; i++) {
      this.low.push(uniform(new THREE.Vector3(1e6, 1e6, 1e6)).setGroup(renderGroup));
      this.scale.push(uniform(new THREE.Vector3(1, 1, 1)).setGroup(renderGroup));
      this.rows.push(uniform(new THREE.Vector4(1, 1, 1, 0)).setGroup(renderGroup));
    }
  }

  add(name: string, bytes: ArrayBuffer): void {
    const head = new DataView(bytes);
    if (head.getUint32(0, true) !== PROBE_MAGIC) throw new Error(`${name} is not a probe volume`);
    const counts: [number, number, number] = [head.getUint32(8, true), head.getUint32(12, true), head.getUint32(16, true)];
    const f = (i: number): number => head.getFloat32(20 + i * 4, true);
    if (counts[0] > SIZE_XZ || counts[2] > SIZE_XZ || counts[1] > SIZE_Y / 2) throw new Error(`${name} is too large: ${counts.join(' x ')}`);
    this.volumes.set(name, { name, counts, origin: new THREE.Vector3(f(0), f(1), f(2)), spacing: new THREE.Vector3(f(3), f(4), f(5)), data: new Uint16Array(bytes.slice(PROBE_HEADER)), row: 0 });
    this.dirty = true;
  }
  remove(name: string): void { if (this.volumes.delete(name)) this.dirty = true; }

  /** Keeps the nearest volumes loaded. */
  update(eye: THREE.Vector3, renderer?: THREE.WebGPURenderer): void {
    if (!this.volumes.size && !this.dirty) return;
    const distance = (v: Volume): number => {
      const far = (p: number, low: number, size: number): number => Math.max(low - p, 0, p - low - size);
      return Math.hypot(far(eye.x, v.origin.x, v.spacing.x * (v.counts[0] - 1)), far(eye.y, v.origin.y, v.spacing.y * (v.counts[1] - 1)), far(eye.z, v.origin.z, v.spacing.z * (v.counts[2] - 1)));
    };
    const near = [...this.volumes.values()].sort((a, b) => distance(a) - distance(b));
    const next: Volume[] = [];
    let row = 0;
    for (const v of near) { if (next.length < SLOTS && row + v.counts[1] <= SIZE_Y) { next.push(v); row += v.counts[1]; } }
    if (!this.dirty && next.length === this.shown.filter(Boolean).length && next.every((v) => this.shown.includes(v))) return;
    this.dirty = false;
    // three r188 uploads all 64 layers of a Data3DTexture on needsUpdate. Once the atlas exists,
    // write just the occupied boxes before drawing. The CPU atlas remains valid for a new device.
    const backend = renderer?.backend as unknown as { isWebGPUBackend?: boolean; device: GPUDevice; get(t: THREE.Data3DTexture): { texture?: GPUTexture } } | undefined;
    const atlas = backend?.isWebGPUBackend ? backend.get(this.sheet).texture : undefined;
    const texture = atlas?.width === WIDTH && atlas.height === SIZE_Y && atlas.depthOrArrayLayers === SIZE_XZ ? atlas : undefined;
    row = 0;
    for (let s = 0; s < SLOTS; s++) {
      const v = next[s];
      this.shown[s] = v ?? null;
      if (!v) { this.low[s].value.set(1e6, 1e6, 1e6); continue; }
      v.row = row;
      const [nx, ny, nz] = v.counts;
      const out = this.sheet.image.data as unknown as Uint16Array;
      const layer = nx * ny * 4, depth = Math.floor(this.packed.length / Math.max(1, layer));
      for (let channel = 0; channel < 3; channel++) {
        for (let first = 0; first < nz; first += depth) {
          const end = Math.min(nz, first + depth);
          let offset = 0;
          for (let z = first; z < end; z++) for (let y = 0; y < ny; y++) {
            const from = ((z * ny + y) * nx) * 12, to = ((z * SIZE_Y + y + row) * WIDTH + channel * SIZE_XZ) * 4;
            for (let x = 0; x < nx; x++) for (let k = 0; k < 4; k++) {
              const value = v.data[from + x * 12 + channel * 4 + k];
              out[to + x * 4 + k] = value;
              if (texture) this.packed[offset++] = value;
            }
          }
          if (texture && offset) backend!.device.queue.writeTexture(
            { texture, origin: [channel * SIZE_XZ, row, first] }, this.packed.subarray(0, offset),
            { bytesPerRow: nx * 8, rowsPerImage: ny }, [nx, ny, end - first],
          );
        }
      }
      if (!texture) this.sheet.needsUpdate = true;
      this.low[s].value.copy(v.origin);
      this.scale[s].value.set(1 / v.spacing.x, 1 / v.spacing.y, 1 / v.spacing.z);
      this.rows[s].value.set(nx, ny, nz, row);
      row += ny;
    }
  }

  /** Is this place inside one of the rooms whose light is baked? */
  holds(p: THREE.Vector3): boolean {
    return this.shown.some((v) => v && (['x', 'y', 'z'] as const).every((k, i) => p[k] > v.origin[k] - v.spacing[k] * 0.5 && p[k] < v.origin[k] + v.spacing[k] * (v.counts[i] - 0.5)));
  }
  /** The same for a pixel, 0 to 1 with a soft edge. */
  readonly within = (position: Node): Node => {
    let share: Node = float(0);
    for (let s = 0; s < SLOTS; s++) {
      const local = position.sub(this.low[s]).mul(this.scale[s]).toConst(), room = local.min(this.rows[s].xyz.sub(1).sub(local)).toConst();
      share = share.max(room.x.min(room.y).min(room.z).add(0.5).mul(2).clamp());
    }
    return share;
  };

  /** rgb: light arriving at the surface in lux. a: how much of it the volume is responsible for, 0 outside all volumes. */
  readonly light = Fn(([position, normal]: Node[]) => {
    const result = vec4(0).toVar();
    for (let s = 0; s < SLOTS; s++) {
      const local = position.add(normal.mul(0.25)).sub(this.low[s]).mul(this.scale[s]).toConst(), size = this.rows[s];
      const room = local.min(size.xyz.sub(1).sub(local)).toConst(), edge = room.x.min(room.y).min(room.z).add(0.5).toConst();
      If(result.a.lessThan(0.99).and(edge.greaterThan(0)), () => {
        const at = local.clamp(vec3(0), size.xyz.sub(1)).add(vec3(0.5, size.w.add(0.5), 0.5)).div(vec3(WIDTH, SIZE_Y, SIZE_XZ)).toConst();
        const channel = [0, 1, 2].map((k) => {
          const c = texture3D(this.sheet, at.add(vec3(k / 3, 0, 0)), 0).toConst();
          // Two-sided response keeps walls that face away from the light from going black.
          return c.w.add(c.xyz.dot(normal)).max(c.w.mul(0.12));
        });
        const share = edge.mul(2).clamp().mul(result.a.oneMinus()).toConst();
        result.addAssign(vec4(vec3(...channel).mul(this.power).mul(share), share));
      });
    }
    return result;
  }, { position: 'vec3', normal: 'vec3', return: 'vec4' });
}
