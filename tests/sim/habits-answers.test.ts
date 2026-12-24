// What the army does about a habit, from the player's side: what he sees and hears, how long before it can hurt him,
// what somebody in the crew says, and what he can do about it. The habits come from his last mission.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { SimEvent, Vec3 } from '../../src/shared/types.ts';
import { UNITS } from '../../src/shared/constants.ts';
import { ANSWERS, Game, HABITS, answered as changed, army, defend, explode, inside, leads, member, placed, run, shoot, strength, taste, threshold, town, wound, type Game as Played } from './choice-world.ts';

const HABIT = { roof: 0, blast: 1, far: 2, still: 3, run: 4, officer: 5, wheels: 6, indoors: 7 } as const;
const had = (id: keyof typeof HABIT) => Object.keys(HABIT).map((k) => (k === id ? 100 : 0));
interface Told {
  at: number;
  phase: string;
  place?: Vec3;
}
/** Plays until `stop` says so. Returns what was heard. */
function play(g: Played, seconds: number, stop: (log: Told[]) => boolean, each?: (events: readonly SimEvent[]) => void) {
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
function answered(habit: keyof typeof HABIT, more: Parameters<typeof town>[0] = {}, seconds = 120, ok: (g: Played) => boolean = () => true) {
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
function meet(g: Played, i: number) {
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
const men = (g: Played, slots: number[]) => slots.filter((i) => g.s.army.hp[i] > 0);

/** What this mission showed, for as long as it lasts: [phase, tick]. */
const answers = (log: Told[]) => log.filter((l) => l.phase.startsWith('answer/'));
/** Turns on the spot where he can see all four ways, and goes to look at those who wait. */
function look(g: Played, id: string) {
  g.s.kit[0].frame.yaw = g.s.time * 0.03;
  const post = army(g).bearers.find((b) => b.id === id && (id === 'run' || id === 'wheels') && g.s.army.hp[b.slots[0]] > 0);
  if (post && !army(g).said.includes(id as never)) meet(g, post.slots[0]);
  if (g.s.time % 60 === 0) inside(g, () => defend(g, 1, 14));
}
test('every answer is told once: a soldier shouts and lifts his arm, and a second later a friend says what it is good for', () => {
  for (const { id, line } of ANSWERS) {
    const g = town({ habits: [had(id)], start: id === 'indoors' ? [-30, 0.1, 30] : [15, 0, 15], seed: 4 });
    let shout = 0;
    const log = play(g, 420, (l) => l.some((x) => x.phase === 'says ' + line), () => {
      look(g, id);
      if (army(g).said.includes(id) && !shout) {
        const b = army(g).bearers.find((o) => o.id === id);
        if (b?.slots.some((i) => g.s.army.hold[i] === 3)) shout = g.s.time;
      }
    });
    const seen = has(log, `answer/${id}/seen`),
      said = has(log, 'says ' + line);
    assert.ok(seen?.place, id + ' was never seen: ' + log.map((l) => l.phase).join());
    assert.ok(said && said.at - seen.at >= 25 && said.at - seen.at <= 40, id + ': a second later');
    // A crowd of dogs does not lift an arm. Of the others somebody does.
    assert.ok(shout && shout - seen.at < 30, id + ': nobody shouted');
    assert.ok(line.split(' ').length <= 11, 'short enough to be shouted');
    const more = play(g, 60, () => false, () => look(g, id));
    assert.equal(more.filter((l) => l.phase === `answer/${id}/seen` || l.phase === 'says ' + line).length, 0, id);
  }
});
test('two signals for each answer and no others, because every name stays in the snapshot', () => {
  const g = town({ seed: 5, players: 2, difficulty: 'hard', habits: [[100, 100, 100, 100, 100, 100, 100, 100], [50, 50, 50, 50, 50, 50, 50, 50]] }),
    log = play(g, 400, () => false, () => {
      defend(g, 34, 45);
      defend(g, 34, 45, 1);
    });
  assert.ok(answers(log).length);
  for (const { phase } of answers(log)) assert.match(phase, new RegExp(`^answer/(${HABITS.join('|')})/(seen|over)$`));
});
test('nobody without a habit is answered', () => {
  const g = town({ seed: 2 }),
    log = play(g, 200, () => false, () => defend(g, 34, 14));
  assert.ok(!log.some((l) => l.phase.startsWith('answer/')), log.map((l) => l.phase).join());
});
test('four, three and two fights with evidence before they answer, on easy, regular and hard', () => {
  for (const [difficulty, fights] of [['easy', 4], ['regular', 3], ['hard', 2]] as const)
    for (const n of [fights - 1, fights]) {
      const g = town({ difficulty, habits: [HABITS.map((id) => (id === 'blast' ? n * 25 : 0))] });
      assert.equal(threshold(g), fights / 4);
      run(g, 90);
      assert.equal(army(g).on?.id, n < fights ? undefined : 'blast', `${difficulty}, ${n} fights`);
    }
});
test('one answer at a time, never in the first fight, at most in two encounters of three', () => {
  for (const difficulty of ['regular', 'hard'] as const) {
    const g = town({ difficulty, seed: 3, habits: [[90, 100, 90, 90, 90, 90, 0, 0]] }),
      came: boolean[] = [];
    let groups = 0,
      carried = 0;
    play(g, 400, () => false, () => {
      const { waves } = g.s.director;
      if (waves > groups) {
        // The army wrote down whether this one carried it.
        const with_ = army(g).row > 0;
        for (; groups < waves; groups++) came.push(with_);
        carried += +with_;
      }
      defend(g, 34, 45);
    });
    assert.ok(carried > 3 && came.length > 8, carried + ' of ' + came.length);
    assert.equal(came[0], false, 'the first one is ordinary');
    for (let i = 2; i < came.length; i++) assert.ok(!(came[i] && came[i - 1] && came[i - 2]), 'three in a row: ' + came.map(Number));
  }
});
test('when the habit fades they give it up, and one can hear them', () => {
  const g = town({ habits: [had('blast')], seed: 2 });
  play(g, 60, () => army(g).bearers.length > 0, () => defend(g, 34, 45));
  assert.equal(army(g).on?.id, 'blast');
  taste(g, 0).share[HABITS.indexOf('blast')] = 0.5;
  const log = play(g, 100, (l) => !!has(l, 'answer/blast/over'), () => defend(g, 34, 14));
  assert.ok(has(log, 'answer/blast/over'));
  assert.equal(army(g).on, null);
  play(g, 60, () => false, () => defend(g, 34, 45));
  assert.ok(!army(g).bearers.some((b) => b.id === 'blast'), 'and nobody comes like that any more');
});
test('it changes who comes and never how many: no men added, plans left alone, and what an act forbids stays forbidden', () => {
  const list = [
    { band: 'a', units: ['levy', 'dog', 'cavalry', 'spearman'] as const, contingent: 'pilgrims' as const, goals: ['kill', 'hold', 'cut'] as const },
    { band: 'b', units: ['pavise', 'crossbowman'] as const, contingent: 'pilgrims' as const, goals: ['kill'] as const, plan: 'wall' },
  ];
  for (const { id, goal } of ANSWERS) {
    const g = town({ habits: [had(id)], start: id === 'indoors' ? [-30, 0.1, 30] : undefined });
    run(g, 60);
    assert.deepEqual(changed(g, list), list, 'the first fight is ordinary');
    g.s.director.waves = 1;
    const out = changed(g, list);
    assert.notDeepEqual(out, list, id);
    assert.ok(out.every((o) => !o.plan), 'a plan needs its own men, so it does not come this time');
    if (goal) assert.deepEqual(out[0].goals, [goal]);
    const count = g.s.army.view.count;
    placed(g, { ...out[0], goal: goal ?? 'kill', side: 0, square: 0, target: 0, units: [...out[0].units] });
    assert.equal(g.s.army.view.count, count, id + ' brought somebody');
    if (!goal) continue;
    const no = town({ habits: [had(id)], start: id === 'indoors' ? [-30, 0.1, 30] : undefined, act: { pressure: { limit: 12, goals: ['kill'] } } });
    run(no, 60);
    no.s.director.waves = 1;
    assert.deepEqual(changed(no, list), list);
  }
});
test('an author can switch it off, or allow some', () => {
  for (const [allowed, on] of [[false, undefined], [['far'], undefined], [['far', 'blast'], 'blast']] as const) {
    const g = town({ habits: [had('blast')], act: { pressure: { limit: 12, mobs: false, specials: false, answers: allowed } as never } });
    run(g, 60);
    assert.equal(army(g).on?.id, on, String(allowed));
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
test('officers: the coat is an ordinary man who shouts, nobody strikes meanwhile, and the others look at the real one', () => {
  let shouts = 0,
    looks = 0,
    free = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const { g } = answered('officer', { seed }, 120),
      [mask] = army(g).masks,
      { hp, max, hold, delay, view: v } = g.s.army;
    if (!mask) continue;
    assert.equal(UNITS[v.unit[mask.coat]], 'sergeant');
    assert.equal(UNITS[v.unit[mask.slot]], 'levy');
    assert.ok(hp[mask.coat] <= max[mask.slot], 'nothing stronger under the coat');
    assert.ok(!leads(g, mask.worn, 'sergeant') && leads(g, mask.real, 'levy'));
    const { slots } = army(g).bearers.find((b) => b.slots.includes(mask.slot))!;
    let was = 0;
    play(g, 25, () => false, () => {
      if (v.pose[mask.slot] || !(hp[mask.slot] > 0) || !(hp[mask.coat] > 0)) return;
      if (hold[mask.coat] === 3 && !was) {
        shouts++;
        if (slots.every((i) => i === mask.slot || i === mask.coat || hp[i] <= 0 || g.s.army.wind[i] || g.s.army.stun[i] || delay[i] > 15)) free++;
      }
      was = +(hold[mask.coat] === 3);
      for (const i of slots)
        if (i !== mask.slot && hp[i] > 0 && Math.abs(Math.sin((v.yaw[i] - Math.atan2(v.x[i] - v.x[mask.slot], v.z[i] - v.z[mask.slot])) / 2)) < 0.05) looks++;
    });
  }
  assert.ok(shouts >= 10, shouts + ' shouts');
  assert.ok(free >= shouts * 0.9, `${free} of ${shouts} times nobody strikes`);
  assert.ok(looks > shouts * 10, looks + ' ticks of looking at him');
});
test('officers: the coat falls and nobody runs, the real one falls and they break', () => {
  const panic = (who: 'coat' | 'slot') => {
    let ran = 0,
      games = 0,
      told = 0;
    for (let seed = 1; seed <= 24; seed++) {
      const g = town({ habits: [had('officer')], seed });
      play(g, 100, () => army(g).bearers.some((b) => b.id === 'officer' && b.slots.every((i) => !g.s.army.view.pose[i])));
      const mask = army(g).masks.at(-1),
        b = mask && army(g).bearers.find((o) => o.slots.includes(mask.slot));
      if (!mask || !b || g.s.army.hp[mask[who]] <= 0) continue;
      const others = men(g, b.slots).filter((i) => i !== mask.coat && i !== mask.slot);
      if (!others.length) continue;
      inside(g, () => wound(g, mask[who], 999, [0, 0, 0], 'bullet'));
      let worst = 0;
      const log = play(g, 3, () => false, () => (worst = Math.max(worst, others.filter((i) => g.s.army.panic[i] > 0).length / others.length)));
      told += +!!has(log, 'says ' + ANSWERS.find((a) => a.id === 'officer')!.line);
      ran += worst;
      games++;
    }
    assert.ok(games >= 8, games + ' games');
    return { ran: ran / games, told: told / games };
  };
  const coat = panic('coat'),
    real = panic('slot');
  assert.equal(coat.told, 1, 'and a friend says so');
  assert.ok(coat.ran < 0.35 && real.ran > coat.ran + 0.3, JSON.stringify({ coat, real }));
});
test('who comes: two who look up and a rope, dogs ahead, spears ahead, planks', () => {
  const kinds = (id: keyof typeof HABIT) => {
    const { g, b } = answered(id, {}, 200),
      v = g.s.army.view;
    return { g, b, v, units: b.slots.map((i) => (v.engine[i] === 5 ? 'planks' : UNITS[v.unit[i]])) };
  };
  const roof = kinds('roof');
  assert.deepEqual(roof.units.slice(0, 3), ['crossbowman', 'climber', 'crossbowman']);
  assert.equal(roof.b.slots.filter((i) => roof.g.s.army.skyward[i]).length, 2);
  assert.equal(kinds('far').units.filter((u) => u === 'planks').length, 1);
  for (const id of ['run', 'wheels'] as const) {
    const { g, b, v, units } = kinds(id),
      p = g.s.players[0].position,
      goal = g.s.objective!.target!,
      turn = Math.atan2(goal[0] - p[0], goal[2] - p[2]) - Math.atan2(v.x[b.slots[0]] - p[0], v.z[b.slots[0]] - p[2]);
    if (id === 'run') assert.equal(units.filter((u) => u === 'dog').length, 2, units.join());
    else assert.ok(units.every((u) => u === 'spearman'), units.join());
    assert.ok(Math.cos(turn) > 0.5, id + ' ahead: ' + turn);
    assert.ok(b.slots.every((i) => v.pose[i]), 'they wait');
  }
});
test('indoors: they lean on one way out, smoke the other, and turn round when he comes', () => {
  let games = 0,
    fog = 0;
  for (let seed = 1; seed <= 12 && games < 4; seed++) {
    const g = town({ habits: [had('indoors')], seed, start: [-30, 0.1, 30] }),
      p = g.s.players[0];
    play(g, 120, () => army(g).bars.some((b) => b.there), () => defend(g, 34, 45));
    const b = army(g).bars.find((o) => o.there);
    if (!b) continue;
    games++;
    run(g, 20);
    if (b.other && g.s.smoke.some((c) => Math.hypot(c.position[0] - b.other![0], c.position[2] - b.other![2]) < 3)) fog++;
    assert.ok(b.ids.some((id, k) => g.s.army.view.id[b.first + k] === id && g.s.army.view.pose[b.first + k]), 'they lean there');
    p.position = [b.to[0] + 1, b.to[1], b.to[2]];
    run(g, 3);
    assert.equal(army(g).bars.length, 0, 'they let go of the door');
    assert.ok(b.ids.some((_, k) => !g.s.army.view.pose[b.first + k]), 'and turn on him');
  }
  assert.ok(games >= 3, games + ' games');
  assert.ok(fog >= 1, 'smoke at the other one');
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
    a.save();
    const first = go(a, 900);
    a.restore();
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
