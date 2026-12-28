import test from 'node:test';
import assert from 'node:assert/strict';
import { cutPanel, type PanelSpec } from './chunks.ts';
import { RAW } from './wounds.ts';

const shelf: PanelSpec = {
  hero: 'landmark-rec', kind: 'partition', build: 'woodDoor', center: [-1125.967, 20.94, 42.478], half: [1.200195, 0.75, 0.200195],
  yaw: -2.347565, pitch: 0, mass: 55, opening: null, outline: null, outer: RAW.plank, inner: RAW.plank, slabs: [],
};
test('Rec Center cubbies spill the same nineteen pairs and break along the thin maple shelves', () => {
  for (const detail of [0.45, 1]) {
    const pieces = cutPanel(shelf, 89, detail);
    const shoes = pieces.filter(b => b.shape === 'block'), frame = pieces.filter(b => b.shape === 'board');
    assert.equal(shoes.length, 38);
    assert.equal(new Set(shoes.map(b => String(b.tint))).size, 3);
    assert.ok(shoes.every(b => b.w === 0.09 && b.h === 0.09 && b.d === 0.26));
    assert.equal(frame.filter(b => b.h === 0.04).length, 10);
    assert.equal(frame.filter(b => b.w === 0.03).length, 7);
    assert.ok(frame.every(b => Math.min(b.w, b.h) <= 0.04 && b.d === 0.4));
    for (const b of pieces) {
      assert.ok(Math.abs(b.x) + b.w / 2 <= shelf.half[0] && Math.abs(b.y) + b.h / 2 <= shelf.half[1]);
    }
    assert.ok(!cutPanel({ ...shelf, hero: 'strahan' }, 89, detail).some(b => b.d === 0.26));
  }
});
