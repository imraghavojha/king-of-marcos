import test from 'node:test';
import assert from 'node:assert/strict';
import { field, band, has, look, middle, phases, run, wall, wound, type Game } from './groups-field.ts';
import '../../src/sim/groups/index.ts';

const ID = 'falcon';
const watch = (_t: number, g: Game, k: number) => {
  const m = middle(g);
  g.s.players[k].health = 100;
  if (m) look(g, k, m.x, m.z);
};
const dogs = (g: Game) => has(g, 'dog').map((i) => g.crowd.distance[i]);

test('falcon: first the bird hangs over him, then a whistle, and only then dogs and arrows', () => {
  for (const level of ['easy', 'regular', 'hard'] as const) {
    const { g } = field({ kind: ID, level });
    let marked = -1, close = -1;
    const all = run(g, 20, (t, g, k) => {
        watch(t, g, k);
        if (marked < 0 && g.s.players[0].markedTicks) marked = t;
        if (close < 0 && t > 1 && Math.min(...dogs(g)) < 4) close = t;
      }),
      whistle = phases(all, 'hunt/whistle/group')[0].t,
      arrow = all.find((e) => e.type === 'rangedWarning' && e.unit === 'longbowman')!.t,
      hurt = all.find((e) => e.type === 'playerHurt')!.t;
    assert.ok(marked >= 0 && whistle - marked >= 35, `${level}: the whistle ${whistle - marked} ticks after the bird`);
    assert.ok(arrow > whistle && close - whistle > 45, `${level}: a dog ${close - whistle} ticks after the whistle`);
    assert.ok(hurt - whistle > 60, `${level}: hurt ${hurt - whistle} ticks after the whistle`);
  }
});
test('falcon: under a roof, in smoke or in water nothing comes, and after eleven seconds they give up', () => {
  for (const how of ['roof', 'smoke', 'water'] as const) {
    const { g } = field({ kind: ID, walls: how === 'roof' ? [wall([0, 3, 0], [3, 0.12, 3])] : [] });
    if (how === 'water') g.world.waterHeight = (x, z) => (Math.hypot(x, z) < 6 ? 0.8 : -Infinity);
    const all = run(g, 22, (t, g, k) => {
      watch(t, g, k);
      if (how === 'smoke' && t % 60 === 0) g.s.smoke.push({ soldier: 61000 + t, position: [0, 1, 0], radius: 3.5, ticks: 70 });
    });
    // Afterwards they are soldiers like others, and a dog may come back for him.
    const over = phases(all, `band/${ID}/broken`)[0]?.t ?? Infinity;
    assert.equal(all.filter((e) => e.type === 'playerHurt' && e.t < over).length, 0, how);
    assert.equal(phases(all, `band/${ID}/drive`).length, 0, how);
    assert.equal(phases(all, `band/${ID}/broken`).length, 1, how);
  }
});
test('falcon: smoke in the middle of the hunt calls the dogs off', () => {
  const { g } = field({ kind: ID });
  run(g, 20, watch, () => band(g)?.phase === 'drive' && g.s.time - band(g)!.since > 70);
  const all = run(g, 5, (t, g, k) => {
    watch(t, g, k);
    if (t % 60 === 0) g.s.smoke.push({ soldier: 61000 + t, position: [0, 1, 0], radius: 3.5, ticks: 70 });
  });
  assert.equal(phases(all, `band/${ID}/rest`).length, 1);
  assert.ok(Math.min(...dogs(g)) > 8, `${dogs(g).map((d) => d.toFixed(1))}`);
});
test('falcon: the bird shot down, or its master, and it is over', () => {
  for (const how of ['bird', 'master'] as const) {
    const { g } = field({ kind: ID });
    let shots = 0;
    run(g, 20, (t, g, k) => {
      watch(t, g, k);
      const bird = g.s.birds[0], f = g.s.kit[k].frame;
      if (how === 'bird' && bird) {
        // He looks up and shoots, like anybody would.
        const o = look(g, k, bird.position[0], bird.position[2], bird.position[1]);
        f.buttons = o < 0.06 && t % 12 < 4 ? 1 : 0;
        shots += f.buttons;
      }
      if (how === 'master' && t === 200) for (const i of has(g, 'falconer')) wound(g, i, 999, [0, 0, -1], 'bullet');
    }, () => !band(g) && g.s.time > 60);
    assert.equal(band(g), undefined, `${how} after ${shots}`);
    assert.equal(g.s.counters[`band/${ID}/broken`], 1, how);
  }
});
test('falcon: sent to cut, the dogs come from where his friend is', () => {
  const { g } = field({ kind: ID, players: 2, band: { goal: 'cut' } });
  const all = run(g, 25, (t, g, k) => {
    watch(t, g, k);
    g.s.players[k].position = [k ? 12 : -12, 0, 0];
  }, () => band(g)?.phase === 'drive');
  assert.equal(phases(all, `band/${ID}/drive`).length, 1);
  const s = band(g)!.state as { dx: number; dz: number };
  assert.ok(Math.abs(s.dx) < 4 && Math.abs(s.dz) < 4, `${s.dx.toFixed(1)}, ${s.dz.toFixed(1)}`);
});
