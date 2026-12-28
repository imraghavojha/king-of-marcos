import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { anim } from '../../src/sim/state.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { slots } from '../../content/missions/16-first-day/night.ts';
import { areas } from '../../content/missions/16-first-day/places.ts';
import type { MissionContext } from '../../src/sim/mission.ts';

test('the king steps onto the ladder, crosses the boards beside the hatch and stops beside the rope', async () => {
  const level = (await levelFor('16-first-day'))();
  const g = new Game({ seed: 1, mission: level.mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, level);
  startAt(g, 'king');
  g.tick();
  const [i] = slots(g.runtime as unknown as MissionContext, 'king'), v = g.s.army.view, p = g.s.players[0];
  let steps = 0, gap = 0;
  for (let t = 0; t < 55 * 30 && g.s.counters.above === undefined; t++) {
    const x = v.x[i], y = v.y[i], z = v.z[i];
    p.position = y < 3 ? [x - 2, 0.02, z] : [...areas.rope.center];
    p.velocity = [0, 0, 0];
    g.tick();
    const stride = Math.hypot(v.x[i] - x, v.y[i] - y, v.z[i] - z);
    assert.ok(stride < 0.14, `jumped ${stride} m from ${x},${y},${z}`);
    if (v.y[i] < 22 || v.anim[i] !== anim.walk) continue;
    const floor = g.world.groundHeight(v.x[i], v.z[i], 23.6, true);
    assert.ok(Math.abs(floor - v.y[i]) < 0.17, `off deck at ${v.x[i]},${v.z[i]} (y=${v.y[i]}, floor=${floor})`);
    if (Math.abs(v.x[i] - areas.walk.center[0]) < 0.5) gap++;
    steps++;
  }
  assert.ok(steps > 200 && gap > 10 && g.s.counters.above !== undefined);
  assert.equal(v.anim[i], anim.idle);
  assert.ok(Math.hypot(v.x[i] - areas.king.center[0], v.z[i] - areas.king.center[2]) < 0.1);
});
