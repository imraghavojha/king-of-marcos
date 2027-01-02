import assert from 'node:assert/strict';
import test from 'node:test';
import { cutPanel, type PanelSpec } from './chunks.ts';

test('hoops for bicycles that a car rams fly off as pipes, not as one block', () => {
  // The rack on the pavement of the square, mission 11, at -235.4/681.5.
  const skin = { layer: 10, tint: [0.4, 0.36, 0.3] as const };
  const rack: PanelSpec = { hero: 'square-nw', build: 'railing', kind: 'partition', center: [0, 0, 0], half: [1.1, 0.475, 0.4], yaw: 0, pitch: 0, mass: 29, outline: null, opening: null, outer: skin, inner: skin, slabs: [] };
  for (const detail of [0.34, 0.6, 1]) {
    const pieces = cutPanel(rack, 7, detail);
    assert.equal(pieces.length, 9, 'three hoops of three pipes');
    for (const c of pieces) assert.ok([c.w, c.h, c.d].filter((v) => v > 0.1).length === 1, `a piece of ${c.w} by ${c.h} by ${c.d} m`);
  }
});
