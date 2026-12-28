import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { quietHours } from '../../src/client/stage/missions/01.ts';

test('the way out of the flat is lit from the hallway ceiling fitting and goes dark in a blackout', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '01-quiet-hours', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const s = new Session({ mission, seed: 1, players }, (await levelFor(mission))());
  const { snapshot } = s.step([]);
  const light = (lightsOut: number) => new Stage(quietHours).read(s.game, { ...snapshot, lightsOut }, []).notes.find(n => n.key === 'flat/exit');
  const on = light(0);
  assert.ok(on);
  const fixtures = JSON.parse(readFileSync('tools/city/heroes/arba/fixtures.json', 'utf8'));
  const panel = fixtures.lights.find((l: { panel: number }) => l.panel === 1418);
  assert.deepEqual(on.position, panel.position);
  assert.deepEqual(on.dir, panel.direction);
  assert.ok(on.angle! <= Math.PI / 2 && on.cd! > 0);
  assert.equal(light(1), undefined);
});
