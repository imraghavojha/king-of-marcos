import test from 'node:test';
import assert from 'node:assert/strict';
import { ChaseCamera } from './camera.ts';
import { newMotion } from '../../shared/movement.ts';

/** Somebody beside a siege tower that stands at the origin with its front towards -z. Where does the lens end up? */
function behind(z: number, yaw: number, anim = 0): number[] {
  const camera = new ChaseCamera(), at = [0.6, 0, z] as [number, number, number];
  camera.army = { count: 1, x: [0], y: [0], z: [0], yaw: [0], anim: [anim], engine: [4], flags: [0] } as never;
  camera.yaw = yaw;
  camera.pitch = 0;
  const lens = { position: { fromArray() {} }, rotation: { set() {} }, fov: 70, updateProjectionMatrix() {}, updateMatrixWorld() {} } as never;
  const player = { id: 0, position: at, velocity: [0, 0, 0], health: 100, stance: 'stand', vehicle: null, aiming: false, weapon: 'knife', motion: newMotion(), yaw } as never;
  for (let k = 0; k < 90; k++) camera.update(1 / 60, player, at, undefined as never, lens, null as never);
  return [...camera.position];
}
test('whoever faces a siege tower is seen from behind, also while he leans against its boards', () => {
  for (const z of [-2.9, -2.5]) {
    const [, , at] = behind(z, Math.PI);
    assert.ok(at < z - 2, `the lens is ${(z - at).toFixed(2)} m behind him at ${z}`);
  }
});
test('the lens does not go through the tower to somebody with his back to it', () => {
  const [, , at] = behind(-3.4, 0);
  assert.ok(at < -2.6, `the lens stands at ${at.toFixed(2)}`);
});
