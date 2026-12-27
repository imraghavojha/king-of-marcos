// At the upright on the tower a balancing step reached for the street under the deck.
import assert from 'node:assert/strict';
import test from 'node:test';
import type { Ground } from './ground.ts';
import { Steps } from './steps.ts';

const deck = 25.2;
for (const kind of ['edge', 'break', 'moving', 'stair']) {
  test('a balancing step lands on reachable ground, ' + kind, () => {
    let height = deck, edge = kind === 'break' ? 1 : 0.24;
    const far = kind === 'stair' ? 0.2 : 11.9;
    const ground: Ground = { floor: (_x, z) => height - (z > edge ? far : 0), grip: () => 1, near: () => 0 };
    const steps = new Steps(), [left, right] = steps.feet;
    left.hx = -0.14; right.hx = 0.14; left.hy = right.hy = height;
    steps.begin(1);
    steps.lands(1, 0, 0.55, 0, ground, height);
    for (let n = 0; n < 12; n++) {
      if (n === 6) edge = 0.24;
      if (kind === 'moving') { height -= 0.02; steps.goesWith(() => [0, -0.02, 0]); }
      // Move towards the edge, then settle over the two shoes. A second
      // step home would otherwise start on the very frame we want to inspect.
      const landing = n >= 9;
      const x = landing ? (left.x + right.tx) / 2 : 0, z = landing ? right.tz / 2 : 0.18;
      // Keep the same capture point, but with a little speed still to
      // lose, so the planner does not immediately start a return step.
      const speed = 0.4, w = 3.16;
      steps.step(1 / 60, w, x - speed / w, z, speed, 0, x, z, 0, 0, 0, height, 1, ground);
      assert.ok(right.sy >= height - 0.21, 'sole at ' + right.sy + ' over deck ' + height);
      if (right.planted) break;
    }
    assert.ok(right.planted);
    assert.equal(right.sy, ground.floor(right.sx, right.sz, height + 0.6));
    if (kind === 'stair') assert.ok(right.sz > edge, 'a real step down must remain possible');
    else assert.ok(right.sz <= edge, 'the shoe must find the deck');
  });
}
