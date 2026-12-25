import assert from 'node:assert/strict';
import test from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import { AGAIN, boxed, Gone, hides, parts, stands, TAKES, WITHIN } from './near.ts';
import type { Vec3 } from '../../shared/types.ts';

const dt = 1 / 60;
test('what comes nearer than 1.2 m to the lens is gone within 0.15 s, wholly, and comes back only further out', () => {
  const g = new Gone<string>(); assert.equal(g.ask('a', WITHIN + 0.01, dt), 0); assert.equal(g.size, 0, 'nobody is remembered who is far away');
  let t = 0, share = 0; while (share < 1 && t < 1) { share = g.ask('a', WITHIN - 0.01, dt); t += dt; } assert.ok(t <= TAKES + dt * 1.01, `took ${t}`);
  assert.equal(g.ask('a', AGAIN - 0.05, dt), 1, 'a step back does not bring it back'); t = 0; while (share > 0 && t < 1) { share = g.ask('a', AGAIN + 0.05, dt); t += dt; } assert.ok(t <= TAKES + dt * 1.01); assert.equal(g.size, 0);
});
test('never half for longer than it takes, however he moves at the border', () => {
  const g = new Gone<string>(); let run = 0, longest = 0; for (let i = 0; i < 1200; i++) { const s = g.ask('a', 1.2 + 0.2 * Math.sin(i / 9), dt); run = s > 0 && s < 1 ? run + dt : 0; longest = Math.max(longest, run); } assert.ok(longest <= TAKES, `${longest}`);
});
test('somebody between the lens and him hides him, somebody beside, behind or under the line does not', () => {
  const eye: Vec3 = [0, 1.6, 3], me: Vec3 = [0, 0, 0]; assert.ok(hides(eye, me, [0, 0, 1.5], 1.8)); assert.ok(!hides(eye, me, [0.9, 0, 1.5], 1.8)); assert.ok(!hides(eye, me, [0, 0, 4], 1.8)); assert.ok(!hides(eye, me, [0, 0, 0.3], 1.8), 'who holds on to him stays'); assert.ok(!hides(eye, me, [0, 0, 1.5], 0.9), 'he sees over somebody who kneels');
});
test('a car: how near its side is, and whether it hides his chest and head, turned and tipped as it stands', () => {
  const c = Math.SQRT1_2, e = [c, 0, -c, 0, 0, 1, 0, 0, c, 0, c, 0, 10, 0, 0, 1], low: Vec3 = [-1, 0, -2.4], high: Vec3 = [1, 1.5, 2.4], at = (x: number, y: number, z: number): Vec3 => [10 + c * x + c * z, y, -c * x + c * z];
  assert.ok(Math.abs(boxed(e, low, high, at(3, 1, 0), null).far - 2) < 1e-9); assert.equal(boxed(e, low, high, at(0, 1, 0), null).far, 0); assert.ok(Math.abs(boxed(e, low, high, at(0, 2.5, 0), null).far - 1) < 1e-9);
  assert.ok(boxed(e, low, high, at(-3, 1.2, 0), at(2, 0, 0)).hides); assert.ok(!boxed(e, low, high, at(-3, 2.6, 0), at(1.4, 0, 0)).hides, 'over the roof he is seen'); assert.ok(!boxed(e, low, high, at(3, 1.2, 0), at(5, 0, 0)).hides, 'it stands behind the lens');
});
test('a broad tree hides him as soon as its near side is before him, a thin one only with its middle', () => {
  const eye: Vec3 = [0, 1.6, 3], me: Vec3 = [0, 0, 0]; assert.ok(hides(eye, me, [0.2, 0, 0.35], 9, 0.6)); assert.ok(!hides(eye, me, [0.2, 0, 0.35], 9, 0.1)); assert.ok(!hides(eye, me, [0.2, 0, -0.4], 9, 0.6), 'he stands before it');
});
test('a horse between the lens and him counts over its whole length, and a dog only if it is before his chest', () => {
  // He lies: what the lens is told is where his chest would be if he stood there, half a metre into the ground.
  const eye: Vec3 = [0, 1.5, 4], me: Vec3 = [0, -0.7, 0], across = Math.PI / 2;
  assert.equal(stands(eye, [me], [0, 0, 2], across, 'rider').hides, true); assert.equal(stands(eye, [me], [1, 0, 2], across, 'rider').hides, true, 'its head or its tail'); assert.equal(stands(eye, [me], [1, 0, 2], across, 'man').hides, false);
  assert.equal(stands(eye, [me], [1.1, 0, 2], 0, 'rider').hides, false, 'it goes past him, not across'); assert.equal(stands(eye, [me], [0, 0, -1.5], across, 'rider').hides, false, 'behind him');
  assert.equal(stands(eye, [me], [0, 0, 3], 0, 'dog').hides, false, 'the lens looks over it'); assert.ok(stands(eye, [me], [0, 0, 5.3], 0, 'rider').far < 0.2, 'its head is at the lens');
});
test('while he lies there a man is in the way with his shield, his hat and the roll on his back, and hips and head both count', () => {
  const eye: Vec3 = [0, 1.3, 0], seen: Vec3 = [0, -0.9, 3.8], me = { seen, position: [0, 0, 3.8] as Vec3, down: { hips: [0, 0.2, 0] as Vec3, head: [0.7, 0.2, 0.2] as Vec3, falls: true } };
  assert.equal(parts(me).length, 3); assert.equal(parts({ ...me, down: { ...me.down, falls: false } }).length, 1); assert.equal(parts({ seen, position: me.position }).length, 1);
  // Two metres from the lens and 0.6 m beside the line to his hips: his middle is past it, his shield is not.
  const beside: Vec3 = [-0.6, 0, 2]; assert.equal(stands(eye, [seen], beside, 0, 'man').hides, false); assert.equal(stands(eye, parts(me), beside, 0, 'man', true).hides, true);
  assert.equal(stands(eye, parts(me), [0.95, 0, 2], 0, 'man', true).hides, true, 'he hides the head'); assert.equal(stands(eye, parts(me), [-1.2, 0, 2], 0, 'man', true).hides, false, 'he stands well beside it'); assert.equal(stands(eye, parts(me), [0, 0, 5], 0, 'man', true).hides, false, 'behind him');
});
test('who mills about before the lens does not come and go', () => {
  const g = new Gone<string>(); for (let i = 0; i < 12; i++) g.ask('a', 3, 1 / 60, true, 0.5); assert.equal(g.ask('a', 3, 1 / 60, false, 0.5), 1); for (let i = 0; i < 20; i++) assert.equal(g.ask('a', 3, 1 / 60, false, 0.5), 1);
  for (let i = 0; i < 40; i++) g.ask('a', 3, 1 / 60, false, 0.5); assert.equal(g.size, 0); for (let i = 0; i < 12; i++) g.ask('b', 3, 1 / 60, true, 0.5); for (let i = 0; i < 12; i++) g.ask('b', 3, 1 / 60); assert.equal(g.size, 0, 'he runs again: at once');
});
test('the crowds of the stage know where the player is, or nobody in them goes out of the way of the lens', () => {
  const dir = new URL('../stage/', import.meta.url), files = readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts')).map((f) => [f, readFileSync(new URL(f, dir), 'utf8')] as const).filter(([, s]) => /new (this\.api\.)?Army\(/.test(s));
  assert.ok(files.length >= 3); for (const [f, s] of files) { assert.match(s, /\.local = ctx\.local/, f); assert.match(s, /\.film = ctx\.film/, f); }
});
