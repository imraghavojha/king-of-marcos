// The four rules of the walking lens, see arm.ts, in rooms small enough to check with the eye.
import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { newMotion } from '../../shared/movement.ts';
import type { PlayerState, Vec3 } from '../../shared/types.ts';
import type { World } from '../../sim/world.ts';
import { ChaseCamera, LENS } from './camera.ts';
import { Gone, Self, VEIL } from './near.ts';
import { emptySoldiers } from '../../sim/index.ts';

const man = (more: Partial<PlayerState> = {}): PlayerState => ({ id: 0, character: 'raghav', position: [0, 0, 0], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'carbine', ammo: 1, reserve: 1, reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion(), ...more });
/** Upright walls: x from, to, z from, to. */
type Box = [number, number, number, number];
const town = (list: Box[]) => ({ distance: Infinity, blocked: () => false, groundHeight: () => 0, terrainRay: () => Infinity,
  ray(this: { distance: number }, x: number, _y: number, z: number, dx: number, _dy: number, dz: number, far: number) {
    this.distance = Infinity; for (const b of list) { let a = 0, e = far; for (const [o, d, low, high] of [[x, dx, b[0], b[1]], [z, dz, b[2], b[3]]]) { if (Math.abs(d) < 1e-9) { if (o < low || o > high) { a = 1; e = 0; } continue; } const p = (low - o) / d, q = (high - o) / d; a = Math.max(a, Math.min(p, q)); e = Math.min(e, Math.max(p, q)); } if (a > 0 && a < e) this.distance = Math.min(this.distance, a); } } }) as unknown as World;
