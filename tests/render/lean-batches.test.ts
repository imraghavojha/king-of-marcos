import test from 'node:test';
import assert from 'node:assert/strict';
import { Batches } from '../../src/client/lean/batches.ts';
import type { GL } from '../../src/client/lean/gl.ts';

function paint(runs: number[], supported: boolean) {
  const calls: number[][] = [], triangles: number[] = [];
  const gl = {
    TRIANGLES: 4, UNSIGNED_INT: 5125,
    getExtension: (name: string) => supported && name === 'WEBGL_multi_draw' ? {
      multiDrawElementsWEBGL(mode: number, counts: Int32Array, at: number, type: number, offsets: Int32Array, start: number, n: number) {
        assert.equal(mode, 4); assert.equal(type, 5125);
        const call: number[] = [];
        for (let i = 0; i < n; i++) call.push(offsets[start + i], counts[at + i]);
        calls.push(call);
      },
    } : null,
    drawElements(mode: number, count: number, type: number, offset: number) {
      assert.equal(mode, 4); assert.equal(type, 5125); calls.push([offset, count]);
    },
  } as unknown as GL;
  const pass = new Batches(gl, n => triangles.push(n));
  for (let i = 0; i < runs.length;) i = pass.town(runs, i);
  return { calls, triangles };
}

test('only adjacent runs with the same light and corner share a call, including for panes', () => {
  const runs = [9, 6, 1, 0, 0,  0, 3, 1, 0, 0,  36, 3, 2, 0, 0,  39, 6, 2, 64, 0,  21, 9, 2, 64, -64];
  const batch = paint(runs, true), one = paint(runs, false);
  assert.deepEqual(batch.calls, [[36, 6, 0, 3], [144, 3], [156, 6], [84, 9]]);
  assert.deepEqual(batch.triangles, [3, 1, 2, 3]);
  assert.deepEqual(one.calls.flat(), batch.calls.flat());
  assert.deepEqual(one.triangles, [2, 1, 1, 2, 3]);
});

test('a full batch resumes where it stopped without drawing the gaps', () => {
  const runs = Array.from({ length: 301 }, (_, i) => [6 * i, 3, 0, 0, 0]).flat();
  const batch = paint(runs, true);
  assert.deepEqual(batch.calls.flat(), paint(runs, false).calls.flat());
  assert.deepEqual(batch.triangles, [128, 128, 45]);
});

function army(supported: boolean, pass: 0 | 1 | 'shadow', size = 6) {
  const calls: number[][] = [], triangles: number[] = [];
  let rows: number[] = [];
  const gl = {
    getExtension: () => supported ? {
      multiDrawElementsInstancedWEBGL(_m: number, counts: Int32Array, at: number, _t: number, offsets: Int32Array, start: number, copies: Int32Array, from: number, n: number) {
        assert.equal(rows.length, n);
        for (let i = 0; i < n; i++) calls.push([rows[i], offsets[start + i], counts[at + i], copies[from + i]]);
      },
    } : null,
    uniform1iv(_loc: unknown, data: Int32Array, from: number, n: number) { rows = [...data.slice(from, from + n)]; },
    drawElementsInstanced(_m: number, count: number, _t: number, offset: number, copies: number) { calls.push([rows[0], offset, count, copies]); },
  } as unknown as GL;
  const p = { int(_name: string, value: number) { rows = [value]; }, loc: (name: string) => name };
  const groups = Array.from({ length: size }, (_, i) => ({ kind: 0, level: i % 3, first: i * 5, count: i % 4 + 1 }));
  const info = { kinds: [{ levels: [[18, 12], [6, 9], [0, 3]] }] };
  new Batches(gl, n => triangles.push(n)).men(p as never, { groups, info: info as never }, pass);
  return { calls, triangles };
}

test('the row for every soldier and the simpler mesh for his shadow survive batching', () => {
  assert.deepEqual(army(true, 0).calls, [[0, 72, 12, 1], [15, 72, 12, 4]]);
  assert.deepEqual(army(true, 1).calls, [[5, 24, 9, 2], [10, 0, 3, 3], [20, 24, 9, 1], [25, 0, 3, 2]]);
  assert.deepEqual(army(true, 'shadow').calls, [[0, 24, 9, 1], [5, 24, 9, 2], [15, 24, 9, 4], [20, 24, 9, 1]]);
  for (const pass of [0, 1, 'shadow'] as const) {
    const multi = army(true, pass, 420), one = army(false, pass, 420);
    assert.deepEqual(multi.calls, one.calls);
    assert.ok(multi.triangles.length < one.triangles.length);
    assert.equal(multi.triangles.reduce((a, b) => a + b), one.triangles.reduce((a, b) => a + b));
  }
});
