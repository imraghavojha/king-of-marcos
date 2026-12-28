import assert from 'node:assert/strict';
import test from 'node:test';
import { spot } from '../../content/missions/09-top-down/places.ts';
import { built, crownless, tower, toward } from './tower.ts';

test('the three soldiers are behind the hoarding before the crew reaches it and keep their identities through the split', built, async () => {
  const t = await tower(4, 1), { g } = t, a = g.s.army, b = a.view;
  crownless(t);
  t.step();
  const ids = [0, 1, 2].map(k => {
    const i = a.group.indexOf(a.groups.indexOf('breach' + k));
    assert.ok(i >= 0 && i < b.count && a.hp[i] > 0, 'missing before the descent');
    return b.id[i];
  });
  g.s.players.forEach((p, i) => t.put(p, spot(8, -5.6, 3.8 + i * 0.75)));
  for (let tick = 0; tick < 630 && g.runtime.piece('half') < 4.5; tick++) {
    t.step(p => ({ yaw: toward(p, spot(8, 2, 4)) }));
    for (const id of ids) {
      const i = b.id.indexOf(id);
      assert.ok(i >= 0 && i < b.count && a.hp[i] > 0);
      if (g.runtime.piece('half') < 3.6) assert.ok(b.pose[i], 'left the boards before the split');
    }
  }
  assert.ok(g.runtime.piece('half') >= 4.5);
});
