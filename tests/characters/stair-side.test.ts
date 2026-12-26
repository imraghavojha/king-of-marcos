import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

const skip = existsSync('assets/built/characters/army') ? false : 'the army is not built here';
// The floor under a body is a sheet. At the open side of a stair a shin went through it, was held from both sides, and one dead man in fifteen hung up to 1.8 m over the floor by it.
test('whoever dies on a stair with an open side does not hang from it by a leg', { skip }, async () => {
  const { HANGS, stairs } = await import('../../tools/characters/physical/stairs.ts');
  const dead = await stairs(34), up = dead.map((r) => Math.min(r.hips, r.chest)), far = dead.filter((r, i) => up[i] > HANGS + 0.2);
  assert.equal(dead.filter((r) => r.own).length, 34, 'all of them have a body');
  assert.deepEqual(far.map((r) => `${r.id} at ${r.at}: hips ${r.hips.toFixed(2)} chest ${r.chest.toFixed(2)}`), []);
});
