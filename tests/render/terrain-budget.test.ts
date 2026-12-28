import assert from 'node:assert/strict';
import test from 'node:test';
import { Land } from '../../src/client/world/terrain/land.ts';

test('terrain leaves the last full patch visible and never delays the ground at a landing', t => {
  let clock = 0, cost = 4, shown = 0;
  t.mock.method(performance, 'now', () => clock);
  const missing = () => [0, 1, 15, 20, 40].map(d => ({ d }));
  const built: number[] = [];
  const land = Object.assign(Object.create(Land.prototype), {
    budget: 6, tileMs: 1, tile: 10, lastX: 0, lastZ: 0, torn: false,
    arena: { update() {} }, next: { missing: missing() },
    make({ d }: { d: number }) { built.push(d); clock += cost; },
    show() { shown++; }, plan() { return { missing: missing() }; },
  });
  const step = (x: number) => land.update({ camera: { position: { x, z: 0 }, far: 500 } });
  step(0);
  assert.deepEqual(built, [0]);
  assert.equal(shown, 0);
  cost = 1;
  step(0);
  assert.deepEqual(built, [0, 1, 15, 20, 40]);
  assert.equal(shown, 1);
  built.length = 0;
  cost = 10;
  step(100);
  assert.deepEqual(built, [0, 1, 15]);
  assert.equal(shown, 2);
  step(100);
  assert.deepEqual(built, [0, 1, 15, 20]);
  step(100);
  assert.equal(land.next, null);
});
