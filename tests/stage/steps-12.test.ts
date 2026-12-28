import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { quietFloor } from '../../src/client/stage/missions/12.ts';

test('the quad lanterns sit on the stairs and lead along the north side to the door', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '12-quiet-floor', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const s = new Session({ mission, players, seed: 1 }, (await levelFor(mission))());
  const { snapshot, events } = s.step([]);
  const { world } = s.game, f = new Stage(quietFloor).read(s.game, snapshot, events);
  const note = (key: string) => f.notes.find(n => n.key === key)!;
  for (let i = 0; i < 16; i++) {
    const [x, y, z] = note('stepFire' + i).position;
    const h = world.groundHeight(x, z, y + 0.4);
    assert.ok(Math.abs(y - h - 0.18) < 0.05, 'wick ' + i);
    assert.ok(!world.blocked(x, h + 0.04, z, 0.25, 1.65), 'lamp ' + i);
  }
  let from = snapshot.players[0].position;
  for (const key of ['stepFire0', 'stepFire6', 'stepFire10', 'stepFire12', 'stepFire14', 'under0', 'under1', 'under2']) {
    const light = note(key), [x, y, z] = light.position;
    assert.ok(light.cd! > note('stepFire1').cd! * 4);
    assert.ok(!world.covered(from[0], from[1] + 1.55, from[2], x, y, z), key);
    from = [x, world.groundHeight(x, z, y + 0.4), z];
  }
});
