// What the army does about a habit, from the player's side: what he sees and hears, how long before it can hurt him,
// what somebody in the crew says, and what he can do about it. The habits come from his last mission.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { SimEvent, Vec3 } from '../../src/shared/types.ts';
import { UNITS } from '../../src/shared/constants.ts';
import { ANSWERS, active, army, defend, doings, explode, inside, leads, run, shoot, strength, town, words, wound, type Game } from './choice-world.ts';

const HABIT = { roof: 0, blast: 1, far: 2, still: 3, run: 4, officer: 5, wheels: 6, indoors: 7 } as const;
const had = (id: keyof typeof HABIT) => Object.keys(HABIT).map((k) => (k === id ? 95 : 0));
interface Told {
  at: number;
  phase: string;
  place?: Vec3;
}
/** Plays until `stop` says so. Returns what was heard. */
function play(g: Game, seconds: number, stop: (log: Told[]) => boolean, each?: (events: readonly SimEvent[]) => void) {
  const log: Told[] = [];
  run(g, seconds * 30, (events) => {
    for (const e of events) {
      if (e.type === 'mission') log.push({ at: g.s.time, phase: e.phase, place: e.at as Vec3 | undefined });
      if (e.type === 'line') log.push({ at: g.s.time, phase: 'says ' + e.id });
    }
    each?.(events);
    return !stop(log);
  });
  return log;
}
const has = (log: Told[], phase: string) => log.find((l) => l.phase === phase);
/** The first seed in which this answer has come with a group. */
function answered(habit: keyof typeof HABIT, more: Parameters<typeof town>[0] = {}, seconds = 120, ok: (g: Game) => boolean = () => true) {
  const id = habit;
  for (let seed = 1; seed <= 20; seed++) {
    const g = town({ habits: [had(habit)], seed, ...more }),
      log = play(g, seconds, () => army(g).bearers.some((b) => b.id === id));
    const b = army(g).bearers.find((o) => o.id === id);
    if (b && ok(g)) return { g, log, b, id };
  }
  return assert.fail('nobody ever answered ' + habit);
}
/** Puts him where he sees this man from 14 to 26 m, as if he had walked on. */
function meet(g: Game, i: number) {
  const { view: v } = g.s.army,
    p = g.s.players[0];
  if (Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < 27) return;
  for (let r = 14; r < 27; r += 3)
    for (let a = 0; a < 16; a++) {
      const x = v.x[i] + r * Math.sin((a * Math.PI) / 8),
        z = v.z[i] + r * Math.cos((a * Math.PI) / 8);
      if (g.land.near([x, 0, z], 1) >= 0 && !g.world.covered(x, 1.6, z, v.x[i], 1.4, v.z[i])) return void (p.position = [x, p.position[1], z]);
    }
}
const men = (g: Game, slots: number[]) => slots.filter((i) => g.s.army.hp[i] > 0);

