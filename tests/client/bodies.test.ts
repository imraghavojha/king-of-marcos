import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera } from 'three/webgpu';
import { ANIMS } from '../../src/shared/constants.ts';
import type { Snapshot, Vec3 } from '../../src/shared/types.ts';
import { bodies, off } from '../../src/client/ui/bodies.ts';

// The mark of the way does not stand on his own head or on somebody's chest (docs/evidence/review-menus-1.md, fault 9).
const W = 1280, H = 720, camera = new PerspectiveCamera(60, W / H, 0.1, 500); camera.position.set(0.5, 1.9, 3.2); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
const me = { id: 1, position: [0, 0, 0] as Vec3, vehicle: null as number | null };
const world = (men: [number, number, number, string?][] = [], more: object = {}) => ({ players: [], people: [], soldiers: { count: men.length, x: men.map((m) => m[0]), y: men.map((m) => m[1]), z: men.map((m) => m[2]), anim: men.map((m) => ANIMS.indexOf((m[3] ?? 'idle') as never)), unit: men.map(() => 0) }, ...more }) as unknown as Snapshot;
const hits = (x: number, y: number, all: ReturnType<typeof bodies>) => all.some((b) => x + 28 > b.left && x - 28 < b.right && y + 42 > b.top && y - 12 < b.bottom);
const put = (x: number, y: number, all: ReturnType<typeof bodies>) => off(x, y, 28, 12, 42, all, 60, W);

test('over his own head, and where nobody stands it stays where it is', () => {
  const all = bodies(camera, world(), me, 60, W, H), [b] = all; assert.equal(all.length, 1); assert.ok(b.top > 200 && b.bottom > b.top + 300, JSON.stringify(b));
  const x = (b.left + b.right) / 2, [px, py] = put(x, b.top + 20, all); assert.equal(px, x); assert.ok(py < b.top - 42 && !hits(px, py, all));
  assert.deepEqual(put(b.right + 60, b.top, all), [b.right + 60, b.top]);
});
test('over the soldier before him, not for one behind the place, one far off or one who lies dead', () => {
  const near = bodies(camera, world([[2, 0, -8]]), me, 60, W, H); assert.equal(near.length, 2);
  const b = near[1], y = (b.top + b.bottom) / 2, [px, py] = put((b.left + b.right) / 2, y, near); assert.ok(!hits(px, py, near), `${px} ${py}`);
  assert.equal(bodies(camera, world([[2, 0, -15]]), me, 6, W, H).length, 1); assert.equal(bodies(camera, world([[2, 0, -45]]), me, 90, W, H).length, 1); assert.equal(bodies(camera, world([[2, 0, -8, 'death']]), me, 60, W, H).length, 1);
});
test('beside whoever stands so near that over him is out of the picture, and never out of it in a crowd', () => {
  const close = [{ left: 500, right: 800, top: 10, bottom: 720 }]; assert.deepEqual(put(600, 300, close), [468, 300]); assert.deepEqual(put(760, 300, close), [832, 300]);
  assert.deepEqual(put(600, 300, [{ left: -50, right: 1400, top: 10, bottom: 720 }]), [600, 60]);
  const crowd = bodies(camera, world(Array.from({ length: 200 }, (_, i) => [(i % 20) - 10, 0, -4 - Math.floor(i / 20)] as [number, number, number])), me, 60, W, H);
  for (let x = 40; x < W; x += 50) { const [px, py] = put(x, 330, crowd); assert.ok(px >= 28 && px <= W - 28 && py >= 60 && py <= 330, `${x}: ${px} ${py}`); }
});
test('a friend has his name over his head, and nobody in a car is counted', () => {
  const friend = { id: 2, position: [1.5, 0, -6], vehicle: null, stance: 'stand', health: 100 };
  const [, plain] = bodies(camera, world([], { people: [{ position: friend.position }] }), me, 60, W, H), [, named] = bodies(camera, world([], { players: [friend] }), me, 60, W, H);
  assert.ok(Math.abs(plain.top - named.top - 24) < 0.01); assert.equal(bodies(camera, world([], { players: [{ ...friend, vehicle: 3 }] }), { ...me, vehicle: 3 }, 60, W, H).length, 0);
});
