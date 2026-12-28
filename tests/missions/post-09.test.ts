import assert from 'node:assert/strict';
import test from 'node:test';
import { built, tower } from './tower.ts';

test('the sergeant and litter party are outside before the last patient leaves the ward', built, async () => {
  const t = await tower(4), { g } = t;
  t.step();
  g.s.weaponsLowered = true;
  g.s.counters['ward/pact'] = g.s.time;
  g.runtime.act({ goto: 'last' });
  t.step(); // Apply the queued act change.
  assert.equal(g.runtime.id, 'last');
  t.step(); // First tick in the ward.
  const a = g.s.army, v = a.view;
  const crew = () => Array.from({ length: v.count }, (_, i) => i).filter(i => a.hp[i] > 0 && ['drive/post', 'drive/carts'].includes(a.groups[a.group[i]])).map(i => v.id[i]);
  const arrived = crew();
  assert.equal(arrived.length, 3);
  g.runtime.act({ goto: 'drive' });
  t.wait(1);
  assert.deepEqual(crew(), arrived);
});
