// Places of missions 11 and 15 that lay inside something solid (31 December): where somebody stands, a body has room.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { WALL } from '../../content/missions/15-open-gym/life.ts';
import type { Vec3 } from '../../src/shared/types.ts';

const world = async (mission: string) => { const g = new Game({ seed: 3, mission, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))()); for (let i = 0; i < 5; i++) g.tick(); return g; };
const free = (g: Game, p: Vec3) => { const y = g.world.groundHeight(p[0], p[2], p[1] + 0.7); assert.ok(Math.abs(y - p[1]) < 0.5, `${p}: the floor is at ${y}`); return !g.world.blocked(p[0], y, p[2], 0.31, 1.66); };

test('mission 15: the two at the wall stand in their rooms, and the way from one to the other is free all along', async () => {
  const g = await world('15-open-gym');
  assert.ok(free(g, WALL.one) && free(g, WALL.two));
  // The partition is still between them.
  assert.ok(Array.from({ length: 21 }, (_, i) => i / 20).some((t) => g.world.blocked(WALL.one[0] + (WALL.two[0] - WALL.one[0]) * t, WALL.one[1] + 0.05, WALL.one[2] + (WALL.two[2] - WALL.one[2]) * t, 0.02, 1.6)));
  const way = [WALL.one, ...WALL.way];
  for (let i = 1; i < way.length; i++) for (let k = 0; k <= 20; k++) {
    const p = way[i].map((q, n) => way[i - 1][n] + (q - way[i - 1][n]) * k / 20) as Vec3;
    assert.ok(free(g, p), `leg ${i}, ${p.map((q) => q.toFixed(2))}`);
  }
  assert.ok(free(g, g.mission.areas.ridge.center));
});
test('mission 11: all four have room where they start', async () => {
  const g = await world('11-last-mile'), { starts } = await import('../../content/missions/11-last-mile/places.ts');
  for (const p of starts) assert.ok(free(g, p), String(p));
});
