// Frozen far meshes use the same attributes as a live worker reply. Only
// nearby meshes need a mutable panel index. Every array is 4-byte aligned.
import { MeshoptDecoder } from 'meshoptimizer';
import type { Vec3 } from '../../../shared/types.ts';
import type { Sent } from './worker.ts';

export function skyBlock(tile: string) {
  return tile.split('_').map(x => Math.floor(Number(x) / 4)).join('_');
}
export const skyPath = (key: string) => 'city/buildings/skyline/' + key + '.bin';

type Header = { origin: Vec3; parts: { vertices: number; indices: number; lengths: number[]; signs: Sent['signs'] }[] };
export async function readSky(data: ArrayBuffer) {
  await MeshoptDecoder.ready;
  const length = new DataView(data).getUint32(0, true);
  const { origin, parts } = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, length))) as Header;
  let at = (length + 7) & ~3;
  function part({ vertices: n, indices: m, lengths, signs }: Header['parts'][number]): Sent {
    const position = new Float32Array(n * 3), normal = new Int8Array(n * 4), uv = new Uint16Array(n * 2);
    const tint = new Uint8Array(n * 4), info = new Uint8Array(n * 4), slots = new Uint16Array(n * 2), index = new Uint32Array(m);
    for (const [i,a] of [position, normal, uv, tint, info, slots, index].entries()) {
      const source = new Uint8Array(data, at, lengths[i]);
      at += lengths[i];
      if (!a.length) continue;
      const dest = new Uint8Array(a.buffer);
      if (a === index) MeshoptDecoder.decodeIndexSequence(dest,m,4,source);
      else MeshoptDecoder.decodeVertexBuffer(dest,n,i === 0 ? 12 : 4,source);
    }
    return { position, normal, uv, tint, info, slots, index, ranges: new Uint32Array(), signs };
  }
  const [solid, glass] = parts.map(part);
  if (at !== data.byteLength || !glass) throw new Error('Invalid skyline block');
  return { origin, solid, glass, inside: null };
}
