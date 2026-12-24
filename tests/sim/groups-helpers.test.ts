import test from 'node:test';
import assert from 'node:assert/strict';
import { field, band, has, phases, run, wound, type Game } from './groups-field.ts';
import '../../src/sim/groups/index.ts';

const watch = (_t: number, g: Game, k: number) => (g.s.players[k].health = 100);
const men = { archers: ['longbowman', 'longbowman', 'pavise', 'levy', 'levy'], riders: ['cavalry', 'cavalry', 'spearman', 'levy'], hooks: ['hookman', 'pavise', 'pavise', 'levy', 'levy'] } as const;
const act = { archers: 'rain', riders: 'charge', hooks: 'swing' } as const;

for (const id of ['archers', 'riders', 'hooks'] as const)
  test(`${id}: those in front are only there to help. When they fall, the idea goes on without them`, () => {
    const { g } = field({ kind: id, far: 28, units: men[id] });
    run(g, 2.4, watch);
    for (const unit of ['levy', 'spearman'] as const) for (const i of has(g, unit)) wound(g, i, 999, [0, 0, -1], 'bullet');
    // Two dead at once are half of the riders. Those who are left still ride.
    const all = run(g, 25, watch);
    assert.ok(phases(all, `band/${id}/${act[id]}`).length, `${band(g)?.phase}`);
  });
test('the big shields of archers and falconer stand before the men they are for', () => {
  for (const [id, whom, units] of [['archers', 'longbowman', ['longbowman', 'longbowman', 'pavise', 'pavise', 'levy']], ['falcon', 'falconer', ['falconer', 'pavise', 'pavise', 'dog', 'longbowman']]] as const) {
    const { g } = field({ kind: id, far: 34, units });
    run(g, 5, watch);
    const v = g.s.army.view, p = g.s.players[0].position;
    for (const i of has(g, whom)) {
      const x = v.x[i] - p[0], z = v.z[i] - p[2], d = Math.hypot(x, z);
      assert.ok(has(g, 'pavise').some((j) => ((v.x[j] - p[0]) * x + (v.z[j] - p[2]) * z) / d < d - 0.2 && Math.abs((v.x[j] - p[0]) * z - (v.z[j] - p[2]) * x) / d < 0.35), id);
    }
  }
});
