import test from 'node:test';
import assert from 'node:assert/strict';
import { LeanCrowd, type MenInfo, type Pose } from '../../src/client/lean/crowd.ts';
import { backup } from '../../src/client/characters/army/standin.ts';
import { Man, death } from '../../src/client/characters/army/march.ts';
import { dressUp } from '../../src/client/characters/army/outfit.ts';
import { lookOf } from '../../src/shared/look.ts';
import type { ClientContext } from '../../src/client/core/context.ts';

const loop = (first: number): Pose => ({ first, count: 16, loop: true, seconds: 1, stride: 1.4 });
const info = (): MenInfo => ({ vertices: 0, indices: 0, frames: 64, stances: ['onehand'], anims: [], poses: { 'onehand/idle0': loop(0), 'onehand/walk0': loop(16), 'onehand/walk1': loop(16), 'onehand/walk2': loop(16) }, kinds: Array.from({ length: 6 }, (_, contingent) => ({ unit: 0, contingent, stance: 'onehand', held: '', levels: [[0, 3], [0, 3]] })) });
const ctx = { snapshot: { players: [] }, world: { groundHeight: () => 0 } } as unknown as ClientContext;

/** Forty men walk in a curve for two seconds. Where each of them was drawn in every picture, and how many poses that took. */
function walk(sparing: boolean, far: number, seat: number) {
  const data = backup(), crowd = new LeanCrowd(data, info()), men = Array.from({ length: 40 }, (_, i) => new Man(data, dressUp(data, lookOf('levy', i * 37)), i, 0, i * 37)), places: number[] = [], posed: number[] = []; crowd.sparing = sparing;
  for (let t = 0; t < 60; t++) {
    crowd.posed = 0;
    for (const m of men) { m.anim = 1; m.distance = far; m.speed = 1.2; m.travel = t ? 0.04 : 0; m.yaw = t * 0.02; m.position[0] = 300 + m.id * 2 + t * 0.03; m.position[2] = -500 + t * 0.026; m.staging = seat; crowd.add(m, ctx, 1 / 30, t / 30, t === 0, seat); m.drawn = t; }
    crowd.flush(); crowd.finish(); if (t) posed.push(crowd.posed);
    const where = new Map<number, number[]>();
    for (let r = 0; r < crowd.rows; r++) {
      const [x, y, z, k, c, s, f] = crowd.table.subarray(r * 12), at = [x, y, z];
      // What the shader does with the middle of his chest.
      if (f < 0) { const b = (-1 - f) * 480 + 36, l = crowd.live, p = [0, 1.2, 0, 1], q = [0, 1, 2].map((i) => (l[b + i * 4] * p[0] + l[b + i * 4 + 1] * p[1] + l[b + i * 4 + 2] * p[2] + l[b + i * 4 + 3]) * k); at[0] += q[0] * c + q[2] * s; at[1] += q[1]; at[2] += q[2] * c - q[0] * s; }
      where.set(Math.round((at[0] - 300 - t * 0.03) / 2), at);
    }
    for (const m of men) places.push(...(where.get(m.id) ?? [NaN, NaN, NaN]));
  }
  return { places, posed, cycles: men.map((m) => m.cycle) };
}

for (const [name, far, seat, share] of [['close by, with bones of their own', 10, 0, 1], ['sitting at 25 m, with bones of their own', 25, 1, 0.5], ['walking at 30 m', 30, 0, 0.5], ['walking at 50 m', 50, 0, 1 / 3], ['walking at 100 m', 100, 0, 0.25]] as const)
  test(`fewer poses, and nobody lags behind: ${name}`, () => {
    const all = walk(false, far, seat), few = walk(true, far, seat);
    assert.ok(all.posed.every((n) => n === 40)); assert.ok(few.posed.every((n) => Math.abs(n - 40 * share) <= 1), `poses per picture: ${few.posed.join(' ')}`);
    const most = Math.max(...all.places.map((v, i) => Math.abs(v - few.places[i]))); assert.ok(most < 0.05, `${most.toFixed(3)} m beside his place`);
    // The step he is in may be up to three pictures old, never more, and nothing of his way is lost.
    all.cycles.forEach((c, i) => assert.ok(Math.abs(c - few.cycles[i]) < 0.13, `${c} ${few.cycles[i]}`));
  });

test('two armies in one picture: the soldiers and the people in the stand are both drawn, and stay until somebody says something new', () => {
  const data = backup(), crowd = new LeanCrowd(data, info()), army = (from: number) => Array.from({ length: 12 }, (_, i) => { const m = new Man(data, dressUp(data, lookOf('levy', i * 37)), i, 0, i * 37); m.distance = 50; m.position[0] = from + i; return m; }), soldiers = army(0), stand = army(500);
  const all = (men: Man[]) => { for (const m of men) crowd.add(m, ctx, 1 / 30, 0, true, 0); crowd.flush(); }, drawn = () => Array.from({ length: crowd.rows }, (_, r) => crowd.table[r * 12] < 250).filter(Boolean).length;
  all(soldiers); all(stand); crowd.finish(); assert.equal(crowd.rows, 24); assert.equal(drawn(), 12);
  crowd.finish(); assert.equal(crowd.rows, 24);
  all(soldiers); all([]); crowd.finish(); assert.equal(crowd.rows, 12); assert.equal(drawn(), 12);
  all([]); crowd.finish(); assert.equal(crowd.rows, 0);
});

test('first sight of a body on a stair uses the resting plane in both live and baked rows', () => {
  const data = backup(), crowd = new LeanCrowd(data, info());
  const context = { ...ctx, world: { groundHeight: (x: number, z: number) => 3 + 0.5 * x - 0.25 * z } } as unknown as ClientContext;
  const add = (distance: number) => {
    const m = new Man(data, dressUp(data, lookOf('levy', 33)), 1, 0, 33);
    m.alive = false; m.anim = death; m.position = [0, 3, 0]; m.elapsed = 10; m.distance = distance;
    crowd.add(m, context, 1 / 60, 0, true, 0); crowd.flush(); crowd.finish();
    assert.ok(m.frozen && crowd.table[3] < 0);
    assert.equal(crowd.table[1], 3);
  };
  add(3);
  assert.ok(crowd.table[6] < 0);
  assert.deepEqual([...crowd.table.slice(4, 6)], [0.5, -0.25]);
  const dress = crowd.table[7];
  add(50);
  const code = Math.floor(crowd.table[7] / 2048);
  assert.equal(crowd.table[7] % 2048, dress);
  assert.equal((code % 64 - 32) / 28, 0.5);
  assert.equal((Math.floor(code / 64) - 32) / 28, -0.25);
});
