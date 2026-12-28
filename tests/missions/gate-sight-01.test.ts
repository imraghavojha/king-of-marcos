import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { SPECS } from '../../src/client/vehicles/specs.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { quietHours } from '../../src/client/stage/missions/01.ts';

test('the lead car waits where the driver can still see its brake lights through the gate', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '01-quiet-hours', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const s = new Session({ mission, act: 'drive', seed: 1, players }, (await levelFor(mission))());
  const g = s.game;
  for (let tick = 0; tick < 180; tick++) s.step([]);
  const { snapshot, events } = s.step([]);
  const frame = new Stage(quietHours).read(g, snapshot, events);
  const lights = frame.notes.filter(n => n.key.startsWith('escape/tail'));
  assert.equal(lights.length, 2);
  const car = g.runtime.vehicle('escape')!, yaw = 2 * Math.atan2(car.rotation[1], car.rotation[3]);
  for (const side of [-1, 1]) {
    const light = lights.find(n => n.key === 'escape/tail' + side)!;
    const [x, y, z] = side < 0 ? SPECS.sedan.points.tailL : SPECS.sedan.points.tailR;
    assert.equal(light.model, 'ledRed');
    assert.deepEqual(light.position, frame.at(car.position, x, y, z, yaw));
  }
  const truck = g.runtime.vehicle('truck')!;
  const [x, y, z] = truck.position;
  const [a, h, b] = g.runtime.vehicle('escape')!.position;
  assert.ok(Math.hypot(x - a, z - b) > 12);
  assert.ok(!g.world.covered(x, y + 1.55, z, a, h + 0.95, b));
  assert.ok(lights.some(n => !g.world.covered(x, y + 1.55, z, ...n.position)));
});

test('the amber roof light waits for a driver still outside when the engine catches', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '01-quiet-hours', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const s = new Session({ mission, act: 'drive', seed: 1, players }, (await levelFor(mission))());
  const { snapshot } = s.step([]);
  const truck = s.game.runtime.vehicle('truck')!;
  const stage = new Stage(quietHours);
  const view = (vehicle: number | null) => stage.read(s.game, {
    ...snapshot, players: snapshot.players.map(p => ({ ...p, vehicle })),
  }, []).notes;
  const before = view(null);
  const housing = before.find(n => n.key === 'beacon')!;
  const flashes = before.filter(n => n.key.startsWith('beacon/flash'));
  assert.equal(flashes.length, 2);
  for (const lamp of flashes) {
    assert.equal(lamp.model, 'led');
    assert.ok(Math.hypot(lamp.position[0] - housing.position[0], lamp.position[2] - housing.position[2]) < 0.09);
    assert.ok(!s.game.world.covered(3502, -30.8, -394, ...lamp.position));
  }
  assert.ok(!before.some(n => n.key.startsWith('gate/beam')));
  const after = view(truck.id);
  assert.ok(!after.some(n => n.key.startsWith('beacon/flash')));
  assert.ok(after.some(n => n.key.startsWith('gate/beam')));
  assert.deepEqual(after.find(n => n.key === 'beacon')!.position, housing.position);
});
