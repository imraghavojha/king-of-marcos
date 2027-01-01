import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Animator, type Shown } from '../players/animator.ts';
import { B } from '../players/data.ts';
import { newMotion } from '../../../shared/movement.ts';
import { putFeet, treadOf } from './army.ts';
import { animator, clipsHere } from './bench/today.ts';
import { ramp } from './bench/scenes.ts';
import { LEG_WORDS, planted } from './crowd.wgsl.ts';
import { STAND } from './horse.ts';
import { Hoofed, hoofed, standOn } from './mount.ts';
import { Body, bodyOf, READS } from './player.ts';
import { on, PARTS, type Part } from './switch.ts';

const clips = { skip: clipsHere() ? false : 'the built clips of the players are not on this machine' }, dt = 1 / 60;
/** Runs with some switches on, and leaves them all off. */
const having = <T>(parts: Part[], run: () => T): T => { for (const p of parts) on[p] = true; try { return run(); } finally { for (const p of PARTS) on[p] = false; } };
const clip = { start: 0, count: 2, loop: true, stride: 0, seconds: 1 }, data = { frames: new Uint32Array(128), skeletons: [{ parents: [], rest: new Float32Array(120) }] }; { const raw = new Int16Array(data.frames.buffer); for (let f = 0; f < 2; f++) for (let b = 0; b < 30; b++) raw[f * 128 + b * 4 + 3] = 32767; }
const soldier = () => ({ staggerX: 0, staggerZ: 0, turn: 0, alive: true, flags: 3, seatX: 0, seatY: 0, seatZ: 0, anim: 0, position: [0, 0, 0], body: clip, old: clip, cycle: 0, oldCycle: 0, yaw: 0.3, vx: 0, vz: 0, outfit: { look: { height: 1 } } }) as Parameters<typeof treadOf>[1], floor = { groundHeight: () => 0 };

