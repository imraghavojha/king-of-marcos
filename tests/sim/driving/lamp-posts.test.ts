// Seen by the second reviewer: a street lamp stops a bus like a rock. It is a tube of steel on four bolts that are made to break, and weighs less than the man at the wheel thinks.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Box3, type Mesh, Quaternion, Scene, Vector3 } from 'three/webgpu';
import { Posts } from '../../../src/client/lean/posts.ts';
import { fallen, type Hit } from '../../../src/client/world/terrain/fallen.ts';
import { stepVehicle } from '../../../src/shared/vehicle.ts';
import { Game } from '../../../src/sim/index.ts';
import { World } from '../../../src/sim/world.ts';
import type { VehicleId } from '../../../src/shared/types.ts';
import { roundThings } from '../../../src/shared/trunks.ts';
import { arena, building, config, wall } from '../arenas.ts';
import { keys } from './both.ts';

const NAMES = ['traffic light', 'power pole', 'street lamp', 'hydrant', 'street sign', 'lamp post', 'parking meter'], far = wall([90, 1.5, 90]);
const none = () => { const b = new ArrayBuffer(16); new Uint32Array(b).set([0x54474556, 0, 6, 0]); return b; };
const post = (kind: number, x = 0.2, z = -6) => new Float32Array([x, 0, z, 1, 0, kind, 0, 0]);
/** At this pace into one post, with the driver's own machine beside it. */
function drive(kind: VehicleId, what: number, kmh: number, ticks = 45) {
  const g = new Game(config(3), { mission: arena({ setup: [{ vehicle: kind, at: [0, 0, 0] }] } as never), trunks: none(), props: post(what).buffer, buildings: [building(far)] }), p = g.s.players[0], v = g.s.vehicles[0];
  g.tick(); p.vehicle = 0; p.stance = 'driving'; v.occupants = [0]; v.speed = v.driveSpeed = kmh / 3.6; v.velocity = [0, 0, -kmh / 3.6];
  const W = new World([building(far)]); W.installTrees(none(), post(what).buffer); let apart = 0;
  for (let t = 0; t < ticks; t++) {
    const f = keys({ seq: t + 1, moveY: 0.2 }); W.syncTrees([...g.s.felled]); const own = stepVehicle(structuredClone(v), f, W as never, () => {}).position; g.input(0, f); g.tick();
    apart = Math.max(apart, Math.hypot(own[0] - v.position[0], own[2] - v.position[2]));
  }
  return { z: v.position[2], felled: g.s.felled.length / 2, speed: Math.abs(v.speed) * 3.6, apart, health: v.health };
}
for (const what of [2, 3, 4, 5, 6]) for (const kind of ['sedan', 'bus'] as const) test(`${NAMES[what]}: a ${kind} at 50 km/h breaks it off and goes on, and his own machine expects the same`, () => {
  const o = drive(kind, what, 50);
  assert.equal(o.felled, 1, `it stands, and the car at ${o.z.toFixed(1)}`); assert.ok(o.z < -9, `it came to ${o.z.toFixed(1)}`); assert.ok(o.apart < 1e-6, `${o.apart} m apart`);
});
test('a mast of a traffic light and a power pole hold, and nobody pushes a street lamp over at walking pace', () => {
  for (const what of [0, 1]) { const o = drive('bus', what, 50); assert.equal(o.felled, 0); assert.ok(o.z > -4.5, `${NAMES[what]}: ${o.z}`); }
  const slow = drive('sedan', 2, 10, 60); assert.equal(slow.felled, 0);
});
test('the picture: in a second it lies flat on the ground beside the lane, whichever way it stood and the ground slopes, and never on the road of the car', () => {
  const turn = new Quaternion(), foot = new Vector3(), v = new Vector3(), high = [0, 0, 8, 0.83, 3.9, 4.95, 1.4];
  for (const kind of [2, 3, 4, 5, 6]) for (let k = 0; k < 8; k++) for (const off of [-0.9, 0.4]) for (const tilt of [0, 0.08]) {
    const u = Math.cos(k * 0.8), w = Math.sin(k * 0.8), toward = k * 1.1, dx = Math.sin(toward), dz = Math.cos(toward), ground = (x: number, z: number) => tilt * x + 3;
    const data = new Float32Array([10, ground(10, 20), 20, u, w, kind, 0, 1]), hit: Hit = { toward, x: 10 - dx * 3 + dz * off, z: 20 - dz * 3 - dx * off };
    assert.ok(!fallen(data, 0, hit, 0, ground, turn, foot)); assert.ok(foot.distanceTo(v.set(10, ground(10, 20), 20)) < 1e-3 && Math.abs(turn.w) > 0.999999, 'it stands at first');
    assert.ok(fallen(data, 0, hit, 1.1, ground, turn, foot));
    for (let h = 0; h <= 1; h += 0.25) {
      v.set(0, high[kind] * h, 0).applyQuaternion(turn).add(foot); const up = v.y - ground(v.x, v.z), beside = Math.abs((v.x - hit.x) * -dz + (v.z - hit.z) * dx);
      assert.ok(up > 0.05 && up < 0.3, `${NAMES[kind]}, ${h}: ${up.toFixed(2)} m over the ground`); assert.ok(beside > 1.45, `${NAMES[kind]}, ${h}: ${beside.toFixed(2)} m from the middle of the lane`);
    }
    // The arm with the lamp, two metres out, sticks neither in the ground nor in the air.
    if (kind === 2) { v.set(2.2 * w, 7.9, -2.2 * u).applyQuaternion(turn).add(foot); const up = v.y - ground(v.x, v.z); assert.ok(up > -0.1 && up < 0.5, `the lamp ${up.toFixed(2)} m over the ground`); }
  }
});
test('the picture on Low has them too: whatever has a body stands there in its full height, lies when it is down and stands again after a checkpoint', () => {
  const rows = [0, 1, 2, 3, 4, 5, 6].flatMap((kind) => [kind * 12, 2, -20, 1, 0, kind, 0, 1]), props = new Float32Array(rows), trees = roundThings(none(), props.buffer);
  const scene = new Scene(), posts = new Posts(props), ctx = { scene, camera: { position: new Vector3() }, snapshot: { felled: [] as number[], vehicles: [] }, level: { world: { trees, groundHeight: () => 2 } } };
  const high = (x: number) => { const box = new Box3(), v = new Vector3(); for (const o of scene.children as Mesh[]) { o.updateMatrixWorld(); const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (v.fromBufferAttribute(p as never, i).applyMatrix4(o.matrixWorld).x > x - 0.25 && v.x < x + 0.25 && v.z > -20.3 && v.z < -19.7) box.expandByPoint(v); } return box.isEmpty() ? 0 : box.max.y - 2; };
  posts.update(ctx as never, 0.03);
  for (let i = 0; i < 7; i++) assert.ok(high(i * 12) > trees.data[i * 6 + 4] - 0.15, `${NAMES[i]}: seen ${high(i * 12).toFixed(2)} m high, ${trees.data[i * 6 + 4].toFixed(2)} m in the rules`);
  ctx.snapshot.felled = [2, 0]; for (let t = 0; t < 60; t++) posts.update(ctx as never, 0.03);
  assert.ok(high(24) < 0.6, `the lamp is down, and ${high(24).toFixed(2)} m of it stand`); assert.ok(high(36) > 0.6);
  ctx.snapshot.felled = []; posts.update(ctx as never, 0.03); assert.ok(high(24) > 7.8); assert.ok(!scene.children.some((o) => o.name === 'Fallen post'));
});
