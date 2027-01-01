// He stays in the picture: with a wall at his back, behind a car, a horse, a low wall or somebody who kneels before the lens.
import { before } from '../../../tests/fixtures/old-lens.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import type * as THREE from 'three/webgpu';
import { newMotion } from '../../shared/movement.ts';
import type { PlayerState, SoldierView, Vec3, VehicleState } from '../../shared/types.ts';
import type { World } from '../../sim/world.ts';
import { ChaseCamera, CLEARS, NEAR, TILT } from './camera.ts';
import { seated } from './leaves.ts';
import { settings } from './settings.ts';

const man = (more: Partial<PlayerState> = {}): PlayerState => ({ id: 0, character: 'raghav', position: [0, 0, 0], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'carbine', ammo: 1, reserve: 1, reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion(), ...more });
/** Boxes: x from, to, z from, to, top. He stands at 0 and looks along -z, so the lens is on the side of +z. */
type Box = [number, number, number, number, number];
const world = (boxes: Box[]): World => {
  const solid = (x: number, y: number, z: number, r: number, h: number) => boxes.some((b) => y < b[4] && y + h > 0 && x > b[0] - r && x < b[1] + r && z > b[2] - r && z < b[3] + r);
  return { distance: Infinity, blocked: solid, groundHeight: () => 0, terrainRay: () => Infinity, ray(this: { distance: number }, x: number, y: number, z: number, dx: number, dy: number, dz: number, far: number) { this.distance = Infinity; for (let t = 0; t < far; t += 0.02) if (solid(x + dx * t, y + dy * t, z + dz * t, 0, 0.001)) { this.distance = t; return; } } } as unknown as World;
};
class Lens { p: Vec3 = [0, 0, 0]; r = [0, 0]; fov = 60; near = 0.08; position = { fromArray: (a: number[]) => { this.p = [a[0], a[1], a[2]]; } }; rotation = { set: (x: number, y: number) => { this.r = [x, y]; } }; updateProjectionMatrix() {} updateMatrixWorld() {} }
function after(seconds: number, boxes: Box[], me: Partial<PlayerState> = {}, set: (c: ChaseCamera) => void = () => {}) {
  const camera = new ChaseCamera(), lens = new Lens(), p = man(me), w = world(boxes); camera.pitch = -0.08; set(camera);
  for (let t = 0; t < seconds; t += 1 / 60) camera.update(1 / 60, p, p.position, w, lens as unknown as THREE.PerspectiveCamera); return { camera, lens };
}
/** Is this point in the frame, and nothing of the boxes before it? */
function sees(lens: Lens, q: Vec3, boxes: Box[] = []) {
  const X_ = q[0] - lens.p[0], Z_ = q[2] - lens.p[2], turn = lens.r[1], y = q[1] - lens.p[1], x = X_ * Math.cos(turn) - Z_ * Math.sin(turn), z = X_ * Math.sin(turn) + Z_ * Math.cos(turn), c = Math.cos(lens.r[0]), s = Math.sin(lens.r[0]), depth = -z * c + y * s, Y = y * c + z * s, tan = Math.tan((lens.fov * Math.PI) / 360); if (depth < 0.09 || Math.abs(x) > depth * tan * 1.78 || Math.abs(Y) > depth * tan) return false;
  for (let k = 0.02; k < 0.97; k += 0.01) { const X = lens.p[0] + X_ * k, H = lens.p[1] + y * k, Z = lens.p[2] + Z_ * k; if (boxes.some((b) => X > b[0] && X < b[1] && Z > b[2] && Z < b[3] && H > 0 && H < b[4])) return false; } return true;
}
/** Aiming, his head bends to the gun and forward: the middle of what tools/characters/locomotion/aims.ts measured in five games. */
const BENT: Vec3 = [0.1, 1.62, -0.14];
const HEAD: Vec3 = [0, 1.64, 0], HIPS: Vec3 = [0, 0.98, 0], SHOULDER: Vec3 = [0.19, 1.42, 0];

