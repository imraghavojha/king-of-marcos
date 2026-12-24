import test from 'node:test';
import assert from 'node:assert/strict';
import { field, band, bang, has, look, middle, phases, run, type Game } from './groups-field.ts';
import '../../src/sim/groups/index.ts';

const watch = (_t: number, g: Game, k: number) => {
  const m = middle(g);
  g.s.players[k].health = 100;
  if (m) look(g, k, m.x, m.z);
};
test('riders: a bang close to the horses and it is over, in whatever tick it comes', () => {
  for (let late = 0; late < 5; late++) {
    // Where the horses are after six seconds, taken from the same game without a bang.
    const quiet = field({ kind: 'riders', far: 26 }).g;
    run(quiet, 6, watch);
    const [i] = has(quiet, 'cavalry'),
      v = quiet.s.army.view,
      { g } = field({ kind: 'riders', far: 26, mission: bang(6 + late / 30, v.x[i] + 9, v.z[i], 'firework', 3) }),
      all = run(g, 6.5, watch);
    assert.equal(phases(all, 'band/riders/broken').length, 1, `${late} ticks later`);
  }
});
test('riders: a bang forty metres away is only a bang', () => {
  const { g } = field({ kind: 'riders', far: 26, mission: bang(6, 40, 10, 'firework', 3) });
  run(g, 7, watch);
  assert.ok(band(g));
});
