import assert from 'node:assert/strict';
import test from 'node:test';
import { above, room } from '../../src/client/ui/room.ts';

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

test('a word that fades out keeps its room until it is gone: the arrow lay across the goal of 08', (t) => {
  let now = 1000, on = true;
  const real = performance.now.bind(performance), g = globalThis as unknown as { innerWidth?: number; innerHeight?: number };
  performance.now = () => now; g.innerWidth = 1280; g.innerHeight = 720;
  t.after(() => { performance.now = real; delete g.innerWidth; delete g.innerHeight; });
  const goal = { textContent: 'Find a costume', getBoundingClientRect: () => ({ ...box(36, 655, 205, 688), width: 169 }) } as unknown as HTMLElement;
  const { clear } = room([[goal, () => on]]), arrow = () => clear(36, 675, 28, 28, 12, 42)[1];
  assert.ok(arrow() + 42 <= 655, 'while it stands');
  on = false; now += 100; assert.ok(arrow() + 42 <= 655, 'while it fades');
  now += 300; assert.ok(arrow() + 42 <= 655, 'while it still can be read');
  now += 400; assert.equal(arrow(), 675, 'and when it is gone the place is free again');
});
