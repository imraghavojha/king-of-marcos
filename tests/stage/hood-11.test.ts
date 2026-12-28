import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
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
