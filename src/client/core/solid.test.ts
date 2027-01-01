// The picture never begins inside anything: a wall whose end sweeps between him and the lens, somebody in the car, a man at the corner of the picture.
import assert from 'node:assert/strict';
import test from 'node:test';
import type * as THREE from 'three/webgpu';
import { newMotion } from '../../shared/movement.ts';
import type { PlayerState, SoldierView, Vec3, VehicleState } from '../../shared/types.ts';
import type { World } from '../../sim/world.ts';
import { direction } from './aim.ts';
import { ChaseCamera, LENS } from './camera.ts';
import { drawn } from './leaves.ts';
import { inCar, inMan, inside, sunk } from './solid.ts';

const man = (more: Partial<PlayerState> = {}): PlayerState => ({ id: 0, character: 'raghav', position: [0, 0, 0], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'carbine', ammo: 1, reserve: 1, reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion(), ...more });
/** Walls as the town has them: x from, to, z from, to, top. */
type Box = [number, number, number, number, number];
const town = (list: Box[]): World => {
  const boxes = list.map((b) => ({ b: 1, c: 1, s: 0, cp: 1, sp: 0, panel: { kind: 'wall', build: 'brick', yaw: 0, pitch: 0, center: [(b[0] + b[1]) / 2, b[4] / 2, (b[2] + b[3]) / 2], half: [(b[1] - b[0]) / 2, b[4] / 2, (b[3] - b[2]) / 2] } }));
  const hit = (x: number, y: number, z: number, r = 0, h = 0.001) => list.some((b) => y < b[4] && y + h > 0 && x > b[0] - r && x < b[1] + r && z > b[2] - r && z < b[3] + r);
  return { distance: Infinity, boxes, underfoot: () => boxes.map((_, i) => i), active: () => true, blocked: hit, groundHeight: () => 0, terrainRay: () => Infinity,
    // From inside a wall a ray does not meet it, as in the town.
    ray(this: { distance: number }, x: number, y: number, z: number, dx: number, dy: number, dz: number, far: number) { this.distance = Infinity; let was = hit(x, y, z); for (let t = 0.01; t < far; t += 0.01) { const now = hit(x + dx * t, y + dy * t, z + dz * t); if (now && !was) { this.distance = t; return; } was = now; } } } as unknown as World;
};
class Lens { p: Vec3 = [0, 0, 0]; r = [0, 0]; fov = 60; near = 0.08; position = { fromArray: (a: number[]) => { this.p = [a[0], a[1], a[2]]; } }; rotation = { set: (x: number, y: number) => { this.r = [x, y]; } }; updateProjectionMatrix() {} updateMatrixWorld() {} }
/** Corners, edges and the middle of the plane the picture begins on. */
function plane(l: Lens): Vec3[] {
  const f = direction(l.r[1], l.r[0]), rx = Math.cos(l.r[1]), rz = -Math.sin(l.r[1]), up: Vec3 = [-rz * f[1], rz * f[0] - rx * f[2], rx * f[1]], tan = Math.tan((l.fov * Math.PI) / 360), out: Vec3[] = [];
  for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const X = a * tan * 1.78 * l.near, Y = b * tan * l.near; out.push([l.p[0] + f[0] * l.near + rx * X + up[0] * Y, l.p[1] + f[1] * l.near + up[1] * Y, l.p[2] + f[2] * l.near + rz * X + up[2] * Y]); } return out;
}
/** He runs through a door in a wall 0.3 m thick and the view swings round: pictures that begin in the wall, and the largest way of the lens against him from one picture to the next. */
function door(cleans: boolean, turn: number) {
  const walls: Box[] = [[-6, -0.55, 0, 0.3, 3], [0.55, 6, 0, 0.3, 3]], w = town(walls), cam = new ChaseCamera(), lens = new Lens(), p = man({ velocity: [0, 0, -4] }); cam.cleans = cleans; cam.pitch = -0.08; let cut = 0, leap = 0, was: Vec3 | null = null;
  for (let t = 0; t < 2.2; t += 1 / 60) {
    const z = Math.max(-2.2, 2.5 - 4 * t), at: Vec3 = [0, 0, z]; p.position = at; p.velocity = [0, 0, z > -2.2 ? -4 : 0]; if (t > 0.7 && t < 0.7 + 1.6 / Math.abs(turn)) cam.yaw += turn / 60; cam.update(1 / 60, p, at, w, lens as unknown as THREE.PerspectiveCamera);
    if (plane(lens).some((q) => walls.some((b) => q[0] > b[0] && q[0] < b[1] && q[2] > b[2] && q[2] < b[3] && q[1] < b[4]))) cut++; const off = lens.p.map((v, i) => v - at[i]) as Vec3; if (was) leap = Math.max(leap, Math.hypot(...off.map((v, i) => v - was![i]))); was = off;
  } return { cut, leap };
}
test('through a door with the view swinging round the picture never begins in the wall, and the lens leaps no further for it', () => {
  let before = 0; for (const turn of [3, -3, 5, -5]) { const old = door(false, turn), now = door(true, turn); before += old.cut; assert.equal(now.cut, 0, `turn ${turn}: ${now.cut} pictures begin in the wall, ${old.cut} before`); assert.ok(now.leap < old.leap + 0.75, `turn ${turn}: leaps ${now.leap.toFixed(2)} m, ${old.leap.toFixed(2)} before`); } assert.ok(LENS.way === 'arm' /* It is as wide as its picture where that begins and needs no cleaning. */ || before > 3, `without it there are such pictures: ${before}`);
});
test('a slab is as thick as it is drawn, and a door that stands open counts', () => {
  const w = town([[-1, 1, 0, 0.3, 2]]); assert.ok(inside(w, [0, 1, 0.15])); assert.ok(!inside(w, [0, 1, 0.34])); assert.ok(!inside(w, [0, 2.1, 0.15])); assert.ok(!inside(w, [1.1, 1, 0.15]));
  drawn([{ model: 'door', position: [5, 0, 5], yaw: 0 }]); assert.ok(inside(w, [5.5, 1, 5])); assert.ok(!inside(w, [5.5, 1, 5.2])); drawn([]); assert.ok(!inside(w, [5.5, 1, 5]));
});
test('a car with somebody in it, a soldier, a horse, one of the stage; and the ground, but not in a cellar', () => {
  const car = (occupants: (number | null)[], v = 0) => [{ id: 1, kind: 'pickup', position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, v], occupants }] as unknown as VehicleState[];
  assert.ok(inCar(car([1]), [0, 1, 0], false)); assert.ok(!inCar(car([null]), [0, 1, 0], false), 'an empty one goes away for the lens'); assert.ok(inCar(car([null]), [0, 1, 0], true), 'but not for him who drives'); assert.ok(inCar(car([null], 9), [0, 1, 0], false)); assert.ok(!inCar(car([1]), [0, 2.2, 0], false));
  const men = { count: 2, x: [0, 5], y: [0, 0], z: [0, 0], flags: [0, 8], anim: [0, 0] } as unknown as SoldierView; assert.ok(inMan(men, [0.2, 1.5, 0], 9)); assert.ok(!inMan(men, [0.4, 1.5, 0], 9)); assert.ok(inMan(men, [5.7, 1.2, 0], 9), 'a horse is longer'); assert.ok(!inMan(men, [0, 1.5, 0], 0), 'who lies dead stands nowhere');
  drawn([{ model: 'actor', position: [9, 0, 9] }]); assert.ok(inMan(null, [9.1, 1, 9], 9)); drawn([]); assert.ok(!inMan(null, [9.1, 1, 9], 9));
  const hill = { ground: { terrainHeight: (x: number) => (x > 2 ? 2 : 0) }, terrainRay: () => Infinity } as unknown as World; assert.ok(sunk(hill, [0, 1.2, 0], [3, 1.5, 0])); assert.ok(!sunk(hill, [0, 1.2, 0], [3, 2.5, 0])); assert.ok(!sunk(hill, [3, 1.2, 0], [4, 1.5, 0]), 'he is in the cellar himself');
});
/** He walks slowly past the end of a wall that stands between him and the lens. How often the lens goes aside and is back in one of the next two pictures, against where it stands without that. */
function past(thick: number, z: number, yaw: number, pitch: number, speed: number, gap = 9) {
  const w = town([[-6, 0, z, z + thick, 3], [gap, 9, z, z + thick, 3]]), cam = new ChaseCamera(), lens = new Lens(), p = man({ velocity: [speed, 0, 0] }), offs: Vec3[] = []; cam.yaw = yaw; cam.pitch = pitch; let shakes = 0;
  for (let t = 0; t < 2.4 / Math.abs(speed); t += 1 / 60) {
    const at: Vec3 = [-Math.sign(speed) * 1.2 + speed * t, 0, 0]; p.position = at; cam.update(1 / 60, p, at, w, lens as unknown as THREE.PerspectiveCamera); offs.push(lens.p.map((v, i) => v - cam.position[i]) as Vec3);
    const [a, b, c] = offs.slice(-3); if (c && Math.hypot(...b.map((v, i) => v - a[i])) > 0.05 && Math.hypot(...c.map((v, i) => v - b[i])) > 0.05 && Math.hypot(...c.map((v, i) => v - a[i])) < 0.03) shakes++;
  } return shakes;
}
test('past the end of a wall the lens steps aside once and not to and fro', () => {
  // Found by chance among 730 such walks: in each of these it went to and fro before (thickness, how far behind him, view, speed, width of the opening).
  const walks = [[0.12,0.82,-0.58,-0.19,0.52,1.3], [0.29,0.87,0.19,0.01,0.56,0.49], [0.09,1.18,-0.65,-0.21,0.96,0.7], [0.18,0.8,-0.35,-0.19,-0.81,0.83], [0.1,0.66,0.08,-0.14,0.9,0.48], [0.26,0.62,0.09,-0.27,0.88,0.7], [0.21,0.72,-0.54,-0.15,-1.43,0.9], [0.28,0.82,-0.51,-0.12,-0.45,9], [0.27,1.09,-0.6,-0.02,0.44,9], [0.35,1.05,0.33,-0.22,-0.59,1.16], [0.23,0.99,0.64,-0.21,0.88,9], [0.22,0.78,-0.51,-0.17,-1.16,0.54], [0.35,0.64,0.15,0.02,0.74,1.37], [0.15,0.71,-0.67,0.05,1.53,0.47], [0.12,0.88,-0.67,-0.18,1.16,1.53], [0.27,1.11,0.4,-0.31,1.54,0.49], [0.1,0.82,0.24,-0.23,-1.39,1.27], [0.37,1.37,-0.57,-0.24,-1.53,0.55]] as const;
  for (const walk of walks) assert.equal(past(...(walk as unknown as [number, number, number, number, number, number])), 0, `to and fro: ${walk.join(' ')}`);
});
