// What the army notes about a player: section 2 of docs/DIRECTOR.md. Played, fight by fight, not set.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Button, type UnitId, type Vec3 } from '../../src/shared/types.ts';
import { cleanHabits, habitsTold } from '../../src/shared/habits.ts';
import { Game, HABITS, explode, habitOf, inside, keep, member, recall, run, taste, town, wound, type Game as Played } from './choice-world.ts';

type Id = (typeof HABITS)[number];
const share = (g: Played, id: Id, who = 0) => taste(g, who).share[HABITS.indexOf(id)];
/** An empty town without a director: only the men this test brings. */
const empty = (o: Parameters<typeof town>[0] = {}) => town({ ...o, act: { pressure: { limit: 0 }, ...o.act } });
const bring = (g: Played, unit: UnitId, at: Vec3, count = 1) => {
  const first = g.s.army.view.count;
  g.runtime.act({ spawn: { unit, at, count, fixed: true } });
  // Seen, he would start behind the next corner (entrance.ts). Here he fights where the test puts him.
  if (count === 1) for (const k of [0, 1, 2] as const) g.s.army.view[(['x', 'y', 'z'] as const)[k]][first] = at[k];
  return Array.from({ length: count }, (_, k) => first + k);
};
const shoot = (g: Played, ...men: number[]) =>
  inside(g, () => {
    g.s.kit[0].fireTick = g.s.time;
    for (const i of men) wound(g, i, 999, [0, 0, 0], 'bullet');
  });
const throwAt = (g: Played, i: number) => {
  const v = g.s.army.view;
  inside(g, () => explode(g, [v.x[i], v.y[i] + 0.5, v.z[i]], 6, 'grenade' as never, 400));
};
interface Plan {
  /** Where the men stand. The one who may live to tell stands apart from them. */
  at?: Vec3;
  units?: UnitId[];
  seconds?: number;
  witness?: boolean;
  /** Every tick of the fight. */
  each?: (men: number[], tick: number) => void;
}
/** One fight from its first second until ten seconds after its last, and then everybody is gone. */
function fight(g: Played, { at = [-15, 0, 0], units = ['levy', 'levy', 'levy', 'levy'], seconds = 4, witness = true, each }: Plan) {
  const { hp, view: v } = g.s.army,
    men = units.flatMap((u, k) => bring(g, u, [at[0] + (k % 2), at[1], at[2] + k * 0.6])),
    [eye] = witness ? bring(g, 'levy', [15, 0, 0]) : [-1];
  run(g, 2);
  run(g, seconds * 30, () => {
    if (witness) [v.x[eye], v.z[eye]] = [15, 0];
    each?.(men, g.s.time);
  });
  // The others have fallen. Eight seconds after his last shot the fight is over, and ten later somebody has told it, or not.
  for (const i of men) hp[i] = 0;
  run(g, 780, () => {
    if (witness) [v.x[eye], v.z[eye]] = [15, 0];
  });
  if (witness) hp[eye] = 0;
  run(g, 200);
}
const once = (f: (men: number[]) => void, after = 20) => {
  let n = 0;
  return (men: number[]) => void (++n === after && f(men));
};
const rifle = (g: Played) => ({ each: once((men) => shoot(g, ...men)) });

