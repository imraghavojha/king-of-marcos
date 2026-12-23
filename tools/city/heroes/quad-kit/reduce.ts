// Brings the raw sculptures down to game size, keeping their silhouettes, and writes sculpted/<name>.bin.
//   node --experimental-strip-types tools/city/heroes/quad-kit/reduce.ts [name ...]
// File: u32 levels, then for each level u32 vertices, u32 triangles, f32 positions, f32 normals, u32 triangles' corners.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { MeshoptSimplifier } from 'meshoptimizer';

const LEVELS: Record<string, number[]> = { stallions: [26000, 900], bobcat: [6500, 160], student: [5200, 90], horse: [2300, 120], mane: [620, 30] };
await MeshoptSimplifier.ready;
const out = fileURLToPath(new URL('./sculpted/', import.meta.url));
await mkdir(out, { recursive: true });
for (const name of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(LEVELS)) {
  const raw = await readFile(`/tmp/king-of-marcos-sculpt/${name}.raw`), b = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), [points, faces] = new Uint32Array(b, 0, 2);
  const position = new Float32Array(b, 8, points * 3), normal = new Float32Array(b, 8 + points * 12, points * 3), index = new Uint32Array(b, 8 + points * 24, faces * 3), pieces: Uint8Array[] = [new Uint8Array(new Uint32Array([LEVELS[name].length]).buffer)];
  for (const [level, target] of LEVELS[name].entries()) {
    const [kept, error] = MeshoptSimplifier.simplifyWithAttributes(index, position, 3, normal, 3, level ? [0.02, 0.02, 0.02] : [0.35, 0.35, 0.35], null, target * 3, 1, level ? ['Prune'] : []);
    const map = new Map<number, number>(), to = new Uint32Array(kept.length), p: number[] = [], n: number[] = [];
    kept.forEach((v, i) => { let at = map.get(v); if (at === undefined) { map.set(v, (at = map.size)); p.push(...position.subarray(v * 3, v * 3 + 3)); n.push(...normal.subarray(v * 3, v * 3 + 3)); } to[i] = at; });
    pieces.push(new Uint8Array(new Uint32Array([map.size, to.length / 3]).buffer), new Uint8Array(new Float32Array(p).buffer), new Uint8Array(new Float32Array(n).buffer), new Uint8Array(to.buffer));
    console.log(`${name} ${level ? 'far' : 'near'}: ${to.length / 3} triangles, ${map.size} points, off by ${(error * 100).toFixed(2)}% of its size`);
  }
  await writeFile(`${out}${name}.bin`, Buffer.concat(pieces));
}
