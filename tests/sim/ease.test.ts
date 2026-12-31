import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, type Act } from '../../src/sim/index.ts';
import { easeGap, easeMen, easeOf, easeTell, rounds } from '../../src/sim/ease.ts';
import { hurt } from '../../src/sim/combat.ts';
import { polygon } from '../../src/sim/region.ts';
import { arena, building, config, wall } from './arenas.ts';

const yard: Act = { id: 'yard', region: ['yard'], beacon: 'gate', quiet: true, done: () => false };
const make = (men: unknown[] = [], players = 1, difficulty: 'easy' | 'regular' | 'hard' = 'regular') => {
  const g = new Game(config(7, players), {
    mission: arena({ weapons: ['pistol', 'pumpShotgun'], acts: [yard], areas: { yard: polygon([[-60, -60], [60, -60], [60, 60], [-60, 60]], 0, 2), gate: { center: [0, 0, -50], radius: 3 } }, setup: men as never }),
    buildings: [building(wall([40, 0.5, 40], [1, 0.5, 1]))],
  });
  g.s.difficulty = difficulty;
  return g;
};
const run = (g: Game, n: number, each?: () => void) => { while (n-- > 0) { each?.(); g.tick(); } };
const spawn = (unit: string, at: number[], more = {}) => ({ spawn: { unit, at, fixed: true, ...more } });

