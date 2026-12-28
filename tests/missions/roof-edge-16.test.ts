import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { GRID, newMotion } from '../../src/shared/movement.ts';
import { Button, type Vec3 } from '../../src/shared/types.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { areas } from '../../content/missions/16-first-day/places.ts';

function board(u: number, v: number): Vec3 {
  const [x, , z] = areas.walk.center, cs = Math.cos(0.133), sn = Math.sin(0.133);
  return [x + cs * u + sn * v, 23.22, z - sn * u + cs * v];
}

test('the ridge holds a runner going straight on from the ladder, bench, rope and both sides of the hatch', async () => {
  const level = (await levelFor('16-first-day'))();
  const g = new Game({ seed: 1, mission: level.mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, level);
  startAt(g, 'king');
  g.tick();
  const p = g.s.players[0];
  function step(yaw: number) {
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw, pitch: 0, weaponSlot: 0, buttons: Button.sprint });
    const { events } = g.tick();
    assert.ok(!events.some((e) => e.type === 'brought'), 'ordinary running needed the safety catch');
  }
  for (const [u, v, turn] of [[14.7, -0.23, -1], [-8.6, 0, 1], [-4.8, 0, 2], [0, -1.6, 0], [0, 1.6, 2], [3, 0, 1]]) {
    p.position = board(u, v);
    p.velocity = [0, 0, 0];
    p.motion = newMotion();
    p.stance = 'stand';
    for (let i = 0; i < 75; i++) {
      step(0.133 + turn * Math.PI / 2);
      assert.ok(p.position[1] >= 22.9, `ran off at ${p.position} from ${u},${v}`);
    }
  }
});

test('a fall after committing to the bench is caught on the next step and never resets the farewell', async () => {
  const level = (await levelFor('16-first-day'))();
  const g = new Game({ seed: 1, mission: level.mission.id, players: [
    { id: 0, name: '', character: 'raghav' }, { id: 1, name: '', character: 'dhruv' },
  ] }, level);
  startAt(g, 'king');
  const [p, friend] = g.s.players;
  g.tick();
  g.s.counters.asked = g.s.time;
  p.position = [...areas.bench.center];
  g.tick();
  assert.ok(g.runtime.prop('bench')!.active);
  g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: Button.use });
  g.tick();
  const sat = g.s.counters.sits;
  assert.ok(sat !== undefined);
  for (const [u, v] of [[0, 0], [-6, 3.6], [17.1, 0]]) {
    p.position = board(u, v);
    p.position[1] = 22.88;
    p.velocity = [0, -3.4, 0];
    const events = g.tick().events;
    assert.ok(events.some((e) => e.type === 'brought' && e.player === 0));
    assert.equal(g.s.counters.sits, sat);
    assert.equal(p.position[1], Math.ceil(23.22 * GRID) / GRID);
    assert.ok(Math.abs(g.world.groundHeight(p.position[0], p.position[2], 23.45, true) - p.position[1]) < 0.05);
    assert.deepEqual(p.velocity, [0, 0, 0]);
    assert.ok(friend.position[1] < 1);
  }
  for (let i = 0; i < 45 * 30 && g.s.objective?.id === 'king'; i++) g.tick();
  assert.equal(g.s.objective?.id, 'class');
});
