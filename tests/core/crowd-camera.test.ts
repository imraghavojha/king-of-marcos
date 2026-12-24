import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ChaseCamera } from '../../src/client/core/camera.ts';
import { createSim, emptySoldiers } from '../../src/sim/index.ts';
import type { PlayerState, SoldierView, Vec3 } from '../../src/shared/types.ts';

const glass = { fov: 60, position: { fromArray() {} }, rotation: { set() {} }, updateProjectionMatrix() {}, updateMatrixWorld() {} } as never;
const player = async () => structuredClone((await createSim({ mission: 'none', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] })).tick().snapshot.players[0]) as PlayerState;
const crowd = (at: [number, number][], y: number): SoldierView => { const v = emptySoldiers(at.length); v.count = at.length; at.forEach(([x, z], i) => { v.id[i] = i; v.x[i] = x; v.y[i] = y; v.z[i] = z; }); return v; };
const settle = (camera: ChaseCamera, p: PlayerState, at: Vec3) => { for (let i = 0; i < 240; i++) camera.update(1 / 60, p, at, null, glass); };

test('the lens rises over a crowd and comes back down', async () => {
  const p = await player(), at: Vec3 = [0, 0, 0], camera = new ChaseCamera();
  p.aiming = false; p.vehicle = null; p.velocity = [0, 0, 0];
  settle(camera, p, at);
  const alone = camera.position[1];
  camera.army = crowd([[0.8, -1.2]], 0); settle(camera, p, at);
  assert.ok(camera.position[1] - alone < 0.05, 'one man is no crowd');
  camera.army = crowd([[0.4, 1], [-0.6, 1.4], [0.8, 2], [0, 2.6], [1.1, 0.2], [-1, -0.4]], 0); settle(camera, p, at);
  assert.ok(camera.position[1] - alone > 0.8, `rose ${camera.position[1] - alone} m`);
  // The point seven metres ahead stays under the crosshair. The lens itself stands a few steps behind the player.
  const ahead = camera.position[1] - Math.tan(camera.tip) * (7 + Math.hypot(camera.position[0], camera.position[2]));
  assert.ok(Math.abs(ahead - alone) < 0.1, `${ahead} against ${alone}`);
  assert.equal(camera.pitch, 0, 'where the player means to look is his own');
  camera.army = null; settle(camera, p, at);
  assert.ok(Math.abs(camera.position[1] - alone) < 0.02);
});