test('with room behind him the lens is where it was', () => { const { lens } = after(2, []); assert.ok(lens.p[2] > 2.9 && lens.p[2] < 3.2 && Math.abs(lens.p[0] - 0.5) < 0.02 && Math.abs(lens.fov - settings.fov) < 0.1, `lens ${lens.p} fov ${lens.fov}`); });
// With a wall at his back the lens goes beside him and up, and does not come into him. Aiming, the picture may not turn, so there it does come in to his shoulder.
before('a wall at his back: the lens goes round him and up, keeps its distance, and what he looks at stays in the picture', () => {
  for (const back of [0.32, 0.5, 0.8, 1.2]) for (const aiming of [false, true]) {
    const wall: Box = [-9, 9, back, back + 0.3, 3], { lens } = after(2, [wall], { aiming }); assert.ok(lens.p[2] < back, `the lens stands in the wall, ${back}`);
    assert.ok(sees(lens, aiming ? BENT : HEAD), `wall ${back} m behind him, aiming ${aiming}: lens ${lens.p.map((v) => v.toFixed(2))} fov ${lens.fov.toFixed(0)}`); assert.ok(Math.abs(lens.p[0]) > 0.12, 'he is not before the crosshair');
    if (!aiming) { assert.ok(Math.hypot(lens.p[0], lens.p[1] - 1.5, lens.p[2]) > 1.8, `wall ${back}: ${lens.p.map((v) => v.toFixed(2))}`); assert.ok(Math.abs(lens.r[1]) < 0.7 && Math.abs(lens.r[0]) < 0.6, `looks ${lens.r.map((v) => v.toFixed(2))} past the hand`); }
  }
});
test('a low wall and a car roof between them: the lens rises until it sees his hips, and comes down again', () => {
  const low: Box = [-4, 4, 1.1, 1.3, 1.25], { lens, camera } = after(1.5, [low]); assert.ok(sees(lens, HIPS, [low]), `lens ${lens.p.map((v) => v.toFixed(2))}`); assert.ok(lens.p[1] < 2.9);
  const quick = after(0.2, [low]).lens; assert.ok(quick.p[1] < 1.95, 'not for something that is gone in a fifth of a second');
  for (let t = 0; t < 2; t += 1 / 60) camera.update(1 / 60, man(), [0, 0, 0], world([]), lens as unknown as THREE.PerspectiveCamera); assert.ok(lens.p[1] < 1.95, 'down again');
});
// A friend or a neighbour goes away for the lens, see near.ts. A horse does not, for somebody sits on it.
before('a rider before the lens: it comes in front of him, over a horse alone it looks, and for a friend it stays where it is', () => {
  const horse = { id: 1, kind: 'horse', position: [0.3, 0, 2], rotation: [0, Math.SQRT1_2, 0, Math.SQRT1_2], velocity: [0, 0, 0], occupants: [1] } as unknown as VehicleState;
  const back = (others: NonNullable<ChaseCamera['others']>) => after(1.5, [], {}, (c) => { c.others = others; }).lens.p[2], rider = back({ vehicles: [horse], players: [] }), friend = back({ vehicles: [], players: [man({ id: 1, position: [0.2, 0, 1.8] })] }), waits = back({ vehicles: [], players: [], people: [{ position: [0.2, 0, 1.8] }] }), alone = back({ vehicles: [], players: [man()] });
  assert.ok(rider < 1.9, `rider: ${rider}`); const over = after(1.5, [], {}, (c) => { c.others = { vehicles: [{ ...horse, occupants: [] }], players: [] }; }).lens.p; assert.ok(over[1] > 2.2 || over[2] < 1.95, `horse: ${over}`); assert.ok(friend > 2.9, `friend: ${friend}`); assert.ok(waits > 2.9, `somebody: ${waits}`); assert.ok(alone > 2.9, `he himself: ${alone}`);
});
/** A scene that draws the view to a place high above, second by second. `hand`: the mouse moves at that moment. `over`: when the scene ends. */
function drawn(seconds: number, boxes: Box[] = [], hand = 99, over = 99) {
  const camera = new ChaseCamera(), lens = new Lens(), p = man(), w = world(boxes), up: number[] = []; camera.pitch = -0.08; let moved = false;
  for (let t = 0; t < seconds; t += 1 / 60) { camera.guide = t < over ? { at: [0, 14, -24], pull: 0.8, wider: 0, back: 0 } : null; if (t >= hand && !moved) { moved = true; camera.turn(0, -0.2); } camera.update(1 / 60, p, p.position, w, lens as unknown as THREE.PerspectiveCamera); up.push(camera.pitch); }
  const at = (t: number) => up[Math.min(up.length - 1, Math.round(t * 60))], q = lens.p, f = [Math.sin(lens.r[0]), -Math.cos(lens.r[0])], y = 1.6 - q[1], z = -q[2], ahead = y * f[0] + z * f[1], high = -y * f[1] + z * f[0];
  return { camera, lens, at, /** Where his head is in the picture, -1 at the lower edge. */ head: high / ahead / Math.tan((lens.fov * Math.PI) / 360) };
}
const HIGH = Math.atan2(12.4, 24);
before('a scene lifts the view as far as it needs, softly, and his head stays in the lower third', () => {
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
    const rise = (x: number, z: number) => Math.max(0, z * Math.cos(turn) + x * Math.sin(turn)) * 0.523, camera = new ChaseCamera(), lens = new Lens(), w = { ...world([]), groundHeight: rise, /* The rows are firm to the lens as they are in the stand of mission 4: it comes nearer before them. */ terrainRay: (o: Vec3, d: Vec3, far: number) => { for (let l = 0; l < far; l += 0.02) if (o[1] + d[1] * l < rise(o[0] + d[0] * l, o[2] + d[2] * l)) return l; return Infinity; } } as unknown as World, p = man(); camera.pitch = pitch;
    for (let t = 0; t < 2; t += 1 / 60) camera.update(1 / 60, p, p.position, w, lens as unknown as THREE.PerspectiveCamera);
    assert.ok(lens.p[1] - rise(lens.p[0], lens.p[2]) > 0.12, /* It was 1 m: the lens lifted itself over the row and off him. */ `${lens.p[1] - rise(lens.p[0], lens.p[2])} m over the row, pitch ${pitch}, turn ${turn}`); for (const q of [HEAD, HIPS]) assert.ok(sees(lens, q), `he is in the picture, pitch ${pitch}, turn ${turn}`);
  }
});
// The slope above has no seats, the stand of mission 4 has: rows 0.85 m apart, each with its backs, 0.8 m over their step (docs/evidence/review-camera-2.md, fault 10). `firm`: the backs have a body, as everything that looks solid must have.
const inRows = (firm: boolean) => {
  const PITCH = 0.85, RISE = 0.445, out: string[] = []; for (const pitch of [-0.2, -0.05, 0.05]) for (const turn of [-0.6, 0, 0.6]) {
    const along = (x: number, z: number) => z * Math.cos(turn) + x * Math.sin(turn), row = (d: number) => Math.floor((d + 0.45) / PITCH), step = (x: number, z: number) => Math.max(0, row(along(x, z))) * RISE;
    /** The back at the front edge of every step behind him, 6 cm thick. */ const back = (x: number, y: number, z: number) => { const d = along(x, z), n = row(d); return n > 0 && d + 0.45 - n * PITCH < 0.06 && y > 0 && y < n * RISE + 0.35; };
    const camera = new ChaseCamera(), lens = new Lens(), p = man(), w = { ...world([]), groundHeight: step, terrainRay: (o: Vec3, d: Vec3, far: number) => { for (let l = 0; l < far; l += 0.02) { const x = o[0] + d[0] * l, y = o[1] + d[1] * l, z = o[2] + d[2] * l; if (y < step(x, z) || (firm && back(x, y, z))) return l; } return Infinity; } } as unknown as World; camera.pitch = pitch;
    for (let t = 0; t < 2; t += 1 / 60) camera.update(1 / 60, p, p.position, w, lens as unknown as THREE.PerspectiveCamera);
    const covered = (q: Vec3) => { for (let k = 0.02; k < 0.97; k += 0.01) if (back(lens.p[0] + (q[0] - lens.p[0]) * k, lens.p[1] + (q[1] - lens.p[1]) * k, lens.p[2] + (q[2] - lens.p[2]) * k)) return true; return false; };
    for (const [name, q] of Object.entries({ head: HEAD, shoulder: SHOULDER, hips: HIPS })) if (!sees(lens, q) || covered(q)) out.push(`${name} ${sees(lens, q) ? 'behind a seat' : 'outside the picture'} (pitch ${pitch}, turn ${turn}, lens ${lens.p.map((v) => v.toFixed(2))})`);
  } return out;
};
test('the same with the backs of the seats, where they are as firm as they look: none of them covers him', () => {
  assert.deepEqual(inRows(true), []);
  // And with backs that are only drawn they do cover him, whatever the lens does: so it was in mission 4 until they stopped the lens (trims.ts, seat-backs.json).
  assert.ok(inRows(false).some((s) => s.includes('behind a seat')), 'this test would not see a seat before him');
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

/** Somebody who runs north at 6 m/s while a scene draws the view. `keys`: his way follows the view as the keys do. */
function runs(at: (t: number) => Vec3 | null, seconds: number, set: (c: ChaseCamera, t: number) => void = () => {}, start = 0, fast = 6) {
  const camera = new ChaseCamera(), lens = new Lens(), w = world([]), p = man(), up: number[] = [], yaw: number[] = [], way: number[] = []; camera.pitch = -0.08; camera.yaw = start;
  for (let t = 0; t < seconds; t += 1 / 60) {
    const to = at(t); camera.guide = to ? { at: to, pull: 0.8, wider: 0, back: 0 } : null; set(camera, t); const h = camera.yaw - camera.bent; way.push(h); p.velocity = [-Math.sin(h) * fast, 0, -Math.cos(h) * fast]; p.position = [p.position[0] + p.velocity[0] / 60, 0, p.position[2] + p.velocity[2] / 60];
    camera.update(1 / 60, p, p.position, w, lens as unknown as THREE.PerspectiveCamera); up.push(camera.pitch); yaw.push(camera.yaw);
  }
  return { camera, lens, up, yaw, way, p };
}
test('who runs keeps the ground in the picture: no scene tilts the view by more than five degrees', () => {
  for (const to of [[0, 40, -60], [30, 60, -40], [0, -30, -50]] as Vec3[]) { const { up } = runs(() => to, 6), most = Math.max(...up.slice(180).map(Math.abs)); assert.ok(most <= TILT + 0.01, `${to}: ${(most * 57.3).toFixed(1)} degrees`); }
});
test('what gives way under his own feet does not send the lens up over his head, and what falls further off is looked down at', () => {
  const lowest = (at: Vec3) => Math.min(...runs(() => at, 5, undefined, 0, 0).up); const under = lowest([0.4, -2.7, -0.6]), off = lowest([0, -12, -4]);
  assert.ok(under > -0.75, `${under.toFixed(2)} rad under his feet`); assert.ok(off < -1, `${off.toFixed(2)} rad further off`);
});
test('a thing over his head does not swing the view round when he runs beneath it', () => {
  const { yaw } = runs(() => [0.6, 14, -18], 4.2), most = Math.max(...yaw.map(Math.abs)); assert.ok(most < 0.35, `turned by ${(most * 57.3).toFixed(0)} degrees`);
});
test('a scene behind him comes into the picture within a second and a half, and his way stays straight', () => {
  const { yaw, way } = runs(() => [6, 8, 60], 3), in_ = yaw.findIndex((v) => Math.abs(v) > Math.PI - 0.85) / 60; assert.ok(in_ > 0 && in_ < 1.6, `after ${in_.toFixed(2)} s`); assert.ok(Math.max(...way.map(Math.abs)) < 0.01, 'the keys mean what they meant');
});
test('the hand on the mouse takes the way back into the view', () => {
  const { camera, way } = runs((t) => (t < 1.5 ? [60, 2, 0] : null), 4, (c, t) => { if (t > 2 && t < 3.5) c.turn(0.02, 0); }); assert.ok(Math.abs(camera.bent) < 0.01, `${camera.bent}`); assert.ok(Math.abs(way.at(-1)! - camera.yaw) < 0.01);
});
/** He runs north, the tower behind him falls, and the lens stands before him to the left and looks back at both. */
const FALLS: Vec3 = [0, 8, 20], SPOT: Vec3 = [-5, 2, -30];
test('a lens that stands apart shows him and what falls behind him, and his way does not turn round', () => {
  let ended: Vec3 = [0, 0, 0]; const camera = new ChaseCamera(), lens = new Lens(), w = world([]), p = man(); camera.pitch = -0.08; const see = (t: number, moves: boolean, scene: boolean) => {
    camera.guide = scene ? { at: FALLS, pull: 1, wider: 0, back: 0, stands: SPOT } : null; if (!moves) camera.letGo(); const h = camera.yaw - camera.bent; assert.ok(Math.abs(Math.atan2(Math.sin(h), Math.cos(h))) < 0.02, `forward is ${h.toFixed(2)} at ${t.toFixed(2)} s`);
    p.velocity = [0, 0, moves ? -4 : 0]; p.position = [0, 0, p.position[2] + p.velocity[2] / 60]; camera.update(1 / 60, p, p.position, w, lens as unknown as THREE.PerspectiveCamera);
  };
  for (let t = 0; t < 5; t += 1 / 60) { see(t, t < 2 || t > 3, true); if (t > 2.5) { assert.ok(Math.hypot(...lens.p.map((v, i) => v - SPOT[i])) < 0.4, `lens ${lens.p} at ${t}`); const shows = (q: Vec3) => { const x = q[0] - lens.p[0], y = q[1] - lens.p[1], z = q[2] - lens.p[2], [P, Y] = lens.r, on = -(x * Math.sin(Y) + z * Math.cos(Y)), aside = x * Math.cos(Y) - z * Math.sin(Y), deep = on * Math.cos(P) + y * Math.sin(P), tan = Math.tan((lens.fov * Math.PI) / 360); return deep > 0.1 && Math.abs(aside) < deep * tan * 1.7 && Math.abs(y * Math.cos(P) - on * Math.sin(P)) < deep * tan * 0.95; }; assert.ok(shows(FALLS) && shows([p.position[0], 1.4, p.position[2]]), `both in the picture at ${t.toFixed(2)} s: lens ${lens.p.map((v) => v.toFixed(1))} turned ${lens.r.map((v) => v.toFixed(2))} fov ${lens.fov}`); } }
  for (let t = 5; t < 8; t += 1 / 60) see(t, true, false); ended = lens.p; assert.ok(Math.abs(Math.atan2(Math.sin(camera.yaw), Math.cos(camera.yaw))) < 0.05 && ended[2] - p.position[2] > 2.5, `afterwards it is behind him again: ${ended} and he at ${p.position}`);
});
test('and the hand on the mouse gets it back at once', () => {
  const camera = new ChaseCamera(), lens = new Lens(), p = man(), w = world([]); for (let t = 0; t < 3; t += 1 / 60) { camera.guide = { at: FALLS, pull: 1, wider: 0, back: 0, stands: SPOT }; if (t > 1.8) camera.turn(0.01, 0); camera.update(1 / 60, p, p.position, w, lens as unknown as THREE.PerspectiveCamera); }
  assert.ok(Math.hypot(lens.p[0], lens.p[2]) < 4.2, `lens ${lens.p}`);
});
before('a thin bar across his back: the lens goes up a little, and a thick wall is still a wall', () => {
  // Only rays that ask for bars meet it, as on the pieces of a big moment.
  const bar = (thin: boolean) => { const w = world([]) as unknown as { distance: number; ray: () => void; course: unknown }; w.course = { distance: 0, ray(this: { distance: number }, x: number, y: number, z: number, _dx: number, dy: number, dz: number, far: number, eye: boolean) { const t = (0.9 - z) / dz, h = y + dy * t; if (!thin || eye || !(t > 0 && t < far) || h < 1 || h > 1.42 || Math.abs(x) > 3) return -1; this.distance = t; return 0; } }; const camera = new ChaseCamera(), lens = new Lens(), p = man(); camera.pitch = -0.02; for (let t = 0; t < 2; t += 1 / 60) camera.update(1 / 60, p, p.position, w as unknown as World, lens as unknown as THREE.PerspectiveCamera); return lens.p[1]; };
  const up = bar(true) - bar(false); assert.ok(up > 0.15 && up < 0.45, `up by ${up} m`);
});

before('he begins to aim beside a wall: the crosshair stays on what it was on, and the hand has it', () => {
  const camera = new ChaseCamera(), lens = new Lens(), w = world([[-9, 9, 0.8, 1.1, 3]]); camera.pitch = -0.08; const go = (n: number, me: PlayerState) => { for (let i = 0; i < n; i++) camera.update(1 / 60, me, me.position, w, lens as unknown as THREE.PerspectiveCamera); };
  go(120, man()); const before = [...lens.r]; assert.ok(Math.abs(before[1]) > 0.05, `the picture is turned: ${before}`); go(1, man({ aiming: true })); assert.ok(Math.abs(lens.r[1] - before[1]) < 0.02 && Math.abs(lens.r[0] - before[0]) < 0.02, `${before} ${lens.r}`);
  go(60, man({ aiming: true })); assert.ok(Math.abs(lens.r[1] - before[1]) < 0.03 && Math.abs(lens.r[1] - camera.yaw) < 0.02, `${before} ${lens.r} ${camera.yaw}`);
});
// A handlebar or a twig 0.6 m before the lens lay across the whole picture (run20, 55 s). With room there the picture begins behind it; a wall is never cut open for it.
// Mission 4, in the stand: whoever sat a metre before the lens was cut open by the plane on which the picture begins, and only his sleeves were left.
before('where somebody is right before the lens the picture begins before him, whoever draws him, and else it stays as it was', () => {
  const at = (x: number, z: number) => ({ count: 1, id: [1], unit: [0], anim: [0], x: [x], y: [0], z: [z], yaw: [0], flags: [0] }) as unknown as SoldierView, { lens } = after(1, []), X = lens.p[0], Z = lens.p[2];
  const near = (x: number, z: number, by: 'army' | 'crowd') => { try { if (by === 'crowd') seated(at(x, z)); return after(1, [], {}, (c) => { if (by === 'army') c.army = at(x, z); }).lens.near; } finally { seated(null); } };
  for (const by of ['army', 'crowd'] as const) {
    for (const [side, far] of [[0.7, 1.2], [-1.1, 1.3], [0.4, 0.9]]) { const n = near(X + side, Z - far, by); assert.ok(n <= Math.max(NEAR, far - 0.7), `${by}: he is ${far} m before the lens and the picture begins at ${n.toFixed(2)}`); }
    for (const [side, far] of [[0, -1.2], [3.6, 1.2], [1, 2.4]]) assert.ok(Math.abs(near(X + side, Z - far, by) - CLEARS) < 0.01, `${by}: nobody is there, ${side} ${far}`);
  }
});
before('in the open the picture begins 0.9 m before the lens, beside a wall in front of the wall, and never in him', () => {
  assert.ok(Math.abs(after(1, []).lens.near - CLEARS) < 0.01); assert.ok(after(1, [], { aiming: true }).lens.near < 0.95);
  for (const side of [0.9, 1.1, 1.3]) { const { lens } = after(1, [[side, side + 0.3, -9, 9, 3]]), tan = Math.tan((lens.fov * Math.PI) / 360) * 1.78, reach = lens.p[0] + lens.near * (tan * Math.cos(lens.r[1]) - Math.sin(lens.r[1])); assert.ok(lens.near === NEAR || reach < side, `a wall ${side} m beside him: the picture begins at ${lens.near.toFixed(2)}, ${reach.toFixed(2)} m to the side`); }
});

test('he climbs on the rail of a balcony: the lens stays under what hangs from the ceiling, and he stays in the picture', () => {
  const ROOF = 3.09, camera = new ChaseCamera(), lens = new Lens(), p = man(), w = { distance: Infinity, blocked: () => false, groundHeight: () => 0, terrainRay: () => Infinity,
    ray(this: { distance: number }, _x: number, y: number, _z: number, _dx: number, dy: number, _dz: number, far: number) { const t = dy > 0.01 ? (ROOF - y) / dy : Infinity; this.distance = t >= 0 && t < far ? t : Infinity; } } as unknown as World;
  camera.pitch = -0.2; let was = 0, most = 0, step = 0; for (let t = 0; t < 2.4; t += 1 / 60) {
    const up = Math.max(0, Math.min(1.07, (t - 1.2) * 7.2)); p.position[1] = up; p.stance = up > 0 && t < 1.5 ? 'mantle' : 'stand'; camera.update(1 / 60, p, p.position, w, lens as unknown as THREE.PerspectiveCamera);
    if (t > 1) { most = Math.max(most, lens.p[1]); step = Math.max(step, Math.abs(lens.p[1] - was)); assert.ok(sees(lens, [0, up + 1.3, 0]), `his chest at ${t.toFixed(2)} s: lens ${lens.p.map((v) => v.toFixed(2))} looks ${lens.r[0].toFixed(2)}`); } was = lens.p[1]; }
  assert.ok(most < ROOF - 0.12, /* It was 0.8 m: the lens stooped under lamps. The new one asks only what is firm; a lamp without a body may come before it. */ `up to ${most.toFixed(2)} m under a ceiling at ${ROOF}`); assert.ok(step < 0.13, `${step.toFixed(2)} m in one picture`);
});

test('in a corner with walls on three sides, not aiming: the lens does not hang so steeply over him that he is out of the picture', () => {
  for (const [side, back] of [[0.45, 0.4], [0.6, 0.45], [0.5, 0.6]]) { const boxes: Box[] = [[-4, 4, back, back + 0.3, 6], [-side - 0.3, -side, -3, 4, 6], [side, side + 0.3, -3, 4, 6]];
    const camera = new ChaseCamera(), lens = new Lens(), p = man(), w = world(boxes); camera.pitch = -0.08; let gone = 0;
    for (let t = 0; t < 4; t += 1 / 60) { camera.update(1 / 60, p, p.position, w, lens as unknown as THREE.PerspectiveCamera); if (t > 1 && !sees(lens, HEAD) && !sees(lens, SHOULDER)) gone += 1 / 60; }
    assert.ok(gone < 0.1, `walls ${side} beside and ${back} behind him: out of the picture for ${gone.toFixed(2)} s, lens ${lens.p.map((v) => v.toFixed(2))} looks ${lens.r.map((v) => v.toFixed(2))}`); }
});
// The truck of mission 11: a wall nobody sees stands 0.35 m behind his hips. The picture began behind it, and that was inside his pack and his sleeve (walk-14-truck.mp4, 16.5 s).
before('a wall close behind him is left out of the picture, but never a part of him with it', () => {
  // Balls as players/outline.ts gives them: his pack behind him, his elbow to the side.
  const pack = [0, 1.2, 0.34, 0.12], elbow = [0.42, 1.15, 0.3, 0.09], run = (outer: number[] | undefined, turn: number) => {
    const camera = new ChaseCamera(), lens = new Lens(), p = man(), w = world([]) as unknown as { distance: number; course: unknown }; camera.pitch = -0.08; let least = 9, far = 0;
    w.course = { distance: 0, ray(this: { distance: number }, x: number, y: number, z: number, dx: number, dy: number, dz: number, limit: number) { const t = dz ? (0.4 - z) / dz : -1; if (!(t > 0 && t < limit) || y + dy * t > 1.3 || Math.abs(x + dx * t) > 2) return -1; this.distance = t; return 0; } };
    if (outer) camera.down = { hips: [0, 1, 0], head: [0, 1.6, 0], falls: false, outer };
    for (let t = 0; t < 3; t += 1 / 60) { camera.turn(turn * Math.cos(t * 3) / 60, 0); camera.update(1 / 60, p, p.position, w as unknown as World, lens as unknown as THREE.PerspectiveCamera); far = Math.max(far, lens.near);
      const [P, Y] = lens.r, f = [-Math.sin(Y) * Math.cos(P), Math.sin(P), -Math.cos(Y) * Math.cos(P)]; for (const q of [pack, elbow]) least = Math.min(least, (q[0] - lens.p[0]) * f[0] + (q[1] - lens.p[1]) * f[1] + (q[2] - lens.p[2]) * f[2] - q[3] - lens.near); }
    return { least, far };
  };
  for (const turn of [0, 0.6]) { const { least, far } = run([...pack, ...elbow], turn); assert.ok(least > 0, `turn ${turn}: the picture begins ${(-least * 100).toFixed(0)} cm inside him`); assert.ok(far > 1, `and the wall is left out: ${far}`); }
  assert.ok(run(undefined, 0).least < -0.06, 'it is his body that tells the lens: without that the picture begins inside him');
});
before('a mission that has put the lens somewhere itself keeps it there through a big blow, and what stands before the falling thing still goes away', () => {
  const run = (stands?: Vec3) => { const camera = new ChaseCamera(), lens = new Lens(), p = man(), w = world([]), at = (y: number): Vec3 => [0, y, 20], places = [at(6), [1.5, 6, 20], [-1.5, 6, 20], [0, 8, 20], [0, 4, 20]] as Vec3[]; camera.pitch = -0.08; let most = 0, fades = 0;
    for (let t = -3; t < 2; t += 1 / 60) { camera.guide = stands ? { at: FALLS, pull: 1, wider: 0, back: 0, stands } : null; camera.strike = t < -2.1 ? null : { id: 7, piece: 0, secs: -t, at: at(6), radius: 2.5, now: places, soon: places, lands: places, within: () => false }; camera.update(1 / 60, p, p.position, w, lens as unknown as THREE.PerspectiveCamera); if (t > -1) { if (stands) most = Math.max(most, Math.hypot(...lens.p.map((v, i) => v - stands[i]))); if (camera.hides(lens.p).length) fades++; } }
    return { most, fades }; };
  const { most, fades } = run(SPOT); assert.ok(most < 0.4, `${most.toFixed(2)} m from where the mission put it`); assert.ok(fades > 170, `${fades} pictures`); assert.ok(run().fades > 100, 'and without the mission the lens of the blow does the same');
});
test('along the front of a siege tower the lens at his shoulder stands before its boards and not among them', () => {
  // A hand's breadth from it, one way and the other, and he looks along it, away from it and past it: the box is the one of ENGINES.
  let inside = 0, all = 0, longest = 0; for (const way of [-1, 1]) for (const look of [0, 0.5, 1.2, -0.5, -1.2]) {
    const camera = new ChaseCamera(), lens = new Lens(), w = world([]), p = man(); camera.army = { count: 1, x: [0], y: [0], z: [0], yaw: [0], anim: [0], engine: [4], flags: [0] } as never; camera.yaw = look; camera.pitch = -0.15; let now = 0;
    for (let t = 0; t < 2.6; t += 1 / 60) { p.position[0] = way * (t * 2 - 2.6); p.position[2] = -2.84; camera.update(1 / 60, p, p.position, w as unknown as World, lens as unknown as THREE.PerspectiveCamera); const [x, , z] = camera.position; if (t < 0.5) continue; all++; if (Math.abs(x) < 2.15 && Math.abs(z) < 2.6) { inside++; now++; longest = Math.max(longest, now); } else now = 0; }
  }
  assert.ok(all > 1000 && inside < 0.05 * all && longest < 24, `in it in ${inside} of ${all} pictures, ${longest} on end`);
});

before('restoring a checkpoint lets the same falling tower enter the picture again', () => {
  const camera = new ChaseCamera(), lens = new Lens(), p = man(), w = world([]);
  const replay = (cancel: boolean) => {
    camera.yaw = 0; camera.pitch = -0.08;
    let seen = 0;
    for (let frame = 0; frame < 210; frame++) {
      if (cancel && frame >= 30 && frame < 42) camera.turn(0.075, 0);
      const at: Vec3 = [0, 2, 8];
      camera.strike = frame < 150 ? { id: 7, piece: 0, secs: (90 - frame) / 60, at, radius: 2.5, now: [at], soon: [at], lands: [at], within: () => false } : null;
      camera.update(1 / 60, p, p.position, w, lens as unknown as THREE.PerspectiveCamera);
      if (frame >= 90 && frame < 145 && sees(lens, at)) seen++;
    }
    return seen;
  };
  assert.ok(replay(true) < 10);
  camera.resetImpacts();
  assert.ok(replay(false) > 45);
});

test('taking aim under a stair keeps a crouched head in view near the wall', () => {
  const camera = new ChaseCamera(), lens = new Lens(), p = man({ stance:'crouch' });
  const boxes: Box[] = [[-3,3,.56,1.2,2.6]], w = world(boxes);
  const walls = w.ray.bind(w);
  w.ray = function(x,y,z,dx,dy,dz,far) {
    const hit = walls(x,y,z,dx,dy,dz,far);
    if (dy > 0 && y < 2.1) w.distance = Math.min(w.distance,(2.1-y)/dy);
    return hit;
  };
  camera.pitch = 0;
  for(let i=0;i<120;i++) {
    p.aiming = i>=60;
    camera.update(1/60,p,p.position,w,lens as unknown as THREE.PerspectiveCamera);
    if(i>=85)assert.ok(sees(lens,[.08,.97,-.32],boxes),`frame ${i}, lens ${lens.p}`);
  }
});
