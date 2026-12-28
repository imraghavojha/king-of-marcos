import assert from 'node:assert/strict';
import test from 'node:test';
import { wayOut } from '../../content/missions/02-toll-road/moment.ts';
import { LIP, SPAN, TOP, Z } from '../../content/missions/02-toll-road/flyover.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('walkers keep aiming for the cab after the first friend gets in on the cracking span', async () => {
  const mission = '02-toll-road', players = CHARACTERS.slice(0, 4).map((character, id) => ({ id, character, name: '' }));
  const g = new Game({ mission, players, seed: 5 }, (await levelFor(mission))());
  const c = g.runtime, truck = g.s.vehicles[0];
  let step = 'groans';
  Object.defineProperty(c, 'big', { get: () => step });
  for (const p of c.players) p.vehicle = null;
  assert.ok(wayOut(c)![0] > LIP - SPAN, 'wait on the span while the spare approaches');
  truck.position = [LIP - 9, TOP, Z - 1];
  c.counters['deck/car'] = truck.id;
  step = 'gives';
  for (const p of c.players) {
    assert.deepEqual(wayOut(c), truck.position);
    p.vehicle = truck.id;
    truck.position[0] -= 0.1;
  }
  assert.deepEqual(wayOut(c), [LIP - SPAN - 12, TOP, Z], 'aboard, look at the trestle');
  step = 'abyss';
  assert.deepEqual(wayOut(c), [LIP + 3, TOP, Z]);
});
