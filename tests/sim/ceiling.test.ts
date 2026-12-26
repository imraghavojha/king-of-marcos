import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import type { Panel } from '../../src/shared/city.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { arena, building, config, wall } from './arenas.ts';

const run = (g: Game, n: number) => { while (n-- > 0) g.tick(); };
/** Him, a board of plaster beside him, and over both a ceiling of nearly a tonne that rests on that board. */
const room = (p: Partial<Panel> = {}, n = 1, ...more: Panel[]) => new Game(config(7, n), { buildings: [building(
  wall([0, 1.5, -2], [2, 1.5, 0.07], { kind: 'partition', surface: 'drywall', health: 45, ...p }),
  wall([0, 3.2, 0], [2, 0.16, 2.4], { kind: 'floor', surface: 'wood', mass: 870, supports: [0] }), ...more)] });
const shoot = (g: Game, i = 0) => g.world.damage(g, i, 58, [0, 0, -1], [...g.world.boxes[i].panel.center] as Vec3);
const said = (g: Game, type: string) => g.events.some((e) => e.type === type);

test('whoever shoots through plasterboard does not bring the ceiling down on a friend', () => {
  const g = room();
  shoot(g);
  assert.equal(g.world.hp[0], 0, 'the board breaks');
  assert.ok(!said(g, 'collapseWarning'));
  run(g, 120);
  assert.ok(g.world.hp[1] > 0, 'the ceiling holds');
  assert.equal(g.s.players[0].health, 100);
});
test('what hangs on that board goes with it', () => {
  const g = room({}, 1, wall([0, 1.5, -1.9], [0.4, 1, 0.03], { kind: 'door', surface: 'wood', mass: 20, supports: [0], need: 1 }));
  shoot(g);
  run(g, 1);
  assert.equal(g.world.hp[2], 0);
});
test('a broken board carries nothing any more once its own floor is gone', () => {
  const g = room({ supports: [2] }, 1, wall([0, -0.1, -2], [2, 0.1, 0.5], { kind: 'wall' }));
  shoot(g);
  run(g, 5);
  assert.ok(g.world.hp[1] > 0);
  g.world.damage(g, 2, 999, [0, -1, 0], [0, 0, -2]);
  run(g, 60);
  assert.equal(g.world.hp[1], 0, 'it does not hang in the air');
});
test('a mission that brings a thin wall down brings down what lies on it, whether somebody has shot the board before or not', () => {
  for (const before of [false, true]) {
    const g = room();
    if (before) { shoot(g); run(g, 30); assert.ok(g.world.hp[1] > 0); }
    g.world.collapse(g, g.world.boxes[0].b, [0]);
    assert.ok(g.events.some((e) => e.type === 'collapseWarning' && e.ticks === 30), 'as long as ever: the scene moves by it');
    const save = g.save();
    run(g, 31);
    assert.equal(g.s.players[0].health, 50, 'it strikes when it lets go, and takes no more than any other');
    run(g, 19);
    assert.equal(g.world.hp[1], 0, before ? 'shot before' : 'whole');
    assert.ok(g.world.broken(0));
    g.restore(save);
    run(g, 50);
    assert.equal(g.world.hp[1], 0, 'after a checkpoint as well');
  }
});
test('a real wall still carries: a ceiling creaks first, falls, and strikes when it arrives', () => {
  const g = room({ kind: 'wall', surface: 'limestone' }), p = g.s.players[0];
  shoot(g);
  assert.ok(g.events.some((e) => e.type === 'collapseWarning' && e.ticks === 45), 'one piece is announced as well');
  run(g, 44);
  assert.ok(g.world.hp[1] > 0);
  run(g, 1);
  assert.equal(g.world.hp[1], 0);
  assert.equal(p.health, 100, 'it is still in the air');
  run(g, 20);
  assert.equal(p.health, 50);
});
test('whoever stands on a floor that gives way falls with it and is never struck by it, neither player nor soldier', () => {
  const g = new Game(config(7, 2), {
    mission: arena({ weapons: ['pistol'], setup: [{ spawn: { unit: 'levy', at: [0.6, 3.5, 0.5], fixed: true, passive: true } }, { spawn: { unit: 'levy', at: [0.6, 0, -0.8], fixed: true, passive: true } }] }),
    buildings: [building(wall([0, 1.5, -2], [2, 1.5, 0.07], { health: 45 }), wall([0, 3.2, 0], [2, 0.16, 2.4], { kind: 'floor', surface: 'wood', mass: 870, supports: [0] }))],
  }), [on, below] = g.s.players, a = g.s.army, crushed: number[] = [], hits: number[] = [];
  on.position = [-0.6, 3.37, 0.5];
  below.position = [-1, 0, -0.8];
  run(g, 3);
  assert.ok(on.position[1] > 3.2 && a.view.y[0] > 3.2 && a.view.y[1] < 1, 'two on it, two under it');
  shoot(g);
  for (let t = 0; t < 110; t++) {
    g.tick();
    for (const e of g.events) if (e.type === 'playerHurt' && Math.abs(e.from[1] - 3.2) < 0.01) hits.push(e.player);
    for (let i = 0; i < 2; i++) if (a.hp[i] <= 0 && !crushed.includes(i)) crushed.push(i);
  }
  assert.equal(g.world.hp[1], 0);
  assert.ok(on.position[1] < 1, 'he is down there with it');
  assert.deepEqual([hits, crushed], [[below.id], [1]]);
});
test('whoever walks out from under it is not hurt, not even in the last half second', () => {
  const g = room({ kind: 'wall', surface: 'limestone' });
  shoot(g);
  run(g, 47);
  assert.equal(g.world.hp[1], 0);
  g.s.players[0].position = [4, 0, 0];
  run(g, 60);
  assert.equal(g.s.players[0].health, 100);
});
test('of many pieces that come down together one strikes, and each player counts for himself', () => {
  const more = [3.6, 4, 4.4].map((y) => wall([0, y, 0], [2, 0.16, 2.4], { kind: 'floor', surface: 'wood', mass: 870, supports: [0] }));
  const g = room({ kind: 'wall', surface: 'limestone' }, 2, ...more);
  g.s.players[1].position = [0.8, 0, 0.5];
  shoot(g);
  run(g, 110);
  assert.deepEqual(g.s.players.map((p) => p.health), [50, 50]);
});
test('what is in the air at a checkpoint arrives after it at the same tick', () => {
  const g = room({ kind: 'wall', surface: 'limestone' });
  shoot(g);
  run(g, 48);
  const save = g.save(), after = () => { let n = 0; while (g.s.players[0].health === 100 && n < 60) { g.tick(); n++; } return n; };
  const first = after();
  g.restore(save);
  assert.equal(after(), first);
  assert.ok(first > 0 && first < 30, String(first));
});
