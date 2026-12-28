import test from 'node:test';
import assert from 'node:assert/strict';
import { THROUGH, where } from '../../content/missions/09-top-down/crate.ts';
import { spot } from '../../content/missions/09-top-down/places.ts';
import { built, tower } from './tower.ts';

test('both carriers and the chest clear the concrete return at the last turn on eight', built, async () => {
  const { g } = await tower(1, 5), w = g.world;
  // At walking speed the simulation advances 4.2 cm per tick. Inspect every 2 cm.
  for (let i = 0; i <= 200; i++) {
    const s = THROUGH - 4 + i / 50;
    for (const offset of [-0.72, 0.72]) {
      const [x, y, z] = spot(9, ...where(s + offset));
      assert.ok(!w.blocked(x, y + 0.15, z, 0.3, 1.5), 'carrier at ' + (s + offset));
      assert.ok(Math.abs(w.groundHeight(x, z, y + 0.32) - y) < 0.06);
    }
    const [x, z, h] = where(s);
    // The lid is 90 by 52 cm and the side box reaches back just over a metre.
    // The chest faces TO.hill, so its positive local x points along negative tower y.
    for (const [offset, radius] of [[-0.24, 0.34], [0.24, 0.34], [0.78, 0.32]]) {
      const [a, b, c] = spot(9, x, z - offset, h);
      assert.ok(!w.blocked(a, b + 0.45, c, radius, 0.6), 'chest at ' + s);
    }
  }
});
