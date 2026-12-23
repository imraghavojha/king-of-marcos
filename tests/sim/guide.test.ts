import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import example from './example-mission.ts';
import { Game } from '../../src/sim/index.ts';
import { problems } from '../../src/sim/population.ts';
import { Button, type Vec3 } from '../../src/shared/types.ts';
import { building, config, wall } from './arenas.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const house = building(
  wall([0, 1.5, -5], [5, 1.5, 0.1]),
  wall([-5, 1.5, 0], [0.1, 1.5, 5]),
  wall([5, 1.5, 0], [0.1, 1.5, 5]),
  wall([0, 1.5, 5], [5, 1.5, 0.1], { opening: [-1, -1.5, 1, 1.2] }),
  wall([0, 0.05, 0], [5, 0.05, 5], { kind: 'floor' }),
);

test('the guide shows the example that is tested here', () => {
  assert.ok(read('../../src/sim/MISSIONS.md').includes('```ts\n' + read('./example-mission.ts') + '```'));
});

test('the example can be played to the end, on foot', () => {
  const g = new Game(config(4), { mission: example, buildings: [house], capacity: 1500 });
  assert.deepEqual(problems(g), []);
  const p = g.s.players[0],
    acts: string[] = [];
  const walk = (to: Vec3, buttons = 0, until = () => Math.hypot(to[0] - p.position[0], to[2] - p.position[2]) < 1) => {
    for (let t = 0; t < 4500 && !until(); t++) {
      const from = g.land.near(p.position, 4),
        goal = g.land.near(to, 6);
      g.land.spread(from, 500, goal);
      const way = g.land.route(goal) ?? to,
        k = way.length > 3 && Math.hypot(way[3] - p.position[0], way[5] - p.position[2]) > 0.5 ? 3 : Math.max(0, Math.min(6, way.length - 3)),
        there = Math.hypot(to[0] - p.position[0], to[2] - p.position[2]) < 1.2;
      g.input(0, { seq: t, moveX: 0, moveY: there ? 0 : 1, yaw: Math.atan2(p.position[0] - way[k], p.position[2] - way[k + 2]), pitch: 0, buttons, weaponSlot: 0 });
      for (const e of g.tick().events) if (e.type === 'mission' && ['home', 'yard', 'field', 'complete'].includes(e.phase)) acts.push(e.phase);
      p.health = 100;
    }
    assert.ok(until(), 'never got to ' + to);
  };
  walk([0, 0.2, 6], 0, () => g.s.objective?.id === 'yard');
  walk([0, 0, -104], Button.sprint);
  walk([0, 0, -105], Button.use, () => g.s.objective?.id === 'field');
  walk([20, 0, -215], Button.sprint, () => !g.s.objective);
  assert.deepEqual(acts, ['home', 'yard', 'field', 'complete']);
});
