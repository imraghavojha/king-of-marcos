import assert from 'node:assert/strict';
import test from 'node:test';
import type { Vec3 } from '../../src/shared/types.ts';
import { catches, climbs, flies, HOLDS, type Jump } from '../../content/missions/11-last-mile/jumpers.ts';

// The men in the car park of mission 11 who jump for the truck: a leap, two hands that catch it, and a climb. No city is needed for it.
test('whoever jumps for the truck flies as a body flies, is torn along by his hands, and nobody drags him to his place', () => {
  const JUMP: Jump[] = Object.values(HOLDS).flatMap((hold) => [-1, 1].map((side) => ({ t: 5, side: side as -1 | 1, hold: hold as Vec3 }))).filter((j) => Math.abs(j.hold[0]) < 1.3 || Math.sign(j.hold[0]) === j.side);
  for (const j of JUMP) {
    const to = catches(j), from: Vec3 = [j.side * 2.7, 0, to[2]], air = Array.from({ length: 17 }, (_, i) => flies(from, to, i / 16.5)), pull = air.slice(2).map((p, i) => (p[1] - 2 * air[i + 1][1] + air[i][1]) * 900);
    assert.ok(pull.every((n) => Math.abs(n + 9.81) < 0.3), `his weight in the air: ${pull.map((n) => n.toFixed(1))}`);
    assert.ok(Math.hypot(to[0] - from[0], to[2] - from[2]) / 0.55 < 4, 'no faster than one jumps to the side');
    const way = Array.from({ length: 70 }, (_, i) => climbs(j, i / 30)), fast = way.slice(1).map((p, i) => Math.hypot(...p.map((n, q) => n - way[i][q])) * 30);
    assert.ok(Math.hypot(...way[0].map((n, q) => n - to[q])) < 1e-6 && Math.hypot(...way[69].map((n, q) => n - j.hold[q])) < 1e-6, 'from where he caught it to where he stays');
    assert.ok(Math.max(...fast) < 4.6, `metres a second on the truck: ${Math.max(...fast).toFixed(1)}`);
    assert.ok(way.every((p) => Math.abs(p[0]) > 1.12 || p[2] > 3.15 || p[1] > 1.3), 'never through its side');
    const steady = way.slice(20, 50).map((p, i) => p[1] - way[19 + i][1]);
    assert.ok(Math.max(...steady) - Math.min(...steady) > 0.001 || j.hold[1] < 1, 'he does not rise like a lift');
  }
});
