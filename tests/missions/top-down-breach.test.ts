import assert from 'node:assert/strict';
import test from 'node:test';
import { inTower, levels, spot } from '../../content/missions/09-top-down/places.ts';
import { built, crownless, tower, toward } from './tower.ts';

test('the three behind the boards stay on the tilting eighth floor and clear the wall as they cross', built, async () => {
  const t = await tower(4), { g } = t, a = g.s.army, b = a.view;
  crownless(t);
  g.s.players.forEach((p, i) => t.put(p, spot(8, -5.6, 3.8 + i * 0.75)));
  const last = new Map<string, number>(), through = new Set<string>();
  for (let k = 0; k < 30 * 22 && g.runtime.piece('half') < 6.2; k++) {
    t.step((p) => ({ yaw: toward(p, spot(8, 2, 4)) }));
    for (let i = 0; i < b.count; i++) {
      const name = a.groups[a.group[i]];
      if (!name?.startsWith('breach') || a.hp[i] <= 0) continue;
      const x = b.x[i], y = b.y[i], z = b.z[i];
      assert.ok(!g.world.blocked(x, y, z, 0.28, 1.7), name + ' in a wall at ' + k);
      assert.ok(y >= levels[7] - 0.1 && Math.abs(y - (last.get(name) ?? y)) < 0.2, name + ' lost the floor at ' + k);
      last.set(name, y);
      if (inTower(x, z)[0] < -2.4) through.add(name);
    }
  }
  assert.equal(through.size, 3);
});