test('on is what the new way of moving needs; without it no feet, no lean, no hooves, and not one letter more in the shader', () => {
  assert.deepEqual(PARTS.filter((p) => on[p]), ['feet', 'weight', 'rise', 'hands', 'ranks'], 'a part may only be on when its owner has seen it: then this line changes with it'); for (const p of PARTS) on[p] = false; assert.equal(LEG_WORDS, 8, 'the shader of the army plants the feet of soldiers; that it is the old one without the new gait, the next test asks'); assert.ok(Object.values(planted).every((x) => x)); assert.equal(bodyOf({}), null); assert.equal(hoofed(), null);
  const m = soldier(), words = new Uint32Array(44).fill(7); assert.equal(treadOf(data, m, 1, true, 0, floor, dt, true), undefined); assert.equal(m.tread, undefined); putFeet(words, 36, undefined); assert.ok(words.every((w) => w === 7), 'the words behind a command belong to the next man');
});
test('the address line switches on what it names, for this visit, and nothing it does not know', () => {
  const ask = (q: string) => JSON.parse(execFileSync(process.execPath, ['--experimental-strip-types', '--no-warnings', '--input-type=module', '-e', `globalThis.location = { search: ${JSON.stringify(q)} }; const { on } = await import(${JSON.stringify(new URL('./switch.ts', import.meta.url).href)}); const { LEG_WORDS } = await import(${JSON.stringify(new URL('./crowd.wgsl.ts', import.meta.url).href)}); console.log(JSON.stringify([Object.keys(on).filter((k) => on[k]), LEG_WORDS]))`], { encoding: 'utf8', cwd: fileURLToPath(new URL('.', import.meta.url)) }));
  assert.deepEqual(ask('?mission=yard-bodies&motion=feet,weight&gait=1'), [['feet', 'weight', 'hands'], 0]); assert.deepEqual(ask('?motion=ranks&gait=1'), [['hands', 'ranks'], 8]); assert.deepEqual(ask('?mission=yard&gait=1'), [['hands'], 0]); assert.deepEqual(ask('?motion=on,constructor&gait=1'), [['hands'], 0]); // hands is on by itself since 31 December: seen in mission 16, he kneels and lays it on them
});
test('the names it reads of the animator are still there', () => { const a = new Animator({ motion: {} } as never); for (const name of READS) assert.ok(name in a, `animator.ts has no ${name} any more: motion/player.ts reads it`); });
test('a soldier who is shoved with weight alone leans and comes back, and his feet stay those of the clip', () => having(['weight'], () => {
  const m = soldier(); let most = 0, bent = 0; for (let f = 0; f < 300; f++) { if (f === 30) m.staggerZ = 0.25; const t = treadOf(data, m, 1, true, 0, floor, dt, f === 0)!; assert.equal(t.hips, Math.fround(m.yaw)); assert.equal(t.twist, 0); most = Math.max(most, Math.hypot(m.staggerX, m.staggerZ)); bent = Math.max(bent, Math.abs(t.forward) + Math.abs(t.right)); }
  assert.ok(most > 0.03 && most <= 0.2501, `${most}`); assert.ok(bent > 0.02, `${bent}`); assert.ok(Math.hypot(m.staggerX, m.staggerZ) < 0.01);
}));
test('a soldier who rides, sits, lies or is far away keeps the clip, with every switch on', () => having(['weight', 'ranks'], () => {
  const all: [string, object, boolean][] = [['far', {}, false], ['rides', { flags: 11 }, true], ['is on a horse', { beast: { riding: true } }, true], ['sits', { seatY: 0.4 }, true], ['climbs', { anim: 16 }, true], ['is down', { anim: 12 }, true], ['kneels', { anim: 14 }, true], ['is dead', { alive: false }, true], ['stands on a car that drives', { position: [0, 0.9, 0], vz: 9 }, true]];
  for (const [why, change, near] of all) assert.equal(treadOf(data, Object.assign(soldier(), change), 1, near, 0, floor, dt, true), undefined, why); assert.ok(treadOf(data, soldier(), 1, true, 0, floor, dt, true));
}));
test('who gets up from hands and knees takes half a second for it, only with the switch', () => { const a = new Animator({ motion: {} } as never), span = () => (a as unknown as { span: number }).span, body = new Body(a), was = span(); body.changed('downed', 'ground'); assert.equal(span(), was); having(['rise'], () => { body.changed('air', 'ground'); assert.equal(span(), was); body.changed('downed', 'ground'); assert.equal(span(), 0.55); }); });

