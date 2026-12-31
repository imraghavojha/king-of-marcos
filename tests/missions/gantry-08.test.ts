import test from 'node:test';
import assert from 'node:assert/strict';
import { levelFor } from '../../tools/lab/level.ts';
import { Game } from '../../src/sim/index.ts';
import { Session } from '../../src/lab/session.ts';
import { above, BOX, fight, leaves } from '../../content/missions/08-command-performance/fight.ts';
import { stagePoint } from '../../content/missions/08-command-performance/machines.ts';

import { PROMPT } from '../../content/missions/08-command-performance/sets.ts';
import { building } from '../../content/missions/08-command-performance/places.ts';

const level = await levelFor('08-command-performance');
test('a man above the stage comes back onto the gantry no faster than he runs along it', () => {
  const g = new Game({ mission: '08-command-performance', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, level());
  const c = g.runtime, v = g.s.army.view;
  c.act({ spawn: { at: stagePoint(8, 1, 4.35), group: 'company', unit: 'pavise', fixed: true, stays: true } });
  const i = v.count - 1;
  for (const [u, w, going] of [[13.5, -11.1, 0], [8.85, 1, 1]]) {
    if (going) c.act({ group: 'company', pose: 'flee' });
    const [x, y, z] = stagePoint(u, w, 4.28);
    [v.x[i], v.y[i], v.z[i]] = [x, y, z];
    if (going) leaves(c); else above(c);
    const d = Math.hypot(v.x[i] - x, v.z[i] - z);
    assert.ok(d < 0.17, 'moved ' + d);
    if (going) assert.ok(d > 0.05);
    assert.ok(Math.abs(v.y[i] - y) < 0.4);
  }
});

test('the herald follows the open wing to the side ramp in short strides', () => {
  const session = new Session({ mission: '08-command-performance', seed: 2, act: 'herald', players: [{ id: 0, character: 'raghav', name: '' }] }, level());
  const g = session.game, c = g.runtime, v = g.s.army.view;
  for (let t = 0; t < 3; t++) g.tick();
  const i = v.id.indexOf(c.boss('herald')!.id);
  [v.x[i], v.y[i], v.z[i]] = stagePoint(5.6, 6.35, -1.62);
  for (let k = 0; k < 240; k++) {
    const x = v.x[i], y = v.y[i], z = v.z[i];
    g.s.time++;
    fight(c);
    const d = Math.hypot(v.x[i] - x, v.y[i] - y, v.z[i] - z);
    assert.ok(d < 0.36, 'moved ' + d + ' at step ' + k);
    if (v.y[i] >= BOX[1] - 0.05) {
      assert.ok(Math.hypot(v.x[i] - BOX[0], v.z[i] - BOX[2]) > 6);
      return;
    }
  }
  assert.fail('did not climb out');
});

test('the lighting crew take cover in the booth instead of fleeing over the gallery rail', () => {
  const session = new Session({ mission: '08-command-performance', seed: 2, act: 'bridge', players: [{ id: 0, character: 'raghav', name: '' }] }, level());
  const g = session.game, c = g.runtime, a = g.s.army, v = a.view;
  const booth = g.mission.areas.booth.center;
  g.s.players[0].position = [booth[0] - 2, booth[1], booth[2]];
  c.act({ spawn: { at: booth, group: 'lampCrew', unit: 'engineer', fixed: true, pose: 'flee' } });
  const i = v.count - 1;
  leaves(c);
  assert.ok(a.hp[i] > 0);
  assert.equal(v.pose[i], 3, 'sheltering in sight');
  assert.ok(v.y[i] > BOX[1] + 3);
});

test('the prompter stands on the riser in an opening through the stage slab and the joists', () => {
  const g = new Game({ mission: '08-command-performance', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, level());
  g.tick();
  const w = g.world, [x, y, z] = stagePoint(0, PROMPT.v, PROMPT.foot);
  assert.equal(w.active(w.panelBase(building)! + PROMPT.slab), false);
  assert.ok(Math.abs(w.groundHeight(x, z, y + 1.45) - y) < 0.01, 'support under the feet, no lid above them');
  assert.equal(w.course!.overlap(x, y, z, 0.28, 1.65), 0);
  assert.ok(!w.blocked(x, y, z, 0.28, 1.65));
  for (const [u, v] of [[0, 3.5], [-0.82, 4.35], [0.82, 4.35], [0, 4.9]]) {
    const [a, top, b] = stagePoint(u, v);
    assert.ok(Math.abs(w.groundHeight(a, b, top + 0.2) - top) < 0.1);
  }
});
