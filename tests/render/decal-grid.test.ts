import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DECAL_PARTS, Decals, DecalBudget, type DecalKind, type DecalOptions } from '../../src/client/render/decals.ts';

function stamp(d: Decals, kind: DecalKind, x = 0, options: Partial<DecalOptions> = {}) {
  return d.add({ kind, position: [x, 0, 0], normal: [0, 1, 0], size: 1, turn: 0, seed: d.version, ...options });
}

test('renew the oldest of three overlapping marks of each eligible kind', () => {
  const d = new Decals();
  for (const kind of ['mud', 'blood', 'scorch', 'soot'] as const) {
    const n = d.count;
    for (let i = 0; i < 8; i++) assert.equal(stamp(d, kind), n + i % 3);
    assert.equal(d.count, n + 3);
    assert.equal(d.data[(n + 1) * DECAL_PARTS + 9], d.version - 1);
  }
  for (const kind of ['bullet', 'crack', 'bloodPool'] as const) {
    const n = d.count;
    for (let i = 0; i < 5; i++) assert.equal(stamp(d, kind), n + i);
  }
});

test('coverage uses the old rotated box, across cell boundaries and on separate floors', () => {
  const d = new Decals();
  for (let i = 0; i < 3; i++) stamp(d, 'mud', -0.1, { turn: Math.PI / 4 });
  assert.equal(stamp(d, 'mud', 0.53), 0);
  assert.equal(stamp(d, 'mud', 0, { position: [0, 1, 0] }), 3);
  assert.equal(stamp(d, 'mud', 0, { normal: [0, -1, 0] }), 4);
  assert.equal(stamp(d, 'mud', 0, { position: [0.36, 0, 0.46] }), 5);
});

test('removed owners and stale cells cannot evict a live stamp', () => {
  const d = new Decals();
  for (let i = 0; i < 3; i++) stamp(d, 'soot', 0, { owner: 'wall' });
  assert.equal(stamp(d, 'soot', 0, { owner: 'door' }), 3);
  d.removeOwner('wall');
  assert.equal(d.data[3 * DECAL_PARTS + 3], 0.5);
  assert.equal(stamp(d, 'soot', 0, { owner: 'wall' }), 4);
  d.clear();
  d.capacity = 4;
  for (let i = 0; i < 3; i++) stamp(d, 'mud');
  d.remove(1);
  assert.equal(stamp(d, 'mud'), 3);
  assert.equal(stamp(d, 'bullet', 25), 0);
  assert.equal(stamp(d, 'mud'), 1);
  assert.equal(stamp(d, 'mud'), 2);
  assert.equal(d.count, 4);
});

test('a stamp can hide beneath two identical later marks until one is removed or reused', () => {
  const d = new Decals();
  d.capacity = 4;
  for (let i = 0; i < 3; i++) stamp(d, 'scorch', 0, { seed: 27 });
  assert.equal(d.covered(0), true);
  assert.equal(d.covered(1), false);
  d.remove(2);
  assert.equal(d.covered(0), false);
  stamp(d, 'scorch', 0, { seed: 28 });
  assert.equal(d.covered(0), false);
  stamp(d, 'bullet', 4);
  assert.equal(d.covered(0), false);
});

test('spend area on newer stamps, fade over a second, keep pools and reset recycled slots', () => {
  const d = new Decals(), b = new DecalBudget();
  d.capacity = 4;
  stamp(d, 'mud'); stamp(d, 'blood'); stamp(d, 'bloodPool'); stamp(d, 'bullet');
  function frame(dt: number, ratio: number) {
    b.begin();
    for (let i = 0; i < d.count; i++) b.consider(d, i, i === 1 ? ratio : 0.8, 1);
    b.finish(d, dt);
    return [0, 1, 2, 3].map((i) => b.alpha(i));
  }
  assert.deepEqual(frame(0.25, 0.8), [0.75, 1, 1, 1]);
  assert.deepEqual(frame(0.75, 0.8), [0, 1, 1, 1]);
  assert.deepEqual(frame(0.5, 0.002), [0.5, 0.5, 1, 1]);
  assert.deepEqual(frame(0.5, 0.8), [0, 1, 1, 1]);
  stamp(d, 'mud', 2);
  assert.deepEqual(frame(0.5, 0.8), [1, 0.5, 1, 1]);
});

test('a stain on either side of a pitched slab stops inside the concrete', async () => {
  const { Quaternion, Vector3 } = await import('three/webgpu');
  const d = new Decals(), yaw = -0.79, pitch = 0.48;
  const n = new Vector3(Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch), Math.cos(yaw) * Math.sin(pitch));
  d.panel = (b, i) => b === 7 && i === 2 ? { kind: 'stair', center: [0, 0, 0], half: [1.3, 0.1, 2.4], yaw, pitch } : undefined;
  for (const kind of ['blood', 'bloodPool', 'mud', 'soot', 'scorch'] as const) {
    for (const side of [-1, 1]) {
      const origin = n.clone().multiplyScalar(0.1 * side);
      const i = stamp(d, kind, 0, { normal: [0, side, 0], position: origin.toArray(), size: 3, owner: 7 * 65536 + 2 });
      const o = i * DECAL_PARTS, q = new Quaternion().fromArray(d.data, o + 4);
      assert.equal(d.data[o + 3], 1.5);
      assert.ok(d.data[o + 11] > 0.1);
      for (const x of [-1.5, 1.5]) for (const y of [-1.5, 1.5]) {
        const back = new Vector3(x, y, -d.data[o + 11]).applyQuaternion(q).add(origin);
        assert.ok(back.dot(n) * side > -0.1);
      }
    }
  }
});
