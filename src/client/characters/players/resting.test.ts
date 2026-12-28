// Whoever has only lost his line keeps his body, out of sight. So it can come back by and by, as it went, and nobody's picture has to close over it (26 December, mission 14).
import test from 'node:test';
import assert from 'node:assert/strict';
import { bodies } from './api.ts';
import { Body, Resting } from './index.ts';

const made = () => { const said: string[] = []; return { said, body: { character: 'dhruv', dispose: () => said.push('disposed'), waits: () => said.push('waits'), returns: () => said.push('returns') } as unknown as Body }; };
const page = (players: number[], roster: [number, boolean][]) => ({ snapshot: { players: players.map((id) => ({ id })) }, transport: { roster: roster.map(([id, connected]) => ({ id, connected })) } }) as never;

test('a friend whose line comes back gets the body he had', () => {
  const { said, body } = made(), resting = new Resting(), gone = page([0], [[0, true], [1, false]]);
  try {
    resting.add(gone, 1, body); resting.leave(gone);
    assert.deepEqual(said, ['waits']);
    // His line is there and he is not yet: one picture, or as long as nobody has firm ground beside him.
    resting.leave(page([0], [[0, true], [1, true]])); assert.deepEqual(said, ['waits'], 'nobody throws his body away meanwhile');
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
test('he is seen again by and by, his gun half way', () => {
  const his = Object.assign(Object.create(Body.prototype), { goes: 0, mount: { visible: false }, materials: { state: { fade: { value: 1 } } } }) as { mount: { visible: boolean }; materials: { state: { fade: { value: number } } }; stays(dt: number): void }, { fade } = his.materials.state, seen: number[] = [];
  for (let i = 0; i < 30; i++) { fade.value = 1; his.stays(1 / 60); seen.push(fade.value); if (i === 10) assert.equal(his.mount.visible, false); }
  assert.ok(seen[0] < 0.05 && seen.every((v, i) => !i || v >= seen[i - 1]) && seen[28] > 0.9, seen.join(' ')); assert.equal(his.mount.visible, true);
  fade.value = 0.4; his.stays(1 / 60); assert.equal(fade.value, 0.4, 'and afterwards the lens alone decides');
});