test('every habit has an answer that is announced, comes with a group, and is said out loud once', () => {
  for (const { id, line } of ANSWERS) {
    // Standing where he can see all four ways, turning round.
    const g = town({ habits: [had(id)], start: id === 'indoors' ? [-30, 0.1, 30] : [15, 0, 15], seed: 4 });
    let turn = 0;
    const log = play(g, 420, (l) => !!has(l, `answer/${id}/seen`), () => {
      turn += 0.03;
      const post = army(g).bearers.find((b) => b.id === id && (id === 'run' || id === 'wheels'));
      // Those who wait on his way are seen by whoever goes there.
      if (post) meet(g, post.first);
      g.s.kit[0].frame.yaw = turn;
      if (g.s.time % 60 === 0) inside(g, () => defend(g, 1, 14));
    });
    const on = has(log, `answer/${id}/on`);
    assert.ok(on, id + ' never began');
    const seen = has(log, `answer/${id}/seen`);
    assert.ok(seen?.place, id + ' was never seen: ' + log.map((l) => l.phase).join());
    assert.ok(log.some((l) => l.at === seen.at && l.phase === 'says ' + line), 'and somebody says it');
    assert.ok(line.split(' ').length <= 11, 'short enough to be shouted');
    // Once. Nobody wants to hear it three times.
    const more = play(g, 60, () => false);
    assert.equal(more.filter((l) => l.phase === `answer/${id}/seen`).length, 0, id);
  }
});
test('nobody without a habit is answered', () => {
  const g = town({ seed: 2 }),
    log = play(g, 200, () => false, () => defend(g, 34, 14));
  assert.ok(!log.some((l) => l.phase.startsWith('answer/')), log.map((l) => l.phase).join());
});
test('one answer at a time, never with the first group nor with three in a row, and not for ever', () => {
  for (const difficulty of ['regular', 'hard'] as const) {
    const g = town({ difficulty, seed: 3, habits: [[90, 90, 90, 90, 90, 90, 0, 0]] }),
      over = new Set<string>();
    let most = 0,
      row = 0,
      came = 0,
      groups = 0;
    const log = play(g, 900, () => false, (events) => {
      if (words(g, events)) {
        groups++;
        const with_ = Object.values(army(g).on).reduce((n, o) => n + o.brought, 0) !== came;
        came = Object.values(army(g).on).reduce((n, o) => n + o.brought, 0);
        row = with_ && army(g).row ? row + 1 : 0;
        assert.ok(groups > 1 || !army(g).row, 'the first one is ordinary');
        assert.ok(army(g).row <= 2 && row <= 2, 'in a row: ' + row);
      }
      defend(g, 34, 45);
      most = Math.max(most, army(g).on.length);
    });
    for (const l of log) if (/^answer\/.*\/over$/.test(l.phase)) over.add(l.phase);
    assert.equal(most, 1);
    assert.ok(over.size >= 2, 'they try something else: ' + [...over]);
  }
});

