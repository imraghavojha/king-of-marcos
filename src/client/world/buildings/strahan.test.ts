import assert from 'node:assert/strict';
import test from 'node:test';
import { cutPanel, type PanelSpec } from './chunks.ts';
import { RAW } from './wounds.ts';

const pen: PanelSpec = {
  hero: 'strahan', kind: 'partition', build: 'woodDoor', center: [0, 1.29, 0], half: [2.07, 1.29, 0.075],
  pitch: 0, yaw: 0, mass: 150, opening: null, outline: null, slabs: [], outer: RAW.plank, inner: RAW.plank,
};

test('the prison gate breaks into staves, rails and four iron plates, without a plaster wall', () => {
  for (const detail of [0.45, 1]) for (let seed = 1; seed <= 12; seed++) {
    const bits = cutPanel(pen, seed, detail);
    assert.equal(bits.filter((b) => b.shape === 'block').length, 4);
    assert.ok(bits.every((b) => b.shape !== 'room' && b.layer !== RAW.board.layer));
    const boards = bits.filter((b) => b.shape === 'board');
    assert.ok(boards.some((b) => b.w > b.h) && boards.some((b) => b.h > b.w));
    assert.ok(boards.every((b) => Math.max(b.h, b.w) <= 1.15));
    assert.deepEqual(bits, cutPanel(pen, seed, detail));
  }
});

test('broken seating shows steel, reinforcing bars and chipped concrete', () => {
  const deck: PanelSpec = { ...pen, kind: 'stair', build: 'steelDeck', half: [3.1, 0.13, 4.37], pitch: -0.469 };
  const bits = cutPanel(deck, 31, 1);
  for (const name of ['block', 'rough', 'slab', 'crumb']) assert.ok(bits.some((b) => b.shape === name), name);
  assert.ok(new Set(bits.filter((b) => b.shape === 'rough').map((b) => b.tint[0])).size > 5);
  assert.deepEqual(cutPanel({ ...deck, hero: 'stadium' }, 31, 1), cutPanel({ ...deck, hero: undefined }, 31, 1));
});
