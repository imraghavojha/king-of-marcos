import type { MeshData } from './mesh.ts';

// Several named meshes in one file: u32 magic, u32 header bytes, JSON header, then the arrays, each 4-byte aligned.
const MAGIC = 0x31534d4b;
const TYPES = { position: Float32Array, normal: Int8Array, uv: Uint16Array, tint: Uint8Array, info: Uint8Array, index: Uint32Array, ranges: Uint32Array, coarse: Uint32Array } as const;
type Field = keyof typeof TYPES;
const FIELDS = Object.keys(TYPES) as Field[];
type Header = Record<string, Partial<Record<Field, [offset: number, length: number]>>>;

const align = (n: number) => Math.ceil(n / 4) * 4;

export function writeMeshes(meshes: Record<string, MeshData>): Uint8Array {
  const header: Header = {};
  let size = 0;
  for (const [name, mesh] of Object.entries(meshes)) {
    header[name] = Object.fromEntries(FIELDS.filter((f) => mesh[f]).map((f) => {
      const entry: [number, number] = [size, mesh[f]!.length];
      size += align(mesh[f]!.byteLength);
      return [f, entry];
    })) as Header[string];
  }
  const text = new TextEncoder().encode(JSON.stringify(header)), base = align(8 + text.length);
  const out = new Uint8Array(base + size);
  new Uint32Array(out.buffer, 0, 2).set([MAGIC, text.length]);
  out.set(text, 8);
  for (const [name, mesh] of Object.entries(meshes)) {
    for (const f of FIELDS) { const a = mesh[f]; if (a) out.set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength), base + header[name][f]![0]); }
  }
  return out;
}

export function readMeshes(data: ArrayBuffer): Record<string, MeshData> {
  const [magic, length] = new Uint32Array(data, 0, 2);
  if (magic !== MAGIC) throw new Error('Not a mesh file');
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 8, length))) as Header, base = align(8 + length);
  return Object.fromEntries(Object.entries(header).map(([name, fields]) =>
    [name, Object.fromEntries(FIELDS.filter((f) => fields[f]).map((f) => [f, new TYPES[f](data, base + fields[f]![0], fields[f]![1])])) as unknown as MeshData]));
}
