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

test('a player approaching the stair gets time to climb, and the picture closes before an emergency return', async () => {
  const level = (await levelFor('16-first-day'))();
  const g = new Game({ seed: 1, mission: level.mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, level);
  startAt(g, 'breach');
  const p = g.s.players[0], c = g.s.counters;
  p.position = [-327, -6.4, 46];
  g.tick();
  c['breach/empty'] = 407;
  p.position = [-323.3, -6.4, 46];
  for (let t = 0; t < 15; t++) {
    const out = g.tick();
    assert.equal(rampartFade(out.snapshot, 0), 0);
    assert.ok(!out.events.some((e) => e.type === 'brought'));
  }
  // If he still stays out, there is a limit. A fresh screen reads the same
  // fade from the snapshot as one which saw him reach the bottom of the stair.
  let returned = -1, full = 0, opening = 0, closing = 0;
  for (let t = 0; t < 155; t++) {
    const out = g.tick(), opacity = rampartFade(out.snapshot, 0);
    if (out.events.some((e) => e.type === 'brought')) {
      assert.equal(opacity, 1);
      assert.equal(returned, -1);
      returned = t;
    }
    if (opacity === 1) full++;
    else if (opacity > 0) { if (returned < 0) closing++; else opening++; }
  }
  assert.ok(returned >= 0 && closing >= 9 && opening >= 9 && full >= 4, JSON.stringify({ returned, closing, opening, full }));
});
