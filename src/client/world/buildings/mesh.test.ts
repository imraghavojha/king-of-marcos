import assert from 'node:assert/strict';
import test from 'node:test';
import type { Vec3 } from '../../../shared/types.ts';
import { Frame, LAYERS, MeshSink, UV_SCALE, box, layerOf, tube, type Look, type MeshData } from './mesh.ts';

const wood = (name: string): Look => ({ layer: layerOf(name), tint: [0.4, 0.3, 0.2] }), here = new Frame([12, 3, -7], 0.4);
function made(draw: (s: MeshSink) => void): MeshData {
  const s = new MeshSink();
  s.panel(0);
  draw(s);
  return s.finish();
}
/** For every triangle: how far the grain (u) turns away from `along`, as a cosine, and how bright it is. */
function grain(m: MeshData, along: Vec3) {
  const out: { cos: number; tone: number; end: boolean; wide: [number, number] }[] = [], d = here.direction(...along);
  for (let t = 0; t < m.index.length; t += 3) {
    const [a, b, c] = [m.index[t], m.index[t + 1], m.index[t + 2]], p = (i: number) => [0, 1, 2].map((k) => m.position[i * 3 + k]), uv = (i: number) => [m.uv[i * 2] / UV_SCALE, m.uv[i * 2 + 1] / UV_SCALE];
    const [A, B, C] = [p(a), p(b), p(c)], [ta, tb, tc] = [uv(a), uv(b), uv(c)], u1 = tb[0] - ta[0], u2 = tc[0] - ta[0], v1 = tb[1] - ta[1], v2 = tc[1] - ta[1], det = u1 * v2 - u2 * v1;
    const way = [0, 1, 2].map((k) => ((B[k] - A[k]) * v2 - (C[k] - A[k]) * v1) / (det || 1e-9)), long = Math.hypot(...way) || 1;
    const n = [0, 1, 2].map((k) => m.normal[a * 4 + k] / 127), vs = [ta[1], tb[1], tc[1]].map((v) => v % 1.6);
    out.push({ cos: Math.abs(way[0] * d[0] + way[1] * d[1] + way[2] * d[2]) / long, tone: m.tint[a * 4], end: Math.abs(n[0] * d[0] + n[1] * d[1] + n[2] * d[2]) > 0.9, wide: [Math.min(...vs), Math.max(...vs)] });
  }
  return out;
}

const AXES: [string, Vec3][] = [['x', [1, 0, 0]], ['y', [0, 1, 0]], ['z', [0, 0, 1]]];
for (const [name, along] of AXES) {
  const reach = (w: number, h: number): Vec3 => along.map((k, i) => (k ? 1.5 : i === (along[0] ? 1 : 0) ? w : h)) as Vec3, neg = (p: Vec3) => p.map((v) => -v) as Vec3;
  for (const layer of ['lumber', 'planks', 'charred']) test(`the grain of ${layer} runs along a beam and along a pole that lie on ${name}`, () => {
    const beam = made((s) => box(s, here, neg(reach(0.07, 0.12)), reach(0.07, 0.12), wood(layer))), pole = made((s) => tube(s, here, along.map((k) => -k) as Vec3, along, 0.1, wood(layer), 8));
    for (const m of [beam, pole]) {
      const all = grain(m, along), sides = all.filter((t) => !t.end), ends = all.filter((t) => t.end);
      assert.ok(sides.length >= 8 && ends.length);
      for (const t of sides) assert.ok(t.cos > 0.98, `striped across: ${t.cos}`);
      const tone = (l: typeof all) => l.reduce((n, t) => n + t.tone, 0) / l.length;
      assert.ok(tone(ends) < tone(sides) * 0.93, 'a sawn end is darker than the side');
      if (layer !== 'charred') for (const t of sides) assert.ok((t.wide[0] >= 0.94 && t.wide[1] <= 1.2) || (t.wide[0] >= 1.2 && t.wide[1] <= 1.456), `a joint between two boards in one piece of wood: ${t.wide}`);
    }
  });
}

test('nothing is drawn with the stack of thin strips', () => {
  const m = made((s) => { box(s, here, [-0.1, -0.1, -1], [0.1, 0.1, 1], wood('lumber')); tube(s, here, [0, 0, 0], [0, 1, 0], 0.02, wood('lumber')); box(s, here, [-1, -0.01, -1], [1, 0.01, 1], wood('lumber')); });
  for (let i = 3; i < m.tint.length; i += 4) assert.equal(LAYERS[m.tint[i]].name, 'planks');
});

test('a floor of planks and a brick stay as their builder laid them', () => {
  const floor = grain(made((s) => box(s, here, [-2, -0.02, -1.5], [2, 0.02, 1.5], wood('planks'), { turn: false } as never)), [1, 0, 0]);
  assert.ok(floor.length === 12);
  const brick = made((s) => box(s, here, [-0.1, -0.05, -0.9], [0.1, 0.05, 0.9], wood('brickRed')));
  assert.equal(brick.index.length, 36);
});
