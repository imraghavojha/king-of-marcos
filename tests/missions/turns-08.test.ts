import assert from 'node:assert/strict';
import { test } from 'node:test';
import { levelFor } from '../../tools/lab/level.ts';
import { Session } from '../../src/lab/session.ts';
import { ANIMS, UNITS } from '../../src/shared/constants.ts';
import type { SimEvent, Vec3 } from '../../src/shared/types.ts';
import { stagePoint } from '../../content/missions/08-command-performance/machines.ts';
import { after, between } from '../../content/missions/08-command-performance/turns.ts';
import { easeOf } from '../../src/sim/ease.ts';
import { guardOf } from '../../src/sim/pressure.ts';

// The Herald's company fights in turns: turns.ts.
const level = await levelFor('08-command-performance');
function evening(crew: number, difficulty: 'regular' | 'hard' = 'regular', act = 'herald') {
  const s = new Session({ mission: '08-command-performance', seed: 3, act, difficulty, players: (['raghav', 'mohit', 'dhruv', 'aadin'] as const).slice(0, crew).map((character, id) => ({ id, character, name: '' })) } as never, level());
  const g = s.game, c = g.runtime, a = g.s.army, v = a.view;
  const step = () => s.step(g.s.players.map((p) => ({ seq: 0, moveX: 0, moveY: 0, yaw: p.yaw, pitch: 0, buttons: 0, weaponSlot: 0 }))).events as SimEvent[];
  const stand = (at: Vec3[]) => at.forEach((to, player) => s.do({ do: 'teleport', player, to }));
  const bowman = (at: Vec3) => { const had = new Set(v.id.slice(0, v.count)); c.act({ spawn: { unit: 'crossbowman', at, group: 'company', fixed: true, stays: true } }); step(); return [...Array(v.count).keys()].find((i) => !had.has(v.id[i]) && v.unit[i] === UNITS.indexOf('crossbowman'))!; };
  /** Everybody else goes, so that only those who are asked for shoot. */
  const only = (keep: number[]) => { for (let i = 0; i < v.count; i++) if (!a.boss[i] && !keep.includes(i) && a.hp[i] > 0) c.retire(v.id[i]); };
  s.do({ do: 'god', on: true });
  for (let i = 0; i < 300; i++) step();
  return { s, g, c, a, v, step, stand, bowman, only };
}

test('two hits on one player lie at least two seconds apart, however many bowmen there are, and they go on shooting', () => {
  for (const crew of [1, 4]) {
    const { s, g, a, step, stand, bowman, only } = evening(crew), men = [stagePoint(-5, 0), stagePoint(5, 0), stagePoint(-4, -2), stagePoint(4, -2)].map(bowman), hits: number[][] = g.s.players.map(() => []);
    s.do({ do: 'god', on: false });
    for (let t = 0; t < 30 * 40; t++) {
      only(men);
      stand([[-1.5, 2.5], [0, 2.5], [1.5, 2.5], [3, 2.5]].slice(0, crew).map(([u, w]) => stagePoint(u, w)));
      // As well as anybody can do: that is when they come fastest.
      for (const p of g.s.players) { p.health = 100; easeOf(g, p).grade = -1; }
      for (const i of men) if (a.hp[i] > 0) a.panic[i] = 0;
      for (const e of step()) if (e.type === 'playerHurt' && e.amount > 9) hits[e.player].push(t);
    }
    assert.ok(hits.flat().length >= 8, `${crew}: they have stopped shooting, ${hits.flat().length} hits`);
    for (const h of hits) for (let n = 1; n < h.length; n++) assert.ok(h[n] - h[n - 1] >= 60, `${crew}: two hits ${h[n] - h[n - 1]} ticks apart`);
  }
});

test('nobody shoots through a friend: he waits, looses when the friend is out of the way, and draws anew when he is not', () => {
  for (const goes of [true, false]) {
    const { g, c, a, v, step, stand, bowman, only } = evening(2), i = bowman(stagePoint(-5, 1)), home = stagePoint(-4, 1), far = stagePoint(4, 1), aside = stagePoint(1, 4);
    let held = 0, loosed = false, drew = false;
    for (let t = 0; t < 30 * 25 && !loosed && !drew; t++) {
      only([i]);
      // He stays on the boards, and the friend is halfway.
      [v.x[i], v.y[i], v.z[i]] = home;
      const front = stagePoint(0, 1), out = goes && held > 10;
      stand([far, out ? aside : front]);
      // He has eyes for the one behind.
      if (a.wind[i] && a.target[i] !== 0) a.target[i] = 0, [a.aimX[i], , a.aimZ[i]] = far, a.aimY[i] = far[1] + 1;
      const was = a.wind[i];
      loosed = step().some((e) => e.type === 'projectile');
      if (was && a.wind[i] === 2 && was <= 2) held++;
      if (held > 25 && was && !a.wind[i] && !loosed) drew = true;
      if (was === 2) assert.equal(between(c, i, g.s.players[0])?.id, out ? undefined : 1);
    }
    assert.ok(held > 9, 'he did not wait: ' + held);
    assert.equal(loosed, goes);
    assert.equal(drew, !goes);
  }
});

