import assert from 'node:assert/strict';
import test from 'node:test';
import { COPIER } from '../../content/missions/09-top-down/life.ts';
import { levels, spot } from '../../content/missions/09-top-down/places.ts';
import { built, tower } from './tower.ts';

for (const interrupt of [false, true]) {
  test('the copier stays solid when the levy ' + (interrupt ? 'is caught halfway up' : 'climbs on and off'), built, async () => {
    const t = await tower(), { g } = t, p = g.s.players[0], a = g.s.army, v = a.view;
    g.s.counters['lean/skip'] = g.s.time;
    let last = levels[3], highest = last, caught = false, down = false;
    for (let step = 0; step < 390; step++) {
      if (interrupt && !caught && last > levels[3] + 0.4) {
        t.put(p, spot(4, COPIER.at[0], COPIER.at[1] - 2.4));
        caught = true;
      } else if (!caught && step % 20 === 0) t.put(p, spot(5, 7, 2));
      t.step();
      const group = a.groups.indexOf('life/copier/0');
      for (let i = 0; i < v.count; i++) {
        if (group < 0 || a.group[i] !== group || !a.hp[i]) continue;
        assert.ok(!g.world.blocked(v.x[i], v.y[i] + 0.01, v.z[i], 0.27, 1.65), 'inside the cabinet at ' + step);
        assert.ok(Math.abs(v.y[i] - last) < 0.11, 'height jumped at ' + step);
        last = v.y[i];
        highest = Math.max(highest, last);
        if (highest > levels[3] + 0.4 && last < levels[3] + 0.02) down = true;
      }
      if (down) break;
    }
    if (interrupt) assert.ok(t.heard.includes('copier/caught'));
    else assert.ok(highest > levels[3] + 1);
    assert.ok(down, 'returned to the floor');
  });
}
