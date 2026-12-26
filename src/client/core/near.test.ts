import assert from 'node:assert/strict';
import test from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import { AGAIN, boxed, casts, charges, crosses, Gone, HALF, hides, HOLDS, parts, shape, stands, struck, TAKES, veils, WITHIN } from './near.ts';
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
test('something large comes down behind them: whoever stands before it goes away, right before the lens, and whoever stands beside that line stays', () => {
  const eye: Vec3 = [0, 1.7, 3], seen: Vec3 = [-1.5, 0, 0], me = { seen, position: seen, blow: [[2.5, 0.6, -1.5] as Vec3] }, before: Vec3 = [1.2, 0, 0.8], beside: Vec3 = [4, 0, 2];
  assert.equal(stands(eye, parts({ seen, position: seen }), before, 0, 'man').hides, false, 'without it he stays'); assert.equal(stands(eye, parts(me), before, 0, 'man').hides, true); assert.equal(stands(eye, parts(me), beside, 0, 'man').hides, false);
  const crate = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1.2, 0, 0.8, 1]; assert.equal(boxed(crate, [-0.4, 0, -0.4], [0.4, 1.9, 0.4], eye, seen).hides, false); assert.equal(boxed(crate, [-0.4, 0, -0.4], [0.4, 1.9, 0.4], eye, seen, 1, me.blow).hides, true);
});
test('he lies there and a dog or a man runs across: gone before it covers him, and who only stands there or runs elsewhere is not', () => {
  const eye: Vec3 = [0, 1.8, 4], him: Vec3[] = [[0, -0.9, 0]]; for (const [who, v] of [['dog', 6], ['man', 4], ['rider', 9]] as const) {
    const g = new Gone<number>(); let covers = 0; for (let x = -4; x < 1; x += v / 60) { const at: Vec3 = [x, 0, 1.2], share = g.ask(1, 3, 1 / 60, crosses(eye, him, at, -Math.PI / 2, who, true, v, 0).hides); if (stands(eye, him, at, -Math.PI / 2, who, true).hides && share < 0.6) covers++; }
    assert.ok(covers <= 1, `${who}: ${covers} pictures before him`);
    assert.ok(!crosses(eye, him, [-2.5, 0, 1.2], -Math.PI / 2, who, true, -v, 0).hides, 'runs away'); assert.ok(!crosses(eye, him, [-2.5, 0, 1.2], -Math.PI / 2, who, true, 0, 0).hides, 'stands');
  }
  assert.ok(!crosses(eye, him, [-1.2, 0, 1.2], -Math.PI / 2, 'man', false, 5, 0).hides, 'he is on his feet: nobody goes early');
});
test('the car or the horse at his hips stays while he falls and lies, and the one that hit him wherever it goes on to', () => { assert.ok(struck(true, 0.3)); assert.ok(!struck(true, 6)); assert.ok(!struck(false, 0.3)); assert.ok(struck(false, 6, true)); });
test('what hit him is never gone: half clear at most, with its shadow, and whole again once it hides him no more', () => {
  const g = new Gone<number>(); let share = 0; for (let t = 0; t < 1; t += 1 / 60) { share = g.ask(1, 0, 1 / 60, true, 0, HALF); assert.ok(share <= HALF && casts(share)); } assert.equal(share, HALF);
  // It had gone already when it hit him: it comes back at once as far as that.
  for (let t = 0; t < 0.3; t += 1 / 60) share = g.ask(1, 0, 1 / 60, true); assert.equal(share, 1); share = g.ask(1, 0, 1 / 60, true, 0, HALF); assert.ok(share < 1); for (let t = 0; t < 0.1; t += 1 / 60) share = g.ask(1, 0, 1 / 60, true, 0, HALF); assert.equal(share, HALF);
  for (let t = 0; t < 0.2; t += 1 / 60) share = g.ask(1, 9, 1 / 60, false, 0, HALF); assert.equal(share, 0);
});
test('a horse that will run into him in a moment does not go before the blow, one that stands, passes by or rides away may', () => {
  const him: Vec3 = [0, 0, 0]; assert.ok(charges([6, 0, 0], -11, 0, him)); assert.ok(!charges([6, 0, 0], 11, 0, him)); assert.ok(!charges([6, 0, 3], -11, 0, him)); assert.ok(!charges([1, 0, 0], -0.5, 0, him)); assert.ok(!charges([20, 0, 0], -11, 0, him));
});
test('he lies on the bonnet: seen over it, and not over the roof', () => {
  const low: Vec3 = [-0.9, 0, -2.2], high: Vec3 = [0.9, 1.43, 2.2], still = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], covers = (eye: Vec3, him: Vec3) => shape(low, high).some(([a, b]) => boxed(still, a, b, eye, [him[0], him[1] - 1.3, him[2]]).hides);
  assert.ok(!covers([3.5, 1.9, -1.6], [0, 1.1, -1.6])); assert.ok(covers([3.5, 1.4, 0.5], [-1.6, 0.4, 0.5])); assert.ok(covers([0, 1.6, 4], [0, 1, -1.8]));
});
test('what has gone for the lens takes its shadow with it, and what is there has one', () => { const g = new Gone<number>(); assert.ok(casts(g.ask(1, 5, 1 / 60))); let share = 0; for (let t = 0; t < 0.3; t += 1 / 60) share = g.ask(1, 0.1, 1 / 60); assert.ok(share === 1 && !casts(share)); for (let t = 0; t < 0.3; t += 1 / 60) share = g.ask(1, 5, 1 / 60); assert.ok(casts(share)); });
test('who sways in and out of the line stays gone between two sways, and is back soon after he has left it', () => {
  const g = new Gone<number>(); let half = 0, t = 0, share = 0; const ask = (hidden: boolean) => { share = g.ask(1, 3, dt, hidden, HOLDS); t += dt; if (share > 0.02 && share < 0.98) half += dt; };
  while (share < 1) ask(true); half = 0; for (let i = 0; i < 224; i++) ask(i % 24 < 8); assert.equal(half, 0, `half gone for ${half.toFixed(2)} s`); t = 0; while (share > 0 && t < 2) ask(false); assert.ok(t > HOLDS - dt && t < HOLDS + 0.6, `back after ${t}`);
});
test('the car that hit him turns half clear before it covers him, and not when it stands beside him or drives away', () => {
  // The lens looks over a car at the origin (it stands along z) at somebody who lies beside its far door.
  const e = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], low: Vec3 = [-0.9, 0, -2.3], high: Vec3 = [0.9, 1.45, 2.3], eye: Vec3 = [2.4, 2.2, 0], beside: Vec3 = [-1.3, 0.3, 0], before: Vec3 = [-1.3, 0.3, -3.1];
  assert.ok(veils(e, low, high, eye, beside, [0, 0]), 'behind it'); assert.ok(!veils(e, low, high, eye, before, [0, 0]), 'before its bonnet, it stands');
  assert.ok(veils(e, low, high, [2.4, 2.2, -3.1], before, [0, -7]), 'it drives towards its -z, a quarter of a second later it is before him'); assert.ok(!veils(e, low, high, [2.4, 2.2, -3.1], before, [0, 7]), 'it drives away from him');
  assert.ok(!veils(e, low, high, [2.4, 2.2, -3.1], before, [0, -7], 0.1), 'at the blow itself it stays whole: it does not hide him yet'); assert.ok(veils(e, low, high, eye, beside, [0, 0], 0), 'but where it hides him it goes half clear at once');
  assert.ok(!veils(e, low, high, [-4, 2.2, 0], beside, [0, 0]), 'the lens is on his side');
});
