import assert from 'node:assert/strict';
import test from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { stable } from '../../src/sim/horse.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('a rider caught against the east bank below the dam backs clear without jumping', async () => {
  const mission = '07-high-water', players = CHARACTERS.map((character, id) => ({ character, id, name: '' }));
  const g = new Session({ mission, act: 'bed', seed: 2, players }, (await levelFor(mission))()).game;
  g.tick();
  const a = g.s.army, v = a.view, i = a.group.indexOf(a.groups.indexOf('horses'));
  assert.ok(i >= 0 && v.flags[i] & 8);
  // The saddle is alongside a narrow return in the bank. Turning the head
  // alone leaves the middle of the horse inside that return.
  a.herd[i] = v.pose[i] = 0;
  v.x[i] = 473.7; v.y[i] = -42.8; v.z[i] = 62.8;
  g.s.players[0].position = [470.7, -42.8, 60.8];
  g.s.players[0].yaw = -2;
  let trapped = 0;
  for (let t = 0; t < 150; t++) {
    const x = v.x[i], z = v.z[i];
    v.yaw[i] = Math.PI / 2;
    g.s.time++;
    stable(g);
    assert.ok(Math.hypot(v.x[i] - x, v.z[i] - z) < 0.15);
    for (const d of [-0.8, 0, 0.8]) {
      if (g.world.blocked(v.x[i] - Math.sin(v.yaw[i]) * d, v.y[i] + 0.55, v.z[i] - Math.cos(v.yaw[i]) * d, 0.18, 0.9)) {
        trapped++;
        assert.ok(t < 10, `still caught at tick ${t}`);
        break;
      }
    }
  }
  assert.ok(trapped > 0, 'started in the return');
});
