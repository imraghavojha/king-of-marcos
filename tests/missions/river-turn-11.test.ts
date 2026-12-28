import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { enter } from '../../src/sim/vehicles.ts';

test('the truck clears the post on the inside of the river bend with a player on board', async () => {
  const mission = '11-last-mile', level = await levelFor(mission);
  const g = new Game({ seed: 1, mission, players: [{ id: 0, name: '', character: 'raghav' }] }, level());
  for (let t = 0; t < 6; t++) g.tick();
  g.s.used.push('cooler', 'bonnet');
  for (let t = 0; t < 150; t++) g.tick();
  const v = g.s.vehicles.find(v => v.tag === 'truck')!, p = g.s.players[0];
  // Four players, seed one. A passenger gets on just before the bend.
  // At point 87 the driver used to hit the post, then jump 4.61 m.
  g.s.time = 1280;
  g.s.counters.stolen = 492;
  g.s.counters['truck/at'] = 64;
  v.position = [-133.88, -29.12, 598.38];
  v.yaw = 0.08;
  v.rotation = [0, Math.sin(v.yaw / 2), 0, Math.cos(v.yaw / 2)];
  v.speed = 25;
  p.position = [...v.position];
  if (p.vehicle !== v.id) assert.ok(enter(g, p));
  for (let i = 0; i < 180 && g.s.counters['truck/at'] < 100; i++) {
    const [x, , z] = v.position;
    g.tick();
    assert.ok(Math.hypot(v.position[0] - x, v.position[2] - z) < 1, 'the pickup jumped');
    assert.ok(v.speed > 5, 'stopped at ' + g.s.counters['truck/at']);
  }
  assert.ok(g.s.counters['truck/at'] >= 100);
});
