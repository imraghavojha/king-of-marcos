import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { bowl, doors } from '../../content/missions/04-new-year/places.ts';
import { settle } from '../../content/missions/06-home-court/solid.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { mapTick } from '../../src/sim/acts.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('The road: the last two escorts can leave through the open cell doors before a checkpoint reload', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '04-new-year', players = CHARACTERS.map((character, id) => ({ character, id, name: '' }));
  const g = new Game({ mission, seed: 2, players }, (await levelFor(mission))());
  const { land, world } = g, out = bowl(95, -3, -0.3);
  // The live game has the original map, built with both cells locked.
  // A restore rebuilds it from the open doors and used to hide the fault.
  const inside = [[1355.53, -35.95, -220.19], [1355.10, -35.95, -220.49]];
  const canLeave = (p: number[]) => {
    const from = land.near([p[0], p[1], p[2]], 6), to = land.near(out, 10, land.part[from]);
    if (from < 0 || to < 0) return false;
    land.spread(from, 2000, to);
    return !!land.route(to);
  };
  assert.ok(inside.every((p) => !canLeave(p)));
  const open = doors.map(({ name }) => ({ id: name!, active: false }));
  settle(world, doors, open);
  for (let i = 0; i < 30; i++) mapTick(g);
  assert.ok(inside.every(canLeave), 'both escorts have a route to the car park');
  settle(world, doors, open);
  assert.equal(world.stale.length, 0, 'unchanged doors do not rebuild the map');
});
