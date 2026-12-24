// Turns a finished model back into a raw mesh, so that preview.py shows what the game draws and not what Blender wrote.
// node unpack.mjs model level [out.raw]     then: preview.py -- out.png model view raw=data/raw/vehicles/unpacked/model-0.raw
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { MeshoptDecoder } from 'meshoptimizer';
const OUT = new URL('../../../assets/built/vehicles/', import.meta.url), RAW = new URL('../../../data/raw/vehicles/unpacked/', import.meta.url), [name, level = '0', file] = process.argv.slice(2);
await MeshoptDecoder.ready;
const { scale, mats, models } = JSON.parse(await readFile(new URL('models.json', OUT))), m = models[name], vertices = [], indices = [];
for (const [path, part] of [[`${name}.bin`, m], [`high/${name}.bin`, m.fine]]) {
  const b = new Uint8Array(await readFile(new URL(path, OUT))), v = new Uint8Array(part.vertices * 20), i = new Uint8Array(part.indices * 4);
  MeshoptDecoder.decodeVertexBuffer(v, part.vertices, 20, b.subarray(0, part.split)); MeshoptDecoder.decodeIndexBuffer(i, part.indices, 4, b.subarray(part.split)); vertices.push(v); indices.push(i);
}
const V = Buffer.concat(vertices), all = Buffer.concat(indices), at = (k) => all.readUInt32LE(k * 4);
const half = (h) => { const s = h & 0x8000 ? -1 : 1, e = (h >> 10) & 31, f = h & 1023; return e === 0 ? s * f * 2 ** -24 : s * (1 + f / 1024) * 2 ** (e - 15); };
const groups = new Map();
for (const [start, count] of m.lods[+level]) for (let t = start; t < start + count; t += 3) {
  const o = at(t) * 20, key = `${V[o + 12]} ${V.readInt16LE(o + 6)}`; if (!groups.has(key)) groups.set(key, { map: new Map(), v: [], t: [] }); const g = groups.get(key);
  for (let k = 0; k < 3; k++) {
    const i = at(t + k); let n = g.map.get(i);
    if (n === undefined) { n = g.map.size; g.map.set(i, n); const p = i * 20; g.v.push(...[0, 2, 4].map((a) => V.readInt16LE(p + a) / 32767 * scale), ...[8, 9, 10].map((a) => V.readInt8(p + a) / 127), half(V.readUInt16LE(p + 16)), half(V.readUInt16LE(p + 18)), V[p + 13] / 255, V[p + 14] / 255); }
    g.t.push(n);
  }
}
const list = [...groups], head = { name, parts: m.parts, meta: m.meta ?? {}, mats, chunks: list.map(([key, g]) => { const [mat, part] = key.split(' ').map(Number); return { v: g.v.length / 10, t: g.t.length / 3, mat, part, detail: 0 }; }) };
let j = JSON.stringify(head); j += ' '.repeat((4 - (Buffer.byteLength(j) % 4)) % 4); const size = Buffer.alloc(4); size.writeUInt32LE(Buffer.byteLength(j));
await mkdir(RAW, { recursive: true });
await writeFile(file ?? new URL(`${name}-${level}.raw`, RAW), Buffer.concat([size, Buffer.from(j), ...list.flatMap(([, g]) => [Buffer.from(new Float32Array(g.v).buffer), Buffer.from(new Uint32Array(g.t).buffer)])]));
console.log(`${name} level ${level}: ${head.chunks.reduce((s, c) => s + c.t, 0)} triangles`);
