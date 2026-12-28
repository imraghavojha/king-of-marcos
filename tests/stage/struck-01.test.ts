import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { loadScore } from '../../src/client/stage/missions.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';

test('when the first stone lands the lamps in the hall falter, dust comes down and the guide ducks', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '01-quiet-hours';
  const s = new Session({ mission, act: 'run', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const stage = new Stage((await loadScore(mission))!);
  let ducks = false, dust = 0, least = Infinity, full = 0, landed = -1;
  for (let i = 0; i < 240; i++) {
    const { snapshot, events } = s.step([]), { notes } = stage.read(s.game, snapshot, events), lamp = notes.find(n => n.key === 'stairs/low')?.cd;
    if (landed < 0 && notes.some(n => n.key.startsWith('struck'))) landed = i;
    if (lamp !== undefined) { full ||= lamp; least = Math.min(least, lamp); }
    ducks ||= landed >= 0 && notes.some(n => /^person:(mate|runner0)$/.test(n.key) && n.pose === 'startle');
    dust = Math.max(dust, notes.filter(n => n.key.startsWith('struck')).length);
    if (landed >= 0 && i === landed + 130) assert.ok(!notes.some(n => n.key.startsWith('struck')) && lamp! > full * 0.95);
  }
  assert.ok(landed > 90 && landed < 120, String(landed));
  assert.ok(least < full * 0.5, `${least} ${full}`);
  assert.ok(dust >= 4 && ducks, `${dust} ${ducks}`);
});
