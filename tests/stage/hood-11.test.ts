import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { bolted } from '../../src/client/stage/missions/11-truck.ts';
import { lastMile } from '../../src/client/stage/missions/11.ts';

test('the work lamp follows the hood interaction, even without hearing the cooler pickup', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '11-last-mile', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const s = new Session({ mission, seed: 1, players }, (await levelFor(mission))());
  const { snapshot } = s.step([]);
  function lamp(active: boolean, act: string) {
    const props = snapshot.props!.map(p => p.id === 'bonnet' ? { ...p, active } : p);
    const objective = { ...snapshot.objective!, id: act };
    return new Stage(lastMile).read(s.game, { ...snapshot, props, objective, told: [] }, []).notes.find(n => n.key === 'hoodfire');
  }
  assert.equal(lamp(false, 'load'), undefined);
  const [x, , z] = lamp(true, 'load')!.position;
  const [a, , b] = s.game.point('bonnet');
  assert.ok(Math.hypot(x - a, z - b) < 2);
  assert.equal(lamp(false, 'chase'), undefined);
});

test('the kerb and the truck never show the cooler at the same time, including a late join', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '11-last-mile', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const s = new Session({ mission, seed: 1, players }, (await levelFor(mission))());
  const { snapshot } = s.step([]);
  for (const lifted of [false, true]) {
    const props = snapshot.props!.map(p => p.id === 'bonnet' ? { ...p, active: lifted } : p);
    const notes = new Stage(lastMile).read(s.game, { ...snapshot, props, told: [] }, []).notes;
    const chests = notes.filter(n => n.key === 'cold');
    assert.equal(chests.length, 1);
    const [x, , z] = chests[0].position;
    const [a, , b] = lifted ? snapshot.vehicles[0].position : s.game.point('cooler');
    assert.ok(Math.hypot(x - a, z - b) < 2);
    const light = notes.find(n => n.key === 'coolerLight');
    assert.equal(!!light, !lifted);
    if (light) {
      const [u, y, v] = snapshot.players[0].position;
      assert.ok(!s.game.world.covered(u, y + 1.55, v, ...light.position));
    }
  }
});

test('the lit front corner faces the cooler and offers the hood repair on foot', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '11-last-mile', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const s = new Session({ mission, seed: 1, players }, (await levelFor(mission))());
  // The cars are locked from the first second on, until the engine has been seen to (`dead` in crew.ts). Before that nobody has got to the hood.
  for (let i = 0; i < 40; i++) s.step([]);
  s.game.s.used.push('cooler');
  s.game.runtime.prop('bonnet')!.active = true;
  const truck = s.game.s.vehicles[0];
  const [x, y, z] = bolted(truck).at(1.6, 0, -2.4);
  s.game.s.players[0].position = [x, s.game.world.groundHeight(x, z, y + 1), z];
  const { snapshot } = s.step([]);
  assert.equal(snapshot.players[0].use, 'work');
  const lamp = new Stage(lastMile).read(s.game, snapshot, []).notes.find(n => n.key === 'hoodfire')!;
  assert.ok(Math.hypot(x - lamp.position[0], z - lamp.position[2]) < 1);
  const [a, b, c] = s.game.point('cooler');
  assert.ok(!s.game.world.covered(a, b + 1.55, c, ...lamp.position));
});
