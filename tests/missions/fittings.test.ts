import assert from 'node:assert/strict';
import test from 'node:test';
import { measure, parts } from '../../tools/fittings/build.ts';
import { sizes } from '../../src/shared/fitting-sizes.ts';
import { furniture, syncFittings, type Fitting } from '../../src/shared/fittings.ts';
import { World } from '../../src/sim/world.ts';
import { solidRay } from '../../src/client/core/aim.ts';
import { fittings } from '../../content/missions/06-home-court/fittings.ts';

test('each baked part matches all six faces of its mesh within ten centimetres', () => {
  assert.deepEqual(Object.keys(parts).sort(), Object.keys(sizes).sort());
  for (const model of Object.keys(sizes) as (keyof typeof sizes)[]) {
    const actual = measure(model);
    assert.equal(actual.length, sizes[model].length, model);
    actual.forEach(({ name, at, half }, i) => {
      const box = sizes[model][i];
      for (let axis = 0; axis < 3; axis++) for (const end of [-1, 1]) {
        const delta = at[axis] - box[axis] + end * (half[axis] - box[axis + 3]);
        assert.ok(Math.abs(delta) <= 0.1, model + '/' + name + ' face moved ' + delta);
      }
    });
  }
});

test('a hidden cart stops neither bodies nor rays, then returns without a duplicate', () => {
  const item: Fitting = { model: 'cart', at: [0, 0, 0], yaw: 0, visible: s => s.objective?.id === 'yard' };
  const w = new World([furniture([item])]);
  for (const id of ['yard', 'empty', 'yard']) {
    syncFittings(w, [item], { objective: { id, progress: 0, target: null } });
    assert.equal(w.blocked(0, 0.05, 0, 0.25, 1.55), id === 'yard');
    assert.equal(solidRay(w, [0, 1, 2], [0, 0, -1], 3, true) < 3, id === 'yard');
    assert.equal(w.blocked(0, 0.05, -1.8, 0.25, 1.55), false, 'between the shafts');
  }
});

test('the trophy cases and console stop the lens and bodies without filling the treadmill', () => {
  const w = new World([furniture(fittings)]);
  for (const item of fittings) {
    const [x, y, z] = item.at;
    if (item.model === 'cart') continue;
    const front = item.model === 'treadmill' ? 0.7 : 0;
    assert.ok(w.blocked(x, y + 0.4, z + front, 0.2, 1));
    assert.ok(solidRay(w, [x, y + 1, z + 2], [0, 0, -1], 3, true) < 2.1);
    if (front) assert.equal(w.blocked(x, y + 0.35, z - 0.6, 0.22, 1.5), false);
  }
});

test('the pump cabinets and menus follow their packed meshes to ten centimetres', async () => {
  const { measureLandmarks } = await import('../../tools/fittings/landmarks.ts');
  const { landmarkSizes } = await import('../../src/shared/landmark-sizes.ts');
  const rows = measureLandmarks();
  assert.ok(rows.length > 0);
  assert.equal(rows.length, landmarkSizes.length);
  rows.forEach(([house, panel, ...dims], i) => {
    const [b, p, ...box] = landmarkSizes[i];
    assert.deepEqual([b, p], [house, panel]);
    for (let k = 0; k < 3; k++)
      assert.ok(Math.abs(dims[k] - box[k]) + Math.abs(dims[k + 3] - box[k + 3]) <= 0.1, house + '/' + panel);
  });
});
