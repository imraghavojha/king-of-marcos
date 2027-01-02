// He gets out of whatever he drove, and the lens, which hung high behind it, comes to his shoulder: over it or along its side, never through it, never under the road.
import assert from 'node:assert/strict';
import test from 'node:test';
import type * as THREE from 'three/webgpu';
import { BESIDE, doorAt, doorsOf } from '../../shared/boards.ts';
import { newMotion } from '../../shared/movement.ts';
import type { PlayerState, Vec3, VehicleId, VehicleState } from '../../shared/types.ts';
import { outline, vehicleHeight } from '../../shared/vehicle.ts';
import type { World } from '../../sim/world.ts';
import { ChaseCamera } from './camera.ts';

const world = { distance: Infinity, blocked: () => false, groundHeight: () => 0, terrainRay: () => Infinity, ray() {} } as unknown as World, DT = 1 / 60;
for (const kind of ['bus', 'suburban', 'pickup', 'sedan', 'golfCart'] as VehicleId[]) for (const shoulder of [1, -1] as const) test(`out of the ${kind}, lens at his ${shoulder > 0 ? 'right' : 'left'} shoulder`, () => {
  const car = { id: 3, kind, position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, 0], occupants: [0], health: 100, yaw: 0, driveSpeed: 0 } as unknown as VehicleState;
  const [side, fore] = doorsOf(kind, 0)[0], [x, z] = doorAt(car, side, fore, BESIDE), seat: Vec3 = [-0.45, 0.25, kind === 'bus' ? -4.6 : 0];
  const him: PlayerState = { id: 0, character: 'raghav', position: [...seat], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'driving', health: 100, weapon: 'carbine', ammo: 1, reserve: 1, reloading: false, aiming: false, vehicle: 3, ackSeq: 0, motion: newMotion() };
  const lens = { p: [0, 0, 0] as Vec3, fov: 60, near: 0.08, aspect: 16 / 9, position: { fromArray: (a: number[]) => { lens.p = [a[0], a[1], a[2]]; } }, rotation: { set() {} }, updateProjectionMatrix() {}, updateMatrixWorld() {} };
  const camera = new ChaseCamera(); camera.pitch = -0.1; camera.shoulder = shoulder; camera.others = { vehicles: [car], players: [him] };
  // His body as it is drawn on his feet: nothing unusual about it.
  camera.down = { hips: [0, 0.98, 0], head: [0, 1.62, 0], falls: false, outer: [] };
  const picture = () => camera.update(DT, him, him.position, world, lens as unknown as THREE.PerspectiveCamera, him.vehicle === null ? null : kind, false, him.vehicle === null ? null : car);
  for (let t = 0; t < 4; t += DT) picture();
  const high = lens.p[1]; him.vehicle = null; him.position = [x, 0, z]; him.stance = 'stand'; car.occupants = [];
  let last = lens.p, most = 0; for (let t = 0; t < 2; t += DT) {
    picture(); const p = lens.p, o = outline[kind], at = `${t.toFixed(2)} s: ${p.map((v) => v.toFixed(2))}`;
    assert.ok(p[1] > 0.3, `under or on the road, ${at}`); assert.ok(p[1] < high + 0.6, `flies up, ${at}`);
    assert.ok(!(Math.abs(p[0]) < o.wide && -p[2] < o.front && p[2] < o.back && p[1] < vehicleHeight[kind]), `in the ${kind}, ${at}`);
    most = Math.max(most, Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2])); last = p;
  }
  assert.ok(most < 0.45, `${most.toFixed(2)} m in one picture`);
  const far = Math.hypot(lens.p[0] - x, lens.p[1] - 1.6, lens.p[2] - z); assert.ok(far > 2 && far < 3.6 && lens.p[1] > 1.3, `after two seconds it stands ${far.toFixed(1)} m from him, ${lens.p[1].toFixed(2)} m high`);
});
