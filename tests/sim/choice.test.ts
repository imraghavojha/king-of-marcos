// What a player could write down after a game: who came, how, and what for. And when nobody came. That neither the
// group nor its goal nor its direction comes twice in three is tested in director.test.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS as HARDNESS, TACTICS, WITS, defend, doings, hunters, member, run, town, wits, words, Game, type Heard } from './choice-world.ts';

const LEVELS = ['easy', 'regular', 'hard'] as const;
interface Page {
  list: Heard[];
  rests: { seconds: number; nobody: number; new_: string[]; hurt: number; late: number }[];
}
/** Somebody who defends himself with one shot in 1.1 s, and what happened to him. */
function diary(o: Parameters<typeof town>[0], seconds: number): Page {
  const g = town(o, true),
    v = g.s.army.view,
    page: Page = { list: [], rests: [] };
  let mood = '',
    count = 0,
    ticks = 0,
    nobody = 0,
    hurt = 0,
    late = 0,
    fresh: string[] = [];
  run(g, 30 * seconds, (events) => {
    for (let k = 0; k < g.s.players.length; k++) defend(g, 34, 45, k);
    const now = g.s.acts.mood;
    if (mood === 'rest' && now !== 'rest') page.rests.push({ seconds: ticks / 30, nobody: nobody / ticks, new_: fresh, hurt, late });
    if (mood !== 'rest' && now === 'rest') [ticks, nobody, hurt, late, fresh] = [0, 0, 0, 0, []];
    // The tick in which it turns still belongs to the fight.
    else if (now === 'rest') {
      if (v.count > count) fresh.push('men');
      for (const e of events) {
        if (e.type === 'mission' && /^(encounter\/(?!none)|special\/|goal\/.*\/work)/.test(e.phase)) fresh.push(e.phase);
        if (e.type === 'playerHurt') {
          hurt += e.amount;
          if (ticks > 600) late += e.amount;
        }
      }
      ticks++;
      if (!closest(g, 30)) nobody++;
    }
    mood = now;
    count = v.count;
    const w = words(g, events);
    if (w) page.list.push(w);
  });
  return page;
}
function closest(g: Game, reach: number) {
  const v = g.s.army.view;
  for (let i = 0; i < v.count; i++) if (g.s.army.hp[i] > 0 && !v.pose[i] && g.s.players.some((p) => Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < reach)) return true;
  return false;
}
const pages = Array.from({ length: 30 }, (_, i) => ({ seed: i + 1, page: diary({ seed: i + 1, players: 1 + (i % 4), difficulty: LEVELS[i % 3] }, 240) }));

test('how they come is never the same twice running, and all four ways are seen', () => {
  const seen = new Set<string>(),
    goals = new Set<string>();
  let n = 0,
    twice = 0,
    ways = 0,
    again = 0;
  for (const { seed, page: { list } } of pages) {
    list.forEach((w, i) => {
      n++;
      goals.add(w.goal);
      if (w.tactic) seen.add(w.tactic);
      if (list.slice(Math.max(0, i - 2), i).some((o) => o.band === w.band && o.goal === w.goal && o.tactic === w.tactic)) twice++;
    });
    const how = list.filter((w) => w.tactic).map((w) => w.tactic);
    // On easy they know two ways, and a small group only one.
    if (LEVELS[(seed - 1) % 3] !== 'easy') how.forEach((t, i) => i && ways++ && (again += +(t === how[i - 1])));
  }
  assert.ok(n >= 150, n + ' encounters');
  assert.deepEqual([...seen].sort(), [...TACTICS].sort());
  assert.ok(goals.has('burn') && goals.has('hold') && goals.has('kill'), [...goals].join());
  // Smoke comes again when somebody is known to stand still.
  assert.ok(ways > 80 && again <= ways * 0.03, `${again} of ${ways} came the same way twice running`);
  assert.ok(twice <= n * 0.01, `${twice} of ${n} were the same as one of the two before`);
});
test('rest is rest: nobody new, nothing announced, and most of it with nobody near', () => {
  const rests = LEVELS.flatMap((difficulty, i) => [1, 2, 3, 4].flatMap((n) => diary({ seed: 40 + i * 4 + n, players: n, difficulty }, 600).rests.map((r) => ({ seed: 40 + i * 4 + n, difficulty, ...r }))));
  assert.ok(rests.length >= 10, rests.length + ' rests');
  for (const r of rests) {
    assert.deepEqual(r.new_, [], JSON.stringify(r));
    assert.ok(r.seconds >= 24 * HARDNESS[r.difficulty].rest, JSON.stringify(r));
  }
  const alone = rests.reduce((s, r) => s + r.nobody, 0) / rests.length;
  assert.ok(alone > 0.6, 'nobody within 30 m for ' + alone);
  // A rest begins when three or four are still alive (director.ts), and one of them may throw what he holds. Over 220
  // other games that was 5 rests of 190, and 7 of 205 without these files. This one never steps out of the flames.
  assert.ok(rests.filter((r) => r.hurt).length <= rests.length / 6, 'rests with damage: ' + rests.map((r) => Math.round(r.hurt)));
  assert.deepEqual(rests.filter((r) => r.late), [], 'hurt after twenty seconds of rest');
});

