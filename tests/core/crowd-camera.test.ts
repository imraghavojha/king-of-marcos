import { before } from '../fixtures/old-lens.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ChaseCamera } from '../../src/client/core/camera.ts';
import { settings } from '../../src/client/core/settings.ts';
import { createSim, emptySoldiers } from '../../src/sim/index.ts';
import type { PlayerState, SoldierView, Vec3 } from '../../src/shared/types.ts';

const glass = { fov: 60, position: { fromArray() {} }, rotation: { set() {} }, updateProjectionMatrix() {}, updateMatrixWorld() {} } as never;
const player = async () => structuredClone((await createSim({ mission: 'none', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] })).tick().snapshot.players[0]) as PlayerState;
const crowd = (at: [number, number][], y: number): SoldierView => { const v = emptySoldiers(at.length); v.count = at.length; at.forEach(([x, z], i) => { v.id[i] = i; v.x[i] = x; v.y[i] = y; v.z[i] = z; }); return v; };
const settle = (camera: ChaseCamera, p: PlayerState, at: Vec3) => { for (let i = 0; i < 240; i++) camera.update(1 / 60, p, at, null, glass); };

before('the lens rises over a crowd and comes back down', async () => {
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

test('over a crowd he himself stays in the picture', async () => {
  const p = await player(), at: Vec3 = [0, 0, 0], camera = new ChaseCamera(); p.aiming = false; p.vehicle = null; p.velocity = [0, 0, 0]; settings.fov = 60;
  let eye = [0, 0, 0], look = 0; const seen = { fov: 60, near: 0.08, aspect: 16 / 9, position: { fromArray(a: number[]) { eye = [...a]; } }, rotation: { set(x: number) { look = x; } }, updateProjectionMatrix() {}, updateMatrixWorld() {} };
  // They close in on him from all sides while the lens still stands low: it comes near for the one behind him, and then rises over them all.
  const men: [number, number][] = [[0.4, 1], [-0.6, 1.4], [0.8, 2], [0, 2.6], [1.1, 0.2], [-1, -0.4]]; let lost = 0;
  for (let i = 0; i < 360; i++) {
    camera.army = i < 60 ? null : crowd(men, 0); camera.update(1 / 60, p, at, null, seen as never); if (i < 60) continue;
    const chest = Math.atan2(eye[1] - 1.25, Math.hypot(eye[0], eye[2])) + look; if (chest > (seen.fov * Math.PI) / 360) lost++;
  }
  assert.ok(lost < 6, `his chest is under the picture for ${(lost / 60).toFixed(2)} s`);
});

before('he aims while the lens is raised over a crowd: his head stays in the narrower picture', async () => {
  const p = await player(), at: Vec3 = [0, 0, 0], camera = new ChaseCamera(); p.aiming = false; p.vehicle = null; p.velocity = [0, 0, 0]; settings.fov = 60;
  let eye = [0, 0, 0], look = 0; const seen = { fov: 60, near: 0.08, aspect: 16 / 9, position: { fromArray(a: number[]) { eye = [...a]; } }, rotation: { set(x: number) { look = x; } }, updateProjectionMatrix() {}, updateMatrixWorld() {} };
  camera.army = crowd([[0.4, 1], [-0.6, 1.4], [0.8, 2], [0, 2.6], [1.1, 0.2], [-1, -0.4]], 0); settle(camera, p, at); const raised = camera.position[1];
  let lost = 0, leaps = 0, was = 0; for (let i = 0; i < 180; i++) {
    p.aiming = i < 120; const old = camera.position[1]; camera.update(1 / 60, p, at, null, seen as never); leaps = Math.max(leaps, Math.abs(camera.position[1] - old));
    // How far his head is under the middle, as a share of half the picture's height.
    const deep = Math.hypot(eye[0], eye[2]), under = Math.tan(Math.atan2(eye[1] - 1.62, deep) + look) / Math.tan((seen.fov * Math.PI) / 360); if (under > 0.95) lost++; was = Math.max(was, under);
    if (i === 60) assert.ok(Math.abs(look - camera.pitch + camera.tip) < 1e-6 && Math.abs(camera.tip) < 0.1, `while he aims the picture is the hand's: ${look}, ${camera.tip}`);
  }
  assert.ok(raised > 2.4, `the crowd had raised it: ${raised}`); assert.equal(lost, 0, `his head was under the picture for ${(lost / 60).toFixed(2)} s, ${was.toFixed(2)} at most`); assert.ok(leaps < 0.18, `and it glides down: ${leaps.toFixed(3)} m in one picture`);
});
