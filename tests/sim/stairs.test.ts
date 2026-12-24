import test from 'node:test';
import assert from 'node:assert/strict';
import type { Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { city, ground } from '../missions/b-places.ts';
import { arena, config } from './arenas.ts';

// The two staircases of Arba's building 2: landings one storey apart, and the ground under them.
const north: Vec3[] = [[3507, -31.86, -277.1], [3508.31, -28.61, -275.68], [3508.31, -25.36, -275.68]],
  south: Vec3[] = [[3538.4, -31.86, -268], [3536.35, -28.61, -270.04], [3536.35, -25.36, -270.04]];

test('on a winding staircase a soldier gets to a player on another floor, up and down', () => {
  const buildings = city([[3520, -30, -275]], 70), land = ground(), late: string[] = [];
  for (const [name, floors] of Object.entries({ north, south }))
    for (const [from, to] of [[0, 1], [1, 0], [0, 2], [2, 0], [1, 2], [2, 1]])
      for (const unit of ['levy', 'manAtArms', 'spearman'] as const) {
        const g = new Game(config(5), { mission: arena({ start: floors[to] }), buildings, ground: land, capacity: 64 });
        g.tick();
        g.runtime.act({ spawn: { unit, at: floors[from], fixed: true, pose: 'join' as never, group: 'a' } });
        const p = g.s.players[0];
        let t = 0;
        // He is there when he strikes. A spear reaches over half a flight.
        for (; t < 600 && p.health === 100; t++) {
          p.position = [...floors[to]];
          p.velocity = [0, 0, 0];
          g.s.army.wits[0] = 100;
          g.tick();
        }
        if (t === 600) late.push(`${name} ${from} to ${to}, ${unit}`);
        if (process.env.SHOW) console.log(name, from, to, unit, (t / 30).toFixed(1));
      }
  assert.deepEqual(late, []);
});
