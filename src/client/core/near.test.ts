import assert from 'node:assert/strict';
import test from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import { AGAIN, APART, arm, blocks, boxed, casts, CHARGE, crosses, gap, Gone, HALF, hides, HORSE, linked, LONGEST, parts, shape, stands, struck, TAKES, VEIL, touches, veils, whole, WITHIN, over } from './near.ts';
import { ANIMS } from '../../shared/constants.ts';
import type { Vec3 } from '../../shared/types.ts';

const dt = 1 / 60;
test('nobody dissolves in plain view: who touches the lens is gone within two pictures, who stands before it stays, and he is back within two pictures', () => {
  const g = new Gone<string>(); assert.ok(WITHIN <= 0.35 && AGAIN <= 0.45); for (const far of [3, 1.2, 0.8, 0.5, WITHIN + 0.01]) { assert.equal(g.ask('a', far, dt), 0, `${far} m`); assert.equal(g.size, 0, 'nobody is remembered who does not touch it'); }
  let n = 0, share = 0; while (share < 1 && n < 60) { share = g.ask('a', WITHIN - 0.01, 1 / 60); n++; } assert.ok(n <= 3, `gone after ${n} pictures`);
  assert.equal(g.ask('a', AGAIN - 0.02, 1 / 60), 1, 'a hand further does not bring him back'); n = 0; while (share > 0 && n < 60) { share = g.ask('a', AGAIN + 0.01, 1 / 60); n++; } assert.ok(n <= 3, `back after ${n} pictures`); assert.equal(g.size, 0);
});
test('never half for longer than it takes, however he moves at the border', () => {
  const g = new Gone<string>(); let run = 0, longest = 0; for (let i = 0; i < 1200; i++) { const s = g.ask('a', WITHIN + 0.2 * Math.sin(i / 9), dt); run = s > 0 && s < 1 ? run + dt : 0; longest = Math.max(longest, run); } assert.ok(longest <= TAKES + dt, `${longest}`);
});
test('somebody between the lens and him hides him, somebody beside, behind or under the line does not', () => {
  const eye: Vec3 = [0, 1.6, 3], me: Vec3 = [0, 0, 0]; assert.ok(hides(eye, me, [0, 0, 1.5], 1.8)); assert.ok(!hides(eye, me, [0.9, 0, 1.5], 1.8)); assert.ok(!hides(eye, me, [0, 0, 4], 1.8)); assert.ok(!hides(eye, me, [0, 0, 0.3], 1.8), 'who holds on to him stays'); assert.ok(!hides(eye, me, [0, 0, 1.5], 0.9), 'he sees over somebody who kneels');
});
test('who holds him by the hand over the edge stays in the picture, or he hangs from nothing', () => {
  const holds = { id: 1, stunt: { with: 0 } }, hangs = { id: 0, stunt: { with: 1 } }, alone = { id: 2, stunt: {} }, stands = { id: 3 };
  assert.ok(linked(holds, hangs)); assert.ok(linked(hangs, holds)); assert.ok(linked(holds, { id: 0 })); for (const o of [alone, stands]) { assert.ok(!linked(o, hangs)); assert.ok(!linked(holds, o)); } assert.ok(!linked(alone, stands));
  // And the drawing asks it before it asks who stands in the way.
  const drawn = readFileSync(new URL('../characters/players/index.ts', import.meta.url), 'utf8'), asks = drawn.indexOf('linked(s.state, me.state)'); assert.ok(asks > 0 && asks < drawn.indexOf("this.gone.soon('friend'"));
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
test('the crowds of the stage know where the player is, or nobody in them goes out of the way of the lens', () => {
  const dir = new URL('../stage/', import.meta.url), files = readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts')).map((f) => [f, readFileSync(new URL(f, dir), 'utf8')] as const).filter(([, s]) => /new (this\.api\.)?Army\(/.test(s));
  assert.ok(files.length >= 3); for (const [f, s] of files) { assert.match(s, /\.local = ctx\.local/, f); assert.match(s, /\.film = ctx\.film/, f); }
});
test('something large comes down behind them: whoever stands before it goes away, right before the lens, and whoever stands beside that line stays', () => {
  const eye: Vec3 = [0, 1.7, 3], seen: Vec3 = [-1.5, 0, 0], me = { seen, position: seen, blow: [[2.5, 0.6, -1.5] as Vec3] }, before: Vec3 = [1.2, 0, 0.8], beside: Vec3 = [4, 0, 2];
  assert.equal(stands(eye, parts({ seen, position: seen }), before, 0, 'man').hides, false, 'without it he stays'); assert.equal(stands(eye, parts(me), before, 0, 'man').hides, true); assert.equal(stands(eye, parts(me), beside, 0, 'man').hides, false);
  const crate = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1.2, 0, 0.8, 1]; assert.equal(boxed(crate, [-0.4, 0, -0.4], [0.4, 1.9, 0.4], eye, seen).hides, false); assert.equal(boxed(crate, [-0.4, 0, -0.4], [0.4, 1.9, 0.4], eye, seen, 1, me.blow).hides, true);
});
test('he lies there and a dog or a man runs across: it is known before it covers him, and who only stands there or runs elsewhere is not in the way', () => {
  const eye: Vec3 = [0, 1.8, 4], him: Vec3[] = [[0, -0.9, 0]]; for (const [who, v] of [['dog', 6], ['man', 4], ['rider', 9]] as const) {
    let known = 0, covers = -1; for (let x = -4, t = 0; x < 1 && covers < 0; x += v / 60, t += 1 / 60) { const at: Vec3 = [x, 0, 1.2]; if (crosses(eye, him, at, -Math.PI / 2, who, true, v, 0).hides) known ||= t; if (stands(eye, him, at, -Math.PI / 2, who, true).hides) covers = t; }
    assert.ok(known > 0 && covers - known > 0.1, `${who}: ${(covers - known).toFixed(2)} s before`);
    assert.ok(!crosses(eye, him, [-2.5, 0, 1.2], -Math.PI / 2, who, true, -v, 0).hides, 'runs away'); assert.ok(!crosses(eye, him, [-2.5, 0, 1.2], -Math.PI / 2, who, true, 0, 0).hides, 'stands');
  }
  assert.ok(!crosses(eye, him, [-1.2, 0, 1.2], -Math.PI / 2, 'man', false, 5, 0).hides, 'he is on his feet: nobody goes early');
});
test('the car or the horse at his hips stays while he falls and lies, and the one that hit him wherever it goes on to', () => { assert.ok(struck(true, 0.3)); assert.ok(!struck(true, 6)); assert.ok(!struck(false, 0.3)); assert.ok(struck(false, 6, true)); });
test('what hit him is never gone: half clear at most, with its shadow, and whole again once it does not touch the lens', () => {
  const g = new Gone<number>(); let share = 0; for (let t = 0; t < 1; t += 1 / 60) { share = g.ask(1, 0, 1 / 60, HALF); assert.ok(share <= HALF && casts(share)); } assert.equal(share, HALF);
  // It had gone already when it hit him: it comes back at once as far as that.
  for (let t = 0; t < 0.3; t += 1 / 60) share = g.ask(1, 0, 1 / 60); assert.equal(share, 1); for (let t = 0; t < 0.1; t += 1 / 60) share = g.ask(1, 0, 1 / 60, HALF); assert.equal(share, HALF);
  for (let t = 0; t < 0.2; t += 1 / 60) share = g.ask(1, 9, 1 / 60, HALF); assert.equal(share, 0);
});
test('a horse or a car that will run into him is known more than half a second before the touch, one that stands, passes by or rides away is not', () => {
  const him: Vec3 = [0, 0, 0], no: Vec3 = [0, 0, 0], across = -Math.PI / 2; const t = touches([6, 0, 0], across, HORSE, [-11, 0, 0], him, no); assert.ok(t > 0.3 && t < 0.42, `${t}`);
  assert.equal(touches([6, 0, 0], across, HORSE, [11, 0, 0], him, no), Infinity); assert.equal(touches([6, 0, 3], across, HORSE, [-11, 0, 0], him, no), Infinity, 'it goes past'); assert.equal(touches([1, 0, 0], across, HORSE, [-0.5, 0, 0], him, no), Infinity, 'it stands'); assert.equal(touches([20, 0, 0], across, HORSE, [-11, 0, 0], him, no), Infinity, 'far away'); assert.equal(touches([6, 3, 0], across, HORSE, [-11, 0, 0], him, no), Infinity, 'a storey higher');
  // He rides by a horse's width beside him: with his arm up he will strike, otherwise he only rides by.
  // From a horse that stands he strikes as well: with his arm up, and near enough.
  const up = arm(ANIMS.indexOf('thrust')); assert.equal(touches([1.4, 0, 0], 0, HORSE, no, him, no), Infinity); assert.equal(touches([1.4, 0, 0], 0, HORSE, no, him, no, up), 0); assert.equal(touches([4, 0, 0], 0, HORSE, no, him, no, up), Infinity);
  assert.equal(touches([4, 0, 1.4], across, HORSE, [-6.5, 0, 0], him, no, 0, 0), Infinity); assert.ok(touches([4, 0, 1.4], across, HORSE, [-6.5, 0, 0], him, no, arm(ANIMS.indexOf('thrust')), 0) < 0.5); assert.equal(arm(ANIMS.indexOf('mountedCharge')), 0);
  // He runs, and it aims at where he will be: straight at him it would never hit him.
  assert.ok(touches([6, 0, -3], across, HORSE, [-11, 0, 0], him, [0, 0, -5.5]) < CHARGE); assert.equal(touches([6, 0, 0], across, HORSE, [-11, 0, 0], him, [0, 0, -7]), Infinity, 'he is out of its way by then');
  // From eight sides, at a gallop and as a car at 40 km/h, with a hand's breadth of a turn on the way: never known later than half a second before.
  for (const [half, v] of [[HORSE, 11], [[0.9, 2.3], 11.1]] as const) for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4, way: Vec3 = [-Math.sin(a) * v, 0, -Math.cos(a) * v]; let known = -1; for (let s = 1.2; s > 0; s -= 1 / 60) { const d = v * s + half[1] + 0.3; if (known < 0 && touches([Math.sin(a) * d + 0.2, 0, Math.cos(a) * d], a, half, way, him, no) < CHARGE) known = s; } assert.ok(known > 0.6, `from ${k * 45} degrees known ${known.toFixed(2)} s before`); }
});
test('whatever strikes him is whole until the two are apart; only if it stands against him for long it may go half clear', () => {
  assert.ok(whole(0, 0.1)); assert.ok(!whole(APART + 0.1, 0.1)); assert.ok(whole(APART + 1, 0.1, true), 'struck from a length off, the horse is still coming'); assert.ok(!whole(0, LONGEST + 0.1)); assert.equal(gap([0, 0, 0], 0, HORSE, [0.3, 0, 1]), 0); assert.ok(Math.abs(gap([0, 0, 0], Math.PI / 2, HORSE, [2.3, 0, 0]) - 1) < 1e-9);
});
test('does it come through the lens, or between the lens and him, on its way to him? From behind it does, from the side it only comes to him, and from before him it rides on through the lens', () => {
  const eye: Vec3 = [0.5, 1.7, 3.3], him: Vec3 = [0, 0, 0], no: Vec3 = [0, 0, 0], from = (deg: number, far = 8) => { const a = (deg * Math.PI) / 180, at: Vec3 = [Math.sin(a) * far, 0, Math.cos(a) * far], v: Vec3 = [-Math.sin(a) * 11, 0, -Math.cos(a) * 11]; return blocks(at, a, HORSE, 2.5, v, him, no, eye, touches(at, a, HORSE, v, him, no)); };
  assert.ok(from(0)); assert.ok(from(15)); assert.ok(!from(90)); assert.ok(!from(180), 'not yet'); assert.ok(from(180, 4)); assert.ok(!from(-90));
});
test('he lies on the bonnet: seen over it, and not over the roof', () => {
  const low: Vec3 = [-0.9, 0, -2.2], high: Vec3 = [0.9, 1.43, 2.2], still = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], covers = (eye: Vec3, him: Vec3) => shape(low, high).some(([a, b]) => boxed(still, a, b, eye, [him[0], him[1] - 1.3, him[2]]).hides);
  assert.ok(!covers([3.5, 1.9, -1.6], [0, 1.1, -1.6])); assert.ok(covers([3.5, 1.4, 0.5], [-1.6, 0.4, 0.5])); assert.ok(covers([0, 1.6, 4], [0, 1, -1.8]));
});
test('what has gone for the lens takes its shadow with it, and what is there has one', () => { const g = new Gone<number>(); assert.ok(casts(g.ask(1, 5, 1 / 60))); let share = 0; for (let t = 0; t < 0.3; t += 1 / 60) share = g.ask(1, 0.1, 1 / 60); assert.ok(share === 1 && !casts(share)); for (let t = 0; t < 0.3; t += 1 / 60) share = g.ask(1, 5, 1 / 60); assert.ok(casts(share)); });
test('the car that hit him turns half clear before it covers him, and not when it stands beside him or drives away', () => {
  // The lens looks over a car at the origin (it stands along z) at somebody who lies beside its far door.
  const e = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], low: Vec3 = [-0.9, 0, -2.3], high: Vec3 = [0.9, 1.45, 2.3], eye: Vec3 = [2.4, 2.2, 0], beside: Vec3 = [-1.3, 0.3, 0], before: Vec3 = [-1.3, 0.3, -3.1];
  assert.ok(veils(e, low, high, eye, beside, [0, 0]), 'behind it'); assert.ok(!veils(e, low, high, eye, before, [0, 0]), 'before its bonnet, it stands');
  assert.ok(veils(e, low, high, [2.4, 2.2, -3.1], before, [0, -7]), 'it drives towards its -z, a quarter of a second later it is before him'); assert.ok(!veils(e, low, high, [2.4, 2.2, -3.1], before, [0, 7]), 'it drives away from him');
  assert.ok(!veils(e, low, high, [2.4, 2.2, -3.1], before, [0, -7], 0.1), 'at the blow itself it stays whole: it does not hide him yet'); assert.ok(veils(e, low, high, eye, beside, [0, 0], 0), 'but where it hides him it goes half clear at once');
  assert.ok(!veils(e, low, high, [-4, 2.2, 0], beside, [0, 0]), 'the lens is on his side');
});
test('the lens in the horse that struck him: it goes before the lens is in it, not when it only passes beside the lens', () => {
  const eye: Vec3 = [0, 1.7, 0]; assert.ok(over(eye, [1.6, 0, 0], Math.PI / 2, -11, 0)); assert.ok(!over(eye, [1.6, 0, 0], Math.PI / 2, 11, 0)); assert.ok(!over(eye, [2.6, 0, 0], Math.PI / 2, -11, 0), 'two pictures before, not nine'); assert.ok(!over(eye, [1.3, 0, -2], 0, 0, 11)); assert.ok(!over(eye, [4, 0, 0], Math.PI / 2, -11, 0), 'no sooner than it must'); assert.ok(!over(eye, [0.6, 0, 0], 0, 0, 11), 'close beside the lens');
  const g = new Gone<number>(); let share = 0; for (let t = 0, x = 4; t < 0.3 && x > 0; t += 1 / 60, x -= 11 / 60) { share = g.ask(1, over(eye, [x, 0, 0], Math.PI / 2, -11, 0) ? 0 : 9, 1 / 60); if (x < 1.2) assert.ok(share > 0.85, `${x.toFixed(2)} m: ${share.toFixed(2)}`); }
});

