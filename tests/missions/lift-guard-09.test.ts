import test from 'node:test';
import assert from 'node:assert/strict';
import { spot, SHAFT, LIFTDOORS } from '../../content/missions/09-top-down/places.ts';
import { tower, built, flat } from './tower.ts';

test('the guard runs in from down the corridor before the lift carries him away', built, async () => {
  const t = await tower(4, 2), { g } = t, c = g.runtime;
  t.step();
  for (const id of ['guard/found', 'guard/follows', 'lean/skip', 'cloth/done', 'stairs/gone', 'fell/0', 'fell/1', 'fell/2', 'fell/3']) g.s.counters[id] = g.s.time;
  c.act({ goto: 'lift' });
  c.act({ collapse: LIFTDOORS[5] });
  g.s.used.push('load0', 'load1', 'brake');
  const guard = c.person('guard')!;
  guard.position = spot(5, 9.4, 4.3);
  guard.mode = 'wait';
  const to = spot(5, SHAFT.x + 1.2, SHAFT.front - 2.7);
  for (let i = 0; i < 295; i++) {
    const old = [...guard.position] as typeof guard.position;
    g.s.players.forEach((p, n) => t.put(p, spot(5, -3.6 + 0.45 * n, -3 + 0.2 * (n % 2), 0.06)));
    t.step();
    assert.ok(flat(guard.position, old) < 0.21, 'guard jumped on step ' + i);
    assert.ok(!g.world.blocked(guard.position[0], guard.position[1] + 0.15, guard.position[2], 0.18, 1.55), 'inside a wall at ' + i);
    if (g.s.counters['lift/go'] && i > g.s.counters['lift/go'] + 4) break;
  }
  assert.ok(g.s.counters['lift/go']);
  assert.ok(flat(guard.position, to) < 0.3);
});
