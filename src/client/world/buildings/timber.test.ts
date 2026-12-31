import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Vec3 } from '../../../shared/types.ts';
import { cutPanel, type PanelSpec } from './chunks.ts';

const skin = { layer: 1, tint: [0.4, 0.4, 0.4] as const };
const wall = (build: PanelSpec['build'], half: Vec3 = [1.3, 1.45, 0.12]): PanelSpec => ({ build, kind: 'wall', center: [0, 1.2, 0], half, yaw: 0, pitch: 0, mass: 500, outline: null, opening: null, outer: skin, inner: skin, slabs: [] });

test('a wall of timber breaks into boards and beams, and not into sheets of plasterboard', () => {
  for (const seed of [1, 5, 9]) {
    const list = cutPanel(wall('woodPost'), seed, 1), large = list.filter((c) => Math.max(c.w, c.h) > 0.3), boards = large.filter((c) => c.shape === 'board');
    assert.ok(boards.length > 30, `${boards.length} boards`);
    assert.equal(large.length, boards.length, [...new Set(large.map((c) => c.shape))].join());
    // Longer than wide, and as thick as something one can stand on.
    for (const c of boards) assert.ok(c.d > 0.05, `${c.d} m thick`);
    assert.ok(boards.filter((c) => Math.max(c.w, c.h) > 2 * Math.min(c.w, c.h)).length > boards.length * 0.8);
    assert.ok(list.length < 260, `${list.length} pieces`);
  }
  // Plasterboard still does.
  assert.ok(cutPanel({ ...wall('drywall'), kind: 'partition' }, 1, 1).some((c) => c.shape === 'flake' && c.w > 0.3));
});