test('you help a friend up: the left hand lies on them and stays, too far away it does not reach out, and afterwards it comes back without a jump', clips, async () => {
  const { make } = await animator(), left = B.handL * 3, s = (far: number): Shown => ({ state: { id: 0, character: 'raghav', position: [0, 0, 0], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'carbine', ammo: 30, reserve: 90, reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion() }, position: [0, 0, 0], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: true, lowered: false, safe: true, cold: false, friend: [-0.1, 0.55, -far], watched: false });
  const play = (far: number, on_: boolean) => { const a = make(), body = new Body(a), shown = s(far), way: number[][] = []; let held = 0, most = 0; for (let f = 0; f < 240; f++) { if (f === 150) shown.helping = false; a.update(dt, shown, null, null); if (on_) body.hands(dt, shown); way.push([...a.pose.p.subarray(left, left + 3)]); if (body.hand.phase === 'holds') { held++; most = Math.max(most, Math.hypot(way[f][0] - body.hand.x, way[f][1] - body.hand.y, way[f][2] - body.hand.z)); } } return { way, held, most }; };
  having(['hands'], () => {
    const near = play(0.62, true); assert.ok(near.held > 60, `the hand lay on the friend for ${near.held} pictures`); assert.ok(near.most < 0.03, `it is ${(near.most * 100).toFixed(1)} cm from its place`); let step = 0; for (let f = 2; f < 240; f++) step = Math.max(step, Math.hypot(...[0, 1, 2].map((k) => near.way[f][k] - near.way[f - 1][k]))); assert.ok(step < 0.16, `${(step * 100).toFixed(1)} cm in one picture`);
    const far = play(2, true); assert.equal(far.held, 0);
  });
});
test('a horse walks, trots and climbs a slope: every hoof that is down is where it was put, no bone grows, and the saddle does not shake', () => having(['horse'], () => {
  // The skeleton of tools/characters/army/beasts.py, stiff: the legs have to do all of it. At the very end of a long step a leg may come short: one time in ten at most.
  const bones: [number, number, number, number][] = [[7, -0.2, 1.16, -0.52], [8, -0.25, 0.9, -0.37], [9, -0.277, 0.5, -0.41], [10, -0.277, 0.2, -0.365], [20, -0.17, 1.2, 0.48], [21, -0.215, 0.93, 0.36], [22, -0.2, 0.6, 0.655], [23, -0.195, 0.21, 0.52]], rest = Array.from({ length: 40 }, () => ({ x: 0, y: 1.33, z: 0.52 })); rest[30] = { x: 0, y: 1.6, z: -0.04 }; for (const [b, x, y, z] of bones) { rest[b] = { x, y, z }; rest[b < 20 ? b + 7 : b + 4] = { x: -x, y, z }; }
  for (const [name, v, ground] of [['walk', 1.5, () => 0], ['trot', 3.4, () => 0], ['slope', 1.5, (x: number, z: number) => ramp.groundHeight(x, z, 9)]] as const) {
    standOn({ level: null, world: { groundHeight: ground } }); const h = new Hoofed(); let off = 0, grown = 0, shake = 0, downs = 0; const saddle: number[] = [];
    for (let f = 0; f < 360; f++) {
      const z = -v * f * dt, y = ground(0, z), p = rest.map((r) => ({ x: r.x, y: r.y + y, z: r.z + z })), q = rest.map(() => ({ x: 0, y: 0, z: 0, w: 1 })); assert.ok(h.show({ position: [0, y, z], yaw: 0, air: 0, gait: 'walk', alive: true }, (f + 1) * dt, p, q, rest)); saddle.push(p[30].y); if (f < 60) continue; shake = Math.max(shake, Math.abs(saddle[f] - 2 * saddle[f - 1] + saddle[f - 2]));
      [10, 17, 23, 27].forEach((b, i) => { for (let k = b - 3; k < b; k++) { const l = (a: typeof p, m: number) => Math.hypot(a[m].x - a[m + 1].x, a[m].y - a[m + 1].y, a[m].z - a[m + 1].z); grown = Math.max(grown, Math.abs(l(p, k) - l(rest, k))); } if (h.hooves.air[i] >= 0) return; downs++; const { x, w } = q[b], sy = -rest[b].y, sz = STAND[i * 2 + 1] - rest[b].z, oy = sy + 2 * (-w * x * sz - x * x * sy), oz = sz + 2 * (w * x * sy - x * x * sz); off += Math.hypot(p[b].y + oy - h.hooves.at[i * 3 + 1], p[b].z + oz - h.hooves.at[i * 3 + 2]) < 0.02 ? 0 : 1; });
    }
    assert.ok(downs > 300, `${name}: ${downs}`); assert.ok(off / downs < 0.1, `${name}: ${off} of ${downs} times a hoof that is down was drawn elsewhere`); assert.ok(grown < 1e-3, `${name}: a bone grew ${grown}`); assert.ok(shake < 0.02, `${name}: ${shake}`);
  }
}));

test('Low keeps the lean, skips terrain probes and clears any old foot command', () => having(['weight', 'ranks'], () => {
  const m = soldier(), words = new Uint32Array(8);
  words.fill(0xffffffff);
  m.vx = 2;
  const t = treadOf(data, m, 1, true, 0, { groundHeight() { throw Error('Low asked for the ground'); } }, dt, true, false)!;
  assert.equal(t.planted, false);
  assert.equal(t.hips, Math.fround(m.yaw));
  putFeet(words, 0, t);
  assert.equal(words[7], 0);
  const high = treadOf(data, m, 1, true, 0, floor, dt, false)!;
  assert.equal(high.planted, true);
  putFeet(words, 0, high);
  assert.notEqual(words[7], 0);
}));
