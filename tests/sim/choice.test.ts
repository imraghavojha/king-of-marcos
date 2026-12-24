import { test } from 'node:test';
import assert from 'node:assert/strict';
import { alike, choice, defend, run, town, words, type Heard } from './choice-world.ts';

/** What a person could write down after a game: who came, what they did, what for, and from where. */
function diary(o: Parameters<typeof town>[0], seconds = 300) {
  const g = town(o),
    list: Heard[] = [];
  run(g, 30 * seconds, (events) => {
    for (let k = 0; k < g.s.players.length; k++) defend(g, 34, 45, k);
    for (const e of events) {
      const w = e.type === 'mission' && words(e.phase, g.s.time);
      if (w) list.push(w);
    }
  });
  return { g, list };
}

test('over many seeds no two encounters in a row are alike, and none comes back within two', () => {
  let n = 0;
  const seen = { formation: new Set<string>(), tactic: new Set<string>(), goal: new Set<string>(), side: new Set<string>() };
  for (let seed = 1; seed <= 24; seed++) {
    const { list } = diary({ seed, players: 1 + (seed % 4), difficulty: (['easy', 'regular', 'hard'] as const)[seed % 3] }, 240);
    list.forEach((w, i) => {
      n++;
      for (const k of Object.keys(seen) as (keyof typeof seen)[]) seen[k].add(w[k]);
      for (const old of list.slice(Math.max(0, i - 2), i)) assert.ok(!alike(w as never, old as never), `seed ${seed}: ${JSON.stringify(old)} and then ${JSON.stringify(w)}`);
    });
  }
  assert.ok(n >= 150, n + ' encounters');
  assert.ok(seen.formation.size >= 9 && seen.tactic.size === 5 && seen.side.size === 4, JSON.stringify(Object.values(seen).map((s) => [...s])));
});
