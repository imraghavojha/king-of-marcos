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

/** A lens, he and one vehicle, nothing else; `where` puts both, 60 pictures a second. */
function film(kind: VehicleId, secs: number, where: (t: number, him: PlayerState, car: VehicleState) => void, see: (t: number, lens: Vec3, him: PlayerState, turn: [number, number]) => void, yaw = 0, pitch = -0.2) {
  const car = { id: 3, kind, position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, 0], occupants: [], health: 100, yaw: 0, driveSpeed: 0 } as unknown as VehicleState;
  const him: PlayerState = { id: 0, character: 'raghav', position: [0, 0, 0], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'carbine', ammo: 1, reserve: 1, reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion() };
  let eye: Vec3 = [0, 0, 0], turn: [number, number] = [0, 0]; const lens = { fov: 60, near: 0.08, aspect: 16 / 9, position: { fromArray: (a: number[]) => { eye = [a[0], a[1], a[2]]; } }, rotation: { set(x: number, y: number) { turn = [x, y]; } }, updateProjectionMatrix() {}, updateMatrixWorld() {} };
  const camera = new ChaseCamera(); camera.taped = true; camera.yaw = yaw; camera.pitch = pitch; camera.others = { vehicles: [car], players: [him] };
  let last: Vec3 | null = null;
  for (let t = 0; t < secs; t += DT) {
    where(t, him, car); if (last) for (let i = 0; i < 3; i++) him.velocity[i] = (him.position[i] - last[i]) / DT; last = [...him.position];
    camera.down = him.floored ? { hips: [0, 0.2, 0], head: [0, 0.3, 0.6], falls: true, outer: [] } : { hips: [0, 0.98, 0], head: [0, 1.62, 0], falls: false, outer: [] };
    camera.update(DT, him, him.position, { ...world, groundHeight: () => him.position[1] } as unknown as World, lens as unknown as THREE.PerspectiveCamera, him.vehicle === null ? null : kind, false, him.vehicle === null ? null : car); see(t, eye, him, turn);
  }
}
// 13 `out`, the fifth look: on his way to the door from the left side and round the nose one looked through its seats and over its wheel for 1.4 s.
for (const from of ['its left side', 'its nose'] as const) test(`into the bus from ${from}: the lens goes round it with him and never through it`, () => {
  const o = outline.bus, way: [number, number][] = [...(from === 'its nose' ? [] : [[-2.1, 0], [-2.1, -6]] as [number, number][]), [-1.2, -7.2], [1.2, -7.2], [2.1, -6], [2.1, -4.6]], at = (far: number): [number, number] => { for (let i = 1; i < way.length; i++) { const [a, b] = way[i - 1], [c, d] = way[i], l = Math.hypot(c - a, d - b); if (far < l) return [a + ((c - a) * far) / l, b + ((d - b) * far) / l]; far -= l; } return way.at(-1)!; };
  let inside = 0; film('bus', 3.5, (t, him) => { const [x, z] = at(Math.max(0, t - 0.3) * 4.5); him.position = [x, 0, z]; }, (t, p) => { if (Math.abs(p[0]) < o.wide && -p[2] < o.front && p[2] < o.back && p[1] < vehicleHeight.bus) inside++; });
  assert.equal(inside, 0, `${inside} pictures from within`);
});
// 5 `lake`: he lets go of her wheel, and for 2.7 s one saw blue canvas.
test('from the wheel of the boat to his feet: the lens stays under her roof with him', () => {
  let hidden = 0; film('glassBoat', 3, (t, him, car) => { him.position = [-0.55, 0.45, -2.55]; const drives = t < 1; him.vehicle = drives ? 3 : null; him.stance = drives ? 'driving' : 'stand'; him.deck = drives ? undefined : 3; car.occupants = drives ? [0] : []; },
    (t, p, him) => { if (him.vehicle !== null) return; const low = him.position[1] + 1.5, under = 2.36, k = (under - low) / (p[1] - low); if (p[1] <= under || k > 1) return; const x = him.position[0] + (p[0] - him.position[0]) * k, z = him.position[2] + (p[2] - him.position[2]) * k; if (Math.abs(x) < 1.5 && z > -4 && z < 4.2) hidden++; });
  assert.equal(hidden, 0, `${hidden} pictures of canvas`);
});
// 13 `out`, at 50 km/h: the lens stayed eight metres over him and looked ahead, and he lay below the picture for 1.7 s.
test('he falls out of the bus at speed: the lens comes down to him', () => {
  let low = 0, high = 0; film('bus', 4, (t, him, car) => {
    const out = Math.max(0, t - 2), gone = 13 * t; car.position = [0, 0, -gone]; car.velocity = [0, 0, -13]; car.driveSpeed = 13; car.occupants = out ? [] : [0];
    him.vehicle = out ? null : 3; him.stance = out ? 'dive' : 'driving'; him.floored = out ? 60 : undefined; him.position = out ? [2.2, 0, -26 - 4.6 - 9 * Math.min(1, out) + 4.5 * Math.min(1, out) ** 2] : [-0.55, 0.25, -gone - 4.6];
  }, (t, p, him, [pitch, yaw]) => {
    if (t < 2.5) return; const d = [him.position[0] - p[0], him.position[1] + 0.4 - p[1], him.position[2] - p[2]], ahead = (-d[0] * Math.sin(yaw) - d[2] * Math.cos(yaw)), up = Math.atan2(d[1], ahead) - pitch; if (Math.abs(up) > Math.PI / 6) low++; if (t > 3.2) high = Math.max(high, p[1]);
  });
  assert.equal(low, 0, `out of the picture in ${low} pictures`); assert.ok(high < 3.2, `${high.toFixed(1)} m over the road`);
});
