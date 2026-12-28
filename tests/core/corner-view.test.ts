import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera } from 'three/webgpu';
import { ChaseCamera } from '../../src/client/core/camera.ts';
import { createSim } from '../../src/sim/index.ts';
import type { World } from '../../src/sim/world.ts';
import type { PlayerState, Vec3 } from '../../src/shared/types.ts';

test('a wall parallel to either shoulder clears the inner third within half a second', async () => {
  const sim = await createSim({ mission: 'none', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] });
  const player = structuredClone(sim.tick().snapshot.players[0]) as PlayerState;
  const at: Vec3 = [0, 0, 0];
  player.position = at; player.aiming = false; player.vehicle = null; player.velocity = [0, 0, 0];
  for (const side of [-1, 1] as const) for (const hz of [30, 60]) {
    let wall = Infinity;
    const room = {
      distance: 0,
      ray(x: number, _y: number, _z: number, dx: number, _dy: number, _dz: number, limit: number) {
        this.distance = dx * side > 0 ? Math.min(limit, (wall - x * side) / (dx * side)) : limit;
      },
      blocked: (x: number, _y: number, _z: number, r: number) => x * side + r >= wall,
      groundHeight: () => 0,
      terrainRay: (_o: Vec3, _d: Vec3, limit: number) => limit,
    };
    const camera = new PerspectiveCamera(56, 1.6, 0.1, 500), view = new ChaseCamera();
    view.shoulder = side;
    const move = () => view.update(1 / hz, player, at, room as unknown as World, camera);
    const coverage = () => {
      const width = Math.tan(camera.fov * Math.PI / 360) * camera.aspect * camera.position.z;
      return (1 - (wall - side * camera.position.x) / width) * 0.5;
    };
    for (let i = 0; i < hz * 2; i++) move();
    wall = 1.14;
    assert.ok(coverage() > 1 / 3);
    for (let i = 0; i < hz * 2; i++) {
      move();
      if (i >= hz / 2) assert.ok(coverage() <= 1 / 3, `side ${side}, frame ${i} at ${hz} Hz: ${coverage()}`);
    }
    // Still too close behind his head. Wait for the opposite shoulder,
    // then make sure he gets his own side back when the wall ends.
    wall = 0.55;
    for (let i = 0; i < hz * 2; i++) {
      move();
      if (i >= hz / 2) assert.ok(coverage() <= 1 / 3, `close wall, side ${side}, frame ${i} at ${hz} Hz: ${coverage()}`);
    }
    assert.ok(camera.position.x * side < 0);
    wall = Infinity;
    player.velocity = [0, 0, -2];
    for (let i = 0; i < hz * 2; i++) move();
    assert.ok(camera.position.x * side > 0.4);
    player.velocity = [0, 0, 0];
    assert.equal(view.yaw, 0);
    assert.equal(view.shoulder, side);
  }
});
