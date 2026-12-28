import assert from 'node:assert/strict';
import test from 'node:test';
import { startAt } from '../../src/lab/adapter.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';

// Whole games of mission 8 with four: the two at the bank stood in each other for up to a minute.
test('riders who wait together do not stand in each other', async () => {
  for (const [mission, act] of [['08-command-performance', ''], ['15-open-gym', 'officers']]) {
    const level = await levelFor(mission);
    for (const seed of [1, 2, 3]) {
      const g = new Game({ seed, mission, players: (['raghav', 'aadin', 'mohit', 'dhruv'] as const).map((character, id) => ({ id, name: '', character })) }, level());
      if (act) startAt(g, act);
      const v = g.s.army.view, all = () => [...Array(v.count).keys()].filter((i) => g.s.army.groups[g.s.army.group[i]] === 'mounts' && g.s.army.hp[i] > 0);
      for (let t = 0; t < 300 && all().length < 2; t++) g.tick();
      const men = all();
      assert.ok(men.length >= 2, `${mission} ${seed}: only ${men.length}`);
      for (const i of men) for (const j of men) if (i < j) {
        const d = Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]);
        assert.ok(d > 2.4, `${mission} ${seed}: ${d.toFixed(2)} m apart`);
      }
    }
  }
});
