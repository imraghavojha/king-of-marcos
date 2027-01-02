// The four rules of the walking lens, see arm.ts, in rooms small enough to check with the eye.
import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { newMotion } from '../../shared/movement.ts';
import type { PlayerState, Vec3 } from '../../shared/types.ts';
import type { World } from '../../sim/world.ts';
import { ChaseCamera, LENS } from './camera.ts';
import { Gone, Self, VEIL } from './near.ts';
import { emptySoldiers, Game } from '../../sim/index.ts';
import { arena, building, config, wall } from '../../../tests/sim/arenas.ts';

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
test('shot down he sees whom he shoots at: his own body is never under the cross, whichever way he lies, and nothing but his hand turns the picture', () => {
  // 03, the fallen booths, docs/evidence/codex/review-fights-1.md: the lens for whoever lies there looks at his hips, and that is where the cross was.
  for (const walls of [[], [[0.45, 0.7, -9, 9]], [[-9, 9, 0.8, 1.1]], /* Right behind him, as in the booth. */ [[-9, 9, 0.35, 0.6]]] as Box[][]) for (let lie = 0; lie < 6.2; lie += Math.PI / 4) for (const pitch of [-0.35, -0.1, 0.15]) {
    const me = man({ stance: 'downed', health: 30 }), view = new ChaseCamera(), lens = new PerspectiveCamera(56, 16 / 9, 0.08, 100), x = Math.sin(lie) * 0.45, z = Math.cos(lie) * 0.45, at = `lies ${(lie * 57.3).toFixed(0)}, looks ${pitch}, ${walls.length ? walls[0][0] > 0 ? 'wall beside him' : 'wall behind him' : 'free'}`;
    view.down = { hips: [-x / 2, 0.25, -z / 2], head: [x, 0.45, z], falls: true }; view.pitch = pitch; let jump = 0; const was = new Vector3();
    for (let i = 0; i < 150; i++) { me.aiming = i > 60; was.copy(lens.position); view.update(1 / 60, me, me.position, town(walls), lens); if (i > 60) jump = Math.max(jump, was.distanceTo(lens.position)); }
    assert.ok(Math.abs(lens.rotation.y - view.yaw) < 0.01 && Math.abs(lens.rotation.x - view.pitch) < 0.01, `${at}: looks ${lens.rotation.y.toFixed(2)} ${lens.rotation.x.toFixed(2)}, his hand ${view.yaw.toFixed(2)} ${view.pitch.toFixed(2)}`); assert.ok(jump < 0.35, `${at}: ${jump.toFixed(2)} m in one picture`);
    lens.updateMatrixWorld(); lens.matrixWorldInverse.copy(lens.matrixWorld).invert(); let seen = false;
    for (let k = -0.8; k <= 1.15; k += 0.05) { const q = new Vector3(me.position[0] - x / 2 + x * 1.5 * k, me.position[1] + 0.25 + 0.2 * Math.max(0, k), me.position[2] - z / 2 + z * 1.5 * k).project(lens); if (q.z > 1) continue; if (Math.abs(q.x) < 1 && Math.abs(q.y) < 1) seen = true; assert.ok(Math.hypot(q.x * 16 / 9, q.y) > 0.22, `${at}: his body at ${q.x.toFixed(2)} ${q.y.toFixed(2)}, lens ${lens.position.toArray().map((v) => v.toFixed(2))}, looks ${lens.rotation.y.toFixed(2)}`); }
    assert.ok(seen || walls[0]?.[2] === 0.35, `${at}: he is not in the picture`);
  }
});
test('thrown and sliding with the floor he keeps the view: nothing but the hand turns it, and it is the same lens before, in it and after', () => {
  // 09 `lean`, docs/evidence/review-camera-2.md, fault 9: 66 degrees towards where he flew, because that fast he was taken for running, then the old lens, and 48 degrees in one tick as he stood again.
  const roof = { ...town([[-6, -5.8, -9, 9]]), ray(this: { distance: number }, x: number, y: number, z: number, dx: number, dy: number, dz: number, far: number) { (town([[-6, -5.8, -9, 9]]) as unknown as { ray(this: unknown, ...n: number[]): void }).ray.call(this, x, y, z, dx, dy, dz, far); if (dy > 0.05) this.distance = Math.min(this.distance, (3 - y) / dy); } } as unknown as World;
  const me = man(), view = new ChaseCamera(), lens = new PerspectiveCamera(56, 16 / 9, 0.08, 100); let was = 0, most = 0, turned = 0;
  for (let t = 0; t < 6; t += 1 / 60) {
    const flies = t > 3 && t < 3.7, slides = t >= 3.7 && t < 4.7; me.stance = flies ? 'air' : slides ? 'slide' : 'stand'; me.velocity = flies || slides ? [3.1, 0, 0] : [0, 0, 0]; if (flies || slides) me.position[0] += 3.1 / 60; me.stunt = slides ? { kind: 'skid', on: 0, t: 0, n: 0, u: 0, face: 0 } : undefined;
    view.guide = { at: [0.5, 1.6, -12], pull: 0.9, wider: 0, back: 0 }; view.update(1 / 60, me, me.position, roof, lens); assert.ok(view.atHim, `another lens at ${t.toFixed(2)}`); const by = Math.abs(Math.atan2(Math.sin(lens.rotation.y - was), Math.cos(lens.rotation.y - was))); was = lens.rotation.y; if (t > 3) { most = Math.max(most, by); if (flies || slides) turned += by; }
  }
  assert.ok(turned < 0.25, `it turned ${(turned * 57.3).toFixed(0)} degrees while he was thrown`); assert.ok(most < 0.035, `${(most * 57.3).toFixed(1)} degrees in one picture`);
});
test('a scene shows itself; the hand wins as long as it moves and for a moment after, whoever aims is left alone, and a hand that rests is drawn back softly', () => {
  // Until 1 January a hand that had turned away kept the view for the whole scene, and nobody saw why the building fell (tests/lab/moments.test.ts: 0 % of it in sight). Before that the view went back 107 degrees within a second.
  const me = man(), view = new ChaseCamera(), lens = new PerspectiveCamera(56, 16 / 9, 0.08, 100), at: Vec3 = [-20, 1.6, 0]; let fastest = 0, against = 0;
  const go = (secs: number, turn = 0) => { for (let t = 0; t < secs - 1e-6; t += 1 / 60) { view.guide = { at, pull: 0.9, wider: 0, back: 0 }; view.turn(turn / 60, 0); const was = view.yaw; view.update(1 / 60, me, me.position, town([]), lens); const by = Math.abs(view.yaw - was) * 60; fastest = Math.max(fastest, by); if (turn) against = Math.max(against, by); } return view.yaw; };
  assert.ok(Math.abs(go(4) - Math.PI / 2) < 0.2, `it turns to it: ${view.yaw}`); fastest = against = 0;
  const away = go(1, -2.6); assert.ok(against < 0.3, `it pulls against the hand, ${against.toFixed(2)} a second`); assert.ok(Math.abs(go(0.5) - away) < 0.01, `no moment for himself: ${view.yaw} after ${away}`);
  me.aiming = true; assert.ok(Math.abs(go(3) - away) < 0.01, `he aims elsewhere: ${view.yaw} after ${away}`); me.aiming = false;
  fastest = 0; assert.ok(Math.abs(go(4) - Math.PI / 2) < 0.2, `he does not see it again: ${view.yaw}`); assert.ok(fastest < 1.75, `back at ${fastest.toFixed(2)} a second`);
  at[0] = 20; assert.ok(go(5) < -1.2, `the next one is shown: ${view.yaw}`);
});
test('beside a doorway the lens stands in air, never in the frame', () => {
  // World.ray tests a wall only where it is entered: a line that came slantwise into the opening went on through the frame, and the lens stood in it.
  const { world } = new Game(config(), { mission: arena(), buildings: [building(wall([0, 1.5, 0], [3, 1.5, 0.25], { opening: [-0.5, -1.5, 0.5, 0.9] }))] }); let thick = 0;
  for (const aiming of [false, true]) for (const x of [-0.25, 0, 0.25]) for (const z of [-0.8, -0.5, -0.2]) for (const way of [1, -1]) {
    const me = man({ position: [x, 0, z], aiming }), view = new ChaseCamera(), lens = new PerspectiveCamera(56, 16 / 9, 0.08, 100);
    for (let i = 0; i < 360; i++) { view.turn((way * Math.PI) / 120, 0); view.update(1 / 60, me, me.position, world, lens); const p = lens.position, inside = Math.abs(p.z) < 0.25 && (Math.abs(p.x) > 0.5 || p.y > 2.4); if (Math.abs(p.z) < 0.25) thick++; assert.ok(!inside, `he at ${x} ${z}, picture ${i}: the lens at ${p.toArray().map((v) => v.toFixed(2))}`); }
  } assert.ok(thick > 50, 'the lens never stood in the doorway');
});
test('his head laid to the gun does not lie on the crosshair', () => {
  // He lays it up to 28 cm to the side the lens is on. Reckoned from his middle the lens was clear of it, and he had the cross in his neck.
  const walls: Box[] = [[0.62, 0.8, -9, 9], [-0.8, -0.62, -9, 9]];
  for (const lean of [0.1, 0.18, 0.28]) { const me = man({ aiming: true }), view = new ChaseCamera(), lens = new PerspectiveCamera(56, 16 / 9, 0.08, 100), head = new Vector3(lean, 1.6, -0.15), to = new Vector3(), ahead = new Vector3(); view.down = { hips: [0, 0.95, 0], head: head.toArray() as Vec3, falls: false };
    for (let i = 0; i < 120; i++) view.update(1 / 60, me, me.position, town(walls), lens); lens.updateMatrixWorld(); lens.getWorldDirection(ahead); to.copy(head).sub(lens.position); const off = to.clone().sub(ahead.multiplyScalar(to.dot(ahead))).length(); assert.ok(off > 0.2, `head ${lean} m aside: the cross passes ${off.toFixed(2)} m from its middle`); }
});
test('his head laid down to the gun does not pull the lens down with it, towards the crosshair', () => {
  // `aims.test.ts`: 25 pictures with his head on the cross, 104 once the lens went down with his head after a blow. Aiming he lowers it himself. In this nook the cross passed 0.25 m from its middle then.
  const nook: Box[] = [[0.4, 0.6, -9, 9], [-0.6, -0.4, -9, 9], [-9, 9, 0.45, 0.65]];
  for (const low of [0.1, 0.2]) for (const pitch of [0, -0.2, 0.12]) { const me = man({ aiming: true, pitch }), view = new ChaseCamera(), lens = new PerspectiveCamera(56, 16 / 9, 0.08, 100), head = new Vector3(0.05, 1.6 - low, -0.15), to = new Vector3(), ahead = new Vector3(); view.pitch = pitch; view.down = { hips: [0, 0.95, 0], head: head.toArray() as Vec3, falls: false };
    for (let i = 0; i < 120; i++) view.update(1 / 60, me, me.position, town(nook), lens); lens.updateMatrixWorld(); lens.getWorldDirection(ahead); to.copy(head).sub(lens.position); const off = to.clone().sub(ahead.multiplyScalar(to.dot(ahead))).length(); assert.ok(off > 0.33, `head ${low} m lower, view ${pitch}: the cross passes ${off.toFixed(2)} m from its middle`); }
});
test('a blow bends him and pushes him aside before a wall: the lens goes with his head as it is drawn, never into it, and it stays in the picture', () => {
  // Weight room, docs/evidence/review-camera-2.md, fault 2: his head went down to 1.16 m and the lens looked level over it. And what he is pushed aside the lens was not told.
  for (const [name, list] of Object.entries({ wall: WALL, back: [[-9, 9, 0.7, 0.9]] as Box[], open: [] as Box[] })) for (const side of [-1, 1]) {
    const me = man(), view = new ChaseCamera(), lens = new PerspectiveCamera(56, 16 / 9, 0.08, 100), at = new Vector3(), down = { hips: [0, 0.95, 0] as Vec3, head: [0, 1.56, -0.08] as Vec3, falls: false }; view.down = down; let out = 0, near = 9, step = 0, was: Vector3 | null = null;
    for (let t = 0; t < 2.5; t += 1 / 60) {
      // Down and aside within a fifth of a second as in the log, a moment so, and up again.
      const k = Math.max(0, Math.min(1, (t - 1) / 0.2, (2 - t) / 0.3)); down.head = [side * 0.37 * k, 1.56 - 0.42 * k, -0.08 - 0.1 * k]; view.update(1 / 60, me, me.position, town(list), lens); lens.updateMatrixWorld(); lens.matrixWorldInverse.copy(lens.matrixWorld).invert(); if (t < 0.5) continue;
      near = Math.min(near, at.set(down.head[0], down.head[1] + 0.06, down.head[2]).distanceTo(lens.position)); at.project(lens); if (at.z > 1 || Math.abs(at.x) > 1 || Math.abs(at.y) > 0.9) out++; if (was) step = Math.max(step, was.distanceTo(lens.position)); was = lens.position.clone();
    }
    assert.ok(near > 0.27, `${name} ${side}: the lens is ${near.toFixed(2)} m from the middle of his head`); assert.equal(out, 0, `${name} ${side}: ${out} pictures without his head`); assert.ok(step < 0.15, `${name} ${side}: ${step.toFixed(2)} m in one picture`);
  }
});
test('thrown aside before a wall while the hand turns: the lens goes past his head while there is still room behind him, not when there is none left', () => {
  // Weight room, three men on him (`scuffle.ts weights`): it set off for the better shoulder when the wall was 25 cm behind it, had to climb over his head, and he was out of the picture for a third of a second. Before the repair it came to 0.54 m here.
  for (const turn of [2.1, -2.1]) for (const side of [-1, 1]) for (const both of [false, true]) {
    const me = man(), view = new ChaseCamera(), lens = new PerspectiveCamera(56, 16 / 9, 0.08, 100), at = new Vector3(), down = { hips: [0, 0.95, 0] as Vec3, head: [0, 1.56, -0.08] as Vec3, falls: false }, list: Box[] = [[-9, 9, 0.8, 1], ...(both ? [[-9, 9, -1.2, -1] as Box] : [])]; view.down = down; let near = 9, out = 0;
    for (let t = 0; t < 3.5; t += 1 / 60) {
      const k = Math.max(0, Math.min(1, (t - 1) / 0.15, (2 - t) / 0.3)), c = Math.cos(view.yaw), n = Math.sin(view.yaw), aside = side * 0.6 * k, back = 0.05 * k - 0.06; down.head = [c * aside + n * back, 1.56 - 0.15 * k, c * back - n * aside]; if (t > 0.5 && t < 3) view.turn(turn / 60, 0);
      view.update(1 / 60, me, me.position, town(list), lens); lens.updateMatrixWorld(); lens.matrixWorldInverse.copy(lens.matrixWorld).invert(); if (t < 0.5) continue; near = Math.min(near, at.set(...down.head).distanceTo(lens.position)); at.project(lens); if (at.z > 1 || Math.abs(at.x) > 1 || Math.abs(at.y) > 1) out++;
    }
    assert.ok(near > 0.65, `turn ${turn}, side ${side}: ${near.toFixed(2)} m from his head`); assert.equal(out, 0, `turn ${turn}, side ${side}: ${out} pictures without his head`);
  }
});
test('the picture opens for him in one movement and closes in one, however often he is struck meanwhile', () => {
  // Concourse and weight room, fault 5: up to 28 degrees from one tick to the next, out and back at every blow.
  const me = man(), view = new ChaseCamera(), lens = new PerspectiveCamera(56, 16 / 9, 0.08, 100), down = { hips: [0, 0.95, 0] as Vec3, head: [0, 1.56, -0.08] as Vec3, falls: false }, seen: number[] = []; view.down = down;
  for (let t = 0; t < 5; t += 1 / 60) { const blow = t > 1 && t < 3 ? Math.max(0, Math.sin((t - 1) * 9)) : 0; down.head = [0, 1.56 - 0.35 * blow, -0.08 + 0.25 * blow]; view.update(1 / 60, me, me.position, town(WALL), lens); if (t > 0.5) seen.push(lens.fov); }
  let turns = 0, way = 0, last = seen[0], most = 0; for (const [i, v] of seen.entries()) { if (i) most = Math.max(most, Math.abs(v - seen[i - 1])); if (way >= 0 && v < last - 6) { turns++; way = -1; last = v; } else if (way <= 0 && v > last + 6) { turns++; way = 1; last = v; } else if ((way > 0 && v > last) || (way < 0 && v < last)) last = v; }
  assert.ok(most <= 5, `${most.toFixed(1)} degrees in one picture`); assert.ok(turns <= 2, `${turns} swings: ${seen.filter((_, i) => i % 12 === 0).map((v) => v.toFixed(0)).join(' ')}`);
});
test('an arm or his pack beside the lens does not take the whole man from the picture, the lens in his head does', () => {
  // `wall` 3, fault 3: 0.6 s without him while he was struck, the lens 0.7 m from his middle and his head 7 cm beside it.
  const self = new Self(); for (let i = 0; i < 60; i++) assert.equal(self.ask(0.77, 0.5, 0.07, false, 1 / 60, true), 0); let share = 0; for (let i = 0; i < 12; i++) share = self.ask(0.5, 0.2, 0.08, false, 1 / 60, true); assert.equal(share, 1);
});
test('hanging, pulled up, climbing: the view is the hand\'s, and he is in the picture', async () => {
  // Every stunt had the old lens, which turned to the edge and stayed there: of a full turn of the hand it followed one fifth (docs/audit/camera-aiming.md, fault 9).
  const { World: Real } = await import('../../sim/world.ts'), { Course } = await import('../../shared/course.ts'), { stepStunt } = await import('../../shared/stunts.ts');
  for (const last of ['pull', 'lift'] as const) {
    const world = new Real(); world.install(new Course({ pieces: [{ id: 'deck', at: [0, 10, 0], blocks: [], keys: [] }], edges: [{ id: 'rim', on: 'deck', a: [0, 0, -2], b: [0, 0, 2], out: [-1, 0], holds: true }] } as never)); const course = world.course!;
    const me = man(), view = new ChaseCamera(), lens = new PerspectiveCamera(56, 16 / 9, 0.08, 100), n = last === 'pull' ? 30 : 45; me.stance = 'mantle'; me.position = [-0.34, 8, 0]; me.stunt = { kind: 'hang', on: 0, u: 2, t: 0, n: 0, face: -Math.PI / 2 }; view.yaw = -Math.PI / 2; view.pitch = -0.1;
    for (let k = 0; k < 60; k++) view.update(1 / 30, me, me.position, world, lens);
    // Once round while he hangs, half round while he goes up.
    for (let k = 0; k < 60 + n; k++) {
      if (k === 60) me.stunt = { kind: last, on: 0, u: 2, t: 0, n, face: -Math.PI / 2 }; if (k >= 60) stepStunt(me, {} as never, 0, { x: 0, z: 0, strength: 0 }, course, () => true);
      view.turn(k < 60 ? (2 * Math.PI) / 60 : Math.PI / n, 0); view.update(1 / 30, me, me.position, world, lens); const off = Math.abs(Math.atan2(Math.sin(lens.rotation.y - view.yaw), Math.cos(lens.rotation.y - view.yaw))) * 57.3;
      assert.ok(view.atHim, `${last}, another lens at ${k}`); assert.ok(off < 3, `${last} at ${k}: the picture looks ${off.toFixed(0)} degrees past the hand`); const q = new Vector3(me.position[0], me.position[1] + 1.56, me.position[2]).project(lens); assert.ok(Math.abs(q.x) < 0.95 && Math.abs(q.y) < 0.95 && q.z < 1, `${last} at ${k}: his head at ${q.x.toFixed(2)} ${q.y.toFixed(2)}`);
    }
  }
});
test('shot down he falls in the picture: the lens goes down with his head, not before it', () => {
  // 06 at the lockers, docs/evidence/review-camera-2.md, fault 12: for the game he lies at once, his body takes half a second, and the lens looked at his belt.
  const me = man(), view = new ChaseCamera(), lens = new PerspectiveCamera(56, 16 / 9, 0.08, 100), world = town([[-9, 9, 0.9, 1.4]]);
  for (let t = -1; t < 2; t += 1 / 60) {
    const k = Math.max(0, Math.min(1, t / 0.7)), up = 1.58 - 1.28 * k * k; if (t >= 0) me.stance = 'downed'; view.down = { hips: [0, Math.max(0.2, up - 0.6), 0], head: [0, up, 0], falls: false } as never;
    view.update(1 / 60, me, me.position, world, lens); if (t < -0.2) continue; const q = new Vector3(me.position[0], me.position[1] + up, me.position[2]).project(lens);
    const under = me.position[1] + up - lens.position.y; assert.ok(under < 0.35, `${t.toFixed(2)} s after it the lens is ${under.toFixed(2)} m under his head`);
    assert.ok(Math.abs(q.x) < 1 && Math.abs(q.y) < 1 && q.z < 1, `${t.toFixed(2)} s after it his head is at ${q.x.toFixed(2)} ${q.y.toFixed(2)}`);
  }
});
test('he aims in a gap between two walls: the picture comes nearer and does not open, and the view stays where the hand left it', () => {
  // 16, the gap beside the house, docs/evidence/review-camera-2.md, fault 5: 92 degrees at rest, 100 as he aimed; and the cross held on to the wall before his nose, until he looked at his feet.
  for (const [half, back] of [[0.5, 0.45], [0.6, 0.45], [0.5, 9]]) for (const face of [0, 0.6, 1.2, Math.PI / 2, -0.8, -Math.PI / 2, Math.PI]) {
    const me = man(), view = new ChaseCamera(), lens = new PerspectiveCamera(56, 16 / 9, 0.08, 100), gap = town([[-half - 0.3, -half, -9, 9], [half, half + 0.3, -9, 9], [-9, 9, back, back + 0.3]]), at = `gap ${half * 2} m, wall ${back} m behind, facing ${face.toFixed(1)}`; view.yaw = face; view.pitch = -0.05; view.down = { hips: [0, 0.95, 0], head: [-Math.sin(face) * 0.08, 1.6, -Math.cos(face) * 0.08], falls: false };
    for (let i = 0; i < 90; i++) view.update(1 / 60, me, me.position, gap, lens); const rest = lens.fov; me.aiming = true; let turned = 0;
    for (let i = 0; i < 120; i++) { view.update(1 / 60, me, me.position, gap, lens); turned = Math.max(turned, Math.hypot(view.yaw - face, view.pitch + 0.05)); if (i > 20) assert.ok(lens.fov < Math.max(57, rest), `${at}: ${rest.toFixed(0)} degrees at rest, ${lens.fov.toFixed(0)} aiming`); }
    assert.ok(turned < 0.15, `${at}: the view turned ${(turned * 57.3).toFixed(0)} degrees by itself`);
  }
});
test('with his back at the wall his head hangs to a hand\'s breadth from the lens, and is in the picture all the same', () => {
  // 10, backing into a wall at -161.2, 648.3: his head stood just outside the widest picture for more than a second.
  for (const off of [0.13, 0.15]) for (const side of [-1, 1]) {
    const me = man(), view = new ChaseCamera(), lens = new PerspectiveCamera(56, 16 / 9, 0.08, 100), at = new Vector3(), list: Box[] = [[-9, 9, 0.33, 0.6], side > 0 ? [0.43, 0.7, -9, 9] : [-0.7, -0.43, -9, 9]]; view.down = { hips: [0, 0.95, 0], head: [0, 1.5, off], falls: false };
    for (let i = 0; i < 120; i++) view.update(1 / 60, me, me.position, town(list), lens); lens.updateMatrixWorld(); lens.matrixWorldInverse.copy(lens.matrixWorld).invert(); at.set(0, 1.5 + 0.07, off).project(lens);
    assert.ok(at.z < 1 && Math.abs(at.x) < 1 && Math.abs(at.y) < 1, `head ${off} m back, wall at side ${side}: ${at.x.toFixed(2)} ${at.y.toFixed(2)}, lens ${lens.position.toArray().map((v) => v.toFixed(2))} fov ${lens.fov.toFixed(0)}`);
  }
});
test('it goes further aside only where that does not push it at him', () => {
  // The stairs of Arba: 16 cm aside a wall stood behind it, and it came half a metre nearer in four pictures. Here a wall beside him ends, and behind the place it may go to then stands a post.
  const me = man(), view = new ChaseCamera(), lens = new PerspectiveCamera(56, 16 / 9, 0.08, 100), list: Box[] = [[0.45, 0.6, -9, 0], [0.46, 0.8, 1.2, 1.5]]; let most = 0, was = 0;
  for (let i = 0; i < 240; i++) { me.velocity = i > 60 && i < 200 ? [0, 0, -1.5] : [0, 0, 0]; me.position[2] += me.velocity[2] / 60; const w = town(i < 100 ? list : [list[1]].map(([a, b, c, d]) => [a, b, c + me.position[2], d + me.position[2]] as Box)); view.update(1 / 60, me, me.position, w, lens); const far = lens.position.z - me.position[2]; if (i > 30) most = Math.max(most, was - far); was = far; }
  assert.ok(most < 0.1, `it came ${(most * 100).toFixed(0)} cm nearer in one picture`);
});
test('he dives and stands upright in the water: the lens is beside the head one sees, below the surface, and comes up with it once', async () => {
  // 05 `house`, 637.3, -41, -381.2: under water he counts as crouching, and is drawn upright with his head at 1.66 m. The lens looked at his hips, and he was gone for 3 s.
  const { World: Real } = await import('../../sim/world.ts'), { installUnder } = await import('../../shared/under.ts'), LEVEL = 2.3;
  for (const face of [0, 1.5, 3, -1.5]) {
    const world = new Real(); world.waterHeight = () => LEVEL; installUnder(world, { under: [{ center: [0, 0, 0], radius: 40 }] });
    const me = man({ stance: 'crouch', under: true, swimming: true } as never), view = new ChaseCamera(), lens = new PerspectiveCamera(56, 16 / 9, 0.08, 100); view.yaw = face; let sides = 0, was = true, y = 0, jump = 0;
    for (let i = 0; i < 300; i++) {
      // Two seconds below, one on the way up, and for a third of a second the game still has him below.
      const up = Math.max(0, Math.min(1, (i - 120) / 60)) * 1.04; me.position[1] = up; if (i > 200) Object.assign(me, { stance: 'stand', under: false });
      view.down = { hips: [0, 0.95, 0], head: [-Math.sin(face) * 0.1, 1.66, -Math.cos(face) * 0.1], falls: false }; view.turn(i < 120 ? 0.03 : 0, 0); view.update(1 / 60, me, me.position, world, lens); if (i < 60) { /* He is put into the water: softly up to his head first. */ y = lens.position.y; continue; }
      const wet = lens.position.y < LEVEL, at = `facing ${face}, picture ${i}`; if (wet !== was) sides++; was = wet; jump = Math.max(jump, Math.abs(lens.position.y - y)); y = lens.position.y;
      if (i < 120) { assert.ok(wet, `${at}: the lens is out of the water`); assert.ok(Math.abs(lens.position.y - 1.66) < 0.35, `${at}: the lens is at ${lens.position.y.toFixed(2)} m, his head at 1.66`); } if (i > 190) assert.ok(!wet, `${at}: his head is out, the lens is not`);
      const q = new Vector3(view.down.head[0], up + 1.66, view.down.head[2]).project(lens); assert.ok(Math.abs(q.x) < 1 && Math.abs(q.y) < 1 && q.z < 1, `${at}: his head at ${q.x.toFixed(2)} ${q.y.toFixed(2)}`);
    }
    assert.equal(sides, 1, `facing ${face}: ${sides} times through the surface`); assert.ok(jump < 0.75, `facing ${face}: ${jump.toFixed(2)} m at the surface`);
  }
});
test('aiming, the key takes it to the other shoulder, in one movement: up first, and aside as far as that carries it', () => {
  // The key did nothing while he aimed: a picture later the side he was on was home again. And `aims`, eight of its ten leaps: the way over is round the circle that stays free at the cross, and the lens stood 24 cm higher from one picture to the next.
  for (const pitch of [-0.2, 0, 0.1]) for (const from of [1, -1] as const) {
    const me = man({ aiming: true }), view = new ChaseCamera(), lens = new PerspectiveCamera(56, 16 / 9, 0.08, 100); view.pitch = pitch; view.shoulder = from; view.down = { hips: [0, 0.95, 0], head: [0, 1.6, -0.08], falls: false };
    for (let i = 0; i < 60; i++) view.update(1 / 30, me, me.position, town([]), lens); const at = `pitch ${pitch}, from ${from}`; let y = lens.position.y, most = 0, took = 0; view.shoulder = from > 0 ? -1 : 1;
    for (let i = 1; i <= 45; i++) { view.update(1 / 30, me, me.position, town([]), lens); most = Math.max(most, Math.abs(lens.position.y - y)); y = lens.position.y; if (!took && lens.position.x * from < -0.5) took = i / 30; }
    assert.ok(most < 0.13, `${at}: ${(most * 100).toFixed(0)} cm up or down in one picture`); assert.ok(took > 0 && took < 0.75, `${at}: over there after ${took.toFixed(2)} s`);
  }
});
test('the key for the other shoulder is obeyed wherever the lens has room there, walking and aiming, and back again', () => {
  // With a wall within a metre of the other side it did nothing. `room`: whether the lens can stand there at all.
  for (const aiming of [true, false]) for (const [wall, room] of [[9, true], [1, true], [0.7, true], [0.5, true], [0.25, false]] as const) {
    const me = man({ aiming }), view = new ChaseCamera(), lens = new PerspectiveCamera(56, 16 / 9, 0.08, 100), w = town([[-wall - 0.3, -wall, -9, 9]]), at = `${aiming ? 'aiming' : 'walking'}, wall at ${wall} m`; view.down = { hips: [0, 0.95, 0], head: [0, 1.6, -0.08], falls: false };
    const run = (secs: number) => { for (let i = 0; i < secs * 30; i++) view.update(1 / 30, me, me.position, w, lens); return lens.position.x; };
    assert.ok(run(2) > 0.3, `${at}: at the right shoulder first`); view.shoulder = -1; for (const s of [0.8, 2]) assert.ok(room ? run(s) < -0.2 : run(s) > 0.3, `${at}: lens at ${lens.position.x.toFixed(2)}`); view.shoulder = 1; assert.ok(run(0.9) > 0.3, `${at}: and back, lens at ${lens.position.x.toFixed(2)}`);
  }
});
test('he turns round fast beside a wall: the lens sets off in time and is not pushed there in one picture', () => {
  // 9, `inside.ts 9` at 28.05 s: 240 degrees a second in a room. It reckoned with half of that, came too late, and stood 30 cm nearer from one picture to the next. Under the sky, with an arm twice as long, 180.
  const under = (walls: Box[], high: number) => ({ ...town(walls), ray(this: { distance: number }, x: number, y: number, z: number, dx: number, dy: number, dz: number, far: number) { (town(walls) as unknown as { ray(this: unknown, ...n: number[]): void }).ray.call(this, x, y, z, dx, dy, dz, far); if (dy > 0.05) this.distance = Math.min(this.distance, (high - y) / dy); } }) as unknown as World;
  for (const [rate, high] of [[240, 2.6], [180, Infinity]]) for (const way of [1, -1]) for (const off of [-1.1, -0.9, 0.9, 1.1]) {
    const me = man(), view = new ChaseCamera(), lens = new PerspectiveCamera(56, 16 / 9, 0.08, 100), w = under([off > 0 ? [off, off + 0.3, -9, 9] : [off - 0.3, off, -9, 9]], high); let most = 0, was = [0, 0, 0];
    for (let i = 0; i < 240; i++) {
      view.turn(i > 120 && i <= 120 + (180 / rate) * 60 ? (way * Math.PI * rate) / 180 / 60 : 0, 0); view.update(1 / 60, me, me.position, w, lens);
      // How it stands to him, seen from his own view: what the hand turns is no step.
      const s = Math.sin(view.yaw), c = Math.cos(view.yaw), [x, y, z] = lens.position.toArray(), now = [x * c - z * s, y, x * s + z * c]; if (i > 90) most = Math.max(most, Math.hypot(...now.map((v, k) => v - was[k]))); was = now;
    }
    assert.ok(most < 0.13, `${rate} degrees a second, turning ${way}, wall at ${off} m: ${(most * 100).toFixed(0)} cm in one picture`);
  }
});
