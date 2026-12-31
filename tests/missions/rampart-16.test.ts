import assert from 'node:assert/strict';
import test from 'node:test';
import { startAt } from '../../src/lab/adapter.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { firstDay } from '../../src/client/stage/missions/16-first-day.ts';
import { rampartFade } from '../../src/client/core/carry.ts';
import { Timeline } from '../../src/client/stage/score.ts';

test('before the breach, somebody on the walk waves to a lost player and lets him get up on his own', async () => {
  const level = (await levelFor('16-first-day'))();
  const g = new Game({ seed: 3, mission: level.mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, level);
  startAt(g, 'breach');
  const p = g.s.players[0], line = new Timeline();
  p.position = [-326, -6.4, 45];
  const one = g.tick();
  line.read(g.mission, one.snapshot, one.events);
  g.s.time += 120;
  const next = g.tick(), f = line.read(g.mission, next.snapshot, next.events);
  firstDay(f);
  const help = f.notes.filter((n) => n.key.startsWith('friend/') && n.pose === 'wave');
  assert.equal(help.length, 1);
  assert.ok(help[0].position[1] > -5);
  g.s.counters['breach/empty'] = 415;
  p.position = [-318.3, -4.3, 46.4];
  // It starts after ten ticks facing the light.
  for (let t = 0; t <= 10; t++) {
    const q = g.world.course!.state.gaze?.at ?? [-280, -8, 40];
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: Math.atan2(p.position[0] - q[0], p.position[2] - q[2]), pitch: 0, weaponSlot: 0, buttons: 0 });
    assert.ok(!g.tick().events.some((e) => e.type === 'brought'));
  }
  assert.equal(g.s.acts.big?.step, 0);
});

test('whoever stays in the yard is never carried up: no fade, no jump, and the wall waits with somebody waving', async () => {
  const level = (await levelFor('16-first-day'))();
  const g = new Game({ seed: 1, mission: level.mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, level), line = new Timeline();
  startAt(g, 'breach');
  const p = g.s.players[0];
  p.position = [-327, -6.4, 46];
  g.tick();
  let last = [...p.position], waves = 0;
  // Longer than the fourteen seconds after which he used to be fetched.
  for (let t = 0; t < 20 * 30; t++) {
    const out = g.tick();
    assert.equal(rampartFade(out.snapshot, 0), 0);
    assert.ok(!out.events.some((e) => e.type === 'brought'));
    assert.ok(Math.hypot(...p.position.map((x, k) => x - last[k])) < 0.3, 'moved at ' + t);
    last = [...p.position];
    if (t % 30 === 0) {
      const f = line.read(g.mission, out.snapshot, out.events);
      firstDay(f);
      if (f.notes.some((n) => n.key.startsWith('friend/') && n.pose === 'wave')) waves++;
    }
  }
  assert.ok(waves >= 8, `somebody waves in ${waves} of 20 seconds`);
  assert.equal(g.runtime.id, 'breach');
  assert.equal(g.runtime.big, 'light', 'the wall does not go without him');
});