test('explosives: a group on its way keeps apart, so the best grenade gets fewer, and it kills whoever it lands on', () => {
  const caught = (habit: boolean) => {
    let killed = 0,
      apart = 0,
      games = 0;
    for (let seed = 1; seed <= 110; seed++) {
      const g = town({ seed, difficulty: 'hard', habits: habit ? [had('blast')] : [] }),
        v = g.s.army.view,
        p = g.s.players[0].position;
      let group: number[] = [];
      // The first group in sight that is still on its way to him, 12 to 34 m off.
      play(g, 60, () => group.length >= 4, () => {
        group = [...Array(v.count).keys()].filter((i) => {
          const d = Math.hypot(v.x[i] - p[0], v.z[i] - p[2]);
          return g.s.army.hp[i] > 0 && !v.pose[i] && !(v.flags[i] & 8) && d > 12 && d < 34;
        });
      });
      if (group.length < 4) continue;
      run(g, 25);
      group = men(g, group);
      games++;
      for (const i of group) apart += Math.min(...group.filter((j) => j !== i).map((j) => Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]))) / group.length;
      const near = (i: number) => group.filter((j) => Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]) < 3).length,
        aim = group.reduce((a, b) => (near(b) > near(a) ? b : a));
      inside(g, () => explode(g, [v.x[aim], v.y[aim] + 0.4, v.z[aim]], 6, 'grenade' as never, 210));
      run(g, 2);
      killed += group.length - men(g, group).length;
      assert.ok(g.s.army.hp[aim] <= 0, 'whoever it lands on is dead');
    }
    assert.ok(games >= 10, games + ' games');
    return { killed: killed / games, apart: apart / games, games };
  };
  const before = caught(false),
    after = caught(true);
  assert.ok(after.apart > before.apart * 1.2, JSON.stringify({ before, after }));
  // Dearer, not useless. Over 330 seeds it is 3.3 men before and 2.0 after.
  assert.ok(after.killed < before.killed * 0.85 && after.killed > before.killed * 0.45, JSON.stringify({ before, after }));
});
test('standing still: pots fly half a second before the smoke, it blinds them too, and a blast clears it', () => {
  const { g } = answered('still');
  let thrown = 0;
  play(g, 60, () => army(g).pots.length > 0 && !!(thrown = g.s.time));
  assert.ok(thrown, 'nobody threw');
  const [[lands, x, , z]] = army(g).pots,
    p = g.s.players[0],
    d = Math.hypot(x - p.position[0], z - p.position[2]);
  assert.ok(lands - thrown >= 12, 'in the air for ' + (lands - thrown) / 30);
  assert.ok(d > 4, 'between them and him, not on him: ' + d);
  run(g, 20);
  assert.ok(g.s.smoke.length >= 1);
  const cloud = [...g.s.smoke[0].position] as Vec3;
  inside(g, () => explode(g, cloud, 6, 'grenade' as never, 1));
  run(g, 2);
  assert.ok(!g.s.smoke.some((c) => Math.hypot(c.position[0] - cloud[0], c.position[2] - cloud[2]) < 2), 'cleared');
  // Without a blast it is gone after nine seconds.
  run(g, 300);
  assert.ok(g.s.smoke.length < 4);
});
test('officers: the one in the coat is an ordinary man, and the plain one shouts every few seconds', () => {
  const { g } = answered('officer'),
    [mask] = army(g).masks,
    v = g.s.army.view,
    worn = [...Array(v.count).keys()].find((i) => v.id[i] === mask.worn)!,
    real = mask.slot;
  assert.equal(UNITS[v.unit[worn]], 'sergeant');
  assert.equal(UNITS[v.unit[real]], 'levy');
  assert.ok(g.s.army.hp[worn] <= g.s.army.max[real], 'nothing stronger under the coat');
  assert.ok(!leads(g, mask.worn, 'sergeant') && leads(g, mask.real, 'levy'));
  // Heard again and again, from where he stands.
  const orders: Told[] = play(g, 14, () => false).filter((l) => l.phase === 'answer/officer/order');
  assert.ok(orders.length >= 2, orders.length + ' orders in 14 s');
});
test('officers: the coat falls and nobody runs, the plain man falls and they break', () => {
  const panic = (who: 'worn' | 'real') => {
    let ran = 0,
      games = 0,
      told = 0;
    for (let seed = 1; seed <= 14; seed++) {
      const { g, b } = one(seed);
      if (!b) continue;
      const v = g.s.army.view,
        mask = army(g).masks.find((m) => b.ids.includes(m.worn))!,
        slot = who === 'real' ? mask.slot : [...Array(v.count).keys()].find((i) => v.id[i] === mask.worn)!;
      if (g.s.army.hp[slot] <= 0) continue;
      const others = men(g, b.slots).filter((i) => i !== slot && i !== mask.slot);
      if (others.length < 2) continue;
      inside(g, () => wound(g, slot, 999, [0, 0, 0], 'bullet'));
      let worst = 0;
      const log = play(g, 3, () => false, () => (worst = Math.max(worst, others.filter((i) => g.s.army.panic[i] > 0).length / others.length)));
      told += +!!has(log, 'answer/officer/fell');
      ran += worst;
      games++;
    }
    assert.ok(games >= 4, games + ' games');
    return { ran: ran / games, told: told / games };
  };
  const one = (seed: number) => {
    const g = town({ habits: [had('officer')], seed });
    play(g, 100, () => army(g).bearers.some((b) => b.id === 'officer' && b.slots.every((i) => !g.s.army.view.pose[i])));
    return { g, b: army(g).bearers.find((o) => o.id === 'officer') };
  };
  const coat = panic('worn'),
    plain = panic('real');
  assert.equal(coat.told, 1);
  assert.ok(coat.ran < 0.35 && plain.ran > coat.ran + 0.3, JSON.stringify({ coat, plain }));
});
test('the roof: two crossbows in every group that watches, and it has fewer men for the street', () => {
  const { g, b } = answered('roof'),
    kinds = b.slots.map((i) => UNITS[g.s.army.view.unit[i]]);
  assert.ok(kinds.filter((k) => k === 'crossbowman').length === 2, kinds.join());
  assert.ok(kinds.length <= 5, kinds.join());
});
test('running past: dogs and spears stand ahead, on his way, and wait', () => {
  const { g, b } = answered('run', {}, 200),
    v = g.s.army.view,
    p = g.s.players[0].position,
    goal = g.s.objective!.target!,
    turn = Math.atan2(goal[0] - p[0], goal[2] - p[2]) - Math.atan2(v.x[b.first] - p[0], v.z[b.first] - p[2]);
  assert.ok(b.slots.some((i) => UNITS[v.unit[i]] === 'dog'));
  assert.ok(Math.cos(turn) > 0.5, 'ahead: ' + turn);
  assert.ok(b.slots.every((i) => v.pose[i]), 'they wait');
});
test('the truck: spears across the road ahead, and nothing on the other side', () => {
  const { g, b } = answered('wheels', {}, 200),
    v = g.s.army.view;
  assert.ok(b.slots.every((i) => UNITS[v.unit[i]] === 'spearman'));
});
test('from far away: planks on wheels, one for the whole group, and only once the army has learnt to build them', () => {
  const { g, b } = answered('far');
  assert.equal(b.slots.filter((i) => g.s.army.view.engine[i] === 5).length, 1, b.slots.map((i) => UNITS[g.s.army.view.unit[i]]).join());
  const early = town({ seed: 1, habits: [had('far')], mission: { day: 0 } });
  play(early, 90, () => false);
  assert.ok(!active(early, 'far'));
});
test('from far away: whoever walks behind the planks is mostly safe from the front, and not from the side', () => {
  let front = 0,
    flank = 0,
    games = 0;
  for (let seed = 1; seed <= 60 && games < 20; seed++) {
    const g = town({ seed, habits: [had('far')] }),
      v = g.s.army.view,
      p = g.s.players[0].position;
    let slots: number[] = [];
    play(g, 100, () => {
      const b = army(g).bearers.find((o) => o.id === 'far');
      if (!b) return false;
      const wall = b.slots.find((i) => v.engine[i] === 5)!,
        d = Math.hypot(v.x[wall] - p[0], v.z[wall] - p[2]);
      if (d > 34 || d < 20 || g.world.covered(p[0], 1.6, p[2], v.x[wall], 1.4, v.z[wall])) return false;
      slots = [wall, ...men(g, b.slots.filter((i) => i !== wall))];
      return true;
    });
    if (slots.length < 2) continue;
    games++;
    const [wall, man] = slots,
      hit = (from: Vec3) => {
        const was = g.s.army.hp[man],
          to: Vec3 = [v.x[man] - from[0], v.y[man] + 1.1 - from[1], v.z[man] - from[2]],
          l = Math.hypot(...to);
        inside(g, () => shoot(g, 'carbine', from, [to[0] / l, to[1] / l, to[2] / l]));
        g.tick();
        return g.s.army.hp[man] < was;
      },
      ahead = [v.x[wall] - v.x[man], v.z[wall] - v.z[man]],
      l = Math.hypot(ahead[0], ahead[1]);
    // From where the planks point, and from beside them: a friend or a wall may stand on one of the two sides.
    if (hit([v.x[man] + (ahead[0] / l) * 15, 1.6, v.z[man] + (ahead[1] / l) * 15])) front++;
    const beside = (side: number): Vec3 => [v.x[man] - (ahead[1] / l) * side, 1.6, v.z[man] + (ahead[0] / l) * side];
    if (hit(beside(2.5)) || hit(beside(-2.5))) flank++;
  }
  assert.ok(games >= 15, games + ' games');
  // Over 40 games 6 were hit from the front, because he does not always walk right behind them, and 37 from beside.
  assert.ok(front <= games * 0.35 && flank >= games * 0.75, JSON.stringify({ games, front, flank }));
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
    for (let seed = 1; seed <= 5; seed++) {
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
