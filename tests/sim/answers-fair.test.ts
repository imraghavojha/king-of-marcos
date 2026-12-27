// What an answer must never do, and what survives a checkpoint, a late friend and the next mission.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Vec3 } from '../../src/shared/types.ts';
import { UNITS } from '../../src/shared/constants.ts';
import { ANSWERS, Game, HABITS, army, defend, enlist, member, run, strength, town, type Game as Played } from './choice-world.ts';
import { had, type Told, play, has, men } from './answers-play.ts';

test('no place for an answer is no reason for peace: as many groups come as without the habit', () => {
  const came = (habits: number[][]) => {
    let n = 0;
    // With four seeds it was green by luck: over forty only 75 of 100 came to whoever shoots from far.
    for (let seed = 1; seed <= 8; seed++) {
      const g = town({ habits, seed, difficulty: 'hard' });
      n += play(g, 200, () => false, () => defend(g, 34, 45)).filter((l) => /^encounter\/(?!none)/.test(l.phase)).length;
    }
    return n;
  };
  const plain = came([]);
  for (const id of ['run', 'wheels', 'indoors', 'far'] as const) {
    const n = came([had(id)]);
    assert.ok(n >= plain * 0.8, `${id}: ${n}, without ${plain}`);
  }
});
test('no answer and no level makes anybody harder to kill', () => {
  const most: Record<string, number> = {};
  for (const difficulty of ['easy', 'regular', 'hard'] as const)
    for (const habits of [[], [[95, 95, 95, 95, 95, 95, 95, 0]]]) {
      const g = town({ difficulty, habits, seed: 6 }),
        v = g.s.army.view;
      play(g, 200, () => false, () => {
        for (let i = 0; i < v.count; i++) {
          const u = UNITS[v.unit[i]];
          // What they build has its own.
          if (g.s.army.max[i] && !v.engine[i]) assert.ok(g.s.army.max[i] <= strength[v.unit[i]], `${u}: ${g.s.army.max[i]}`);
          most[u] = Math.max(most[u] ?? 0, g.s.army.max[i]);
        }
        defend(g, 25, 45);
      });
    }
  assert.ok(Object.keys(most).length > 6);
});
test('seen before it is felt: 25 m away, or four seconds before the first blow', () => {
  const early: string[] = [];
  let all = 0;
  for (const { id } of ANSWERS)
    for (let seed = 1; seed <= 7; seed++) {
      const g = town({ habits: [had(id)], seed, start: id === 'indoors' ? [-30, 0.1, 30] : [-15, 0, 15] }),
        v = g.s.army.view,
        p = g.s.players[0];
      let seen = 0,
        far = 0,
        felt = 0;
      play(g, 150, () => felt > 0, (events) => {
        const b = army(g).bearers.find((o) => o.id === id);
        if (!b) return void defend(g, 34, 45);
        for (const i of men(g, b.slots)) {
          const d = Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]);
          if (!seen && d < 60 && !g.world.covered(p.position[0], p.position[1] + 1.6, p.position[2], v.x[i], v.y[i] + 1.4, v.z[i])) [seen, far] = [g.s.time, d];
          // Nobody ran into them here: he stands where he stood.
          // He lets fly at the player, whether it hits or not.
          if (seen && !felt && g.s.army.wind[i] === 1 && g.s.army.target[i] === p.id) felt = g.s.time;
        }
      });
      if (!felt) continue;
      all++;
      if (far < 25 && felt - seen < 120) early.push(`${id} ${seed}: ${far.toFixed()} m, ${((felt - seen) / 30).toFixed(1)} s`);
    }
  assert.ok(all >= 20, all + ' of them came to blows');
  assert.deepEqual(early, []);
});
test('a checkpoint in the middle of an answer goes on the same way, and whoever comes late brings his habits', () => {
  for (const id of ['still', 'officer', 'blast'] as const) {
    const start = () => town({ seed: 6, players: 2, difficulty: 'hard', habits: [had(id)] }),
      a = start(),
      go = (g: Played, ticks: number) => {
        const out: string[] = [];
        run(g, ticks, (events) => {
          defend(g, 34, 45);
          for (const e of events) if (e.type === 'mission' && e.phase !== 'restore') out.push(g.s.time + ' ' + e.phase);
        });
        return out;
      };
    play(a, 200, () => army(a).bearers.length > 0, () => defend(a, 34, 45));
    const saved = a.save();
    const first = go(a, 900);
    a.restore(saved);
    assert.deepEqual(go(a, 900).filter((l) => !l.includes('restore')), first.filter((l) => !l.includes('restore')), id);
  }
  const g = town({ players: 1 });
  run(g, 60);
  assert.equal(army(g).on, null);
  g.join(member(5, had('far')));
  run(g, 30 * 50);
  assert.deepEqual(army(g).on, { id: 'far', player: 5 });
  assert.ok(g instanceof Game);
});
test('a strong habit from the last mission shows at the beginning as one small sight: no word, and nobody more', () => {
  const start = (kept: number[]) => {
    const g = town({ habits: [kept], act: { pressure: { limit: 0 } } }),
      at: Vec3 = [0, 0, -15];
    // Four who live here, round the corner.
    g.runtime.act({ spawn: { unit: 'levy', at, count: 4, group: 'home' } });
    g.runtime.act({ group: 'home', pose: 'guard' });
    enlist(g, g.s.army.view.count - 4, 0, { count: 4 });
    return g;
  };
  const kept = (id: string, share: number) => HABITS.map((h) => (h === id ? share : 0));
  const plain = start(kept('blast', 25));
  run(plain, 150);
  for (const { id } of ANSWERS) {
    const g = start(kept(id, 50)),
      v = g.s.army.view,
      count = v.count,
      log: Told[] = play(g, 5, () => false);
    assert.equal(v.count, count, 'nobody more');
    assert.ok(!log.some((l) => l.phase.startsWith('says') || l.phase.startsWith('answer')), 'without a word');
    const differs = [...Array(count).keys()].some((i) => Math.hypot(v.x[i] - plain.s.army.view.x[i], v.z[i] - plain.s.army.view.z[i]) > 0.3 || Math.abs(Math.sin((v.yaw[i] - plain.s.army.view.yaw[i]) / 2)) > 0.1);
    assert.ok(differs || g.s.smoke.length === 1, id + ' looks like any other morning');
  }
});
