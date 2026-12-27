import type { MeshData } from './mesh.ts';

// Several named meshes in one file: u32 magic, u32 header bytes, JSON header, then the arrays.
// Each array is stored as differences from the vertex or index before it, low bytes together and high bytes together.
// Nothing is lost, and gzip then finds far more to share. Positions are whole numbers of 1/1024 m.
const MAGIC = 0x32534d4b;
const GRID = 1024;
const TYPES = { position: Float32Array, normal: Int8Array, uv: Uint16Array, tint: Uint8Array, info: Uint8Array, index: Uint32Array, ranges: Uint32Array, coarse: Uint32Array, lowIndex: Uint32Array, lowRanges: Uint32Array } as const;
type Field = keyof typeof TYPES;
/** Values per item, so x is compared with x. */
const STRIDE: Record<Field, number> = { position: 3, normal: 4, uv: 2, tint: 4, info: 4, index: 1, ranges: 2, coarse: 1, lowIndex: 1, lowRanges: 2 };
const FIELDS = Object.keys(TYPES) as Field[];
type Header = Record<string, Partial<Record<Field, [offset: number, length: number]>>>;

function pack(source: ArrayLike<number>, field: Field): Uint8Array {
  const bytes = TYPES[field].BYTES_PER_ELEMENT, n = source.length, stride = STRIDE[field], out = new Uint8Array(n * bytes), scale = field === 'position' ? GRID : 1;
  for (let i = 0; i < n; i++) {
    const d = (Math.round(source[i] * scale) - (i >= stride ? Math.round(source[i - stride] * scale) : 0)) | 0, z = (d << 1) ^ (d >> 31);
    // For the one and two byte arrays the differences wrap, which the reader undoes in the same width.
    const v = bytes === 4 ? z : bytes === 2 ? ((d << 16) >> 15) ^ ((d << 16) >> 31) : ((d << 24) >> 23) ^ ((d << 24) >> 31);
    for (let b = 0; b < bytes; b++) out[b * n + i] = v >>> (b * 8);
  }
  return out;
}

function unpack(data: Uint8Array, field: Field, n: number): MeshData[Field] {
  const Type = TYPES[field], bytes = Type.BYTES_PER_ELEMENT, stride = STRIDE[field], out = new Type(n), last = [0, 0, 0, 0], real = field === 'position';
  for (let i = 0; i < n; i++) {
    let v = 0;
    for (let b = 0; b < bytes; b++) v |= data[b * n + i] << (b * 8);
    const k = i % stride, now = (last[k] = (last[k] + ((v >>> 1) ^ -(v & 1))) | 0);
    out[i] = real ? now / GRID : now;
  }
  return out;
}

export function writeMeshes(meshes: Record<string, MeshData>): Uint8Array {
  const header: Header = {}, blocks: Uint8Array[] = [];
  let size = 0;
  for (const [name, mesh] of Object.entries(meshes)) {
    header[name] = {};
    for (const f of FIELDS) {
      const a = mesh[f];
      if (!a) continue;
      const block = pack(a, f);
      header[name][f] = [size, a.length];
      blocks.push(block);
      size += block.length;
    }
  }
  const text = new TextEncoder().encode(JSON.stringify(header)), out = new Uint8Array(8 + text.length + size);
  new DataView(out.buffer).setUint32(0, MAGIC, true);
  new DataView(out.buffer).setUint32(4, text.length, true);
  out.set(text, 8);
  let at = 8 + text.length;
  for (const block of blocks) { out.set(block, at); at += block.length; }
  return out;
}

export function readMeshes(data: ArrayBuffer, selection: boolean | 'exterior' | 'interior' = false, low = false): Record<string, MeshData> {
  const view = new DataView(data), length = view.getUint32(4, true), base = 8 + length;
  if (view.getUint32(0, true) !== MAGIC) throw new Error('Not a mesh file, or one from before it was packed. Run hero.ts build again');
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 8, length))) as Header;
  const needed = (name: string) => selection === 'exterior' ? name !== 'inside'
    : selection === 'interior' ? name === 'inside' : !selection || name === 'far' || name === 'glass';
  return Object.fromEntries(Object.entries(header).filter(([name]) => needed(name)).map(([name, fields]) =>
    [name, Object.fromEntries(FIELDS.flatMap((f) => {
      if (f === 'lowIndex' || f === 'lowRanges') return [];
      const reduced = low && fields.lowIndex && fields.lowRanges;
      const e = reduced && f === 'index' ? fields.lowIndex : reduced && f === 'ranges' ? fields.lowRanges : fields[f];
      return e ? [[f, unpack(new Uint8Array(data, base + e[0], e[1] * TYPES[f].BYTES_PER_ELEMENT), f, e[1])]] : [];
    })) as unknown as MeshData]));
}
