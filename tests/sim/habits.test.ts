// What the army remembers about a player, and for how long. Played, not set.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Button, type UnitId, type Vec3 } from '../../src/shared/types.ts';
import { HABITS, explode, habitOf, inside, keep, member, recall, run, taste, town, wound, type Game } from './choice-world.ts';

type Id = (typeof HABITS)[number];
const share = (g: Game, id: Id, who = 0) => taste(g, who).share[HABITS.indexOf(id)];
/** An empty town without a director: only the men this test brings. */
const empty = (o: Parameters<typeof town>[0] = {}) => town({ ...o, act: { pressure: { limit: 0 }, ...o.act } });
const bring = (g: Game, unit: UnitId, at: Vec3, count = 1) => {
  const first = g.s.army.view.count;
  g.runtime.act({ spawn: { unit, at, count, fixed: true } });
  return first;
};
/** Everybody falls but one, who has seen it from the next street. Without him the army would never know. */
const clear = (g: Game, witness = true) => {
  const { hp, view: v } = g.s.army;
  let one = witnesses.get(g);
  for (let i = 0; i < v.count; i++) if (i !== one) hp[i] = 0;
  if (!witness) return;
  if (one === undefined || hp[one] <= 0) witnesses.set(g, (one = bring(g, 'levy', [15, 0, 0])));
  [v.x[one], v.z[one]] = [15, 0];
};
const witnesses = new WeakMap<Game, number>();
const shoot = (g: Game, i: number) => {
  g.s.kit[0].fireTick = g.s.time;
  wound(g, i, 999, [0, 0, 0], 'bullet');
};
/** Every two seconds four men come, and something happens to them. */
function fight(g: Game, rounds: number, where: Vec3, way: (first: number, n: number) => void, units: UnitId[] = ['levy'], witness = true) {
  clear(g, witness);
  for (let n = 0; n < rounds; n++) {
    let first = -1;
    for (const u of units) {
      const i = bring(g, u, where, units.length > 1 ? 1 : 4);
      if (first < 0) first = i;
    }
    run(g, 2);
    // One man per tick.
    way(first, n);
    run(g, 58);
    clear(g, witness);
  }
  // Within ten seconds word gets round.
  run(g, 300);
  clear(g, witness);
}
const blast = (g: Game) => (first: number) => inside(g, () => {
  const v = g.s.army.view;
  explode(g, [v.x[first], v.y[first] + 0.5, v.z[first]], 6, 'grenade' as never, 400);
});

