// Frozen far meshes use the same attributes as a live worker reply. Only
// nearby meshes need a mutable panel index. Every array is 4-byte aligned.
import type { Vec3 } from '../../../shared/types.ts';
import type { Sent } from './worker.ts';

export function skyBlock(tile: string) {
  return tile.split('_').map(x => Math.floor(Number(x) / 4)).join('_');
}
export const skyPath = (key: string) => 'city/buildings/skyline/' + key + '.bin';

type Header = { origin: Vec3; parts: { vertices: number; indices: number; signs: Sent['signs'] }[] };
export function readSky(data: ArrayBuffer) {
  const length = new DataView(data).getUint32(0, true);
  const { origin, parts } = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, length))) as Header;
  let at = (length + 7) & ~3;
  function part({ vertices: n, indices: m, signs }: Header['parts'][number]): Sent {
    const position = new Float32Array(data, at, n * 3); at += n * 12;
    const normal = new Int8Array(data, at, n * 4); at += n * 4;
    const uv = new Uint16Array(data, at, n * 2); at += n * 4;
    const tint = new Uint8Array(data, at, n * 4); at += n * 4;
    const info = new Uint8Array(data, at, n * 4); at += n * 4;
    const slots = new Uint16Array(data, at, n * 2); at += n * 4;
    const index = new Uint32Array(data, at, m); at += m * 4;
    return { position, normal, uv, tint, info, slots, index, ranges: new Uint32Array(), signs };
  }
  const [solid, glass] = parts.map(part);
  if (at !== data.byteLength || !glass) throw new Error('Invalid skyline block');
  return { origin, solid, glass, inside: null };
}
