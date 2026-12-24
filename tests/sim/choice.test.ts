// What a player could write down after a game: who came, what they did, what for, and from where. And when nobody came.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONTROL, alike, choice, defend, hunters, member, run, town, useBands, words, Game, type Heard } from './choice-world.ts';

const LEVELS = ['easy', 'regular', 'hard'] as const;
interface Page {
  list: Heard[];
  rests: { seconds: number; nobody: number; new_: string[]; hurt: number }[];
}
/** Somebody who defends himself with one shot in 1.1 s, and what happened to him. */
function diary(o: Parameters<typeof town>[0], seconds: number): Page {
  const g = town(o),
    v = g.s.army.view,
    page: Page = { list: [], rests: [] };
  let mood = '',
    count = 0,
    ticks = 0,
    nobody = 0,
    hurt = 0,
    fresh: string[] = [];
  run(g, 30 * seconds, (events) => {
    for (let k = 0; k < g.s.players.length; k++) defend(g, 34, 45, k);
    const now = g.s.acts.mood;
    if (mood === 'rest' && now !== 'rest') page.rests.push({ seconds: ticks / 30, nobody: nobody / ticks, new_: fresh, hurt });
    if (mood !== 'rest' && now === 'rest') [ticks, nobody, hurt, fresh] = [0, 0, 0, []];
    // The tick in which it turns still belongs to the fight.
    else if (now === 'rest') {
      if (v.count > count) fresh.push('men');
      for (const e of events) {
        if (e.type === 'mission' && /^(choice\/(?!peace)|special\/|goal\/.*\/work)/.test(e.phase)) fresh.push(e.phase);
        if (e.type === 'playerHurt') hurt += e.amount;
      }
      ticks++;
      if (!closest(g, 30)) nobody++;
    }
    mood = now;
    count = v.count;
    for (const e of events) {
      const w = e.type === 'mission' && words(e.phase, g.s.time);
      if (w) page.list.push(w);
    }
  });
  return page;
}
function closest(g: Game, reach: number) {
  const v = g.s.army.view;
  for (let i = 0; i < v.count; i++) if (g.s.army.hp[i] > 0 && !v.pose[i] && g.s.players.some((p) => Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < reach)) return true;
  return false;
}
const pages = Array.from({ length: 30 }, (_, i) => ({ seed: i + 1, page: diary({ seed: i + 1, players: 1 + (i % 4), difficulty: LEVELS[i % 3] }, 240) }));

