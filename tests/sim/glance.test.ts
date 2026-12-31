import test from 'node:test';
import assert from 'node:assert/strict';
import { gesture, gestureOf, gestures } from '../../src/sim/gesture.ts';
import { glance } from '../../src/sim/glance.ts';
import { Game } from '../../src/sim/index.ts';
import { anim as A } from '../../src/sim/state.ts';
import { arena, building, config, wall } from './arenas.ts';

// Men who stand guard round a place where something comes down, 3 to 28 m from it, each looking his own way.
const MEN = 24;
function camp(seed = 1, more: object = {}, pose = 'guard', count = MEN) {
  const mission = { ...arena({ weapons: ['pistol'], start: [0, 0, -45], setup: [{ spawn: { unit: 'levy', at: [0, 0, 0], count, fixed: true, pose, group: 'camp' } }] as any }), ...more };
  const g = new Game(config(seed), { capacity: count + 20, mission }), v = g.s.army.view;
  for (let i = 0; i < v.count; i++) {
    const at = i * 2.4, far = 3 + (i / MEN) * 25;
    [v.x[i], v.z[i], v.yaw[i]] = [Math.sin(at) * far, Math.cos(at) * far, i * 1.7];
  }
  for (let t = 0; t < 5; t++) tick(g);
  return g;
}
const tick = (g: Game) => { g.s.players[0].health = 100; g.tick(); };
const all = (g: Game) => [...Array(g.s.army.view.count).keys()];
const list = (g: Game) => ((g.s as unknown as { glances?: { slot: number; what: string; from: number }[] }).glances ?? []);
const now = (g: Game) => { const v = g.s.army.view; return all(g).map((i) => [v.x[i], v.z[i], v.yaw[i], v.anim[i], v.pose[i]]); };
const turned = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const far = (g: Game, i: number) => Math.hypot(g.s.army.view.x[i], g.s.army.view.z[i]);

