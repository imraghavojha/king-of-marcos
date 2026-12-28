import test from 'node:test';
import assert from 'node:assert/strict';
import { levelFor } from '../../tools/lab/level.ts';
import { Game } from '../../src/sim/index.ts';
import { Session } from '../../src/lab/session.ts';
import { above, BOX, fight, leaves } from '../../content/missions/08-command-performance/fight.ts';
import { stagePoint } from '../../content/missions/08-command-performance/machines.ts';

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

test('the herald crosses the pit before climbing through the box', () => {
  const session = new Session({ mission: '08-command-performance', seed: 2, act: 'herald', players: [{ id: 0, character: 'raghav', name: '' }] }, level());
  const g = session.game, c = g.runtime, v = g.s.army.view;
  for (let t = 0; t < 3; t++) g.tick();
  const i = v.id.indexOf(c.boss('herald')!.id);
  [v.x[i], v.y[i], v.z[i]] = stagePoint(5.6, 5.2, -1.62);
  c.counters.below = g.s.time - 80;
  for (let k = 0; k < 100; k++) {
    const x = v.x[i], y = v.y[i], z = v.z[i];
    g.s.time++;
    fight(c);
    const d = Math.hypot(v.x[i] - x, v.y[i] - y, v.z[i] - z);
    assert.ok(d < 0.36, 'moved ' + d + ' at step ' + k);
    if (v.y[i] >= BOX[1] - 0.05) {
      assert.ok(Math.hypot(v.x[i] - BOX[0], v.z[i] - BOX[2]) < 0.1);
      return;
    }
  }
  assert.fail('did not climb out');
});