/** What of ten men in a row is left before him: each lets so much through as he is clear. */
const left = (g: Gone<number>, men: number, strikes = -1) => { let through = 1; for (let t = 0; t < 40; t++) { g.next(); through = 1; for (let i = 0; i < men; i++) through *= g.ask(i, 2, dt, 1, true, i === strikes); } return through; };
test('ten men between the lens and him are no more in the way than one: among many he is found in the picture', () => {
  const one = left(new Gone<number>(), 1); assert.ok(Math.abs(one - VEIL) < 1e-9); for (const men of [2, 3, 4, 10]) { const seen = left(new Gone<number>(), men); assert.ok(seen > one - 0.05, `${men}: ${seen.toFixed(2)} of him is seen`); }
  assert.ok(left(new Gone<number>(), 10, 3) > one, 'and who strikes him stays as a shade');
});
test('the picture does not flicker when the number of men before him changes: nobody jumps, and alone again he is as one man is', () => {
  const g = new Gone<number>(); left(g, 10); let was = 1; for (let t = 0; t < 60; t++) { g.next(); const s = g.ask(0, 2, dt, 1, true); assert.ok(Math.abs(s - was) < 0.2, `${was} to ${s}`); was = s; } assert.ok(Math.abs(was - VEIL) < 1e-9); assert.equal(g.dense, false);
});
test('in a throng a shield beside the line and a man pressed against him are in the way too', () => {
  const eye: Vec3 = [0, 1.6, 3], me: Vec3 = [0, 0, 0]; for (const at of [[0.6, 0, 1.5], [0, 0, 0.4]] as Vec3[]) { assert.equal(stands(eye, [me], at, 0, 'man').hides, false); assert.equal(stands(eye, [me], at, 0, 'man', false, true).hides, true); }
  assert.equal(stands(eye, [me], [0, 0, -0.5], 0, 'man', false, true).hides, false, 'behind him'); assert.equal(stands(eye, [me], [0.5, 0, 0], 0, 'man', false, true).hides, false, 'beside him');
});
test('a horse without a rider hides him and is gone when the lens comes into it', () => {
  const me: Vec3 = [0, 0, 0]; assert.equal(stands([0, 1.6, 3], [me], [0, 0, 1.5], Math.PI / 2, 'horse').hides, true); assert.equal(stands([0, 1.3, 1.9], [me], [0, 0, 1.5], Math.PI / 2, 'horse').far, 0); assert.equal(stands([0, 1.6, 3], [me], [0, 0, 1.5], Math.PI / 2, 'carcass').hides, false, 'one that lies is looked over');
});