test('something big falls: whoever is near ducks or jumps aside, the others turn to it, one or two point, and each at his own moment', () => {
  const kinds = new Set<string>();
  for (let seed = 1; seed <= 6; seed++) {
    const g = camp(seed), v = g.s.army.view, was = now(g), did = new Map<number, number>();
    glance(g, [0, 0, 0]);
    const parts = list(g);
    parts.forEach((m) => kinds.add(m.what));
    assert.ok(parts.filter((m) => m.what === 'points').length <= 2 && parts.filter((m) => m.what === 'goes').length <= 1);
    for (let t = 1; t <= 60; t++) {
      tick(g);
      for (const i of all(g)) if (!did.has(i) && (v.anim[i] !== was[i][3] || turned(v.yaw[i], was[i][2]) > 0.3)) did.set(i, t);
    }
    assert.equal(did.size, MEN, `seed ${seed}: all of them`);
    const first = Math.min(...did.values()), last = Math.max(...did.values());
    assert.ok(first >= 3 && last <= 30, `from ${first} to ${last}`);
    assert.ok(new Set(did.values()).size >= 6, 'not in one moment');
  }
  for (const k of ['ducks', 'jumps', 'turns', 'points', 'goes']) assert.ok(kinds.has(k), `nobody ${k}`);
});
test('a few seconds later everybody is back at what he did, and nobody has got up to fight', () => {
  const g = camp(), was = now(g), a = g.s.army;
  let away = 0, still = 0;
  glance(g, [0, 0, 0]);
  for (let t = 0; t < 260; t++) { tick(g); now(g).forEach(([x, z], i) => { away = Math.max(away, Math.hypot(x - was[i][0], z - was[i][1])); }); if (list(g).length) still = t; }
  assert.ok(away > 0.7 && away < 1.9, `the furthest was ${away.toFixed(2)} m from his place`);
  assert.ok(still < 240, `the last one was done after ${still}`);
  now(g).forEach(([x, z, yaw, anim, pose], i) => {
    assert.ok(Math.hypot(x - was[i][0], z - was[i][1]) < 0.06 && turned(yaw, was[i][2]) < 0.06, `man ${i}`);
    assert.deepEqual([anim, pose, a.alarm[i], a.startle[i], a.steady[i]], [was[i][3], was[i][4], 0, 0, 0], `man ${i}`);
  });
});
test('a real wall that falls is enough, a pane of glass is not, and a group that knows the play goes on', () => {
  const run = (kind: 'wall' | 'window', more: object = {}) => {
    const mission = { ...arena({ start: [0, 0, -45], setup: [{ spawn: { unit: 'levy', at: [0, 0, 8], count: 5, fixed: true, pose: 'guard', group: 'actors' } }] as any }), ...more };
    const g = new Game(config(3), { capacity: 20, mission, buildings: [building(wall([0, 1.5, 0], [3, 1.5, 0.1], { kind }))] });
    for (let t = 0; t < 5; t++) tick(g);
    g.s.falls.push({ at: g.s.time + 2, building: 6, panels: [0], seed: 1 });
    for (let t = 0; t < 4; t++) tick(g);
    return list(g).length;
  };
  assert.equal(run('wall'), 5);
  assert.equal(run('window'), 0);
  assert.equal(run('wall', { unmoved: ['act*'] }), 0);
});
test('men in a fight only flinch, and only close by: every step and every blow stays the same', () => {
  const run = (more: object) => {
    const g = camp(2, { setup: [{ spawn: { unit: 'levy', at: [0, 0, -30], count: 12, fixed: true } }], ...more }, 'guard', 12), v = g.s.army.view, seen = new Set<number>(), path: number[] = [];
    for (let i = 0; i < 12; i++) [v.x[i], v.z[i]] = [(i % 6) * 1.6 - 4, -33 + Math.floor(i / 6) * 2];
    for (let t = 0; t < 600; t++) {
      if (t % 70 === 30) glance(g, [v.x[0], v.y[0], v.z[0] + 3]);
      for (const m of list(g)) seen.add(['flinches'].indexOf(m.what));
      tick(g);
      for (const i of all(g)) path.push(v.x[i], v.z[i], v.yaw[i], g.s.army.wind[i], g.s.army.hp[i]);
    }
    return { path, seen };
  };
  const on = run({}), off = run({ unmoved: ['*'] });
  assert.ok(on.seen.has(0), 'somebody flinched');
  assert.equal(off.seen.size, 0);
  assert.deepEqual(on.path, off.path);
});
test('who mends something on his knees goes on with it and turns his shoulders, and who is asleep sleeps on', () => {
  const g = camp(1, {}, 'guard', 2), v = g.s.army.view;
  [v.x[0], v.z[0], v.x[1], v.z[1]] = [6, 0, 0, 7];
  v.yaw[0] = v.yaw[1] = 0;
  gesture(g, 0, 'mend'); gesture(g, 1, 'sleep');
  for (let t = 0; t < 20; t++) { tick(g); gestures(g); }
  const was = now(g);
  glance(g, [0, 0, 0]);
  let most = 0;
  for (let t = 0; t < 200; t++) { tick(g); most = Math.max(most, turned(v.yaw[0], was[0][2])); assert.equal(turned(v.yaw[1], was[1][2]), 0); }
  assert.ok(most > 0.45 && most < 0.7, String(most));
  assert.deepEqual([gestureOf(g, 0), gestureOf(g, 1)], ['mend', 'sleep']);
  assert.ok(turned(v.yaw[0], was[0][2]) < 0.06);
});
test('nobody jumps off an edge or through a wall', () => {
  // A ring of walls 1 m behind men who stand 3.5 m from it.
  const g = new Game(config(1), { capacity: 20, mission: arena({ start: [0, 0, -45], setup: [{ spawn: { unit: 'levy', at: [0, 0, 3.5], count: 6, fixed: true, pose: 'guard' } }] as any }), buildings: [building(wall([0, 1.5, 4.2], [6, 1.5, 0.1]))] }), v = g.s.army.view;
  for (const i of all(g)) [v.x[i], v.z[i]] = [i - 2.5, 3.6];
  for (let t = 0; t < 5; t++) tick(g);
  for (let n = 0; n < 4; n++) {
    glance(g, [0, 0, 0.5]);
    for (let t = 0; t < 120; t++) { tick(g); for (const i of all(g)) assert.ok(v.z[i] < 3.95, `man ${i} at ${v.z[i]}`); }
  }
});
test('the same twice, and the same after saving in the middle of it', () => {
  const run = (saves: boolean) => {
    const g = camp(3);
    glance(g, [0, 0, 0]);
    for (let t = 0; t < 200; t++) { if (t === 30) { const s = g.save(); if (saves) g.restore(s); } tick(g); }
    return now(g);
  };
  const once = run(false);
  assert.deepEqual(run(false), once);
  assert.deepEqual(run(true), once);
});
test('a commander whom only his mission moves looks up as well, also with an old stagger that nobody counts down for him', () => {
  const g = camp(1, {}, 'guard', 2), v = g.s.army.view, a = g.s.army;
  [v.x[0], v.z[0], v.yaw[0]] = [6, 0, 0];
  [v.pose[0], a.passive[0], a.alarm[0], a.stun[0]] = [0, 1, 1, 14];
  a.startle[0] = 2;
  tick(g);
  assert.ok(a.stun[0] > 0 && a.startle[0] > 0, 'both stay');
  const at = [v.x[0], v.z[0]];
  glance(g, [0, 0, 0], 12, true);
  let most = 0, flinched = false;
  for (let t = 0; t < 60; t++) { tick(g); most = Math.max(most, turned(v.yaw[0], 0)); flinched ||= v.anim[0] === A.flinch; }
  assert.ok(flinched && most > 0.5, `${flinched} ${most}`);
  assert.deepEqual([v.x[0], v.z[0]], at);
});
