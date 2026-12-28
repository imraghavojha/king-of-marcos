import assert from 'node:assert/strict';
import test from 'node:test';
import { ChaseCamera } from '../../src/client/core/camera.ts';
import { newMotion } from '../../src/shared/movement.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { down, inBed } from '../../content/missions/07-high-water/places.ts';

// Whoever swims in a scene is seen over the water. In the film of 25 December the lens hung a hand above it and the picture began 0.95 m before the lens:
// the water he swam in was left out, and one saw the dry bed.
const level = await levelFor('07-high-water'), g = new Session({ mission: '07-high-water', seed: 5, act: 'lake', players: [{ id: 0, name: '', character: 'raghav' }] }, level()).game;
for (let i = 0; i < 60; i++) g.tick();

/** Two seconds down the river, he lies in it to the chest. */
function swims(low: number) {
  const camera = new ChaseCamera(), w = g.world, lens = { position: { fromArray() {} }, rotation: { set() {} }, fov: 60, near: 0.05, updateProjectionMatrix() {}, updateMatrixWorld() {} };
  let above = Infinity, near = 0;
  for (let t = 0; t < 2; t += 1 / 60) {
    const s = 96 + 9.5 * t, d = down(s), p = inBed(s, 0), top = w.waterHeight(p[0], p[2], -41);
    assert.ok(Number.isFinite(top), 'there is no water in the bed');
    const at: Vec3 = [p[0], top - 0.85, p[2]], ahead = inBed(s + 14, 0);
    const player = { id: 0, position: at, velocity: [d.dx * 9.5, 0, d.dz * 9.5], health: 100, stance: 'dive', vehicle: null, aiming: false, weapon: 'pistol', motion: newMotion(), yaw: 0, stunt: { kind: 'swept', on: 0, u: 0, t: 0, n: 0, face: 0 } };
    if (!t) camera.yaw = Math.atan2(-d.dx, -d.dz);
    camera.guide = { at: [ahead[0], -41.6, ahead[2]], pull: 0.95, wider: 3, back: -0.8, low };
    camera.update(1 / 60, player as never, at, w as never, lens as never, null as never);
    if (t < 1) continue;
    const surface = w.waterHeight(camera.position[0], camera.position[2], camera.position[1] + 1);
    if (Number.isFinite(surface)) above = Math.min(above, camera.position[1] - surface);
    near = Math.max(near, lens.near);
  }
  return { above, near };
}
test('a swimmer in a scene: the lens stands clear of the water, and the picture begins before it', () => {
  const { above, near } = swims(-0.1);
  assert.ok(above > 0.5 && above < 2.2, `${above.toFixed(2)} m over the water`);
  assert.ok(near <= 0.4, `the picture begins at ${near.toFixed(2)} m`);
});