test('while the staff is over him nobody else begins, and on hard everything is as it was', () => {
  for (const difficulty of ['regular', 'hard'] as const) {
    const { g, c, a, v, step, stand, only } = evening(1, difficulty), p = g.s.players[0];
    let seen = 0;
    for (let t = 0; t < 30 * 90 && seen < 5; t++) {
      only([]);
      const him = a.boss.findIndex((n, i) => n > 0 && a.hp[i] > 0);
      stand([[v.x[him] + 1.6, v.y[him], v.z[him]]]);
      guardOf(g, p).shot = 0;
      step();
      if (c.counters['boss/herald/blow'] === undefined) continue;
      seen++;
      assert.equal(guardOf(g, p).shot >= g.s.time + after(c) - 2, difficulty === 'regular');
    }
    assert.ok(seen, 'he never raised the staff');
  }
});

test('on the causeway, alone, a bolt is followed by time to get on; with a friend and on hard it is as it was', () => {
  for (const [crew, difficulty] of [[1, 'regular'], [2, 'regular'], [1, 'hard']] as const) {
    const { g, c, a, v, step, stand } = evening(crew, difficulty, 'bridge'), post = a.groups.indexOf('post'), p = g.s.players[0];
    let bow = -1;
    for (let t = 0; t < 30 * 40 && bow < 0; t++) {
      stand([[154.2, -35.5, 304], [152.3, -35.3, 288.8]].slice(0, crew) as Vec3[]);
      // They look at whoever makes noise.
      g.s.kit[0].fireTick = g.s.time;
      step();
      bow = [...Array(v.count).keys()].findIndex((i) => a.group[i] === post && a.hp[i] > 0 && a.wind[i] > 0 && a.target[i] === p.id);
    }
    assert.ok(bow >= 0, 'nobody shoots');
    // Without the rule it is about twenty ticks.
    assert.equal(guardOf(g, p).shot >= g.s.time + a.wind[bow] + 70, crew === 1 && difficulty === 'regular', `${crew} ${difficulty}`);
    if (crew === 1) assert.ok(after(c) >= 75);
  }
});

test('nobody waits with his hands down: he threatens, holds himself ready and shifts his ground, and stays where there is a floor', () => {
  const { g, c, a, v, step, stand, bowman, only } = evening(1), men = [stagePoint(-5, 0), stagePoint(5, 0), stagePoint(-4, -2), stagePoint(4, -2)].map(bowman), idle = ANIMS.indexOf('idle'), seen = new Set<string>(), went = men.map(() => 0);
  for (let t = 0; t < 30 * 20; t++) {
    only(men);
    stand([stagePoint(0, 2.5)]);
    // Nobody gets his turn.
    guardOf(g, g.s.players[0]).shot = g.s.time + 60;
    for (const i of men) a.panic[i] = 0;
    const from = men.map((i) => [v.x[i], v.y[i], v.z[i]]);
    step();
    men.forEach((i, n) => {
      if (a.hp[i] <= 0 || v.pose[i]) return;
      assert.notEqual(v.anim[i], idle, `${n} stands there with his hands down after ${t} ticks`);
      seen.add(ANIMS[v.anim[i]]);
      went[n] += Math.hypot(v.x[i] - from[n][0], v.z[i] - from[n][2]);
      // Whoever climbs over the winch is between two floors for a moment. Since the scaffold is solid one of them shifts his ground towards it with this seed.
      assert.ok(Math.abs(v.y[i] - g.world.groundHeight(v.x[i], v.z[i], v.y[i] + 0.4)) < 0.3 || a.vy[i] || v.anim[i] === ANIMS.indexOf('climb'), 'he stands in the air');
    });
  }
  assert.ok(seen.has('brace') && seen.has('point') && seen.has('cheer') && seen.has('walk'), [...seen].join());
  // One of the four stands on a ledge without room for a step.
  assert.ok(went.filter((m) => m > 0.5).length > 2, 'they do not shift their ground: ' + went.map((m) => m.toFixed(1)));
  assert.ok(c.id === 'herald');
});
