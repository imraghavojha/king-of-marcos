import * as T from 'three/webgpu';
import { MeshoptDecoder } from 'meshoptimizer';
import { surface } from '../render/api.ts';
import type { AssetStore } from '../core/context.ts';

type Transport = 'sedan';
interface Layout {
  scale: number;
  mats: string[];
  models: Record<Transport, { vertices: number; indices: number; split: number; lods: [number, number][][] }>;
}
const materials: Record<string, number> = {
  chrome: 0xbababa,
  trim: 0x363639,
  rubber: 0x333032,
  tyre: 0x363536,
  alloy: 0xb3b4b4,
  steel: 0x959a99,
  plastic: 0x3f423d,
  wood: 0xa46d46,
  woodDark: 0x75422e,
  leather: 0x80473b,
  bulbTail: 0xab3931,
  bulbTurn: 0xe29937,
  bulbHead: 0xe3d8be,
  glass: 0x465760,
  cloth: 0x615f5a,
};
const cache = new Map<Transport, T.BufferGeometry>();
const body = surface(new T.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.49 }), {
  porosity: 0.24,
  puddles: 0,
});

/** Non-drivable rescue cars use the same binary packs as the vehicle renderer. */
export async function loadTransport(assets: AssetStore, name: Transport) {
  if (cache.has(name)) return;
  const [{ scale, models, mats }, packed] = await Promise.all([
    assets.json<Layout>('vehicles/models.json'),
    assets.buffer('vehicles/' + name + '.bin'),
    MeshoptDecoder.ready,
  ]);
  const { vertices, indices, split, lods } = models[name];
  const bytes = new Uint8Array(vertices * 20),
    view = new DataView(bytes.buffer),
    idx = new Uint32Array(indices);
  MeshoptDecoder.decodeVertexBuffer(bytes, vertices, 20, new Uint8Array(packed, 0, split));
  MeshoptDecoder.decodeIndexBuffer(new Uint8Array(idx.buffer), indices, 4, new Uint8Array(packed, split));
  const pos: number[] = [],
    normal: number[] = [],
    color: number[] = [],
    faces: number[] = [],
    used = new Map<number, number>();
  const swatch = new T.Color();
  for (const [start, n] of lods[2]) {
    for (let k = start; k < start + n; k += 3) {
      for (let j = k; j < k + 3; j++) {
        const i = idx[j],
          offset = i * 20;
        let next = used.get(i);
        if (next === undefined) {
          next = pos.length / 3;
          used.set(i, next);
          for (let c = 0; c < 3; c++) {
            pos.push((view.getInt16(offset + c * 2, true) * scale) / 32767);
            normal.push(view.getInt8(offset + 8 + c) / 127);
          }
          const mat = mats[bytes[offset + 12]];
          swatch.set(materials[mat] ?? (mat === 'paint2' ? 0xd7d5bf : 0x52617b));
          swatch.multiplyScalar(0.49 + (0.51 * bytes[offset + 13]) / 255);
          color.push(swatch.r, swatch.g, swatch.b);
        }
        faces.push(next);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setIndex(faces);
  for (const [k, a] of Object.entries({ position: pos, normal, color }))
    g.setAttribute(k, new T.Float32BufferAttribute(a, 3));
  cache.set(name, g);
}
export function transport(name: Transport) {
  const g = cache.get(name);
  if (!g) return;
  const m = new T.Mesh(g, body);
  m.castShadow = m.receiveShadow = true;
  return m;
}
