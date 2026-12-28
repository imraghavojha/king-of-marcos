import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { openGym } from '../../src/client/stage/missions/15.ts';

test('after the saddles, the light leads away from the ledge to the stairs below it', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '15-open-gym', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const s = new Session({ mission, act: 'ready', seed: 1, players }, (await levelFor(mission))());
  const { snapshot } = s.step([]);
  function lights(done: string) {
    const props = snapshot.props!.map(p => p.id === done ? { ...p, active: false } : p);
    return new Stage(openGym).read(s.game, { ...snapshot, props }, []).notes.filter(n => n.key.startsWith('hornWay'));
  }
  assert.equal(lights('horn').length, 0);
  assert.equal(lights('').length, 0);
  const route = lights('saddles');
  assert.equal(route.length, 5);
  for (const [i, [x, y, z]] of [[-1140, 20.19, 36], [-1151.5, 20.2, 39.5], [-1157.5, 20.2, 33.5], [-1166.5, 20.5, 29.5], [-1160.5, 25, 23.5]].entries()) {
    const [u, h, v] = route[i].position;
    assert.ok(!s.game.world.covered(x, y + 1.55, z, u, h, v), route[i].key);
  }
});
