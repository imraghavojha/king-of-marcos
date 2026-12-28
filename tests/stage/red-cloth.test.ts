import assert from 'node:assert/strict';
import test from 'node:test';
import { business } from '../../src/client/stage/business.ts';
import { Part } from '../../src/client/stage/kit.ts';

for (const name of ['curtain', 'deskCloth'] as const) test(`${name} has opposing faces, a folded hem and costs less than 34 boxes`, () => {
  const p = new Part();
  business[name](p);
  const g = p.bake();
  const { position, normal, color } = g.attributes;
  assert.ok(g.index!.count < 34 * 12 * 3);
  assert.ok(position.count < 34 * 24);
  let high = -Infinity, low = Infinity, light = -Infinity, dark = Infinity;
  for (let i = 0; i < position.count / 2; i++) {
    const j = i + position.count / 2;
    let dot = 0;
    for (let k = 0; k < 3; k++) {
      assert.equal(position.getComponent(i, k), position.getComponent(j, k));
      dot += normal.getComponent(i, k) * normal.getComponent(j, k);
    }
    assert.ok(dot < -0.999);
    const y = position.getY(i);
    low = Math.min(low, y); high = Math.max(high, y);
    dark = Math.min(dark, color.getX(i)); light = Math.max(light, color.getX(i));
    if (name === 'deskCloth' && y < 0.7995) assert.ok(position.getZ(i) > 0.395, 'only drape past the desk edge');
  }
  assert.ok(light > dark * 2);
  if (name === 'deskCloth') assert.ok(low > 0.58 && low < 0.65 && high < 0.807 && high > 0.8);
  else assert.ok(high === 3.5 && low < -3.5 && low > -3.7);
  g.dispose();
});
