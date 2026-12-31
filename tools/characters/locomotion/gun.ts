// The weapon as it is drawn, for pictures and measurements without a browser: triangles in the space of the grip, muzzle along -z.
import { readFileSync } from 'node:fs';
import { MeshoptDecoder } from 'meshoptimizer/decoder';
import { qmul, rotate } from '../../../src/client/characters/players/maths.ts';

export interface Gun { /** Corner points, metres from the grip. */ p: Float32Array; tri: Uint32Array }
interface Node { mesh?: number; children?: number[]; translation?: number[]; rotation?: number[]; scale?: number[] }
const BYTES = { 5120: [Int8Array, 127], 5121: [Uint8Array, 255], 5122: [Int16Array, 32767], 5123: [Uint16Array, 65535], 5125: [Uint32Array, 1], 5126: [Float32Array, 1] } as const, had = new Map<string, Gun>();
export async function gun(id: string, tier = 'high'): Promise<Gun> {
  const known = had.get(id + tier); if (known) return known; await MeshoptDecoder.ready;
  const file = readFileSync(`assets/built/weapons/${tier}/${id}.glb`), head = file.readUInt32LE(12), json = JSON.parse(file.subarray(20, 20 + head).toString()), bin = file.subarray(28 + head), points: number[] = [], tri: number[] = [];
  const view = (n: number) => { const v = json.bufferViews[n], e = v.extensions?.EXT_meshopt_compression; if (!e) return { data: Uint8Array.from(bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength)), stride: v.byteStride as number | undefined }; const data = new Uint8Array(e.count * e.byteStride); MeshoptDecoder.decodeGltfBuffer(data, e.count, e.byteStride, bin.subarray(e.byteOffset ?? 0, (e.byteOffset ?? 0) + e.byteLength), e.mode, e.filter); return { data, stride: e.byteStride as number }; };
  const read = (n: number, size: number) => { const a = json.accessors[n], { data, stride } = view(a.bufferView), [Kind, most] = BYTES[a.componentType as keyof typeof BYTES], step = (stride ?? size * Kind.BYTES_PER_ELEMENT) / Kind.BYTES_PER_ELEMENT, all = new Kind(data.buffer, a.byteOffset ?? 0), out: number[] = []; for (let i = 0; i < a.count; i++) for (let k = 0; k < size; k++) out.push(all[i * step + k] / (a.normalized ? most : 1)); return out; };
  const walk = (n: number, at: number[], turn: number[], size: number[]) => {
    const node: Node = json.nodes[n], t = node.translation ?? [0, 0, 0], v = new Float32Array(3), q = new Float32Array(4), grown = (node.scale ?? [1, 1, 1]).map((s, k) => s * size[k]);
    rotate(v, 0, Float32Array.from(turn), 0, t[0] * size[0], t[1] * size[1], t[2] * size[2]); const place = at.map((a, k) => a + v[k]); qmul(q, 0, Float32Array.from(turn), 0, Float32Array.from(node.rotation ?? [0, 0, 0, 1]), 0);
    if (node.mesh !== undefined) for (const part of json.meshes[node.mesh].primitives) { const p = read(part.attributes.POSITION, 3), first = points.length / 3; for (let i = 0; i < p.length; i += 3) { rotate(v, 0, q, 0, p[i] * grown[0], p[i + 1] * grown[1], p[i + 2] * grown[2]); points.push(v[0] + place[0], v[1] + place[1], v[2] + place[2]); } for (const i of read(part.indices, 1)) tri.push(first + i); }
    for (const c of node.children ?? []) walk(c, place, [...q], grown);
  };
  for (const n of json.scenes[json.scene ?? 0].nodes) walk(n, [0, 0, 0], [0, 0, 0, 1], [1, 1, 1]);
  const out = { p: Float32Array.from(points), tri: Uint32Array.from(tri) }; had.set(id + tier, out); return out;
}
/** Its points where the animator has put it, in the world. */
export function held(g: Gun, at: ArrayLike<number>, turn: Float32Array) { const out = new Float32Array(g.p.length); for (let i = 0; i < out.length; i += 3) { rotate(out, i, turn, 0, g.p[i], g.p[i + 1], g.p[i + 2]); for (let k = 0; k < 3; k++) out[i + k] += at[k]; } return out; }
