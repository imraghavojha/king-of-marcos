import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { quietFloor } from '../../src/client/stage/missions/12.ts';

test('from the top of the steps the light leads around the wall to the north door', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '12-quiet-floor', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const s = new Session({ mission, seed: 1, players }, (await levelFor(mission))());
  const { snapshot, events } = s.step([]);
  const f = new Stage(quietFloor).read(s.game, snapshot, events);
  const [a, , b] = s.game.point('north');
  let left = Infinity;
  for (const [i, [x, z]] of [[-387.5, 45.5], [-393, 42], [-401.5, 36.5]].entries()) {
    const [u, y, v] = f.notes.find(n => n.key === 'under' + i)!.position;
    assert.ok(!s.game.world.covered(x, 4.75, z, u, y, v), 'hidden at ' + i);
    const distance = Math.hypot(u - a, v - b);
    assert.ok(distance < left);
    left = distance;
  }
  assert.ok(left < 1);
});
