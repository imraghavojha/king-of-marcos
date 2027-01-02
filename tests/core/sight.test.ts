import { before } from '../fixtures/old-lens.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import * as ballistics from '../../src/client/core/aim.ts';
import { ChaseCamera } from '../../src/client/core/camera.ts';
import { Input } from '../../src/client/core/input.ts';
import { Button, type PlayerState, type Vec3 } from '../../src/shared/types.ts';
import { newMotion } from '../../src/shared/movement.ts';
import { World } from '../../src/sim/world.ts';
import type { CompiledBuilding } from '../../src/shared/city.ts';

const { aimPoint, anglesTo, barrelBlock, direction, solidRay } = ballistics;

function room(boxes: [center: Vec3, half: Vec3][]) {
  const building: CompiledBuilding = { id: 1, name: null, hero: true, enterable: true,
    min: [-6, 0, -40], max: [6, 4, 4], panels: boxes.map(([center, half]) => ({
      kind: 'wall', surface: 'brick', build: 'brick', center, half, yaw: 0, pitch: 0,
      storey: 0, health: 100, mass: 100, supports: [], need: 0, outline: null, opening: null,
    })) };
  return new World([building]);
}
const player = (): PlayerState => ({ id: 0, character: 'raghav', position: [0, 0, 0], velocity: [0, 0, 0],
  yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'carbine', ammo: 30, reserve: 10,
  reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion() });

test('both shoulders converge at the actual target depth, including inside the old 1.85 m blind spot', () => {
  for (const shoulder of [-1, 1]) for (const y of [1.04, 1.5]) for (const distance of [0.75, 2, 8, 30]) {
    const w = room([[[0, 1.5, -distance - 0.1], [4, 1.5, 0.1]]]);
    const camera: Vec3 = [shoulder * 0.55, y + 0.15, 1.5], eye: Vec3 = [0, y, 0];
    const aim = aimPoint(w, undefined, 0, camera, [0, 0, -1], eye);
    const ray = direction(...anglesTo(eye, aim)), hit = solidRay(w, eye, ray, 50);
    assert.ok(Math.abs(hit * ray[0] - camera[0]) < 0.001);
    assert.ok(Math.abs(hit * ray[1] + y - camera[1]) < 0.001);
    assert.equal(barrelBlock(w, eye, aim, 50), undefined);
    w.rest();
  }
});

test('a corner or sill between the gun and a visible mark is warned at first contact', () => {
  for (const side of [-1, 1]) for (const sill of [false, true]) {
    const w = room([[[0, 1.5, -8.1], [4, 1.5, 0.1]], [[0, 0.8, -0.6], [sill ? 4 : 0.25, sill ? 0.75 : 0.8, 0.1]]]);
    const eye: Vec3 = [0, 1.5, 0], lens: Vec3 = [0.6 * side, 1.72, 1.5];
    const mark = aimPoint(w, undefined, 0, lens, [0, 0, -1], eye);
    const hit = barrelBlock(w, eye, mark, 50);
    assert.ok(hit && Math.abs(hit[2] + 0.5) < 0.001);
    assert.equal(barrelBlock(w, eye, mark, 0.3), undefined);
    w.rest();
  }
});

test('a jamb beside a clear centre line leaves at least four fifths of the view clear', () => {
  for (const side of [1, -1] as const) {
    const w = room([[[side * 2.55, 1.5, 1], [2, 1.5, 0.1]], [[0, 3, 0], [4, 0.1, 4]]]);
    const c = new ChaseCamera(), p = player(), lens = new PerspectiveCamera(56, 16/9, 0.08, 100);
    c.shoulder = side;
    for (let i = 0; i < 90; i++) c.update(1/30, p, p.position, w, lens);
    const eye = lens.position.toArray();
    let blocked = 0;
    for (let i = 0; i < 50; i++) {
      const r = new Vector3((i + 0.5) / 25 - 1, 0, 0.5).unproject(lens).sub(lens.position).normalize();
      if (solidRay(w, eye, r.toArray(), 1.8, true) < 1.8) blocked++;
    }
    assert.ok(blocked <= 10, blocked + '/50 samples obscured');
    assert.deepEqual(eye, c.position);
    w.rest();
  }
});