test('over thirty games no two encounters in a row are alike, and none comes back within two', () => {
  let n = 0;
  const seen = { formation: new Set<string>(), tactic: new Set<string>(), goal: new Set<string>(), side: new Set<string>() };
  for (const { seed, page: { list } } of pages) {
    list.forEach((w, i) => {
      n++;
      for (const k of Object.keys(seen) as (keyof typeof seen)[]) seen[k].add(w[k]);
      for (const old of list.slice(Math.max(0, i - 2), i)) assert.ok(!alike(w as never, old as never), `seed ${seed}: ${JSON.stringify(old)} and then ${JSON.stringify(w)}`);
    });
  }
  assert.ok(n >= 180, n + ' encounters');
  assert.ok(seen.formation.size >= 9 && seen.tactic.size === 5 && seen.side.size === 4, JSON.stringify(Object.values(seen).map((s) => [...s])));
});
test('rest is rest: nobody new, nothing announced, and most of it with nobody near', () => {
  const rests = LEVELS.flatMap((difficulty, i) => [1, 2, 3].flatMap((n) => diary({ seed: 40 + i * 3 + n, players: n, difficulty }, 600).rests.map((r) => ({ seed: 40 + i * 3 + n, ...r }))));
  assert.ok(rests.length >= 12, rests.length + ' rests');
  for (const r of rests) {
    assert.deepEqual(r.new_, [], JSON.stringify(r));
    assert.ok(r.seconds >= 24, JSON.stringify(r));
  }
  const mean = (k: 'nobody' | 'hurt') => rests.reduce((s, r) => s + r[k], 0) / rests.length;
  // Two or three are left over from the fight. They are dealt with in the first seconds.
  assert.ok(mean('nobody') > 0.6, 'nobody within 30 m for ' + mean('nobody'));
  assert.ok(mean('hurt') < 8, 'damage in a rest ' + mean('hurt'));
});
test('the same seed plays the same game, and a saved one goes on as it would have', () => {
  const start = () => town({ seed: 11, players: 2, difficulty: 'hard', habits: [[0, 60, 0, 80, 0, 0, 0]] }),
    log = (g: Game, ticks: number, hurt = true) => {
      const out: string[] = [];
      run(g, ticks, (events) => {
        if (hurt) defend(g, 34, 45);
        for (const e of events) if (e.type === 'mission' && e.phase !== 'restore') out.push(g.s.time + ' ' + e.phase);
      });
      return out;
    },
    a = start(),
    b = start();
  const first = log(a, 2400);
  assert.deepEqual(log(b, 2400), first);
  assert.ok(first.length > 5, first.join());
  const saved = a.save(),
    on = log(a, 1800);
  assert.ok(on.some((l) => l.includes('choice/')), on.join());
  // Another process, another game object: a player who came back, or the client that takes over.
  const c = start();
  c.restore(saved);
  assert.deepEqual(log(c, 1800), on);
  assert.deepEqual([...c.s.army.view.x.subarray(0, 200)], [...a.s.army.view.x.subarray(0, 200)]);
});
test('it says nothing to the clients but events, and stays small in the save', () => {
  const g = town({ seed: 3, players: 4, difficulty: 'hard', habits: [[90, 0, 0, 90, 0, 0, 0], [0, 90, 0, 0, 0, 0, 0]] });
  let most = 0;
  run(g, 30 * 200, () => {
    defend(g, 34, 45);
    const s = g.s as unknown as Record<string, unknown>;
    if (g.s.time % 150 === 0) most = Math.max(most, JSON.stringify([s.choice, s.habits, s.answers]).length);
  });
  assert.ok(most > 300 && most < 6000, most + ' bytes');
  const snapshot = JSON.stringify(g.tick().snapshot);
  for (const key of ['"choice"', '"habits"', '"answers"', '"tastes"']) assert.ok(!snapshot.includes(key), key);
});
test('one comes later: he is meant like the others, and brings his own habits', () => {
  const g = town({ seed: 5 });
  run(g, 900);
  assert.ok(g.join({ ...member(7), character: 'marcos', habits: [0, 0, 0, 90, 0, 0, 0] } as never));
  let answered = false;
  const near = new Set<number>();
  run(g, 30 * 240, (events) => {
    for (let k = 0; k < 2; k++) defend(g, 34, 45, k);
    for (const e of events) {
      if (e.type === 'mission' && e.phase === 'answer/smoke/on') answered = true;
      if (e.type === 'playerHurt') near.add(e.player);
    }
  });
  assert.ok(answered, 'smoke for whoever stands still');
  g.leave(7);
  run(g, 600);
});
test('nobody takes control away twice within twenty seconds, nor two things at once', () => {
  let times = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const catchers = [{ id: 'lantern', contingent: 'lantern', units: ['lantern', 'levy', 'penitent'] }, { id: 'nets', contingent: 'pilgrims', units: ['netter', 'levy', 'hookman'] }];
    const g = town({ seed, difficulty: 'hard', act: { pressure: { limit: 16, every: [6, 9], mix: catchers as never, mobs: false, specials: true } } }),
      p = g.s.players[0];
    let last = -CONTROL,
      was = false;
    run(g, 30 * 150, () => {
      // He shoots seldom, so that they get to him.
      defend(g, 90, 12);
      const held = [!!p.netTicks, !!p.blindTicks, p.hooked !== undefined, !!(g.s as never as { guards?: Record<number, { held?: number }> }).guards?.[p.id]?.held].filter(Boolean).length;
      assert.ok(held <= 1, `seed ${seed}: ${held} at once, ${p.netTicks} ${p.blindTicks} ${p.hooked}`);
      if (held && !was) {
        times++;
        assert.ok(g.s.time - last >= CONTROL - 30, `seed ${seed}: again after ${(g.s.time - last) / 30} s`);
      }
      if (held) last = g.s.time;
      was = held > 0;
    });
  }
  assert.ok(times >= 8, times + ' times held at all');
});
test('a group with one mind is announced, comes after its warning, and not too often', () => {
  const enrolled: number[] = [],
    sounds: number[] = [];
  useBands({
    list: [{ id: 'shieldWall', units: () => ['sergeant', 'manAtArms', 'manAtArms', 'manAtArms', 'spearman'], of: ['redBoar', 'pilgrims', 'orsola', 'guild', 'lantern'] as never, danger: 2, again: 90, sound: 'drum', warning: 90 }],
    fits: () => 1,
    running: () => [],
    enrol: (g, _id, first, count) => {
      assert.equal(count, 5);
      assert.ok(first >= 0);
      enrolled.push(g.s.time);
    },
  });
  try {
    for (let seed = 1; seed <= 6; seed++) {
      const g = town({ seed });
      sounds.length = enrolled.length = 0;
      run(g, 30 * 240, (events) => {
        defend(g, 25, 45);
        for (const e of events) if (e.type === 'mission' && e.phase === 'special/drum') sounds.push(g.s.time);
      });
      enrolled.forEach((t, i) => {
        const heard = sounds.filter((s) => s < t).at(-1)!;
        assert.ok(t - heard >= 90, `seed ${seed}: ${t - heard} ticks`);
        if (i) assert.ok(t - enrolled[i - 1] > 90 * 30 - 480, 'again after ' + (t - enrolled[i - 1]) / 30);
      });
      if (enrolled.length) return;
    }
    assert.fail('no group ever came');
  } finally {
    useBands(undefined);
  }
});
test('it works for a full crew and for a mission that says nothing about its enemy', () => {
  for (const players of [1, 2, 3, 4]) {
    const g = town({ players, seed: 20 + players });
    let n = 0;
    run(g, 30 * 90, (events) => {
      for (let k = 0; k < players; k++) defend(g, 34, 45, k);
      n += events.filter((e) => e.type === 'mission' && !!words(e.phase, 0)).length;
    });
    assert.ok(n >= 3, players + ' players: ' + n);
    assert.ok(hunters(g) < 60 && choice(g).past.length === 2);
  }
});
