import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { squadTick } from '../../src/sim/squad.ts';
import { arena, config } from './arenas.ts';

test('a squad keeps rushing a runner in sight and pauses when he disappears around a corner', () => {
  const g = new Game(config(), { mission: arena({
    setup: [{ spawn: { unit: 'levy', count: 3, fixed: true, at: [0, 0, -11] } }],
  }), capacity: 32 });
  g.tick();
  const { s } = g, p = s.players[0];
  assert.ok(squadTick(g, 0, () => true));
  const attack = s.squads[p.id];
  attack.rush = true;
  attack.since = s.time;
  p.position[0] += 9;
  squadTick(g, 0, () => true);
  assert.equal(s.squads[p.id].rush, true);
  assert.equal(s.squads[p.id].since, attack.since);
  assert.equal(s.counters['squad/lost'] ?? 0, 0);
  p.position[0] += 9;
  g.world.covered = () => true;
  squadTick(g, 0, () => true);
  assert.equal(s.squads[p.id].rush, false);
  assert.equal(s.counters['squad/lost'], 1);
});
