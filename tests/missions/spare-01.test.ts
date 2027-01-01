import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { enter } from '../../src/sim/vehicles.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('whoever the truck leaves behind is told of the sedan, and can drive it', { skip: !existsSync('assets/built/' + INDEX_PATH) && 'requires the built city' }, async () => {
  const { game } = new Session({ mission: '01-quiet-hours', seed: 1, act: 'drive', players: CHARACTERS.slice(0, 2).map((character, id) => ({ id, character, name: '' })) }, (await levelFor('01-quiet-hours'))());
  game.tick();
  const truck = game.runtime.vehicle('truck')!, spare = game.runtime.vehicle('left0')!, [driver, left] = game.s.players, [x, y, z] = truck.position;
  const run = (ticks: number) => { for (let i = 0; i < ticks; i++) { driver.health = left.health = 100; game.tick(); } };
  const told = () => game.s.told.some((m) => m.id === 'drive/spare');
  driver.position = [x - 2.4, y, z + 1];
  assert.ok(enter(game, driver));
  left.position = [x + 9, y, z + 9];
  run(30);
  assert.ok(!told(), 'nobody is left behind while the truck stands there');
  truck.position = [x - 30, y, z - 24];
  left.position = [x - 26, y, z - 20];
  run(30);
  assert.ok(!told(), 'he has only climbed out beside the truck');
  left.position = [x + 9, y, z + 9];
  run(30);
  assert.ok(told(), 'nobody says a word about the sedan');
  // Seven seconds from behind the truck to the bonnet.
  run(210);
  const mechanic = game.runtime.person('mechanic')!;
  assert.ok(Math.hypot(mechanic.position[0] - spare.position[0], mechanic.position[2] - spare.position[2]) < 3.6, 'the mechanic is not at the sedan: ' + mechanic.position);
  left.position = [spare.position[0] - Math.cos(spare.yaw) * 1.9, spare.position[1], spare.position[2] + Math.sin(spare.yaw) * 1.9];
  assert.ok(enter(game, left), 'its door is shut');
  assert.equal(left.vehicle, spare.id);
  assert.ok(!spare.throttleLocked, 'it does not start');
});
