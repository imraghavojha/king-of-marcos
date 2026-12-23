import assert from 'node:assert/strict';
import { test } from 'node:test';
import { YARD, YARD_IDS, FENCES } from '../../../src/client/world/buildings/yard-list.ts';
import { drawYard, drawFence } from '../../../src/client/world/buildings/yard.ts';
import { MeshSink, Frame } from '../../../src/client/world/buildings/mesh.ts';
import * as W from '../../../src/client/world/buildings/walls.ts';

// Every small shape on its own, over many seeds: a face that points the wrong way is a hole.
const L = { layer: 1, tint: [0.4, 0.4, 0.4] as const };
const wrong = (s: MeshSink) => { const m = s.finish(); let n = 0; for (let i = 0; i < m.index.length; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => m.index[i + k]), p = m.position, e = [0, 1, 2].map((k) => p[b * 3 + k] - p[a * 3 + k]), f = [0, 1, 2].map((k) => p[c * 3 + k] - p[a * 3 + k]); const q = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; if (q[0] * m.normal[a * 4] + q[1] * m.normal[a * 4 + 1] + q[2] * m.normal[a * 4 + 2] < -1e-6) n++; } return n; };
const P = (w: number, h: number, d: number) => ({ center: [0, 0, 0], half: [w, h, d], yaw: 0.4, pitch: 0, kind: 'rail' }) as never;
test('no small shape has a face pointing the wrong way', () => {
  for (const [id, name] of YARD_IDS.entries()) for (let seed = 0; seed < 60; seed++) { const [w, h, d] = YARD[name], s = new MeshSink(), g = new MeshSink(); drawYard(s, g, new Frame([0, 0, 0], 0.4), P(w / 2, h / 2, d / 2), id, seed, L, false); const n = wrong(s); assert.equal(n, 0, `yard ${name}, seed ${seed}`); }
  for (const [k, name] of FENCES.entries()) for (const far of [false, true]) for (let seed = 0; seed < 40; seed++) { const s = new MeshSink(), g = new MeshSink(); drawFence(s, g, new Frame([0, 0, 0], 1), P(1.2, 0.6, 0.03), k, seed % 5 === 0, seed & 1, L, seed, far); const n = wrong(s) + wrong(g); assert.equal(n, 0, `fence ${name}, seed ${seed}`); }
  const p = P(1.7, 1.5, 0.12) as { half: number[] }, z = -0.12, f = new Frame([0, 0, 0], 2);
  const tests: Record<string, (s: MeshSink, i: number) => void> = { stain: (s, i) => W.stain(s, f, p as never, Math.sin(i) * 1.8, Math.cos(i * 1.7) * 1.4, z, 0.3 + (i % 7) * 0.4, 0.8, 0.4, L, [3, 4], i), patch: (s, i) => W.patch(s, f, p as never, Math.sin(i) * 1.5, Math.cos(i) * 1.2, z, 1.5, 1.1, L, [0, 0], i), blocked: (s, i) => W.blocked(s, f, 0, 0, z, 1, 1.4, i % 2 > 0, L, L, [0, 0]), louvre: (s) => W.louvre(s, f, 0, 0, z, 0.8, 0.6, L, false), conduit: (s, i) => W.conduit(s, f, -1, -1.4, z, 2.8, 2.2, i), gas: (s, i) => W.gasMeters(s, f, 0, -1.4, z, 0.42 * (1 + (i % 5)), 0.75, 0.32), split: (s, i) => W.splitUnit(s, f, 0, 0, z, 0.86, 0.6, 1 + (i % 2), false), hood: (s) => W.hood(s, f, 0, 0.5, z, 1.6, 0.85, L), bars: (s) => W.bars(s, f, 0, 0, z, 1, 0.8), mural: (s, i) => W.mural(s, f, p as never, Math.sin(i) * 2, 0, z, 8, 2.6, i, L) };
  for (const [name, make] of Object.entries(tests)) for (let i = 0; i < 40; i++) { const s = new MeshSink(); make(s, i); const n = wrong(s); assert.equal(n, 0, `wall ${name}, number ${i}`); }
});
