// Whoever stands on a piece that moves stands: its speed is not his, and no leg swings out as if he ran on the spot.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { moves } from '../../src/client/characters/players/aboard.ts';
import { Course } from '../../src/shared/course.ts';

test('any piece that moves under him is a floor that drives, a still one is not, and a steep one is none to stand on', () => {
  const block = { at: [0, -0.2, 0] as [number, number, number], half: [2, 0.2, 4] as [number, number, number] };
  const c = new Course({ pieces: [{ id: 'board', at: [0, 1.5, 0], blocks: [block], keys: [{ t: 2, move: [0, 0, -16], ease: 'linear' }] }, { id: 'floor', at: [20, 0, 0], blocks: [block], keys: [] }, { id: 'tips', at: [40, 0, 0], blocks: [block], keys: [{ t: 2, turn: [0, 0.9, 0], ease: 'linear' }] }] });
  c.state.starts[0] = c.state.starts[2] = 30;
  assert.equal(moves(c, 0, [0, 1.5, 0], 10), -1, 'before it sets off'); assert.equal(moves(c, 0, [0, 1.5, 0], 28), 0, 'just before, so that he is ready'); assert.equal(moves(c, 0, [0, 1.5, -8], 60), 0); assert.equal(moves(c, 0, [0, 1.5, -16], 120), -1, 'it has stopped');
  assert.equal(moves(c, 1, [20, 0, 0], 60), -1); assert.equal(moves(c, 2, [40, 0, 2], 45), 2, 'it leans a little'); assert.equal(moves(c, 2, [40, 0, 2], 88), -1, 'there he slides'); assert.equal(moves(c, -1, [0, 0, 0], 60), -1);
});
