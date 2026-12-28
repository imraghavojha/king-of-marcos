import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { epiphany } from '../../src/client/stage/missions/10.ts';
import { TALKS } from '../../content/missions/10-epiphany/market.ts';

test('the market light moves on from a finished conversation to the reader', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '10-epiphany', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const s = new Session({ mission, seed: 1, players }, (await levelFor(mission))());
  const { snapshot } = s.step([]);
  const light = (reader: boolean) => {
    const told = reader ? [{ id: 'heard/rows', at: 1 }, { id: 'heard/rope', at: 1 }] : [];
    const objective = { ...snapshot.objective!, id: reader ? 'reader' : 'market', target: TALKS[reader ? 3 : 0].near };
    const f = new Stage(epiphany).read(s.game, { ...snapshot, tick: 90, objective, told }, []);
    return (key: string) => f.notes.find(n => n.key === key)!.cd!;
  };
  const before = light(false), after = light(true);
  assert.ok(after('standLight3') > before('standLight3'));
  assert.ok(after('basketLight0') < before('basketLight0'));
  assert.ok(after('standLight3') > after('basketLight0'));
  assert.ok(after('standLight3') > after('basketLight2'));
  assert.equal(after('basketLight2'), before('basketLight2'));
});
