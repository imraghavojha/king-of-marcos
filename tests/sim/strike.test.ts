import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { shock } from '../../src/sim/shock.ts';
import { anim as A } from '../../src/sim/state.ts';
import { arena, config } from './arenas.ts';

// Nine men at supper with their hands empty, in a ring round the place where the roof comes in.
const MEN = 9;
function supper(seed = 1, more: object = {}) {
  const spawn = (unit: string, count: number) => ({ spawn: { unit, at: [0, 0, 0], count, fixed: true, pose: 'sit', group: 'supper' } });
  const mission = { ...arena({ weapons: ['pistol'], start: [0, 0, -16], setup: [spawn('levy', MEN - 1), spawn('sergeant', 1), { weaponsLowered: true }] as any }), ...more };
  const g = new Game(config(seed), { capacity: 20, mission }), v = g.s.army.view;
  for (let i = 0; i < v.count; i++) {
    const at = (i / MEN) * Math.PI * 2, far = 2.2 + (i % 3) * 1.2;
    [v.x[i], v.z[i], v.yaw[i]] = [Math.sin(at) * far, Math.cos(at) * far, at];
    g.s.army.calm[i] = 1;
  }
  for (let t = 0; t < 5; t++) tick(g);
  return g;
}
const tick = (g: Game) => { g.s.players[0].health = 100; g.tick(); };
const parts = (g: Game) => ((g.s as unknown as { shock?: { slot: number; what: string }[] }).shock ?? []);
const strikes = (g: Game) => shock(g, { at: [0, 0, 0] });
const all = (g: Game) => [...Array(g.s.army.view.count).keys()];

test('it strikes: one is thrown over, two cover their heads, one pulls the sergeant down, one draws, and nobody sits on', () => {
  for (let seed = 1; seed <= 8; seed++) {
    const g = supper(seed), v = g.s.army.view, was = all(g).map((i) => [v.anim[i], v.pose[i]]), seen = all(g).map(() => new Set<number>());
    strikes(g);
    const what = (w: string) => parts(g).filter((m) => m.what === w).map((m) => m.slot);
    assert.deepEqual([what('thrown').length, what('covers').length, what('captain').length, what('pulls').length, what('draws').length], [1, 2, 1, 1, 1], `seed ${seed}`);
    assert.equal(what('captain')[0], MEN - 1, 'the sergeant is the captain');
    const drew = what('draws')[0], turns: number[] = [], began = new Set<number>();
    for (let t = 0; t < 45; t++) {
      tick(g);
      for (const i of all(g)) { if (v.anim[i] !== was[i][0] && !seen[i].size) began.add(t); if (v.anim[i] !== was[i][0]) seen[i].add(v.anim[i]); }
      if (t > 12) turns.push(v.yaw[drew]);
    }
    assert.ok(seen.every((s) => s.size), 'every one of them does something within a second and a half');
    assert.ok(began.size >= 4, `not all in the same tick: ${began.size}`);
    assert.ok(seen[what('thrown')[0]].has(A.knockdown) && what('covers').every((i) => seen[i].has(A.cower)) && seen[what('pulls')[0]].has(A.grab) && seen[what('captain')[0]].has(A.cower));
    assert.ok(Math.max(...turns) - Math.min(...turns) > 1.2, 'he looks for somebody and finds nobody');
  }
});
test('a captain can be named, a group can be left out, and three men are enough for something', () => {
  const g = supper(), a = g.s.army;
  a.group[4] = a.groups.push('him') - 1;
  a.group[5] = a.groups.push('life/pot') - 1;
  shock(g, { at: [0, 0, 0], captain: 'him', not: ['life/*'] });
  assert.equal(parts(g).find((m) => m.what === 'captain')?.slot, 4);
  assert.ok(!parts(g).some((m) => m.slot === 5));
  const few = supper();
  for (const i of all(few).slice(3)) few.s.army.hp[i] = 0;
  strikes(few);
  assert.deepEqual(parts(few).map((m) => m.what).sort(), ['covers', 'draws', 'thrown']);
});
test('after it everybody sits where he sat, unhurt, and nobody has got up to fight', () => {
  const g = supper(), v = g.s.army.view, was = all(g).map((i) => [v.x[i], v.z[i], v.yaw[i], v.pose[i], g.s.army.hp[i]]);
  strikes(g);
  let away = 0;
  for (let t = 0; t < 330; t++) { tick(g); for (const i of all(g)) away = Math.max(away, Math.hypot(v.x[i] - was[i][0], v.z[i] - was[i][1])); }
  assert.ok(away > 0.8 && away < 3, `the furthest was ${away.toFixed(1)} m from his place`);
  assert.equal(parts(g).length, 0);
  for (const i of all(g)) {
    assert.ok(Math.hypot(v.x[i] - was[i][0], v.z[i] - was[i][1]) < 0.15 && Math.abs(Math.sin((v.yaw[i] - was[i][2]) / 2)) < 0.05, `man ${i}`);
    assert.deepEqual([v.pose[i], g.s.army.hp[i]], [was[i][3], was[i][4]]);
  }
});
test('it strikes a second time: nobody gets a new part, nobody sits down in between', () => {
  const g = supper(), v = g.s.army.view;
  strikes(g);
  for (let t = 0; t < 85; t++) tick(g);
  strikes(g);
  assert.ok(!parts(g).some((m) => m.what === 'draws'));
  assert.equal(parts(g).filter((m) => m.what === 'thrown').length, 1);
  for (let t = 0; t < 40; t++) { tick(g); assert.ok(all(g).every((i) => v.pose[i] === 3), `somebody sits at ${t}`); }
});
test('men who are fighting forget it for three seconds: that is the time a player has', () => {
  const g = supper(1, { setup: [{ spawn: { unit: 'levy', at: [0, 0, 0], count: 6, fixed: true, group: 'fight' } }] }), v = g.s.army.view, a = g.s.army;
  for (const i of all(g)) a.calm[i] = 0;
  for (let t = 0; t < 40; t++) tick(g);
  const p = g.s.players[0], [x, , z] = p.position, near = all(g).filter((i) => a.hp[i] > 0 && !v.pose[i]);
  assert.ok(near.length >= 5, 'they are up');
  near.forEach((i, n) => { [v.x[i], v.z[i]] = [x + Math.sin(n) * 1.6, z + Math.cos(n) * 1.6]; });
  shock(g, { at: [x, 0, z + 2.5] });
  for (let t = 0; t < 80; t++) { g.tick(); assert.ok(near.every((i) => ![A.attackHigh, A.attackLow, A.thrust].includes(v.anim[i] as never)), `a blow at ${t}`); }
  assert.equal(p.health, 100);
  let blow = false;
  for (let t = 0; t < 240; t++) { g.tick(); blow ||= near.some((i) => [A.attackHigh, A.attackLow, A.thrust].includes(v.anim[i] as never)); }
  assert.ok(blow, 'and then they go on');
});
test('the same twice, and the same after saving in the middle of it', () => {
  const run = (saves: boolean) => {
    const g = supper(3), v = g.s.army.view;
    strikes(g);
    for (let t = 0; t < 200; t++) { if (t === 30) { const s = g.save(); if (saves) g.restore(s); } tick(g); }
    return all(g).map((i) => [g.s.army.view.x[i], g.s.army.view.z[i], g.s.army.view.yaw[i], g.s.army.view.anim[i], v.id[i]]);
  };
  const once = run(false);
  assert.deepEqual(run(false), once);
  assert.deepEqual(run(true), once);
});
