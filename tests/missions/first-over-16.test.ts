import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { anim } from '../../src/sim/state.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { big, breach } from '../../content/missions/16-first-day/breach.ts';
import { CREST } from '../../content/missions/16-first-day/places.ts';

test('the first shields run and stumble over the crest before the rest of the press arrives', async () => {
  const g = new Game({ mission: '16-first-day', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor('16-first-day'))());
  startAt(g, 'breach');
  g.tick();
  g.s.time = 300;
  const a = g.s.army, v = a.view;
  g.s.players[0].position = [-325, -6, 43];
  g.s.acts.big!.step = big.steps.findIndex(s => s.id === 'silence');
  g.s.counters['breach/blown'] = 270;
  g.world.course!.state.starts[g.world.course!.piece('heap')] = 250;
  // They come from the far side of the heap, where nobody sees them appear: thirteen seconds at a run.
  let runs = 0, slips = 0, through = 0, behind = 0;
  for (let t = 0; t < 450 && !through; t++) {
    g.world.course!.now = ++g.s.time;
    breach(g.runtime, undefined);
    behind = 0;
    for (let i = 0; i < v.count; i++) if (a.groups[a.group[i]] === 'press' && a.hp[i] > 0) {
      if (v.anim[i] === anim.run) runs++;
      if (v.anim[i] === anim.stagger && Math.abs(v.x[i] - CREST.west) < 1.4) slips++;
      if (v.x[i] < CREST.west - 0.6) through++;
      if (v.x[i] > CREST.west + 1.4) behind++;
    }
  }
  assert.ok(runs && slips && through && behind > 18, JSON.stringify({ runs, slips, through, behind }));
});
