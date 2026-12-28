import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { Button } from '../../src/shared/types.ts';
import { firstDay } from '../../content/missions/16-first-day/index.ts';
import { areas, ROOF_SEAT } from '../../content/missions/16-first-day/places.ts';

test('only the player choosing the bench sits, and holding Use there never pulls a second time', () => {
  const mission = firstDay(), g = new Game({ seed: 1, mission: mission.id, players: [
    { id: 0, name: '', character: 'raghav' }, { id: 1, name: '', character: 'dhruv' },
  ] }, { mission, capacity: 2400 });
  g.s.next = 'king';
  const [other, sitter] = g.s.players;
  const step = (use: boolean) => {
    other.position = [...areas.king.center];
    sitter.position = [...areas.bench.center];
    sitter.velocity = [0, 0, 0];
    g.input(1, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: use ? Button.use : 0 });
    return g.tick().events;
  };
  for (let i = 0; i < 5; i++) step(false);
  g.s.counters.met = g.s.time - 27 * 30;
  for (let i = 0; i < 5; i++) step(false);
  assert.ok(g.runtime.prop('bench')!.active);
  const chose = step(true);
  assert.ok(chose.some((e) => e.type === 'mission' && e.phase === 'film/beside'));
  assert.deepEqual(sitter.position, ROOF_SEAT.origin);
  assert.deepEqual(sitter.velocity, [0, 0, 0]);
  assert.ok(Math.abs(other.position[0] - areas.king.center[0]) < 0.1);
  assert.equal(g.s.objective?.target, null);
  assert.equal(g.s.counters.pull, 1 / 30);
  assert.ok(!step(true).some((e) => e.type === 'mission' && e.phase === 'film/beside'));
});
