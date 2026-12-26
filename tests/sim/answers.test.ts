// What the army does about a habit, from the player's side: when it comes, how it is told, and when it goes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ANIMS } from '../../src/shared/constants.ts';
import { ANSWERS, HABITS, answered as changed, army, defend, placed, run, taste, threshold, town } from './choice-world.ts';
import { had, play, has, answered, men, answers, look } from './answers-play.ts';

test('every answer is told once: a soldier shouts and lifts his arm, and a second later a friend says what it is good for', () => {
  for (const { id, line } of ANSWERS) {
    let g!: ReturnType<typeof town>, log: ReturnType<typeof play> = [], shout = 0;
    // Where he shoots everybody before they have shown it, nobody has seen anything. Then the next town.
    for (let seed = 4; seed < 8 && !has(log, `answer/${id}/seen`); seed++) {
      const now = (g = town({ habits: [had(id)], start: id === 'indoors' ? [-30, 0.1, 30] : [15, 0, 15], seed }));
      shout = 0;
      log = play(now, 420, (l) => l.some((x) => x.phase === 'says ' + line), () => {
        look(now, id);
        // Ease held still: with it another town answers, and there three of the four are dead before one of them can shout.
        now.s.ease = {};
        // What is drawn, not what is noted. Two groups may carry it, and either may have the man who shouts.
        if (!shout && army(now).said.includes(id) && army(now).bearers.some((b) => b.id === id && b.slots.some((i) => ANIMS[now.s.army.view.anim[i]] === 'cheer'))) shout = now.s.time;
      });
    }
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
    let carried = 0;
    play(g, 400, () => false, (events) => {
      // Heard as it is put on the ground. The army has just written down whether it carries the answer.
      if (events.some((e) => e.type === 'mission' && /^encounter\/(?!none)/.test(e.phase))) {
        came.push(army(g).row > 0);
        carried += +(army(g).row > 0);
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
  const goals = ['kill', 'hold', 'cut'] as const,
    contingent = 'pilgrims' as const,
    list = [
      { band: 'a', units: ['levy', 'manAtArms', 'spearman'] as const, contingent, goals },
      { band: 'b', units: ['falconer', 'dog', 'cavalry'] as const, contingent, goals },
      { band: 'c', units: ['pavise', 'crossbowman'] as const, contingent, goals, plan: 'wall' },
    ];
  for (const { id, goal } of ANSWERS) {
    const g = town({ habits: [had(id)], start: id === 'indoors' ? [-30, 0.1, 30] : undefined });
    run(g, 60);
    assert.deepEqual(changed(g, list), list, 'the first fight is ordinary');
    g.s.director.waves = 1;
    assert.deepEqual(changed(g, list).map((o) => o.band), ['a'], 'until it has been seen, only whoever can carry it');
    army(g).said.push(id);
    const out = changed(g, list);
    assert.deepEqual(out.slice(1), list.slice(1), 'then horses, dogs and plans come as ever');
    if (goal) assert.deepEqual(out[0].goals, [goal]);
    // Those who carry it bring their own men too.
    if (id !== 'wheels') assert.ok(out[0].units.includes('manAtArms') && out[0].units.includes('levy'), id);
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
