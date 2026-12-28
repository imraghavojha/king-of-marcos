import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { TIES, ties, beside } from '../../content/missions/15-open-gym/life.ts';
import { walled } from '../../content/missions/15-open-gym/reins.ts';
import { openGym } from '../../src/client/stage/missions/15.ts';
import { Timeline } from '../../src/client/stage/score.ts';

test('two grooms hold the spare horses inside the Rec Center until a nearby shot, then both animals run clear', async () => {
  const g = new Game({ seed: 1, mission: '15-open-gym', players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor('15-open-gym'))());
  g.s.players[0].position = beside(TIES[0].at, TIES[0].yaw, 2, 2);
  const { snapshot, events } = g.tick();
  const f = new Timeline().read(g.mission, snapshot, events);
  openGym(f);
  for (const { at, tag, key, yaw, to } of TIES) {
    const v = g.s.vehicles.find(v => v.tag === tag)!;
    assert.ok(v.held !== undefined && Math.hypot(v.position[0] - at[0], v.position[2] - at[2]) < 0.2, tag + ' should be held');
    assert.ok(f.notes.some(n => n.key === key + '/snap'), 'halter ' + tag);
    assert.ok(f.notes.some(n => n.key === key + '/window'), 'sun on ' + tag);
    assert.ok(f.notes.some(n => n.model === 'straw' && Math.hypot(n.position[0] - at[0], n.position[2] - at[2]) < 1));
    for (let i = 0; i <= 48; i++) {
      const x = at[0] + (to[0] - at[0]) * i / 48, z = at[2] + (to[2] - at[2]) * i / 48, y = g.world.groundHeight(x, z, at[1] + 0.5);
      assert.ok(Math.abs(y - at[1]) < 0.12 && !walled(g, x, y, z, yaw, true), [tag, i, x, y, z].join(' '));
    }
  }
  for (const { at, yaw } of TIES) g.events.push({ type: 'shot', shooter: 0, weapon: 'pistol', origin: beside(at, yaw, 2, 1, 1.5), direction: [0, 1, 0], seed: 1 });
  for (let t = 0; t < 120; t++) {
    g.s.time++;
    ties(g.runtime);
    g.events.length = 0;
  }
  for (const { tag, to } of TIES) {
    const v = g.s.vehicles.find(v => v.tag === tag)!;
    assert.ok(v.held === undefined && Math.hypot(v.position[0] - to[0], v.position[2] - to[2]) < 0.2, tag + ' did not run clear');
  }
});