test('at 30 and 60 Hz the cross stays on a two metre mark through aim and shoulder swap', () => {
  for (const hz of [30, 60]) {
    const w = room([[[0, 1.5, -2.1], [5, 1.5, 0.1]]]);
    const c = new ChaseCamera(), p = player(), lens = new PerspectiveCamera(56, 16/9, 0.08, 100);
    const step = () => c.update(1/hz, p, p.position, w, lens);
    for (let i = 0; i < hz; i++) step();
    const mark = aimPoint(w, undefined, 0, c.position, direction(c.yaw+c.glance,c.pitch-c.tip), [0,1.5,0]);
    p.aiming = true;
    for (let i = 0; i < 2 * hz; i++) {
      if (i === hz/2) c.shoulder = -1;
      step();
      // The real click can precede the next simulation tick by 33 ms.
      if (i + 1 === hz/6) assert.ok(c.zoom >= 0.98, 'reserve a tick for input');
      if (i + 1 === hz/5) assert.ok(c.zoom >= 0.98);
      const q = new Vector3(...mark).project(lens);
      assert.ok(Math.hypot(q.x,q.y) < 0.025, hz + ' Hz frame ' + i + ': ' + q.toArray());
    }
    w.rest();
  }
});

test('numbers, wheel and pack navigation do not leak actions into play', (t) => {
  const handlers = new Map<string, (e: unknown) => void>();
  const canvas = { addEventListener(name: string, callback: (e: unknown) => void) { handlers.set(name, callback); } };
  Object.assign(globalThis, { window: canvas, document: { ...canvas, pointerLockElement: canvas } });
  // Not beyond this test: Rapier takes a page's clock where it finds a window, and stops when that has none.
  t.after(() => { delete (globalThis as { window?: unknown }).window; delete (globalThis as { document?: unknown }).document; });
  const keys = new Input(canvas as never);
  const press = (code: string) => handlers.get('keydown')!({ code, preventDefault() {} });
  const wheel = (deltaY: number) => handlers.get('wheel')!({ deltaY, timeStamp: 100 });
  keys.slots = 3;
  press('ShiftLeft'); press('Digit3'); wheel(2);
  assert.equal(keys.slot, 2);
  wheel(100);
  assert.equal(keys.slot, 0);
  assert.equal(keys.take(), Button.sprint);
  keys.clear();
  keys.handsBusy = true;
  press('Digit3'); wheel(100); press('KeyR'); press('KeyE');
  assert.equal(keys.slot, 0);
  assert.equal(keys.take(), Button.use);
  keys.handsBusy = false;
  keys.clear();
  keys.packing = true;
  keys.pack = { slot: 2, loops: ['brick', null, 'dressing'] };
  press('Digit2');
  assert.equal(keys.take(), Button.nextPocket);
  assert.equal(keys.slot, 0);
  press('Enter'); handlers.get('blur')!({});
  assert.equal(keys.take(), 0);
});

test('a downed player beside a doorway still has a clear line through the frame', () => {
  const w = room([[[2.25,1.5,1.1],[1.75,1.5,0.1]], [[-2.25,1.5,1.1],[1.75,1.5,0.1]]]);
  const c = new ChaseCamera(), p = player(), lens = new PerspectiveCamera(56,16/9,0.08,100);
  for (let i = 0; i < 60; i++) c.update(1/60,p,p.position,w,lens);
  p.health = 0;
  p.stance = 'downed';
  c.down = { hips: [0,0.3,0], head: [0,0.55,-0.52], falls: true };
  for (let i = 0; i < 120; i++) c.update(1/60,p,p.position,w,lens);
  const eye = lens.position.toArray();
  let blocked = 0;
  for (let i = 0; i < 50; i++) {
    const ray = new Vector3((i + 0.5) / 25 - 1, 0, 0.5).unproject(lens).sub(lens.position).normalize();
    if (solidRay(w,eye,ray.toArray(),Math.hypot(...eye) - 0.4,true) < Math.hypot(...eye) - 0.41) blocked++;
  }
  assert.ok(blocked <= 10, blocked + '/50 columns obscured');
  const chest = new Vector3(0,0.4,-0.2).project(lens);
  assert.ok(Math.abs(chest.x) <= 1 && Math.abs(chest.y) <= 1 && chest.z < 1, chest.toArray().join(','));
  w.rest();
});

