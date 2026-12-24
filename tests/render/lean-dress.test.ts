import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { decode, encode, tidy } from '../../src/client/lean/columns.ts';
import { pack } from '../../src/client/lean/unpack.ts';
import { answer, dressed } from '../../src/client/world/buildings/worker.ts';
import type { Dress } from '../../src/client/world/buildings/occupation.ts';

// The lean renderer hangs what the army leaves on ready-made houses. Together they must be what the full renderer builds in one go.
const ROOT = 'assets/built/city/buildings/', index = existsSync(`${ROOT}index.json`) ? JSON.parse(readFileSync(`${ROOT}index.json`, 'utf8')) as { buildings: { tile: string; hero?: boolean; panels: number }[] } : null;

test('banners, boards and burnt windows on ready-made houses are those of the full renderer', { skip: !index }, () => {
  const many = new Map<string, number>(); for (const q of index!.buildings) if (q.panels && !q.hero) many.set(q.tile, (many.get(q.tile) ?? 0) + 1);
  const tile = [...many].filter(([, n]) => n <= 40).sort((a, c) => c[1] - a[1])[0][0], b = readFileSync(`${ROOT}tiles/${tile}.bin`), data = (): ArrayBuffer => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
  const army: Dress = { level: 3, contingent: 'redBoar' }, ids = index!.buildings.flatMap((q, i) => (q.tile === tile && !q.hero && q.panels ? [i] : [])), made = dressed({ kind: 'dress', tile, data: data(), army: ids.map((id) => [id, army]) })!, away = new Map(made.away);
  let hung = 0; for (const id of ids) {
    const near = (d?: Dress) => answer({ kind: 'near', tile, data: null, heroes: [], id, around: null, broken: [], army: d })!.solid, plain = near(), full = near(army), own = made.dress.parts!.get(id), n = index!.buildings[id].panels;
    for (let p = 0; p < n; p++) { const extra = own?.[p * 2 + 1] ?? 0; hung += extra; assert.equal((away.get(id)?.includes(p) ? 0 : plain.ranges[p * 2 + 1]) + extra, full.ranges[p * 2 + 1], `house ${id}, panel ${p}`); }
  }
  assert.ok(hung > 3000 && made.away.length, 'something hangs there, and some windows burned');
  const u = pack(made.dress), head = JSON.parse(u.head) as { squares: { i: number; j: number; sections: [number, number][] }[]; clusters: number }, v = new DataView(u.vertices.buffer); assert.equal(u.vertices.length, made.dress.position.length / 3 * 20); let seen = 0;
  for (const q of head.squares) for (let c = q.sections[0][0]; c < q.sections[0][0] + q.sections[0][1]; c++) { const [first, count, x0, , , x1] = u.clusters.subarray(c * 8, c * 8 + 8); seen += count; for (let i = first; i < first + count; i++) { const at = u.indices[i], x = v.getInt16(at * 20, true) / 128; assert.ok(x >= x0 - 0.01 && x <= x1 + 0.01 && Math.abs(x + q.i * 64 - made.dress.position[at * 3]) < 0.01); } }
  assert.equal(seen, u.indices.length, 'every triangle is drawn once'); for (let i = 3; i < u.runs.length; i += 3) assert.ok(u.runs[i] > u.runs[i - 3], 'sorted by house and panel');
});

test('a tile sorted into columns comes back as it was', () => {
  let seed = 7; const r = (n: number): number => (seed = (seed * 1103515245 + 12345) >>> 0) % n, vertices = Uint8Array.from({ length: 300 * 20 }, () => r(256)), indices = Uint32Array.from({ length: 900 }, () => r(280)), runs = Uint32Array.from({ length: 90 }, () => r(2 ** 31)), clusters = Float32Array.from({ length: 24 }, () => r(1000) / 8);
  const t = tidy({ vertices, indices, runs, clusters }), back = decode(encode(t), { vertices: t.vertices.length / 20, indices: 900, runs: 30, clusters: 3 }); assert.deepEqual(back, t); assert.ok(t.vertices.length / 20 <= 280, 'corners nobody uses are gone');
  for (let i = 0; i < 900; i += 37) assert.deepEqual(back.vertices.subarray(back.indices[i] * 20, back.indices[i] * 20 + 20), vertices.subarray(indices[i] * 20, indices[i] * 20 + 20));
});
