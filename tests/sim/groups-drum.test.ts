import test from 'node:test';
import assert from 'node:assert/strict';
import { field, alive, band, beaten, gunner, has, look, middle, phases, run, wound, type Game } from './groups-field.ts';
import '../../src/sim/groups/index.ts';
import { spawn } from '../../src/sim/army.ts';
import { later } from './clock.ts';

const ID = 'drum';
const watch = (_t: number, g: Game, k: number) => {
  const m = middle(g);
  g.s.players[k].health = 100;
  if (m) look(g, k, m.x, m.z);
};
const reachPhase = (g: Game, phase: string, age = 5) => run(g, 20, watch, () => band(g)?.phase === phase && g.s.time - band(g)!.since > age);
/** Is a shield between him and this man? */
const hidden = (g: Game, i: number) => {
  const v = g.s.army.view, p = g.s.players[0].position, dx = v.x[i] - p[0], dz = v.z[i] - p[2], d = Math.hypot(dx, dz);
  return [...has(g, 'pavise'), ...has(g, 'manAtArms')].some((j) => ((v.x[j] - p[0]) * dx + (v.z[j] - p[2]) * dz) / d < d - 0.3 && Math.abs((v.x[j] - p[0]) * dz - (v.z[j] - p[2]) * dx) / d < 0.45);
};
test('drum and officer: behind shields until the roll, and then in the open', () => {
  const { g } = field({ kind: ID, far: 28 });
  reachPhase(g, 'walk', 60);
  assert.ok(hidden(g, has(g, 'drummer')[0]) && hidden(g, has(g, 'sergeant')[0]), 'both hidden');
  reachPhase(g, 'roll', 36);
  assert.ok(!hidden(g, has(g, 'drummer')[0]) && !hidden(g, has(g, 'sergeant')[0]), 'both to be seen');
});
test('drum and officer: nobody runs before the roll has lasted a second, then one to three do, and the rest stay', () => {
  for (const level of ['easy', 'regular', 'hard'] as const) {
    const { g } = field({ kind: ID, far: 24, level });
    let roll = -1, first = -1, most = 0;
    run(g, 16, (t, g, k) => {
      watch(t, g, k);
      const out = g.s.army.cast.reduce((n: number, c: number) => n + (c ? 1 : 0), 0);
      if (band(g)?.phase === 'roll' && roll < 0) roll = g.s.time;
      if (out && first < 0) first = g.s.time;
      most = Math.max(most, out);
    });
    assert.ok(roll > 0 && first - roll >= 29, `${level}: ${first - roll}`);
    assert.ok(most >= 1 && most <= 3, `${level}: ${most} ran`);
  }
});
test('drum and officer: while it beats men around it do not lose their nerve. When it is silent they can', () => {
  const frightened = (drum: boolean) => {
    const { g } = field({ kind: ID, far: 26 });
    run(g, later(4), watch);
    // Six ordinary men in front of it, in no band.
    const first = g.s.army.view.count;
    spawn(g, { unit: 'levy', count: 6, at: [6, 0, -18], fixed: true });
    run(g, 1, watch);
    if (!drum) wound(g, has(g, 'drummer')[0], 999, [0, 0, -1], 'bullet');
    let n = 0;
    for (let shot = 0; shot < 3; shot++) {
      wound(g, first + shot, 999, [0, 0, -1], 'bullet');
      run(g, 0.7, watch);
      n = Math.max(n, alive(g).filter((i) => i >= first && (g.s.army.panic[i] || g.s.army.hold[i])).length);
    }
    return n;
  };
  const with_ = frightened(true), without = frightened(false);
  assert.ok(with_ < without, `${with_} with the drum, ${without} without`);
});
test('drum and officer: the drummer dead, and most of them run', () => {
  const { g } = field({ kind: ID, far: 24 });
  reachPhase(g, 'walk', 20);
  wound(g, has(g, 'drummer')[0], 999, [0, 0, -1], 'bullet');
  const all = run(g, 1.5, watch);
  assert.equal(phases(all, `band/${ID}/broken`).length, 1);
  assert.ok(beaten(g) >= alive(g).length * 0.5, `${beaten(g)} of ${alive(g).length}`);
});
test('drum and officer: the officer hurt, he runs and takes them with him. Dead, there are no more rolls', () => {
  const hurt = field({ kind: ID, far: 24 }).g;
  reachPhase(hurt, 'roll', 20);
  const o = has(hurt, 'sergeant')[0];
  wound(hurt, o, hurt.s.army.max[o] * 0.6, [0, 0, -1], 'bullet');
  assert.ok(hurt.s.army.hp[o] > 0);
  assert.equal(phases(run(hurt, 1.5, watch), `band/${ID}/broken`).length, 1);
  assert.ok(beaten(hurt) >= alive(hurt).length * 0.5);
  const dead = field({ kind: ID, far: 24 }).g;
  reachPhase(dead, 'walk', 20);
  wound(dead, has(dead, 'sergeant')[0], 999, [0, 0, -1], 'bullet');
  assert.equal(phases(run(dead, 12, watch), `band/${ID}/roll`).length, 0);
});
test('drum and officer: with a pistol, whoever goes for the drummer is done sooner than whoever sprays', () => {
  const time = (clever: boolean) => {
    let sum = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const { g } = field({ kind: ID, far: 24, seed, weapons: ['pistol'] }),
        hands = gunner(seed, (g, i, d) => (clever && has(g, 'drummer').includes(i) && !hidden(g, i) ? d - 40 : d));
      run(g, 60, hands, () => g.s.players[0].health <= 0 || !band(g) && g.s.time > 60);
      sum += g.s.players[0].health > 0 ? g.s.time / 30 : 60;
    }
    return sum / 6;
  };
  const a = time(true), b = time(false);
  assert.ok(a < b, `${a.toFixed(1)} s for the drummer, ${b.toFixed(1)} s for anybody`);
});
