import assert from 'node:assert/strict';
import test from 'node:test';
import { above } from '../../src/client/ui/room.ts';

const box = (left: number, top: number, right: number, bottom: number) => ({ left, top, right, bottom });
test('a sign stands above the words it would lie on, also when it lands on the next ones, and where it is when nothing is there', () => {
  const words = [box(400, 600, 800, 640), box(500, 540, 700, 590)];
  assert.deepEqual(above(100, 620, 20, 90, 20, 20, words), [100, 620]);
  for (const x of [390, 600, 790]) {
    const [u, v] = above(x, 620, 20, 90, 20, 20, words);
    assert.equal(u, x); for (const b of words) assert.ok(u + 90 <= b.left || u - 20 >= b.right || v + 20 <= b.top || v - 20 >= b.bottom, `${x} -> ${v}`);
    assert.ok(v > 480, 'and no further than it has to');
  }
});
