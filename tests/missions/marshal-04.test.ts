import assert from 'node:assert/strict';
import test from 'node:test';
import { patrol } from '../../src/client/stage/bowl/marshal.ts';
import { GATES, onRing, things } from '../../content/missions/04-new-year/camp.ts';
import { local } from '../../content/missions/04-new-year/places.ts';

const speed = (a: readonly number[], b: readonly number[]) => 30 * Math.hypot(a[0] - b[0], a[1] - b[1]);
const spin = (a: readonly number[], b: readonly number[]) => Math.abs(Math.atan2(Math.sin(a[2] - b[2]), Math.cos(a[2] - b[2])));

test('marshals slow and turn at both ends of the beat and keep clear of the fires and stakes', () => {
  const shy = new Float32Array(2), hazards = things.filter((q) => ['stakes', 'wreck', 'brazier'].includes(q.kind));
  for (let k = 0; k < 11; k++) {
    const [x, z] = onRing(k * 0.5712 + 0.2, -2.3);
    if (GATES.some((g) => Math.hypot(g.x - x, g.z - z) < g.half + 1)) continue;
    let last = patrol(k, 0, 0, [], shy, 0, 1 / 30), turned = 0;
    for (let j = 1; j <= 600; j++) {
      const p = patrol(k, j / 30, 0, [], shy, 0, 1 / 30);
      const [u, , w] = local([p[0], 0, p[1]]);
      for (const q of hazards) assert.ok(Math.hypot(q.x - u, q.z - w) > (q.kind === 'brazier' ? 1.35 : 2.7), k + ' at ' + q.kind);
      assert.ok(speed(p, last) < 1.4);
      const angle = spin(p, last);
      assert.ok(angle < 0.09);
      if (angle > 0.05) {
        assert.ok(speed(p, last) < 0.4);
        turned++;
      }
      last = p;
    }
    assert.ok(turned > 50);
  }
});

test('a marshal steps aside when crossed and runs from where he was when the barrier caught fire', () => {
  const shy = new Float32Array(2), origin = patrol(1, 10, 0, [], shy, 0, 1 / 30);
  let last = origin;
  for (let j = 1; j <= 60; j++) {
    const p = patrol(1, 10 + j / 30, Math.max(0, j - 30) / 6, [[origin[0] - 3 + j * 0.2, 0, origin[1], 2, 6, 0]], shy, 0, 1 / 30);
    assert.ok(speed(p, last) < 6 && spin(p, last) < 0.18);
    if (j === 30) assert.ok(Math.hypot(...shy) > 0.5);
    last = p;
  }
});

test('a sprint across the beat leaves space for both bodies, including along the fence', () => {
  for (let n = 0; n < 32; n++) {
    const shy = new Float32Array(2), start = patrol(1, 10, 0, [], shy, 0, 1 / 30);
    const vx = 7 * Math.sin(n * Math.PI / 16), vz = 7 * Math.cos(n * Math.PI / 16);
    for (let j = -45; j <= 45; j++) {
      const x = start[0] + vx * j / 30, z = start[1] + vz * j / 30;
      const p = patrol(1, 10 + j / 30, 0, [[x, 0, z, 2, vx, vz]], shy, 0, 1 / 30);
      assert.ok(Math.hypot(p[0] - x, p[1] - z) > 0.6);
    }
  }
});
