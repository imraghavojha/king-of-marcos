import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aimPoint, anglesTo, direction, soldierRay, steer } from '../../src/client/core/aim.ts';
import { DrivePredictor, Predictor, Stepper } from '../../src/client/core/predict.ts';
import { createSim, emptySoldiers } from '../../src/sim/index.ts';
import { flatWorld } from '../../src/shared/movement.ts';
import { Button, type InputFrame, type Vec3, type VehicleState } from '../../src/shared/types.ts';
import { stepVehicle } from '../../src/shared/vehicle.ts';

const close = (a: number, b: number, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
const frame = (seq: number): InputFrame => ({
  seq, moveX: Math.sin(seq / 9), moveY: Math.cos(seq / 17), yaw: seq / 30, pitch: 0, weaponSlot: 0,
  buttons: (seq % 40 < 20 ? Button.sprint : 0) | (seq % 55 === 0 ? Button.jump : 0) | (seq % 70 === 3 ? Button.crouch : 0),
});

for (const delay of [0, 5]) test(`prediction agrees with the simulation when answers arrive ${delay} steps late`, async () => {
  const sim = await createSim({ mission: 'none', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] });
  const predictor = new Predictor(flatWorld), late: ReturnType<typeof structuredClone>[] = [];
  let worst = 0;
  for (let seq = 1; seq <= 400; seq++) {
    predictor.step(frame(seq));
    sim.input(0, frame(seq));
    late.push(structuredClone(sim.tick().snapshot.players[0]));
    if (late.length > delay) { predictor.answer(late.shift() as never); if (seq > delay + 1) worst = Math.max(worst, predictor.lastError); }
  }
  assert.ok(worst < 1e-6, `worst disagreement was ${worst} m`);
});

test('steering cancels the gap between where the camera looks and where the gun points', () => {
  const world = (x: number, y: number, yaw: number) => [x * Math.cos(yaw) - y * Math.sin(yaw), -x * Math.sin(yaw) - y * Math.cos(yaw)];
  for (const [camera, aim, x, y] of [[0.4, 0.1, 0, 1], [-2.8, 3.1, 0.6, -0.4], [1, 1.5, -1, 0]]) {
    const want = world(x, y, camera), got = world(...steer(x, y, camera, aim), aim);
    close(got[0], want[0]); close(got[1], want[1]);
  }
});

test('angles and direction are inverses', () => {
  for (const [yaw, pitch] of [[0, 0], [1.2, 0.4], [-2.9, -1.1]]) {
    const d = direction(yaw, pitch), back = anglesTo([5, 1, -3], [5 + d[0] * 8, 1 + d[1] * 8, -3 + d[2] * 8]);
    close(back[0], yaw); close(back[1], pitch);
  }
});

test('the crosshair lands on the soldier under it, from an offset camera, and ignores the dead', () => {
  const view = emptySoldiers(2);
  view.count = 2;
  view.z[0] = -20; view.z[1] = -10; view.anim[1] = 21;
  const eye: Vec3 = [0, 1.5, 0], camera: Vec3 = [0.5, 1.8, 2.3], chest: Vec3 = [0, 1.3, -20];
  const [yaw, pitch] = anglesTo(camera, chest), look = direction(yaw, pitch);
  const point = aimPoint(null, view, 21, camera, look, eye);
  close(point[2], -20, 0.05); close(point[0], 0, 0.05);
  assert.equal(soldierRay(view, 21, camera, direction(yaw + 0.2, pitch), 100), Infinity);
});

test('the stepper runs 30 steps a second whatever the frame rate', () => {
  for (const fps of [24, 60, 144]) {
    const stepper = new Stepper();
    let steps = 0;
    for (let i = 0; i < fps * 10; i++) steps += stepper.advance(1 / fps);
    assert.ok(Math.abs(steps - 300) <= 1, `${fps} fps gave ${steps}`);
  }
});

test('the predicted car follows the same path as the server, five steps ahead of its answers', () => {
  const start: VehicleState = { id: 0, kind: 'pickup', position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, 0], steer: 0, wheelSpin: 0, health: 540, occupants: [0] };
  const steer = (seq: number): InputFrame => ({ seq, moveX: Math.sin(seq / 25), moveY: 1, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 });
  const drive = new DrivePredictor(flatWorld), late: VehicleState[] = [];
  let truth = start, worst = 0;
  drive.answer(start, 0);
  for (let seq = 1; seq <= 300; seq++) {
    drive.step(steer(seq));
    truth = stepVehicle(truth, steer(seq), flatWorld);
    late.push(truth);
    if (late.length > 5) drive.answer(late.shift()!, seq - 5);
    const shown = drive.show(1 / 30, 1)!;
    worst = Math.max(worst, Math.hypot(...shown.position.map((v, i) => v - truth.position[i])));
  }
  assert.ok(Math.hypot(...truth.position) > 40, 'the car drove');
  assert.ok(worst < 0.01, `worst gap was ${worst} m`);
});