test('explosives: three in one blast show it, two do not, and the third grenade of a fight does', () => {
  const g = empty();
  fight(g, { each: once((men) => throwAt(g, men[1])) });
  assert.equal(share(g, 'blast'), 0.25, 'one fight is a quarter');
  const h = empty();
  fight(h, { units: ['levy', 'levy'], each: once((men) => throwAt(h, men[0])) });
  assert.equal(share(h, 'blast'), 0);
  const t = empty();
  let n = 0;
  fight(t, { units: ['levy'], each: () => ++n % 25 === 0 && n < 100 && inside(t, () => explode(t, [-15, 0.5, 8], 2, 'grenade' as never, 1)) });
  assert.equal(share(t, 'blast'), 0.25, 'three explosives in a fight');
});
test('a habit grows by a quarter with each fight that shows it, and halves after two that do not', () => {
  const g = empty();
  for (let n = 1; n <= 5; n++) {
    fight(g, { each: once((men) => throwAt(g, men[1])) });
    assert.equal(share(g, 'blast'), Math.min(1, n / 4));
  }
  fight(g, rifle(g));
  assert.equal(share(g, 'blast'), 1, 'one without is chance');
  fight(g, rifle(g));
  assert.equal(share(g, 'blast'), 0.5);
  fight(g, rifle(g));
  fight(g, rifle(g));
  assert.equal(share(g, 'blast'), 0.25);
  // Peace teaches nothing and takes nothing away.
  run(g, 30 * 300);
  assert.equal(share(g, 'blast'), 0.25);
});
test('no witness, no lesson: whoever leaves nobody alive for ten seconds stays a riddle', () => {
  const g = empty();
  for (let n = 0; n < 4; n++) fight(g, { witness: false, each: once((men) => throwAt(g, men[1])) });
  assert.equal(share(g, 'blast'), 0);
  // The one who saw it falls after nine seconds, or he does not.
  for (const seconds of [9, 11]) {
    const h = empty(),
      men = [0, 1, 2, 3].flatMap((k) => bring(h, 'levy', [-15 + (k % 2), 0, k * 0.6])),
      [eye] = bring(h, 'levy', [15, 0, 0]),
      v = h.s.army.view;
    run(h, 20);
    throwAt(h, men[1]);
    run(h, 2);
    for (const i of men) h.s.army.hp[i] = 0;
    run(h, seconds * 30 - 2, () => void ([v.x[eye], v.z[eye]] = [15, 0]));
    h.s.army.hp[eye] = 0;
    run(h, 90);
    assert.equal(share(h, 'blast'), seconds > 10 ? 0.25 : 0, seconds + ' s');
  }
});
test('from far away: the middle one of his kills lies beyond 35 m', () => {
  const far = empty({ start: [-15, 0, 44] });
  fight(far, { at: [-15, 0, -4], ...rifle(far) });
  assert.equal(share(far, 'far'), 0.25);
  const near = empty({ start: [-15, 0, 44] });
  fight(near, { at: [-15, 0, 28], ...rifle(near) });
  assert.equal(share(near, 'far'), 0);
});
test('officers: he is among the first three to fall', () => {
  const units: UnitId[] = ['sergeant', 'levy', 'levy', 'levy', 'levy', 'spearman'],
    shown = (order: number[]) => {
      const g = empty();
      let n = 0;
      fight(g, { units, seconds: 6, each: (men) => ++n % 15 === 0 && n / 15 <= order.length && shoot(g, men[order[n / 15 - 1]]) });
      return share(g, 'officer');
    };
  assert.equal(shown([0]), 0.25);
  assert.equal(shown([1, 2, 0]), 0.25);
  assert.equal(shown([5, 4, 3, 2, 0]), 0, 'the fifth is only the next one');
});
test('standing still: twelve seconds of a fight within four metres, and not in peace', () => {
  const stay = (seconds: number, moves: boolean, shoots = true) => {
    const g = empty(),
      p = g.s.players[0],
      { hp, view: v } = g.s.army;
    fight(g, {
      seconds,
      each: (men, t) => {
        if (shoots && t % 30 === 0) g.s.kit[0].fireTick = t;
        for (const i of men) if (hp[i] > 0) [v.x[i], v.z[i]] = [-15 + (i % 3), -8];
        if (moves) p.position = [-15, p.position[1], 15 + 9 * Math.sin(t / 70)];
      },
    });
    return share(g, 'still');
  };
  assert.equal(stay(16, false), 0.25);
  // His last shot and the eight seconds after it belong to the fight.
  assert.equal(stay(3, false), 0, 'eleven seconds are not twelve');
  assert.equal(stay(16, true), 0);
  const g = empty();
  run(g, 30 * 60);
  assert.equal(share(g, 'still'), 0, 'nobody there, no habit');
});
test('from above and from inside a house', () => {
  const from = (at: Vec3, men: Vec3) => {
    const g = empty(),
      p = g.s.players[0],
      { hp, view: v } = g.s.army;
    fight(g, {
      seconds: 14,
      at: men,
      each: (list, t) => {
        // Two steps to and fro: he does not stand still.
        p.position = [at[0] + (t % 240 < 120 ? 0 : 4.5), at[1], at[2]];
        p.velocity = [0, 0, 0];
        if (t % 30 === 0) g.s.kit[0].fireTick = t;
        for (const i of list) if (hp[i] > 0) [v.x[i], v.y[i], v.z[i]] = [men[0] + (i % 3), 0, men[2]];
      },
    });
    return HABITS.filter((id) => share(g, id) > 0);
  };
  assert.deepEqual(from([-33, 3.2, -30], [-15, 0, -15]), ['roof']);
  assert.deepEqual(from([-33, 0.1, 30], [-15, 0, 15]), ['indoors']);
});
test('the truck: five run over in one fight, not four', () => {
  for (const n of [4, 5]) {
    const g = empty();
    g.runtime.act({ vehicle: 'pickup', at: [-15, 0, 13] });
    run(g, 60, () => void (g.s.kit[0].frame.buttons = g.s.players[0].vehicle === null ? Button.use : 0));
    assert.notEqual(g.s.players[0].vehicle, null);
    fight(g, { units: Array.from({ length: 6 }, () => 'levy' as UnitId), each: once((men) => inside(g, () => men.slice(0, n).forEach((i) => wound(g, i, 999, [0, 0, 0], 'vehicle')))) });
    assert.equal(share(g, 'wheels'), n > 4 ? 0.25 : 0, n + ' men');
  }
});
test('running past: twice past men who are awake, without a shot', () => {
  const past = (shots: boolean) => {
    const g = empty({ start: [-15, 0, 44] }),
      p = g.s.players[0],
      { hp, view: v } = g.s.army,
      after: number[] = [];
    for (let n = 0; n < 2; n++) {
      p.position = [-15, p.position[1], 44];
      fight(g, {
        units: ['levy', 'levy', 'levy'],
        seconds: 13,
        each: (men, t) => {
          Object.assign(g.s.kit[0].frame, { yaw: 0, moveY: p.position[2] > -44 ? 1 : 0, buttons: Button.sprint });
          for (const i of men) if (hp[i] > 0) [v.x[i], v.z[i]] = [-19, 12 + (i % 3)];
          if (shots && t % 20 === 0) g.s.kit[0].fireTick = t;
        },
      });
      g.s.kit[0].frame.moveY = 0;
      after.push(share(g, 'run'));
    }
    return after;
  };
  assert.deepEqual(past(false), [0, 0.25], 'once is chance');
  assert.deepEqual(past(true), [0, 0]);
});
test('everybody has his own, and the crew is answered for the strongest one', () => {
  const g = empty({ players: 3, habits: [[70, 0, 0, 0, 0, 0, 0, 0], [0, 80, 0, 0, 0, 0, 0, 0], undefined] });
  assert.deepEqual([habitOf(g, 'roof').player, habitOf(g, 'blast').player, habitOf(g, 'far').player], [0, 1, -1]);
  g.leave(1);
  assert.equal(habitOf(g, 'blast').share, 0, 'whoever has left is not answered any more');
  g.join(member(3, [0, 0, 0, 60, 0, 0, 0, 0]));
  assert.deepEqual(habitOf(g, 'still'), { share: 0.6, player: 3 }, 'whoever comes late brings his');
});
test('home and back: eight numbers, the two strongest at half strength, and nonsense is no memory', () => {
  const g = empty({ habits: [[50, 80, 0, 100, 0, 0, 0, 0]] }),
    kept = keep(g, 0);
  assert.deepEqual(kept, [0, 40, 0, 50, 0, 0, 0, 0]);
  assert.ok(JSON.stringify(kept).length < 32);
  for (const bad of [undefined, null, [], [1, 2], 'roof', [NaN, 1e9, -5, 0, 0, 0, 0, 0], [{}, 0, 0, 0, 0, 0, 0, 0]]) {
    const h = empty({ seed: 2 });
    h.leave(0);
    delete (h.s as never as { habits?: unknown }).habits;
    h.join(member(4, bad as never));
    recall(h, 4, bad as never);
    for (const v of taste(h, 4).share) assert.ok(v >= 0 && v <= 1, JSON.stringify(bad));
    run(h, 30);
  }
});
test('at the end of a mission it is told once, for each player his own', () => {
  const g = town({ players: 2, habits: [[0, 80, 0, 0, 0, 0, 0, 0]], act: { pressure: { limit: 0 }, done: (ctx) => ctx.elapsed > 2 } }),
    told: string[] = [];
  run(g, 200, (events) => {
    for (const e of events) if (e.type === 'mission' && e.phase.startsWith('habits/')) told.push(e.phase);
  });
  assert.deepEqual(told, ['habits/0/0.40.0.0.0.0.0.0', 'habits/1/0.0.0.0.0.0.0.0']);
});
test('where an author says so, nothing is noted', () => {
  const g = empty({ act: { pressure: { limit: 0, learn: false } as never } });
  fight(g, { each: once((men) => throwAt(g, men[1])) });
  assert.equal(share(g, 'blast'), 0);
});
test('a checkpoint in the middle of a fight remembers it, rumours and all', () => {
  const g = empty(),
    men = bring(g, 'levy', [-15, 0, 0], 4);
  bring(g, 'levy', [15, 0, 0]);
  run(g, 20);
  throwAt(g, men[1]);
  run(g, 60);
  const saved = structuredClone(g.s),
    h = empty();
  h.s = saved as never;
  for (const o of [g, h]) run(o, 300);
  assert.equal(share(g, 'blast'), 0.25);
  assert.deepEqual((h.s as never as { habits: unknown }).habits, (g.s as never as { habits: unknown }).habits);
  assert.ok(h instanceof Game);
});
test('what is told at the end is what a save or a friend may bring back, and nothing else', () => {
  assert.deepEqual(habitsTold('habits/2/0.40.0.0.12.0.0.0', 2), [0, 40, 0, 0, 12, 0, 0, 0]);
  assert.equal(habitsTold('habits/2/0.40.0.0.12.0.0.0', 1), undefined);
  for (const phase of ['complete', 'habits/2', 'habits/2/1.2', 'habits/2/0.40.0.0.12.0.0.400', 'habits/2/a.b.c.d.e.f.g.h']) assert.equal(habitsTold(phase, 2), undefined, phase);
  for (const v of [null, 'x', {}, [0, 0], [0, 0, 0, 0, 0, 0, 0, 101], [0, 0, 0, 0, 0, 0, 0, 0.5]]) assert.equal(cleanHabits(v), undefined);
});
test('a checkpoint takes back what was learned after it', () => {
  const g = town({ habits: [[0, 80, 0, 0, 0, 0, 0, 0]] });
  run(g, 10);
  const saved = g.save(), was = [...taste(g, 0).share];
  taste(g, 0).share[1] = 0.1;
  g.restore(saved);
  assert.deepEqual(taste(g, 0).share, was);
  assert.equal(g.runtime.habit('blast'), was[1]);
});
