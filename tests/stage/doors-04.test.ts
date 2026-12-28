import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { newYear } from '../../src/client/stage/missions/04.ts';

test('both cells have two doors before midnight and a clear way through on the way out', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '04-new-year', g = new Game({ mission, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const doors = ['bars', 'back', 'farBars', 'farBack'];
  function check(open: boolean) {
    const { snapshot, events } = g.tick();
    // Even a new arrival has only this snapshot to go by.
    const f = new Stage(newYear).read(g, snapshot, events);
    for (const id of doors) {
      assert.equal(g.runtime.prop(id)?.active, !open, id);
      assert.equal(f.notes.some(n => n.key === id), !open, id);
    }
  }
  check(false);
  g.runtime.act({ goto: 'Out' });
  // Resolve the queued transition. The first Out beat opens the cells.
  assert.equal(g.tick().snapshot.objective?.id, 'Out');
  check(true);
});
