import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { spawn } from '../../src/sim/army.ts';
import { anim } from '../../src/sim/state.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { climbers, runners } from '../../content/missions/09-top-down/people.ts';
import { NET, nets, spot, levels } from '../../content/missions/09-top-down/places.ts';

test('the climber climbs the net and steps across the sill under his own power', async () => {
  const level = (await levelFor('09-top-down'))();
  const g = new Game({ seed: 2, mission: level.mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, level);
  g.tick();
  const a = g.s.army, v = a.view, n = g.s.counters;
  n['climb/next'] = 99999;
  for (const [index, net] of nets.entries()) {
    const i = v.count;
    spawn(g, { unit: 'climber', at: spot(3, NET, net.y), group: 'climbers', fixed: true, pose: 'work' });
    const key = 'climb/' + v.id[i];
    n[key] = index + 1;
    n[key + '/t'] = g.s.time;
    let moves = 0;
    while (n[key] && moves++ < 520) {
      const x = v.x[i], y = v.y[i], z = v.z[i];
      g.s.time++;
      climbers(g.runtime);
      assert.ok(Math.hypot(x - v.x[i], y - v.y[i], z - v.z[i]) < 0.16, net.id + ' jumped at ' + moves);
      if (v.y[i] < levels[net.level - 1]) assert.equal(v.anim[i], anim.climb);
    }
    assert.ok(!n[key] && !v.pose[i] && moves > 50);
  }

  // The stones tear the net away under a fourth climber.
  const i = v.count;
  spawn(g, { unit: 'climber', at: spot(3, NET, nets[1].y), group: 'climbers', fixed: true, pose: 'work' });
  const key = 'climb/' + v.id[i];
  n[key] = 2;
  n[key + '/t'] = g.s.time - 120;
  climbers(g.runtime);
  const above = v.y[i];
  n['took/nets'] = n['run/climbers'] = g.s.time;
  climbers(g.runtime);
  assert.equal(n[key], undefined);
  for (let t = 0; t < 35 && a.hp[i] > 0; t++) {
    runners(g.runtime);
    g.tick();
  }
  assert.ok(v.y[i] < above - 3 && v.y[i] <= levels[2] + 0.4, 'fell to the podium');
});
