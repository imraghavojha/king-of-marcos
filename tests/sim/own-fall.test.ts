import test from 'node:test';
import assert from 'node:assert/strict';
import type { CourseDef } from '../../src/shared/course.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, config } from './arenas.ts';

// A fall of his own costs health from four metres on, and out of eight he stays down. What throws him, carries him or breaks his fall does not.
const quiet = { director: { enabled: false } } as object;
function drops(metres: number, change: (g: Game) => void = () => {}, course?: CourseDef) {
  const g = new Game(config(5, 2), { mission: arena({ ...quiet, course }), capacity: 4 }), p = g.s.players[0];
  for (let t = 0; t < 3; t++) g.tick();
  p.position = [0, metres, 0]; p.velocity = [0, 0, 0]; p.stance = 'air';
  change(g);
  let least = p.health;
  for (let t = 0; t < 70; t++) { g.tick(); least = Math.min(least, p.health); }
  return { lost: 100 - least, stance: p.stance as string };
}

test('from three and a half metres it costs nothing, from four and a half it hurts, from six much, and out of eight and a half he stays down', () => {
  const at = [2, 3.5, 4.5, 6, 7.5, 8.5, 20].map((m) => drops(m)), lost = at.map((d) => d.lost);
  assert.deepEqual(lost.slice(0, 2), [0, 0]);
  assert.ok(lost[2] >= 10 && lost[2] <= 40, `${lost}`);
  assert.ok(lost[3] >= 40 && lost[3] <= 75, `${lost}`);
  assert.ok(lost[4] > lost[3] && lost[4] < 100, `${lost}`);
  assert.deepEqual(lost.slice(5), [100, 100]);
  assert.ok(at.slice(0, 5).every((d) => d.stance !== 'downed'));
  assert.ok(at.slice(5).every((d) => d.stance === 'downed'));
});
test('whoever is thrown, or leaves what carries him, is not harmed by the ground', () => {
  assert.equal(drops(9, (g) => { g.s.players[0].floored = 30; }).lost, 0);
  assert.equal(drops(9, (g) => { g.s.players[0].motion!.rode = 0; }).lost, 0);
});
test('whoever is caught on his way down and put on his feet has not fallen, whatever speed he still had', () => {
  const caught = drops(15, (g) => { for (let t = 0; t < 40; t++) g.tick(); const p = g.s.players[0]; assert.ok(p.velocity[1] < -11 && p.position[1] > 1.8, `${p.position[1]}`); p.position = [6, 0.4, 0]; });
  assert.equal(caught.lost, 0);
});
test('deep water takes the fall', () => {
  assert.equal(drops(12, (g) => { g.world.waterHeight = () => 2; }).lost, 0);
});