before('one person stepping into a short orbit cannot occupy the lens, even without a crowd', async () => {
  const { emptySoldiers } = await import('../../src/sim/index.ts');
  const w = room([[[0,1.5,1.5],[4,1.5,0.1]], [[0,2.4,0],[4,0.1,4]]]);
  const p = player(), c = new ChaseCamera(), lens = new PerspectiveCamera(56,16/9,0.08,100);
  const step = () => c.update(1/60,p,p.position,w,lens);
  for (let i=0;i<120;i++) step();
  const man = emptySoldiers(1);
  man.count = 1;
  man.x[0] = lens.position.x;
  man.z[0] = lens.position.z - 0.1;
  c.army = man;
  step();
  assert.ok(Math.hypot(lens.position.x - man.x[0],lens.position.z - man.z[0]) >= 0.3, 'eye in head at ' + [man.x[0],man.z[0]] + ', lens ' + lens.position.toArray());
  w.rest();
});

/** One man of the ranks, as the picture gets him. */
const man = (x: number, z: number, unit = 0) => ({ count: 1, unit: [unit], anim: [0], phase: [0], x: [x], y: [0], z: [z], yaw: [0], flags: [0] }) as never;
test('a man between the gun and the cross is shown like a wall, for he is the one who is hit', () => {
  const w = room([[[0, 1.5, -20.1], [6, 1.5, 0.1]]]), eye: Vec3 = [0, 1.5, 0], lens: Vec3 = [0.6, 1.72, 1.5];
  // The cross goes past him on the right, the shot over the shoulder does not.
  const beside = man(0.05, -4.5), mark = aimPoint(w, beside, 99, lens, [0, 0, -1], eye); assert.ok(mark[2] < -19, `the cross is on the wall behind him: ${mark}`);
  const hit = barrelBlock(w, eye, mark, 50, beside, 99); assert.ok(hit && Math.abs(hit[2] + 4.5) < 0.1, `${hit}`);
  assert.equal(barrelBlock(w, eye, mark, 50, man(-1.2, -4.5), 99), undefined, 'somebody beside the line is no obstacle'); assert.equal(barrelBlock(w, eye, mark, 50, man(0.05, -4.5), 0), undefined, 'nor is a dead man');
  // With the cross on himself there is nothing to say.
  const on = man(0.6, -4.5), at = aimPoint(w, on, 99, lens, [0, -0.05, -1], eye); assert.ok(Math.abs(at[2] + 4.5) < 0.1); assert.equal(barrelBlock(w, eye, at, 50, on, 99), undefined); w.rest();
});
test('beside his ear and between his arm and his hip the cross is on what is behind him', () => {
  const w = room([[[0, 1.5, -20.1], [6, 1.5, 0.1]]]);
  for (const [x, y, hits] of [[0, 1.7, true], [0.3, 1.7, false], [0.3, 1.2, true], [0.3, 0.5, false], [0, 1.93, false]] as const) { const z = aimPoint(w, man(0, -6), 99, [x, y, 1], [0, 0, -1], [x, y, 0])[2]; assert.equal(Math.abs(z + 6) < 0.1, hits, `${x} ${y}: ${z}`); }
  w.rest();
});
test('with the barrel against a wall the sight says so, and before a man at arm\'s length it does not', () => {
  const near = room([[[0, 1.5, -0.6], [4, 1.5, 0.1]]]), eye: Vec3 = [0, 1.5, 0]; assert.ok(barrelBlock(near, eye, [0, 1.5, -0.5], 50, undefined, 99, 1)); assert.equal(barrelBlock(near, eye, [0, 1.5, -0.5], 50, undefined, 99), undefined); near.rest();
  const far = room([[[0, 1.5, -20.1], [6, 1.5, 0.1]]]); assert.equal(barrelBlock(far, eye, [0, 1.5, -0.5], 50, man(0, -0.5), 99, 1), undefined); far.rest();
});
