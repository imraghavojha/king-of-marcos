import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { Button } from '../../src/shared/types.ts';
import { bowl } from '../../content/missions/04-new-year/places.ts';
import { newYear } from '../../src/client/stage/missions/04.ts';

test('04 the bars: shaken they rattle where they stand, then they run aside. They are never simply gone', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '04-new-year', s = new Session({ mission, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))()), stage = new Stage(newYear), g = s.game;
  const at = (last = s.step([])) => stage.read(g, last.snapshot, last.events).notes.find((n) => n.key === 'bars' || n.key === 'barsRuns');
  for (let t = 0; t < 30; t++) s.step([]);
  const still = at()!;
  assert.ok(still);
  const p = g.s.players[0], [X, , Z] = g.runtime.prop('bars')!.position, [x, y, z] = bowl(62.4, 14, 0.3), key = { seq: 0, moveX: 0, moveY: 0, yaw: Math.atan2(x - X, z - Z), pitch: -0.1, weaponSlot: 0, buttons: 0 };
  p.position = [x, g.world.groundHeight(x, z, y + 0.6), z]; p.velocity = [0, 0, 0];
  s.step([key]); assert.equal(g.runtime.prop('bars')!.active, true);
  // One press. The key goes in when his hand is there, and the press is not lost on the way.
  const told = () => g.s.told.some((t) => t.id === 'bars/rattle');
  s.step([{ ...key, buttons: Button.use }]);
  for (let t = 0; t < 45 && !told(); t++) s.step([key]);
  assert.ok(told(), 'the key has not reached them');
  const yaws = new Set<number>(); let shut = 0, before = still.position, ran = 0;
  for (let t = 0; t < 60; t++) {
    const n = at(s.step([key]));
    if (!n) break;
    const step = Math.hypot(n.position[0] - before[0], n.position[2] - before[2]);
    assert.ok(step < 0.3, `a jump of ${step.toFixed(2)} m`);
    before = n.position; ran = Math.hypot(n.position[0] - still.position[0], n.position[2] - still.position[2]);
    if (n.key === 'bars') { shut++; yaws.add(+(n.yaw ?? 0).toFixed(4)); }
  }
  assert.ok(shut >= 15 && yaws.size > 5, `they stood for ${shut} steps, in ${yaws.size} positions`);
  assert.ok(ran > 2.9, `they were gone ${ran.toFixed(2)} m from their place`);
});
