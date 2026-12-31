import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { levelFor } from '../../tools/lab/level.ts';

const mission = '01-quiet-hours';
for (const crew of [1, 4]) test('the residents by the shutter and in building four have room to stand, crew ' + crew,
  { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
    const players = CHARACTERS.slice(0, crew).map((character, id) => ({ id, character, name: '' }));
    const s = new Session({ mission, players, seed: 1, act: 'armed' }, (await levelFor(mission))());
    s.step([]);
    const w = s.game.world, blocked: string[] = [];
    for (const id of ['ana', 'bang0', 'bang1', 'mechanic']) {
      const p = s.game.s.people.find(p => p.id === id);
      assert.ok(p, id);
      const [x, y, z] = p.position;
      const floor = w.groundHeight(x, z, y + 0.4);
      if (w.blocked(x, floor + 0.05, z, 0.29, 1.68, true)) blocked.push(id + ' at ' + p.position);
    }
    assert.deepEqual(blocked, []);
  });
