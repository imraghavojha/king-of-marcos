import assert from 'node:assert/strict';
import test from 'node:test';
import { stagePoint, TURN } from '../../content/missions/08-command-performance/machines.ts';
import { covered } from '../../src/client/core/surface.ts';
import { curtains, LEGS } from '../../src/client/stage/missions/08-velvet.ts';

test('the lens sees both layers of each stage leg, with clear passages between them', () => {
  const move = (u: number) => curtains({ eye: stagePoint(u, 0, 2), put() {}, t: 0 }, []);
  const ray = (u: number, v: number, h = 1.5, side = 1) =>
    covered(stagePoint(u, v - side, h), [side * Math.sin(TURN), 0, side * Math.cos(TURN)], 2);
  move(7);
  try {
    for (const side of [-1, 1]) {
      assert.ok(ray(side * 9.49, 0.6, 2, -1) < 0.55);
      assert.equal(ray(side * 9.49, 2.5), 2);
      assert.equal(ray(side * 9.0, 0), 2);
    }
    for (const l of LEGS) {
      for (const side of [-1, 1]) {
        assert.ok(ray(l.u, l.v, 1.5, side) < 0.85);
        assert.ok(ray(l.u - Math.sign(l.u) * (l.wide / 2 + 0.24), l.v, 1.5, side) < 1);
      }
      assert.equal(ray(l.u, l.v, l.low - 0.2), 2);
      assert.equal(ray(l.u, l.v, l.low + l.high + 0.2), 2);
      assert.equal(ray(0, l.v), 2);
      assert.equal(ray(l.u, l.v + 1.7), 2);
    }
  } finally { move(30); }
  assert.equal(ray(LEGS[0].u, LEGS[0].v), 2);
});