test('the same seed plays the same game, and a saved one goes on as it would have', () => {
  const start = () => town({ seed: 11, players: 2, difficulty: 'hard', habits: [[0, 60, 0, 80, 0, 0, 0, 0]] }),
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
  assert.ok(on.some((l) => l.includes('encounter/')), on.join());
  // Another process, another game object: a player who came back, or the client that takes over.
  const c = start();
  c.restore(saved);
  assert.deepEqual(log(c, 1800), on);
  assert.deepEqual([...c.s.army.view.x.subarray(0, 200)], [...a.s.army.view.x.subarray(0, 200)]);
});

test('it says nothing to the clients but events, and stays small in the save', () => {
  const g = town({ seed: 3, players: 4, difficulty: 'hard', habits: [[90, 0, 0, 90, 0, 0, 0, 0], [0, 90, 0, 0, 0, 0, 0, 0]] });
  let most = 0;
  run(g, 30 * 200, () => {
    defend(g, 34, 45);
    const s = g.s as unknown as Record<string, unknown>;
    if (g.s.time % 150 === 0) most = Math.max(most, JSON.stringify([s.doings, s.habits, s.answers]).length);
  });
  assert.ok(most > 300 && most < 6000, most + ' bytes');
  const snapshot = JSON.stringify(g.tick().snapshot);
  for (const key of ['"doings"', '"habits"', '"answers"', '"tastes"']) assert.ok(!snapshot.includes(key), key);
});

test('one comes later: he is meant like the others, and brings his own habits', () => {
  const g = town({ seed: 5 });
  run(g, 900);
  assert.ok(g.join({ ...member(7), character: 'marcos', habits: [0, 0, 0, 90, 0, 0, 0, 0] } as never));
  let answered = false;
  const near = new Set<number>();
  run(g, 30 * 240, (events) => {
    for (let k = 0; k < 2; k++) defend(g, 34, 45, k);
    for (const e of events) {
      if (e.type === 'mission' && e.phase === 'answer/still/on') answered = true;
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
    let last = -600,
      was = false;
    run(g, 30 * 150, () => {
      // He shoots seldom, so that they get to him.
      defend(g, 90, 12);
      const held = [!!p.netTicks, !!p.blindTicks, p.hooked !== undefined, !!(g.s as never as { guards?: Record<number, { held?: number }> }).guards?.[p.id]?.held].filter(Boolean).length;
      assert.ok(held <= 1, `seed ${seed}: ${held} at once, ${p.netTicks} ${p.blindTicks} ${p.hooked}`);
      if (held && !was) {
        times++;
        assert.ok(g.s.time - last >= 570, `seed ${seed}: again after ${(g.s.time - last) / 30} s`);
      }
      if (held) last = g.s.time;
      was = held > 0;
    });
  }
  assert.ok(times >= 8, times + ' times held at all');
});

test('a pincer closes at the same moment, from two sides', () => {
  let games = 0,
    apart = 0,
    late = 0;
  for (let seed = 1; seed <= 60 && games < 8; seed++) {
    const g = town({ seed, difficulty: 'hard', act: { pressure: { limit: 16, mobs: false, specials: false, goals: ['kill'] } } }),
      v = g.s.army.view,
      p = g.s.players[0].position;
    let halves: [number, number][] = [],
      there: number[] = [];
    const sides: number[] = [];
    run(g, 30 * 90, () => {
      if (!halves.length) {
        defend(g, 30, 45);
        const now = doings(g).pairs.at(-1);
        if (now?.halves.length === 2) {
          halves = now.halves;
          for (const [i] of halves) sides.push(Math.atan2(v.x[i] - p[0], v.z[i] - p[2]));
        }
        return;
      }
      halves.forEach(([i, id], k) => {
        if (v.id[i] === id && Math.hypot(v.x[i] - p[0], v.z[i] - p[2]) < 22) there[k] ??= g.s.time;
      });
      return !(there[0] && there[1]);
    });
    if (!there[0] || !there[1]) continue;
    games++;
    const turn = Math.abs(Math.atan2(Math.sin(sides[0] - sides[1]), Math.cos(sides[0] - sides[1])));
    if (turn > Math.PI / 4) apart++;
    late += Math.abs(there[0] - there[1]) / 30;
  }
  assert.ok(games >= 5, games + ' pincers');
  assert.equal(apart, games);
  assert.ok(late / games < 7, 'the second half came ' + late / games + ' s later');
});
test('a new try has a worse officer, never a stronger enemy', () => {
  const g = town({ difficulty: 'hard' });
  assert.equal(wits(g), WITS.hard);
  g.s.acts.retries = 1;
  assert.equal(wits(g), WITS.regular);
  for (const key of Object.keys(WITS.hard)) assert.ok(!/health|hp|damage|armou?r/i.test(key), key);
});
test('it works for one to four', () => {
  for (const players of [1, 2, 3, 4]) {
    const g = town({ players, seed: 20 + players });
    let n = 0;
    run(g, 30 * 90, (events) => {
      for (let k = 0; k < players; k++) defend(g, 34, 45, k);
      n += +!!words(g, events);
    });
    assert.ok(n >= 3, players + ' players: ' + n);
    assert.ok(hunters(g) < 60);
  }
});
test('few names, however long it lasts: every signal stays in the snapshot', () => {
  const g = town({ seed: 12, players: 3, difficulty: 'hard', habits: [[90, 90, 90, 90, 90, 90, 90, 90]] });
  run(g, 30 * 600, () => {
    for (let k = 0; k < 3; k++) defend(g, 34, 45, k);
  });
  const mine = g.s.told.filter((t) => /^(goal|answer|habits)\//.test(t.id));
  assert.ok(mine.length >= 4 && mine.length < 40, mine.length + ' names');
});
