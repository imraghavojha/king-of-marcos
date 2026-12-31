import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { performance } from '../../src/client/stage/missions/08.ts';

test('the turn into the west wing is lit from the rail, before anyone sees the stagehand', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '08-command-performance', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const s = new Session({ mission, act: 'wardrobe', seed: 1, players }, (await levelFor(mission))());
  const { snapshot } = s.step([]), stage = new Stage(performance);
  const before = stage.read(s.game, snapshot, []).notes;
  assert.ok(!before.some(n => n.key === 'westPassage'));
  const after = stage.read(s.game, snapshot, [{ type: 'mission', id: mission, phase: 'part/coats' }]).notes;
  const note = (key: string) => after.find(n => n.key === key)!;
  assert.ok(note('westPassage').cd! > note('vanityLight').cd!);
  for (const [x, z, key] of [[135.642, 270.592, 'railExit'], [138.5, 270.4, 'westPassage'], [137.5, 259.5, 'westRamp'], [139.5, 251.5, 'westLine']] as const) {
    const [a, y, b] = note(key).position;
    assert.ok(!s.game.world.covered(x, -33.75, z, a, y, b), key);
  }
});
