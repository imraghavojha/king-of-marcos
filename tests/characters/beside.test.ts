// Somebody comes down among the king's men: the two nearest who are free start back, whoever strikes goes on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { beside, near } from '../../src/client/characters/physical/army.ts';
import type { PlayerState, SoldierView } from '../../src/shared/types.ts';

const view = (men: [x: number, z: number, anim: number, y?: number][]) => ({ count: men.length, id: men.map((_, i) => i), x: men.map((m) => m[0]), y: men.map((m) => m[3] ?? 0), z: men.map((m) => m[1]), anim: men.map((m) => m[2]) }) as unknown as SoldierView, p = { id: 0, position: [0, 0, 0] } as unknown as PlayerState;
test('the two nearest who stand free, the nearest first', () => { assert.deepEqual(beside(p, view([[1.2, 0, 0], [0.7, 0, 3], [0, 0.9, 0], [3, 0, 0]]), []), [1, 2]); });
test('nobody who strikes, nobody a storey higher, nobody far away', () => { assert.deepEqual(beside(p, view([[0.6, 0, 6], [0.6, 0, 0, 3], [1.5, 0, 0]]), []), []); });
test('two at the same distance are both taken', () => { assert.deepEqual(beside(p, view([[0.8, 0, 0], [-0.8, 0, 0]]), []).sort(), [0, 1]); });
test('a truck may carry a man off along the road; nobody on his feet and nobody deep in the ground is that far from himself', () => {
  assert.ok(near(14.4, 0.6, false) && near(45, 1, false) && near(0.4, 0.1, true));
  assert.ok(near(4, 32, false, 0.2) && !near(4, 32, false, -9) && !near(4, 32, true, 0.2), 'down with a floor');
  assert.ok(!near(1.6, 0, true) && !near(1, 15, false) && !near(80, 0, false) && !near(NaN, 0, false) && !near(NaN, 0, true));
});
