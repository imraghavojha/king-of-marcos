import assert from 'node:assert/strict';
import test from 'node:test';
import { cutPanel, type PanelSpec } from '../../src/client/world/buildings/chunks.ts';
import { RAW } from '../../src/client/world/buildings/wounds.ts';

test('the dressing-room break leaves timber and crumbled plaster, keeps the doorway clear and costs fewer pieces', () => {
  const wall: PanelSpec = {
    hero: 'theatre-center', kind: 'partition', build: 'drywall', center: [0, 0, 0], half: [3, 2.835, 0.07],
    pitch: 0, yaw: 0.145, mass: 150, opening: [-0.96, -2.835, 0.96, -0.285], outline: null, slabs: [],
    outer: RAW.board, inner: RAW.board,
  };
  for (const detail of [0.5, 1]) for (const seed of [33, 45, 59, 128]) {
    const bits = cutPanel(wall, seed, detail), old = cutPanel({ ...wall, hero: undefined }, seed, detail);
    assert.deepEqual(bits, cutPanel(wall, seed, detail));
    assert.ok(bits.length < old.length);
    assert.ok(bits.some(c => c.shape === 'rough'));
    assert.ok(bits.some(c => c.shape === 'board'));
    assert.ok(bits.some(c => c.shape === 'flake' && c.d > 0.04));
    for (const c of bits) assert.ok(c.y >= -0.285 || Math.abs(c.x) >= 0.96);
  }
});
