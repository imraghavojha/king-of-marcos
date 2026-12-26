// Whoever has only lost his line keeps his body, out of sight. Made anew it needs new shaders, and the friend he came back to saw a black picture for a quarter of a second (26 December, mission 14).
import test from 'node:test';
import assert from 'node:assert/strict';
import { bodies } from './api.ts';
import { Resting, type Body } from './index.ts';

const made = () => { const said: string[] = []; return { said, body: { character: 'dhruv', dispose: () => said.push('disposed'), waits: () => said.push('waits'), returns: () => said.push('returns') } as unknown as Body }; };
const page = (players: number[], roster: [number, boolean][]) => ({ snapshot: { players: players.map((id) => ({ id })) }, transport: { roster: roster.map(([id, connected]) => ({ id, connected })) } }) as never;

test('a friend whose line comes back gets the body he had', () => {
  const { said, body } = made(), resting = new Resting(), gone = page([0], [[0, true], [1, false]]);
  try {
    resting.add(gone, 1, body); resting.leave(gone);
    assert.deepEqual(said, ['waits']);
    assert.equal(resting.back(page([0, 1], [[0, true], [1, true]]), { id: 1, character: 'dhruv' }), body);
    assert.equal(bodies.get(1), body);
    assert.deepEqual(said, ['waits', 'returns']);
    assert.equal(resting.back(gone, { id: 1, character: 'dhruv' }), undefined, 'only once');
  } finally { bodies.delete(1); }
});
test('whoever leaves for good, or whose place somebody else takes, leaves no body behind', () => {
  const a = made(), b = made(), c = made(), resting = new Resting(), gone = page([0], [[0, true], [1, false]]), left = page([0], [[0, true]]);
  resting.add(left, 1, a.body);
  assert.deepEqual(a.said, ['disposed']);
  resting.add(gone, 1, b.body); resting.leave(left);
  assert.deepEqual(b.said, ['waits', 'disposed']);
  resting.add(gone, 1, c.body);
  assert.equal(resting.back(page([0, 1], [[0, true], [1, true]]), { id: 1, character: 'mohit' }), undefined);
  assert.deepEqual(c.said, ['waits', 'disposed']);
  assert.equal(bodies.has(1), false);
});
