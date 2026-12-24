// He stays in the picture: with a wall at his back, behind a car, a horse, a low wall or somebody who kneels before the lens.
import assert from 'node:assert/strict';
import test from 'node:test';
import type * as THREE from 'three/webgpu';
import { newMotion } from '../../shared/movement.ts';
import type { PlayerState, Vec3, VehicleState } from '../../shared/types.ts';
import type { World } from '../../sim/world.ts';
import { ChaseCamera } from './camera.ts';
import { settings } from './settings.ts';

const man = (more: Partial<PlayerState> = {}): PlayerState => ({ id: 0, character: 'raghav', position: [0, 0, 0], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'carbine', ammo: 1, reserve: 1, reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion(), ...more });
/** Boxes: x from, to, z from, to, top. He stands at 0 and looks along -z, so the lens is on the side of +z. */
type Box = [number, number, number, number, number];
const world = (boxes: Box[]): World => {
  const solid = (x: number, y: number, z: number, r: number, h: number) => boxes.some((b) => y < b[4] && y + h > 0 && x > b[0] - r && x < b[1] + r && z > b[2] - r && z < b[3] + r);
  return { distance: Infinity, blocked: solid, groundHeight: () => 0, terrainRay: () => Infinity, ray(this: { distance: number }, x: number, y: number, z: number, dx: number, dy: number, dz: number, far: number) { this.distance = Infinity; for (let t = 0; t < far; t += 0.02) if (solid(x + dx * t, y + dy * t, z + dz * t, 0, 0.001)) { this.distance = t; return; } } } as unknown as World;
};
class Lens { p: Vec3 = [0, 0, 0]; r = [0, 0]; fov = 60; position = { fromArray: (a: number[]) => { this.p = [a[0], a[1], a[2]]; } }; rotation = { set: (x: number, y: number) => { this.r = [x, y]; } }; updateProjectionMatrix() {} updateMatrixWorld() {} }
function after(seconds: number, boxes: Box[], me: Partial<PlayerState> = {}, set: (c: ChaseCamera) => void = () => {}) {
  const camera = new ChaseCamera(), lens = new Lens(), p = man(me), w = world(boxes); camera.pitch = -0.08; set(camera);
  for (let t = 0; t < seconds; t += 1 / 60) camera.update(1 / 60, p, p.position, w, lens as unknown as THREE.PerspectiveCamera); return { camera, lens };
}
/** Is this point in the frame, and nothing of the boxes before it? */
function sees(lens: Lens, q: Vec3, boxes: Box[] = []) {
  const x = q[0] - lens.p[0], y = q[1] - lens.p[1], z = q[2] - lens.p[2], c = Math.cos(lens.r[0]), s = Math.sin(lens.r[0]), depth = -z * c + y * s, Y = y * c + z * s, tan = Math.tan((lens.fov * Math.PI) / 360); if (depth < 0.09 || Math.abs(x) > depth * tan * 1.78 || Math.abs(Y) > depth * tan) return false;
  for (let k = 0.02; k < 0.97; k += 0.01) { const X = lens.p[0] + x * k, H = lens.p[1] + y * k, Z = lens.p[2] + z * k; if (boxes.some((b) => X > b[0] && X < b[1] && Z > b[2] && Z < b[3] && H > 0 && H < b[4])) return false; } return true;
}
const HEAD: Vec3 = [0, 1.64, 0], HIPS: Vec3 = [0, 0.98, 0], SHOULDER: Vec3 = [0.19, 1.42, 0];

test('with room behind him the lens is where it was', () => { const { lens } = after(2, []); assert.ok(lens.p[2] > 2.9 && lens.p[2] < 3.2 && Math.abs(lens.p[0] - 0.5) < 0.02 && Math.abs(lens.fov - settings.fov) < 0.1, `lens ${lens.p} fov ${lens.fov}`); });
test('a wall at his back: his head stays in the picture, and the middle of it stays free', () => {
  for (const back of [0.32, 0.5, 0.8, 1.2]) for (const aiming of [false, true]) {
    const wall: Box = [-9, 9, back, back + 0.3, 3], { lens } = after(2, [wall], { aiming }); assert.ok(lens.p[2] < back, `the lens stands in the wall, ${back}`);
    assert.ok(sees(lens, back < 0.4 && aiming ? [0.05, 1.6, -0.05] : HEAD), `wall ${back} m behind him, aiming ${aiming}: lens ${lens.p.map((v) => v.toFixed(2))} fov ${lens.fov.toFixed(0)}`); assert.ok(lens.p[0] > 0.12, 'he is not before the crosshair');
  }
});
test('a low wall and a car roof between them: the lens rises until it sees his hips, and comes down again', () => {
  const low: Box = [-4, 4, 1.1, 1.3, 1.25], { lens, camera } = after(1.5, [low]); assert.ok(sees(lens, HIPS, [low]), `lens ${lens.p.map((v) => v.toFixed(2))}`); assert.ok(lens.p[1] < 2.9);
  const quick = after(0.2, [low]).lens; assert.ok(quick.p[1] < 1.95, 'not for something that is gone in a fifth of a second');
  for (let t = 0; t < 2; t += 1 / 60) camera.update(1 / 60, man(), [0, 0, 0], world([]), lens as unknown as THREE.PerspectiveCamera); assert.ok(lens.p[1] < 1.95, 'down again');
});
test('a horse, a friend or somebody who waits before the lens: it comes in front of them', () => {
  const horse = { id: 1, kind: 'horse', position: [0.3, 0, 2], rotation: [0, Math.SQRT1_2, 0, Math.SQRT1_2], velocity: [0, 0, 0], occupants: [] } as unknown as VehicleState;
  const back = (others: NonNullable<ChaseCamera['others']>) => after(1.5, [], {}, (c) => { c.others = others; }).lens.p[2], rider = back({ vehicles: [horse], players: [] }), friend = back({ vehicles: [], players: [man({ id: 1, position: [0.2, 0, 1.8] })] }), waits = back({ vehicles: [], players: [], people: [{ position: [0.2, 0, 1.8] }] }), alone = back({ vehicles: [], players: [man()] });
  assert.ok(rider < 1.8, `horse: ${rider}`); assert.ok(friend < 1.5, `friend: ${friend}`); assert.ok(waits < 1.5, `somebody: ${waits}`); assert.ok(alone > 2.9, `he himself: ${alone}`);
});
test('a big moment high up lifts the view until one sees it, slowly, and never straight up', () => {
  const { camera } = after(4, [], {}, (c) => { c.guide = { at: [0, 14, -10], pull: 1, wider: 0, back: 0 }; }); assert.ok(camera.pitch > 0.5 && camera.pitch <= 0.6, `${camera.pitch}`);
  const soon = after(0.5, [], {}, (c) => { c.guide = { at: [0, 14, -10], pull: 1, wider: 0, back: 0 }; }).camera; assert.ok(soon.pitch < 0.3, `${soon.pitch} after half a second`);
});