const CLOSET: Box[] = [[-1.2, -1, -1.5, 0.6], [1, 1.2, -1.5, 0.6], [-1.2, 1.2, 0.5, 0.7], [-1.2, 1.2, -1.7, -1.5]], WALL: Box[] = [[-9, 9, 0.35, 0.6]], CORNER: Box[] = [[-9, 9, 0.35, 0.6], [0.4, 0.6, -9, 9]], POST: Box[] = [[0.1, 0.4, 1, 1.3]];
const run = (w: World, turns: (t: number) => number, secs = 4, me = man()) => {
  assert.equal(LENS.way, 'arm'); const view = new ChaseCamera(), lens = new PerspectiveCamera(56, 16 / 9, 0.08, 100), self = new Self(), out: { off: Vec3; hand: number; yaw: number; head: Vector3; gone: number }[] = [];
  for (let t = 0; t < secs; t += 1 / 60) { view.turn(turns(t) / 60, 0); view.update(1 / 60, me, me.position, w, lens); lens.updateMatrixWorld(); const p = lens.position, /* He hangs his head forward, as he is drawn. */ fx = -Math.sin(view.yaw) * 0.08, fz = -Math.cos(view.yaw) * 0.08, d = (y: number) => Math.hypot(p.x - fx, p.y - y, p.z - fz); out.push({ off: p.toArray() as Vec3, hand: view.yaw, yaw: lens.rotation.y, head: new Vector3(fx, 1.6, fz).project(lens), gone: self.ask(d(1.25), d(1.62), 9, false, 1 / 60, view.atHim) }); } return out;
};
const ROOMS = { closet: CLOSET, wall: WALL, corner: CORNER, post: POST };
test('the hand owns the direction: once round in every room, and the picture turns with it to a hair, also where the lens has no room', () => {
  for (const [name, w] of Object.entries(ROOMS)) for (const way of [2.1, -2.1]) for (const [i, r] of run(town(w), (t) => (t > 0.5 && t < 3.5 ? way : 0)).entries()) assert.ok(Math.abs(r.yaw - r.hand) < 1e-6, `${name}, picture ${i}: ${r.yaw} for ${r.hand}`);
});
test('he is drawn, and his head is in the picture, in all of them', () => {
  for (const [name, w] of Object.entries(ROOMS)) for (const way of [2.1, -2.1]) { let without = 0; for (const r of run(town(w), (t) => (t > 0.5 && t < 3.5 ? way : 0)).slice(30)) { assert.ok(r.gone < 0.5, `${name}: not drawn`); if (Math.abs(r.head.x) > 1 || Math.abs(r.head.y) > 1 || r.head.z > 1) without++; } assert.ok(without <= 6, `${name}: ${without} pictures without his head`); }
});
test('one place, reached in one movement: no cut at the pace of a hand, in at once and out only after a pause', () => {
  for (const [name, w] of Object.entries(ROOMS)) for (const way of [2.1, -2.1]) { const rows = run(town(w), (t) => (t > 0.5 && t < 3.5 ? way : 0)); let most = 0; for (let i = 31; i < rows.length; i++) { const a = rows[i - 1], b = rows[i], turn = b.hand - a.hand, c = Math.cos(turn), s = Math.sin(turn); most = Math.max(most, Math.hypot(b.off[0] - a.off[0] * c - a.off[2] * s, b.off[1] - a.off[1], b.off[2] - a.off[2] * c + a.off[0] * s)); } assert.ok(most < (name === 'post' ? 0.25 /* It comes past his other shoulder just then. */ : 0.2), `${name}: ${most.toFixed(2)} m in one picture`); }
});
test('men and horses do not move it: whoever stands between them fades, and is whole again a moment after he has gone', () => {
  const me = man(), free = run(town([]), () => 0, 1).at(-1)!, view = new ChaseCamera(), lens = new PerspectiveCamera(56, 16 / 9, 0.08, 100), army = emptySoldiers(2); army.count = 2; army.x[0] = 0.3; army.z[0] = 1.5; army.x[1] = 0.4; army.z[1] = 2.4; army.flags[1] = 8; view.army = army;
  for (let i = 0; i < 60; i++) view.update(1 / 60, me, me.position, town([]), lens); assert.ok(Math.hypot(...lens.position.toArray().map((v, i) => v - free.off[i])) < 0.01, `${lens.position.toArray()} and ${free.off}`);
  const gone = new Gone<number>(); let share = 0; for (let i = 0; i < 12; i++) share = gone.ask(1, 1.5, 1 / 60, 1, true); assert.equal(share, VEIL); for (let i = 0; i < 30; i++) share = gone.ask(1, 1.5, 1 / 60); assert.equal(share, 0);
});
test('with his back pressed into a wall or a corner and his face to the lens his head hangs towards it, and he is in the picture all the same', () => {
  // Measured as if he always hung away from it the lens stood so far aside that only his shoulder was left, or nothing.
  const walls: Record<string, Box[]> = { wall: [[-9, 9, 0.3, 0.6]], corner: [[-9, 9, 0.3, 0.6], [0.3, 0.6, -9, 9]], niche: [[-9, 9, 0.3, 0.6], [0.5, 0.8, -9, 9], [-0.8, -0.5, -9, 9]] };
  for (const [name, list] of Object.entries(walls)) for (const turned of [0, 0.4, -0.4]) {
    const me = man(), view = new ChaseCamera(), lens = new PerspectiveCamera(56, 16 / 9, 0.08, 100), at = new Vector3(); view.yaw = turned; view.down = { hips: [0, 0.95, 0], head: [0, 1.62, 0.08], falls: false };
    for (let i = 0; i < 90; i++) view.update(1 / 60, me, me.position, town(list), lens); lens.updateMatrixWorld(); lens.matrixWorldInverse.copy(lens.matrixWorld).invert(); const far = at.set(0, 1.62, 0.08).distanceTo(lens.position); at.project(lens);
    assert.ok(far > 0.27, `${name} ${turned}: the lens is in his head, ${far}`); assert.ok(at.z < 1 && Math.abs(at.x) < 0.98 && Math.abs(at.y) < 0.98, `${name} ${turned}: his head at ${at.x.toFixed(2)} ${at.y.toFixed(2)}`);
  }
});
test('shot down he looks round as far as his hand turns', () => {
  // The picture went 43 degrees the other way for 160 of the hand.
  const me = man({ stance: 'downed', health: 30 }), view = new ChaseCamera(), lens = new PerspectiveCamera(56, 16 / 9, 0.08, 100); view.down = { hips: [0, 0.4, 0], head: [0, 0.7, -0.3], falls: false };
  for (let i = 0; i < 150; i++) { if (i > 60) view.turn(0.035, 0); view.update(1 / 60, me, me.position, town([]), lens); if (i > 60) assert.ok(Math.abs(Math.atan2(Math.sin(lens.rotation.y - view.yaw), Math.cos(lens.rotation.y - view.yaw))) < 1e-6, `picture ${i}`); }
});
test('a scene shows itself, and a hand that turns away from it keeps the view until there is another one', () => {
  const me = man(), view = new ChaseCamera(), lens = new PerspectiveCamera(56, 16 / 9, 0.08, 100), at: Vec3 = [-20, 1.6, 0], go = (secs: number, turn = 0) => { for (let t = 0; t < secs; t += 1 / 60) { view.guide = { at, pull: 0.9, wider: 0, back: 0 }; view.turn(turn / 60, 0); view.update(1 / 60, me, me.position, town([]), lens); } return view.yaw; };
  assert.ok(Math.abs(go(4) - Math.PI / 2) < 0.2, `it turns to it: ${view.yaw}`); const away = go(1, -1.5); assert.ok(Math.abs(go(4) - away) < 0.01, `it took the view back: ${view.yaw} after ${away}`);
  at[0] = 20; assert.ok(go(5) < -1.2, `the next one is shown: ${view.yaw}`);
});
