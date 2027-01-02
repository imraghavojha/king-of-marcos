// The fifth look at driving, 4 `The bowl`: past a mast the lens of the golf cart leapt 4.3 m in and out again, and for five seconds one saw a mast and a basket instead of the cart.
import assert from 'node:assert/strict';
import test from 'node:test';
import type * as THREE from 'three/webgpu';
import { newMotion } from '../../shared/movement.ts';
import type { PlayerState, Vec3, VehicleState } from '../../shared/types.ts';
import type { World } from '../../sim/world.ts';
import { ChaseCamera } from './camera.ts';

type Block = [number, number, number, number, number, number];
/** He drives past it on a slant at 19 km/h: the longest move of the lens beside the cart in one picture, and the pictures from within a block. */
function drive(blocks: Block[]) {
  const world = { distance: Infinity, blocked: () => false, groundHeight: () => 0, terrainRay: () => Infinity, ray(x: number, y: number, z: number, a: number, b: number, c: number, far = 99) {
    world.distance = Infinity; const o = [x, y, z], d = [a, b, c];
    for (const q of blocks) { let near = 0, away = far; for (let k = 0; k < 3; k++) { if (Math.abs(d[k]) < 1e-9) { if (o[k] < q[k] || o[k] > q[k + 3]) away = -1; continue; } const p = (q[k] - o[k]) / d[k], r = (q[k + 3] - o[k]) / d[k]; near = Math.max(near, Math.min(p, r)); away = Math.min(away, Math.max(p, r)); } if (away >= near && near < world.distance) world.distance = near; }
  } };
  let eye: Vec3 = [0, 0, 0]; const lens = { fov: 60, near: 0.08, aspect: 16 / 9, position: { fromArray: (a: number[]) => { eye = [a[0], a[1], a[2]]; } }, rotation: { set() {} }, updateProjectionMatrix() {}, updateMatrixWorld() {} };
  const car = { id: 3, kind: 'golfCart', position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [1.5, 0, -5], occupants: [0], health: 100, yaw: 0, driveSpeed: 5 } as unknown as VehicleState;
  const him: PlayerState = { id: 0, character: 'raghav', position: [0, 0, 0], velocity: [1.5, 0, -5], yaw: 0, pitch: 0, stance: 'driving', health: 100, weapon: 'carbine', ammo: 1, reserve: 1, reloading: false, aiming: false, vehicle: 3, ackSeq: 0, motion: newMotion() };
  const camera = new ChaseCamera(); camera.taped = true; camera.yaw = 0; camera.pitch = -0.2; camera.others = { vehicles: [car], players: [him] };
  let last: Vec3 | null = null, most = 0, within = 0;
  for (let t = 0; t < 5; t += 1 / 60) {
    car.position = [-3 + 1.5 * t, 0, -5 * t]; him.position = [car.position[0] - 0.2, 0.1, car.position[2]];
    camera.update(1 / 60, him, him.position, world as unknown as World, lens as unknown as THREE.PerspectiveCamera, 'golfCart', false, car); if (t < 1) continue;
    const at: Vec3 = [eye[0] - car.position[0], eye[1] - car.position[1], eye[2] - car.position[2]]; if (last) most = Math.max(most, Math.hypot(at[0] - last[0], at[1] - last[1], at[2] - last[2])); last = at;
    if (blocks.some((q) => eye.every((v, k) => v > q[k] && v < q[k + 3]))) within++;
  }
  return { most, within };
}
const MAST: Block = [-0.15, 0, -10.15, 0.15, 9, -9.85];
test('past a mast and past two: it goes by between the lens and the cart', () => { for (const blocks of [[MAST], [MAST, [-1.4, 0, -6.15, -1.1, 9, -5.85] as Block]]) { const { most, within } = drive(blocks); assert.ok(most < 0.4, `${most.toFixed(1)} m in one picture`); assert.equal(within, 0); } });
test('a house between them is no mast: the lens comes in before it', () => { const { most } = drive([[-9, 0, -12, 0.5, 9, -8]]); assert.ok(most > 1.5, 'the lens looks through a house'); });
