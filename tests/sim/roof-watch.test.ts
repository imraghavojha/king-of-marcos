import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { witsTick } from '../../src/sim/wits.ts';
import { arena, config } from './arenas.ts';

test('a lookout notices somebody just inside his extended roof range and forgets them behind cover', () => {
  const g = new Game(config(), { mission: arena({
    setup: [{ spawn: { unit: 'levy', at: [0, 0, 0], fixed: true, pose: 'guard', yaw: 0 } }],
  }), capacity: 32 });
  const { s } = g, a = s.army, p = s.players[0];
  const reach = Math.min(30, g.viewDistance / 4) * 0.75, d = 1.1 * reach;
  assert.ok(d > 5 && d < 30);
  p.position = [0, 3, -Math.sqrt(d * d - 9)];
  a.skyward[0] = 1;
  s.time = 6;
  witsTick(g);
  const glimpse = a.wits[0];
  assert.ok(glimpse > 0);
  s.time += 6;
  witsTick(g);
  assert.ok(a.wits[0] > glimpse);
  g.world.covered = () => true;
  const before = a.wits[0];
  s.time += 6;
  witsTick(g);
  assert.ok(a.wits[0] < before);
});