test('whoever loses blood again and again gets it easier, slowly, and back again', () => {
  const g = make(), p = g.s.players[0], was = { men: easeMen(g), gap: easeGap(g, p), tell: easeTell(g, p) };
  assert.deepEqual(was, { men: 1, gap: 1, tell: 1 });
  let most = 0, last = 0;
  run(g, 900, () => { if (g.s.time % 90 === 0) p.health = p.health > 40 ? p.health - 30 : 100; const n = easeOf(g, p).grade; most = Math.max(most, Math.abs(n - last)); last = n; });
  assert.ok(easeOf(g, p).grade > 0.5, 'grade ' + easeOf(g, p).grade);
  assert.ok(most < 0.002, 'never a jump');
  assert.ok(easeMen(g) < 0.85 && easeGap(g, p) > 1.3 && easeTell(g, p) > 1.15);
  p.health = 100;
  run(g, 5400);
  assert.ok(Math.abs(easeOf(g, p).grade) < 0.05, 'and nobody there: back to the middle, ' + easeOf(g, p).grade);
});
test('in a car it never gets harder: whoever drives well is not idle', () => {
  const men = Array.from({ length: 6 }, (_, i) => spawn('levy', [i * 2 - 5, 0, -14], { passive: false })), g = make([{ vehicle: 'pickup', at: [0, 0, 0], tag: 'car' }, ...men]), p = g.s.players[0], [car] = g.s.vehicles;
  // He came with a hard fight behind him.
  easeOf(g, p).grade = -0.5;
  assert.ok(easeMen(g) > 1.2);
  p.vehicle = car.id;
  car.occupants[0] = p.id;
  assert.equal(easeMen(g), 1);
  assert.equal(easeGap(g, p), 1);
  run(g, 1800, () => { const v = g.s.army.view; for (let i = 0; i < v.count; i++) { v.x[i] = i * 2 - 5; v.z[i] = -14; g.s.army.delay[i] = 90; } p.health = 100; });
  assert.equal(p.vehicle, car.id);
  assert.ok(Math.abs(easeOf(g, p).grade) < 0.02, 'grade ' + easeOf(g, p).grade);
});
test('whoever nothing touches among them gets it harder, up to a limit', () => {
  const g = make(Array.from({ length: 6 }, (_, i) => spawn('levy', [i * 2 - 5, 0, -14], { passive: false }))), p = g.s.players[0];
  run(g, 4200, () => { const v = g.s.army.view; for (let i = 0; i < v.count; i++) { v.x[i] = i * 2 - 5; v.z[i] = -14; g.s.army.delay[i] = 90; } p.health = 100; });
  const { grade } = easeOf(g, p);
  assert.ok(grade < -0.3 && grade >= -0.6, 'grade ' + grade);
  assert.ok(easeMen(g) > 1.1 && easeGap(g, p) < 0.9);
  assert.equal(easeTell(g, p), 1, 'a warning is never shorter than it is written');
});
test('whoever has had to begin an act again does not get it harder there', () => {
  const g = make([], 1), p = g.s.players[0];
  easeOf(g, p).grade = -0.6;
  assert.ok(easeMen(g) > 1.2 && easeGap(g, p) < 0.8);
  g.s.acts.retries = 1;
  assert.deepEqual([easeMen(g), easeGap(g, p)], [1, 1]);
  easeOf(g, p).grade = 0.6;
  assert.ok(easeMen(g) < 0.85 && easeGap(g, p) > 1.3, 'easier still counts');
});
test('alone it is easier at once after a down, and with a friend beside him it is not', () => {
  for (const players of [1, 2]) {
    const g = make([], players), p = g.s.players[0];
    run(g, 5);
    hurt(g, p, 999, [0, 0, 5]);
    run(g, 1);
    assert.equal(easeOf(g, p).grade >= 0.4, players === 1);
  }
});
test('on hard nothing of it happens', () => {
  const g = make([], 1, 'hard'), p = g.s.players[0];
  run(g, 900, () => { if (g.s.time % 90 === 0) p.health = p.health > 40 ? p.health - 30 : 100; });
  assert.equal(easeMen(g), 1);
  assert.equal(easeGap(g, p), 1);
});
test('each for himself: who struggles gets more time, his friend does not', () => {
  const g = make([], 2), [p, q] = g.s.players;
  const bleeds = () => { if (g.s.time % 90 === 0) p.health = p.health > 40 ? p.health - 30 : 100; };
  run(g, 900, bleeds);
  // Later than alone (1.3 above): with a friend beside him he is meant to go down more often.
  assert.ok(easeGap(g, p) < 1.15, String(easeGap(g, p)));
  run(g, 900, bleeds);
  assert.ok(easeGap(g, p) > 1.2, String(easeGap(g, p)));
  assert.equal(easeGap(g, q), 1);
});
test('nobody stands among them with empty guns for longer than seven seconds', () => {
  const g = make([spawn('levy', [0, 0, -14])]), p = g.s.players[0], k = g.s.kit[0];
  p.ammo = p.reserve = 0;
  k.clips.fill(0); k.spare.fill(0);
  assert.equal(rounds(g, 0).left, 0);
  let given = 0;
  run(g, 215, () => { const v = g.s.army.view; v.x[0] = 0; v.z[0] = -14; g.s.army.delay[0] = 90; if (!given && rounds(g, 0).left) given = g.s.time; });
  assert.ok(rounds(g, 0).left > 0);
  assert.ok(given >= 210, 'not at once: ' + given);
});
test('whoever runs low has a box on his way, ahead of him, where nobody sees it appear', () => {
  const g = make([spawn('levy', [0, 0, 14])]), p = g.s.players[0], k = g.s.kit[0];
  p.reserve = 0; p.ammo = 3;
  k.clips.fill(0); k.spare.fill(0);
  const goal = () => { g.s.objective = { ...g.s.objective, id: 'yard', target: [0, 0, -40] } as never; };
  const boxes = () => g.s.pickups.filter((q) => q.reward === 'ammo');
  // He looks at the goal over open ground: nothing appears before his eyes.
  p.yaw = 0;
  const hold = (yaw: number) => () => { p.yaw = k.frame.yaw = yaw; p.health = 100; goal(); const v = g.s.army.view; v.x[0] = 0; v.z[0] = 14; g.s.army.delay[0] = 90; };
  run(g, 40, hold(0));
  assert.equal(boxes().length, 0);
  run(g, 40, hold(Math.PI));
  assert.equal(boxes().length, 1);
  assert.ok(boxes()[0].position[2] < -3 && boxes()[0].position[2] > -25, String(boxes()[0].position));
  run(g, 900, hold(Math.PI));
  assert.equal(boxes().length, 1, 'one is enough until he has had it');
});
test('whoever holds the place he is at, with nothing left, has one a few steps off, where he does not look', () => {
  const g = make([spawn('levy', [0, 0, -14])]), p = g.s.players[0], k = g.s.kit[0];
  p.reserve = 0; p.ammo = 1;
  k.clips.fill(0); k.spare.fill(0);
  run(g, 60, () => { p.yaw = k.frame.yaw = 0; p.health = 100; g.s.objective = { ...g.s.objective, id: 'yard', target: [0, 0, -1] } as never; const v = g.s.army.view; v.x[0] = 0; v.z[0] = -14; g.s.army.delay[0] = 90; });
  const [box, more] = g.s.pickups.filter((q) => q.reward === 'ammo');
  assert.ok(box && !more);
  assert.ok(box.position[2] > -4 && Math.hypot(box.position[0], box.position[2]) < 10, String(box.position));
});
test('a gun that lies somewhere does not count', () => {
  const g = make(), k = g.s.kit[0], p = g.s.players[0], other = k.slot ? 0 : 1;
  p.ammo = p.reserve = 0;
  k.clips[other] = -1; k.spare[other] = 21;
  assert.equal(rounds(g, 0).left, 0);
});
test('alone a marksman begins only when he is in the picture', () => {
  for (const [z, shoots] of [[-20, true], [20, false]] as const) {
    const g = make([spawn('crossbowman', [0, 0, z])]);
    let wound = false;
    run(g, 240, () => { g.s.players[0].health = 100; wound ||= g.s.army.wind[0] > 0; });
    assert.equal(wound, shoots, z < 0 ? 'in front of him he shoots' : 'behind him he waits');
  }
});
test('a save carries it, and the same game comes out', () => {
  const play = (saved: boolean) => {
    const g = make([spawn('levy', [0, 0, -9]), spawn('levy', [2, 0, -9])]);
    run(g, 300);
    { const s = g.save(); if (saved) g.restore(s); }
    run(g, 300);
    return JSON.stringify([g.s.ease, g.s.players[0].health, [...g.s.army.view.x.subarray(0, 2)]]);
  };
  assert.equal(play(true), play(false));
});

test('a new player in a vacated slot starts at normal pressure, including at a checkpoint', () => {
  const g = make([], 2), member = config(7, 2).players[1];
  g.tick();
  easeOf(g, g.s.players[1]).grade = -0.8;
  const saved = g.save();
  g.leave(member.id);
  assert.ok(g.join(member));
  assert.equal(easeGap(g, g.s.players[1]), 1);
  g.restore(saved);
  assert.equal(easeGap(g, g.s.players[1]), 1);
});
