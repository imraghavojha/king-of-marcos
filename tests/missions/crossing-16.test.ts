import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { areas, CROSSING } from '../../content/missions/16-first-day/places.ts';
import { ALL } from '../../content/missions/16-first-day/king.ts';
import { slots } from '../../content/missions/16-first-day/night.ts';
import type { MissionContext } from '../../src/sim/mission.ts';

test('the stretcher, the mare and then the king cross on wood, past the post and around the open hatch', async () => {
  const level = (await levelFor('16-first-day'))();
  const g = new Game({ seed: 1, mission: level.mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, level);
  startAt(g, 'king');
  const p = g.s.players[0];
  p.position = [...areas.rope.center];
  g.tick();
  const v = g.s.army.view, [i] = slots(g.runtime as unknown as MissionContext, 'king');
  const [[x, y, z], [u, , w]] = CROSSING;
  function solid(x: number, y: number, z: number) {
    const ground = g.world.groundHeight(x, z, y + 0.3, true);
    assert.ok(Math.abs(ground - y) < 0.1, `over open air at ${x}, ${y}, ${z} (ground ${ground})`);
  }
  // The bearers stand 1.3 m either side of the centre and the horse's hooves are 39 cm apart.
  for (let t = -0.065; t <= 1.065; t += 0.003) {
    const a = x + t * (u - x), b = z + t * (w - z);
    for (const side of [-0.2, 0, 0.2]) solid(a, y, b + side);
    assert.ok(Math.hypot(a - v.x[i], b - v.z[i]) > 0.9);
    for (const { center: [px, , pz] } of [areas.rope, areas.king]) assert.ok(Math.hypot(a - px, b - pz - 0.6) > 0.8);
  }
  g.s.counters.met = g.s.time - 27 * 30;
  g.s.counters.pull = ALL;
  for (let j = 0; j < 9 * 30; j++) {
    const { events } = g.tick();
    if (events.some((e) => e.type === 'mission' && e.phase === 'king/crossed')) return;
    solid(v.x[i], v.y[i], v.z[i]);
  }
  assert.fail('the king did not reach the opening');
});