test('explosives: a dozen men are a habit, one lucky grenade is not', () => {
  const g = empty();
  fight(g, 1, [-15, 0, 0], blast(g));
  assert.ok(share(g, 'blast') < 0.42, 'after one ' + share(g, 'blast'));
  fight(g, 3, [-15, 0, 0], blast(g));
  assert.ok(share(g, 'blast') > 0.55, 'after four ' + share(g, 'blast'));
  // The rifle again, and it is gone after about a dozen men.
  fight(g, 4, [-15, 0, 0], (first) => inside(g, () => [0, 1, 2, 3].forEach((k) => shoot(g, first + k))));
  assert.ok(share(g, 'blast') < 0.3, 'after the rifle ' + share(g, 'blast'));
});
test('from far away: shots at 45 m count, shots at 12 m count against it', () => {
  const g = empty({ start: [-15, 0, 40] });
  fight(g, 4, [-15, 0, -8], (first) => inside(g, () => [0, 1, 2, 3].forEach((k) => shoot(g, first + k))));
  assert.ok(share(g, 'far') > 0.6, String(share(g, 'far')));
  fight(g, 4, [-15, 0, 28], (first) => inside(g, () => [0, 1, 2, 3].forEach((k) => shoot(g, first + k))));
  assert.ok(share(g, 'far') < 0.3, String(share(g, 'far')));
});
test('officers: whoever shoots him first while his men stand, not whoever ends with him', () => {
  const g = empty(),
    group: UnitId[] = ['sergeant', 'levy', 'levy', 'levy', 'spearman'];
  fight(g, 3, [-15, 0, 0], (first) => inside(g, () => shoot(g, first)), group);
  assert.ok(share(g, 'officer') > 0.6, String(share(g, 'officer')));
  const h = empty();
  fight(h, 3, [-15, 0, 0], (first) => inside(h, () => [4, 3, 2, 1, 0].forEach((k) => shoot(h, first + k))), group);
  assert.ok(share(h, 'officer') < 0.1, String(share(h, 'officer')));
});
test('standing still counts only in a fight, and walking about ends it', () => {
  const g = empty(),
    p = g.s.players[0],
    stay = (seconds: number, moves: boolean, fights: boolean) =>
      run(g, seconds * 30, () => {
        if (fights && g.s.time % 60 === 7) {
          const i = bring(g, 'levy', [-15, 0, -8], 3);
          shoot(g, i);
        }
        if (moves && g.s.time % 30 === 0) p.position = [-15, p.position[1], 15 + 8 * Math.sin(g.s.time / 90)];
        if (fights && g.s.time % 150 === 0) clear(g);
      });
  stay(60, false, false);
  assert.equal(share(g, 'still'), 0, 'nobody there, no habit');
  stay(75, false, true);
  assert.ok(share(g, 'still') > 0.55, String(share(g, 'still')));
  const was = share(g, 'still');
  stay(60, true, true);
  assert.ok(share(g, 'still') < was * 0.5, String(share(g, 'still')));
});
test('a roof, the truck and running past', () => {
  const g = empty(),
    p = g.s.players[0],
    pack = () => {
      if (g.s.time % 90) return;
      clear(g);
      bring(g, 'levy', [p.position[0] + 8, 0, -15], 4);
    };
  run(g, 30 * 75, () => {
    p.position = [-30, 3.2, -30];
    p.velocity = [0, 0, 0];
    g.s.kit[0].fireTick = g.s.time;
    pack();
  });
  assert.ok(share(g, 'roof') > 0.55 && share(g, 'wheels') < 0.05, JSON.stringify(taste(g, 0)));
  const h = empty({ start: [-15, 0, 44] }),
    q = h.s.players[0];
  let yaw = 0;
  run(h, 30 * 45, () => {
    // Up and down the street at a run, and never a shot.
    if (q.position[2] < -42) yaw = Math.PI;
    if (q.position[2] > 42) yaw = 0;
    Object.assign(h.s.kit[0].frame, { yaw, moveY: 1, buttons: Button.sprint });
    if (h.s.time % 60 === 0) {
      clear(h);
      bring(h, 'levy', [-15, 0, Math.max(-46, Math.min(46, q.position[2] + 17 * Math.cos(yaw)))], 4);
    }
  });
  assert.ok(share(h, 'run') > 0.55, JSON.stringify(taste(h, 0)));
  const t = empty();
  t.runtime.act({ vehicle: 'pickup', at: [-15, 0, 13] });
  run(t, 30 * 75, () => {
    t.s.kit[0].frame.buttons = t.s.players[0].vehicle === null ? Button.use : 0;
    t.s.vehicles[0].health = 900;
    if (t.s.time % 90 === 0) {
      clear(t);
      bring(t, 'levy', [-15, 0, -20], 3);
    }
  });
  assert.ok(share(t, 'wheels') > 0.55, JSON.stringify(taste(t, 0)));
});
test('it fades: seven quiet minutes and half of it is forgotten', () => {
  const g = empty({ habits: [[100, 100, 0, 0, 0, 0, 0, 0]] });
  run(g, 30 * 420);
  assert.ok(Math.abs(share(g, 'roof') - 0.5) < 0.02, String(share(g, 'roof')));
});
test('everybody has his own, and the crew is answered for the strongest one', () => {
  const g = empty({ players: 3, habits: [[70, 0, 0, 0, 0, 0, 0, 0], [0, 80, 0, 0, 0, 0, 0, 0], undefined] });
  assert.deepEqual([habitOf(g, 'roof').player, habitOf(g, 'blast').player, habitOf(g, 'far').player], [0, 1, -1]);
  g.leave(1);
  assert.equal(habitOf(g, 'blast').share, 0, 'whoever has left is not answered any more');
});
test('home and back: eight numbers, the two strongest at half strength, and nonsense is no memory', () => {
  const g = empty({ habits: [[0, 80, 0, 0, 0, 0, 0, 0]] }),
    kept = keep(g, 0);
  assert.deepEqual(kept, [0, 40, 0, 0, 0, 0, 0, 0]);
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
  assert.equal(told.length, 2, told.join());
  assert.match(told[0], /^habits\/0\/0\.(40|39)\.0\.0\.0\.0\.0\.0$/);
  assert.equal(told[1], 'habits/1/0.0.0.0.0.0.0.0');
});
test('no witness, no lesson: whoever leaves nobody alive stays a riddle', () => {
  const g = empty();
  fight(g, 8, [-15, 0, 0], blast(g), ['levy'], false);
  assert.ok(share(g, 'blast') < 0.05, 'nobody told ' + share(g, 'blast'));
  const h = empty();
  fight(h, 8, [-15, 0, 0], blast(h));
  assert.ok(share(h, 'blast') > 0.6, 'one man told ' + share(h, 'blast'));
});
test('fighting from inside a house', () => {
  const g = empty({ start: [-30, 0.1, 30] });
  run(g, 30 * 75, () => {
    g.s.kit[0].fireTick = g.s.time;
    if (g.s.time % 90 === 0) {
      clear(g);
      bring(g, 'levy', [-15, 0, 15], 3);
    }
  });
  assert.ok(share(g, 'indoors') > 0.55, JSON.stringify(taste(g, 0)));
});
test('where an author says so, nothing is noted', () => {
  const g = empty({ act: { pressure: { limit: 0, learn: false } as never } });
  fight(g, 5, [-15, 0, 0], blast(g));
  assert.equal(share(g, 'blast'), 0);
});
