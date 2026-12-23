import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Frame, MeshSink, box, hex, layerOf, merge, tube, type MeshData } from '../../../src/client/world/buildings/mesh.ts';

const look = { layer: layerOf('ashlar'), tint: hex('#c8b48c') };

/** Signed volume, and whether every triangle faces the way its normals say. */
function measure(m: MeshData) {
  let volume = 0;
  const at = (i: number) => m.position.subarray(m.index[i] * 3, m.index[i] * 3 + 3);
  for (let i = 0; i < m.index.length; i += 3) {
    const [a, b, c] = [at(i), at(i + 1), at(i + 2)];
    const u = [0, 1, 2].map((k) => b[k] - a[k]), v = [0, 1, 2].map((k) => c[k] - a[k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const s = m.normal.subarray(m.index[i] * 4, m.index[i] * 4 + 3);
    assert.ok(n[0] * s[0] + n[1] * s[1] + n[2] * s[2] > 0, `triangle ${i / 3} is inside out`);
    volume += (a[0] * n[0] + a[1] * n[1] + a[2] * n[2]) / 6;
  }
  return volume;
}

test('boxes and tubes are closed and face outwards in any frame', () => {
  for (const [yaw, pitch] of [[0, 0], [1.1, 0], [-2.4, 0.7]]) {
    const frame = new Frame([5, -2, 9], yaw, pitch);
    const a = new MeshSink();
    box(a, frame, [-1, 0, -0.5], [2, 1.5, 0.5], look);
    assert.ok(Math.abs(measure(a.finish()) - 4.5) < 1e-3);
    const b = new MeshSink();
    tube(b, frame, [0, 0, 0], [0.4, 2, -1], 0.1, look, 24);
    const expected = Math.PI * 0.01 * Math.hypot(0.4, 2, 1);
    assert.ok(Math.abs(measure(b.finish()) - expected) < expected * 0.03);
  }
});

test('texture size is true to scale', () => {
  const sink = new MeshSink();
  box(sink, new Frame([0, 0, 0]), [0, 0, 0], [3, 2, 1], look, { skip: ['x0', 'x1', 'y0', 'y1', 'z1'] });
  const { uv } = sink.finish();
  const u = [0, 2, 4, 6].map((i) => uv[i] / 256), v = [1, 3, 5, 7].map((i) => uv[i] / 256);
  assert.deepEqual([Math.max(...u) - Math.min(...u), Math.max(...v) - Math.min(...v)], [3, 2]);
});

test('each panel keeps its own index range, through growth and merging', () => {
  const sink = new MeshSink();
  for (const id of [0, 2, 700]) { sink.panel(id); for (let i = 0; i <= id; i++) box(sink, new Frame([i, 0, 0]), [0, 0, 0], [1, 1, 1], look); }
  assert.throws(() => sink.panel(5), /order/);
  const mesh = sink.finish(702);
  assert.equal(mesh.ranges.length, 1404);
  const count = (id: number) => mesh.ranges[id * 2 + 1];
  assert.deepEqual([count(0), count(1), count(2), count(700), count(701)], [36, 0, 108, 36 * 701, 0]);
  assert.equal(mesh.ranges[1400] + count(700), mesh.index.length);
  assert.ok(Math.abs(measure(mesh) - 705) < 0.1);
  const { data, starts } = merge([mesh, mesh], [[0, 0, 0], [0, 50, 0]]);
  assert.ok(Math.abs(measure(data) - 1410) < 0.5);
  assert.equal(starts[1].index, mesh.index.length);
});

test('unknown materials are refused', () => assert.throws(() => layerOf('gold'), /palette/));
