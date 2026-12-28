// Whoever rides on something that moves is not crushed by what belongs to it. Four on the bed of a truck lost 30 health in every sharp bend, by its own boards (mission 11, garage).
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { toWorld } from '../../src/shared/course.ts';
import { cabins } from '../../content/missions/05-still-water/cable.ts';
import { arena, config } from './arenas.ts';

/** A cart that rolls east, and two boards so close together that he always touches one of them. They hang on the cart, or roll along beside it by themselves. */
function ride(own: boolean) {
  const keys = [{ t: 0, move: [0, 0, 0] as [number, number, number] }, { t: 8, move: [16, 0, 0] as [number, number, number] }],
    boards = [-0.42, 0.42].map((z) => ({ at: [0, 1, z] as [number, number, number], half: [3, 0.8, 0.3] as [number, number, number] })),
    g = new Game(config(), { mission: arena({ start: [0, 30, 0], course: { pieces: [
      { id: 'cart', at: [0, 30, 0], blocks: [{ at: [0, -0.2, 0], half: [4, 0.2, 3] }], keys },
      own ? { id: 'boards', on: 'cart', at: [0, 0, 0], blocks: boards, keys: [] } : { id: 'boards', at: [0, 30, 0], blocks: boards, keys },
    ] } }) }), p = g.s.players[0];
  for (const id of ['cart', 'boards']) g.runtime.act({ piece: id, do: 'start' });
  let least = 100;
  for (let t = 0; t < 90; t++) { g.tick(); least = Math.min(least, p.health); }
  return { least, x: p.position[0], y: p.position[1] };
}
test('the boards of the cart he stands on lean on him and do not crush him', () => {
  const { least, x, y } = ride(true);
  assert.ok(x > 3 && Math.abs(y - 30) < 0.3, `he rides along: ${x} ${y}`);
  assert.equal(least, 100);
});
test('something else that moves still does', () => assert.ok(ride(false).least < 100));
test('four in the cabin over the lake lose nothing to its walls and its bar (mission 5)', () => {
  // Three in a row at the bar that comes down behind them: 31 downs in one ride. Over the floor of the arena.
  const high = cabins.map((c) => (c.on ? c : { ...c, at: [c.at[0], c.at[1] + 60, c.at[2]] as [number, number, number] }));
  const g = new Game(config(1, 4), { mission: arena({ start: [0, 30, 0], course: { pieces: high } }) }), w = g.world.course!, ours = w.piece('ours');
  for (const id of ['bar', 'ours', 'theirs']) g.runtime.act({ piece: id, do: 'start' });
  const spots: [number, number][] = [[-0.65, 1.15], [0, 1.15], [0.65, 1.15], [0.3, 0]];
  g.s.players.forEach((p, i) => { p.position = toWorld(w.pose(ours, g.s.time), [spots[i][0], 0.05, spots[i][1]]); });
  const from = [...g.s.players[0].position];
  let least = 100;
  for (let t = 0; t < 900; t++) { g.tick(); for (const p of g.s.players) least = Math.min(least, p.health); }
  const p = g.s.players[0].position, at = w.pose(ours, g.s.time).p;
  assert.ok(Math.hypot(p[0] - from[0], p[2] - from[2]) > 20, 'it goes: ' + p);
  assert.ok(g.s.players.every((q) => Math.hypot(q.position[0] - at[0], q.position[2] - at[2]) < 2.2), 'somebody is not in it');
  assert.equal(least, 100);
});
