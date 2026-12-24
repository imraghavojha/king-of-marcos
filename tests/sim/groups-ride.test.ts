import test from 'node:test';
import assert from 'node:assert/strict';
import { field, band, has, look, middle, pain, run, type Game } from './groups-field.ts';
import '../../src/sim/groups/index.ts';
import { gait } from './clock.ts';

test('riders: a horse does not stop in the middle of a charge to let its rider strike, and he still hits', () => {
  let hurt = 0;
  for (const seed of [1, 2, 3]) {
    const { g } = field({ kind: 'riders', far: 26, seed }),
      v = g.s.army.view,
      riders = has(g, 'cavalry'),
      was = riders.map(() => [0, 0]);
    for (const i of has(g, 'spearman')) g.s.army.delay[i] = 9999;
    let still = 0, longest = 0;
    const all = run(g, 25, (_t: number, g: Game, k: number) => {
      const m = middle(g), b = band(g);
      g.s.players[k].health = 100;
      if (m) look(g, k, m.x, m.z);
      const riding = b?.phase === 'charge' && g.s.time - b.since > (gait.on ? 20 : 5) && g.s.time - b.since < 60;
      const slow = riders.some((i, n) => Math.hypot(v.x[i] - was[n][0], v.z[i] - was[n][1]) * 30 < 3);
      still = riding && slow ? still + 1 : 0;
      longest = Math.max(longest, still);
      riders.forEach((i, n) => (was[n] = [v.x[i], v.z[i]]));
    }, () => band(g)?.phase === 'turn');
    assert.ok(longest < 4, `one stands for ${longest} ticks in the middle of it`);
    hurt += pain(all);
  }
  assert.ok(hurt >= 80, `${hurt}`);
});
