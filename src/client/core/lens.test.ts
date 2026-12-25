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
/** A scene that draws the view to a place high above, second by second. `hand`: the mouse moves at that moment. `over`: when the scene ends. */
function drawn(seconds: number, boxes: Box[] = [], hand = 99, over = 99) {
  const camera = new ChaseCamera(), lens = new Lens(), p = man(), w = world(boxes), up: number[] = []; camera.pitch = -0.08; let moved = false;
  for (let t = 0; t < seconds; t += 1 / 60) { camera.guide = t < over ? { at: [0, 14, -24], pull: 0.8, wider: 0, back: 0 } : null; if (t >= hand && !moved) { moved = true; camera.turn(0, -0.2); } camera.update(1 / 60, p, p.position, w, lens as unknown as THREE.PerspectiveCamera); up.push(camera.pitch); }
  const at = (t: number) => up[Math.min(up.length - 1, Math.round(t * 60))], q = lens.p, f = [Math.sin(lens.r[0]), -Math.cos(lens.r[0])], y = 1.6 - q[1], z = -q[2], ahead = y * f[0] + z * f[1], high = -y * f[1] + z * f[0];
  return { camera, lens, at, /** Where his head is in the picture, -1 at the lower edge. */ head: high / ahead / Math.tan((lens.fov * Math.PI) / 360) };
}
const HIGH = Math.atan2(12.4, 24);
test('a scene lifts the view as far as it needs, softly, and his head stays in the lower third', () => {
  const { at, head, lens } = drawn(4);
  assert.ok(at(4) > HIGH - 0.06, `rises to ${at(4)} of ${HIGH}`); assert.ok(at(0.7) + 0.08 < 0.06, `starts gently: ${at(0.7)}`); assert.ok(at(2.4) > HIGH * 0.8, `takes about a second: ${at(2.4)}`);
  let most = 0, jerk = 0; for (let t = 0.1; t < 4; t += 1 / 60) { const v = (at(t) - at(t - 1 / 60)) * 60, u = (at(t - 1 / 60) - at(t - 2 / 60)) * 60; most = Math.max(most, v); jerk = Math.max(jerk, Math.abs(v - u)); }
  assert.ok(most < 0.6 && jerk < 0.05, `fastest ${most}, change in one picture ${jerk}`); assert.ok(head < -0.33 && head > -0.95, `head at ${head}`); assert.ok(lens.p[1] > 0.3, `lens at ${lens.p[1]}`);
});
test('when the scene is over the view comes down again by itself', () => { const { at } = drawn(8, [], 99, 4); assert.ok(Math.abs(at(8) + 0.08) < 0.01, `${at(8)}`); });
test('whoever moves the mouse has the view at once, and keeps it when the scene is over', () => { const { at } = drawn(5, [], 3, 3.1); assert.ok(Math.abs(at(3.05) - at(2.98) + 0.2) < 0.01, `${at(2.98)} ${at(3.05)}`); assert.ok(Math.abs(at(5) - at(3.05)) < 0.02, `${at(3.05)} ${at(5)}`); });
test('under a ceiling the view stays low', () => {
  // The ceiling: a slab 0.3 thick at 2.7. Boxes stand on the floor, so it is built into the world here.
  const camera = new ChaseCamera(), lens = new Lens(), p = man(), w = world([]) as unknown as { distance: number; ray: (...n: number[]) => void }; camera.pitch = -0.08; camera.guide = { at: [0, 14, -24], pull: 1, wider: 0, back: 0 };
  w.ray = function (_x, y, _z, _dx, dy, _dz, far) { const t = dy > 0 && y < 2.7 ? (2.7 - y) / dy : Infinity; w.distance = t < far ? t : Infinity; };
  for (let t = 0; t < 4; t += 1 / 60) camera.update(1 / 60, p, p.position, w as unknown as World, lens as unknown as THREE.PerspectiveCamera); assert.ok(camera.pitch < 0.26, `${camera.pitch}`);
});

test('in the rows of a stand the lens is over the seats behind him and not under them, and he stays in the picture', () => {
  for (const pitch of [-0.2, 0.05]) for (const turn of [-0.6, 0, 0.6]) {
    const rise = (x: number, z: number) => Math.max(0, z * Math.cos(turn) + x * Math.sin(turn)) * 0.523, camera = new ChaseCamera(), lens = new Lens(), w = { ...world([]), groundHeight: rise } as unknown as World, p = man(); camera.pitch = pitch;
    for (let t = 0; t < 2; t += 1 / 60) camera.update(1 / 60, p, p.position, w, lens as unknown as THREE.PerspectiveCamera);
    assert.ok(lens.p[1] - rise(lens.p[0], lens.p[2]) > 1, `${lens.p[1] - rise(lens.p[0], lens.p[2])} m over the row, pitch ${pitch}, turn ${turn}`); for (const q of [HEAD, HIPS]) assert.ok(sees(lens, q), `he is in the picture, pitch ${pitch}, turn ${turn}`);
  }
});
test('coming down a stairwell the lens is not raised: with the next flight over it, it would look down on his cap', () => {
  const rise = (_x: number, z: number) => Math.max(0, Math.round(z / 0.3) * 0.17), run = (up: (x: number, z: number) => number) => {
    const camera = new ChaseCamera(), lens = new Lens(), w = { ...world([]), groundHeight: up } as unknown as { distance: number; ray: (...n: number[]) => void }, p = man(); camera.pitch = -0.05;
    // The flight above goes up as his own does, 2.9 m over it.
    w.ray = function (_x, y, z, _dx, dy, dz, far) { this.distance = Infinity; for (let t = 0; t < far; t += 0.02) if (y + dy * t > 2.9 + Math.max(0, z + dz * t) * 0.567) { this.distance = t; return; } };
    for (let t = 0; t < 2; t += 1 / 60) camera.update(1 / 60, p, p.position, w as unknown as World, lens as unknown as THREE.PerspectiveCamera); return lens;
  };
  const flat = run(() => 0), stairs = run(rise); assert.ok(stairs.p[1] < flat.p[1] + 0.1, `${stairs.p[1] - flat.p[1]} m higher than on the flat`); assert.ok(sees(stairs, HEAD));
});
