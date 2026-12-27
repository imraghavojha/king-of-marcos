import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { atLeaf, BUILT, drawn, leafAt, leafRay } from './leaves.ts';

test('the lens knows the same open doors as the houses', () => {
  const list = JSON.parse(readFileSync(new URL('../../../tools/city/heroes/arba/leaves.json', import.meta.url), 'utf8')) as { hinge: number[]; angle: number; width: number; height: number; where: string }[];
  const sorted = (l: readonly (readonly number[])[]) => l.map((x) => x.join(' ')).sort(); // In which order the houses name them does not matter.
  assert.deepEqual(sorted(BUILT), sorted(list.map((l) => [...l.hinge, l.angle, l.width, l.height])), 'tools/city/heroes/arba/leaves.json is newer than src/client/core/leaves.ts');
});
test('a leaf stops a line only where it stands', () => {
  drawn([{ model: 'door', position: [100, 0, 100], yaw: 0 }]);
  assert.ok(Math.abs(leafRay([100.5, 1, 102], [0, 0, -1], 5) - 2) < 1e-6, 'in front of it');
  assert.equal(leafRay([101.2, 1, 102], [0, 0, -1], 5), 5, 'past the lock');
  assert.equal(leafRay([99.8, 1, 102], [0, 0, -1], 5), 5, 'behind the hinge');
  assert.equal(leafRay([100.5, 2.3, 102], [0, 0, -1], 5), 5, 'over it');
  assert.ok(atLeaf(100.5, 1, 100.05, 0.1)); assert.ok(!atLeaf(100.5, 1, 100.3, 0.1));
  // Turned a quarter it points to -z, as the drawn one does.
  drawn([{ model: 'door', position: [100, 0, 100], yaw: Math.PI / 2 }]);
  assert.ok(leafRay([102, 1, 99.5], [-1, 0, 0], 5) < 2.01); assert.equal(leafRay([102, 1, 100.5], [-1, 0, 0], 5), 5);
  drawn([{ model: 'door', position: [100, 0, 100], pitch: 1.5 }]); assert.equal(leafRay([100.5, 1, 102], [0, 0, -1], 5), 5, 'one that lies is no door'); drawn([]);
  assert.equal(leafAt(0, 0, 0, 0, 1, 2).ux, 1);
});

test('curtains clear the middle of the stage and go away with the performance', () => {
  drawn([
    { model: 'velvetRed', position: [0, 0, 4.51] },
    { model: 'velvetDark', position: [0, -1.61, 0] },
  ]);
  try {
    assert.ok(atLeaf(6.54, 1, 4.51, 0.02));
    assert.ok(atLeaf(-5.4, 1, 4.51, 0.02));
    assert.ok(atLeaf(-7.77, 0, -4.32, 0.02));
    assert.ok(leafRay([7.77, 1, 2], [0, 0, -1], 4) < 1);
    assert.equal(leafRay([0, 1, 6], [0, 0, -1], 12), 12);
  } finally {
    drawn([]);
  }
  assert.ok(!atLeaf(6.54, 1, 4.51, 0.02));
});
