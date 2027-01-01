// A weapon gives way before a wall, a car and a comrade: the players' in players/clear.ts, the soldiers' in the pose shader, which runs here on the processor.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three/webgpu';
import { DataUtils } from 'three/webgpu';
import type { World } from '../../src/sim/world.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { AIR, ASIDE, Clear, OUT, THIGH, slant } from '../../src/client/characters/players/clear.ts';
import { Clearing, REACH } from '../../src/client/characters/army/clear.ts';
import { CLEAR, COMMAND_WORDS, poseShader } from '../../src/client/characters/army/compute.ts';
import { BONES, type ArmyData } from '../../src/client/characters/army/data.ts';
import { half2 } from '../../src/client/characters/army/crowd.ts';
import { Man, pose } from '../../src/client/characters/army/march.ts';
import { dressUp } from '../../src/client/characters/army/outfit.ts';
import { ANIMS, UNITS } from '../../src/shared/constants.ts';
import { lookOf } from '../../src/shared/look.ts';
import { load, points, Troop } from '../../tools/characters/contact/troop.ts';
import { shader } from '../../tools/characters/contact/wgsl.ts';

/** A world of one wall across -z, `top` metres high, and a floor. */
const walled = (z: () => number, top = 9) => { const w = { distance: 0, normal: [0, 0, 1], terrainRay: () => 1e9, ray(x: number, y: number, Z: number, dx: number, dy: number, dz: number, most: number) { let t = 1e9; w.normal = [0, 0, 1]; if (dz < 0) { const k = (z() - Z) / dz; if (k >= 0 && y + dy * k < top) t = k; } if (dy < 0 && -y / dy < t) { t = -y / dy; w.normal = [0, 1, 0]; } w.distance = Math.min(t, most); void x; void dx; } }; return w as unknown as World; };
/** He walks at a wall that ends up 45 cm before him, and the muzzle he holds level or low. */
function approach(low: boolean, top = 9) {
  let z = 0; const w = new Clear(), at = -0.45, world = walled(() => at, top), pitch = low ? -0.9 : 0, long = 0.7; let worst = 0, jump = 0, last = 0;
  for (let i = 0; i < 180; i++) { z = Math.max(0, 1.5 - i * 0.025); const hand: Vec3 = [0.12, 1.15, z - 0.22]; w.step(1 / 60, world, [0, 0, z], hand, [0, Math.sin(pitch), -Math.cos(pitch)], long, low, false, true); const p = pitch + w.turn, tip = hand[2] + w.back - Math.cos(p) * long, high = hand[1] + Math.sin(p) * long; if (high < top) worst = Math.max(worst, at - tip); assert.ok(high > -0.02, 'the muzzle is in the ground'); jump = Math.max(jump, Math.abs(w.turn - last)); last = w.turn; }
  return { worst, jump, turn: w.turn };
}
test('a gun that comes to a wall is up before it is there, and does not jerk', () => { const a = approach(false); assert.ok(a.worst < 0.05, `${a.worst} m in the wall`); assert.ok(a.turn > 0.8); assert.ok(a.jump < 0.3, `${a.jump} radians in one picture`); });
test('a gun that hangs low stays low', () => { const a = approach(true); assert.ok(a.worst < 0.05, `${a.worst} m in the wall`); assert.ok(a.turn < 0, `${a.turn}`); });
test('nothing near: the gun is left alone, to the bit', () => { const w = new Clear(); for (let i = 0; i < 60; i++) w.step(1 / 60, walled(() => -40), [0, 0, 0], [0.1, 1.2, -0.2], [0, 0, -1], 0.7, false, false, true); assert.equal(w.turn, 0); assert.equal(w.back, 0); });
test('switched off, or with the gun on the back, he does nothing', () => { for (const can of [true, false]) { const w = new Clear(); w.off = can; for (let i = 0; i < 60; i++) w.step(1 / 60, walled(() => -0.4), [0, 0, 0], [0.1, 1.2, -0.2], [0, 0, -1], 0.7, false, false, can); assert.equal(w.turn, 0); } });
test('through the sights it turns no further than the eye allows', () => { const w = new Clear(); for (let i = 0; i < 90; i++) w.step(1 / 60, walled(() => -0.4), [0, 0, 0], [0.1, 1.4, -0.2], [0, 0, -1], 0.7, false, true, true); assert.ok(w.turn <= 0.6 + 1e-6 && w.turn > 0.4); });
test('on a floor that drives his gun gives way as it does on the ground', () => {
  // The floor is turned by a quarter and lies somewhere else: what is before him in its frame is the same wall in the world.
  const turned = (floor: boolean, friend: boolean) => { const w = new Clear(), world = walled(() => (friend ? -40 : -0.4)), beside: Vec3[] = friend ? (floor ? [[-0.75, 0, -0.1]] : [[0.1, 0, -0.75]]) : [];
    if (floor) { w.floor = { world, e: [0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 0, 1] }; for (let i = 0; i < 90; i++) w.step(1 / 60, null, [0, 0, 0], [-0.2, 1.2, -0.1], [-1, 0, 0], 0.7, false, false, true, [], beside); } else for (let i = 0; i < 90; i++) w.step(1 / 60, world, [0, 0, 0], [0.1, 1.2, -0.2], [0, 0, -1], 0.7, false, false, true, [], beside); return [w.turn, w.back]; };
  for (const friend of [false, true]) { const ground = turned(false, friend), floor = turned(true, friend); assert.ok(ground[0] > 0.5, `${ground}`); for (const k of [0, 1]) assert.ok(Math.abs(ground[k] - floor[k]) < 1e-6, `${friend ? 'friend' : 'wall'}: ${ground} on the ground, ${floor} on the floor`); }
});
test('before a low wall the hanging gun is laid level over it and not put upright', () => { const w = new Clear(); for (let i = 0; i < 120; i++) w.step(1 / 60, walled(() => -0.4, 1.05), [0, 0, 0], [0.1, 1.1, -0.2], [0, Math.sin(-0.5), -Math.cos(-0.5)], 0.7, true, false, true); assert.ok(w.turn > 0.5 && w.turn < 0.75, `turned by ${w.turn.toFixed(2)}`); });
test('raised, the muzzle leans out past his ear, but not into the wall beside him', () => {
  const hand: Vec3 = [0.1, 1.2, -0.2], h = Math.SQRT1_2, long = 0.7; for (const [mx, side] of [[-h, 1], [h, -1]]) for (const wall of [-0.32, -40]) {
    const w = new Clear(), world = walled(() => wall), muzzle: Vec3 = [mx, 0, -h]; let out = 1; for (let i = 0; i < 90; i++) { w.step(1 / 60, world, [0, 0, 0], hand, muzzle, long, false, false, true); out = w.lean(1 / 60, world, hand, muzzle, long, side); } if (wall < -9) { assert.ok(out > 0.99, `${out}: nothing is there`); continue; }
    const p = w.turn, back = 1 - w.back / Math.hypot(hand[0], hand[2]), tip = (a: number) => hand[2] * back + mx * ASIDE * a + (-h * Math.cos(p) + mx * Math.sin(OUT * a) * Math.sin(p)) * long; assert.ok(tip(side) < wall - 0.05, `all the way out it would be in the wall, ${tip(side).toFixed(2)}`); assert.ok(tip(out * side) > wall - 0.01, `${out.toFixed(2)} out: ${tip(out * side).toFixed(2)}`);
  }
});
test('a friend before the muzzle counts like a wall', () => { const w = new Clear(), friend: Vec3[] = [[0.1, 0, -0.75]]; for (let i = 0; i < 90; i++) w.step(1 / 60, walled(() => -40), [0, 0, 0], [0.1, 1.2, -0.2], [0, 0, -1], 0.7, false, false, true, [], friend); assert.ok(w.turn > 0.6, `${w.turn}`); });
test('drawn back and stood up before a wall, the gun does not go through his own chest, nor does it leap', () => {
  const joints = [0, 0.95, 0, 0, 0, 0], q = new Float64Array(4), gun = [0, 0, 0]; let worst = 9, plain = 9, jump = 0;
  const least = () => { const f = [-2 * (q[0] * q[2] + q[3] * q[1]), -2 * (q[1] * q[2] - q[3] * q[0]), -(1 - 2 * (q[0] ** 2 + q[1] ** 2))]; let n = 9; for (let i = 0; i <= 30; i++) for (let k = 0; k <= 30; k++) { const u = 0.16 + 0.54 * (i / 30), v = k / 30; n = Math.min(n, Math.hypot(...[0, 1, 2].map((a) => gun[a] + f[a] * u - joints[a] - (joints[a + 3] - joints[a]) * v))); } return n; };
  // He leans forward as far as 35 degrees and to both sides, the gun hangs, lies or stands, and the hand is drawn back to him step by step.
  for (const lean of [0, 0.3, 0.6]) for (const roll of [-0.25, 0, 0.25]) for (const up of [-1, 0, 0.8, 1.35, 1.6]) for (const x of [-0.1, 0.03, 0.15]) {
    joints[3] = Math.sin(roll) * 0.55; joints[4] = 0.95 + Math.cos(lean) * 0.55; joints[5] = -Math.sin(lean) * 0.55; q.set([Math.sin(up / 2), 0, 0, Math.cos(up / 2)]); let last: number[] | null = null;
    for (let z = -0.6; z <= -0.18; z += 0.01) { gun[0] = x; gun[1] = 1.05; gun[2] = z; plain = Math.min(plain, least()); Clear.apart(gun as Vec3, q, joints, 0, 1, 0.7, 1, 1); worst = Math.min(worst, least()); if (last) jump = Math.max(jump, Math.hypot(gun[0] - last[0], gun[2] - last[2])); last = [...gun]; }
  }
  assert.ok(plain < 0.03, 'the poses are no trial'); /* The chest of the bench is 0.1 thick from its middle, and the barrel has a thickness too. */ assert.ok(worst > 0.11, `${worst.toFixed(3)} m from the middle of him`); assert.ok(jump < 0.08, `${jump.toFixed(3)} m in one step`);
  gun[0] = 0.03; gun[1] = 1.05; gun[2] = -0.2; Clear.apart(gun as Vec3, q, joints, 0, 1, 0.7, 1, 0); assert.deepEqual(gun, [0.03, 1.05, -0.2]); gun[2] = -1; Clear.apart(gun as Vec3, q, joints, 0, 1, 0.7, 1, 1); assert.deepEqual(gun, [0.03, 1.05, -1]);
});
test('a gun that is lowered before a wall does not lie in his thigh', () => {
  const joints = [0.1, 0.9, 0, 0.12, 0.48, -0.05], q = new Float64Array(4); let plain = 9, worst = 9;
  for (const up of [-1.5, -1.2, -0.9]) for (const x of [0.05, 0.12, 0.2]) for (const z of [-0.2, -0.08, 0]) {
    const gun = [x, 1, z], least = () => { const f = [-2 * (q[0] * q[2] + q[3] * q[1]), -2 * (q[1] * q[2] - q[3] * q[0]), -(1 - 2 * (q[0] ** 2 + q[1] ** 2))]; let n = 9; for (let i = 0; i <= 30; i++) for (let k = 0; k <= 30; k++) { const u = 0.16 + 0.54 * (i / 30), v = k / 30; n = Math.min(n, Math.hypot(...[0, 1, 2].map((a) => gun[a] + f[a] * u - joints[a] - (joints[a + 3] - joints[a]) * v))); } return n; };
    q.set([Math.sin(up / 2), 0, 0, Math.cos(up / 2)]); plain = Math.min(plain, least()); Clear.apart(gun as Vec3, q, joints, 0, 1, 0.7, 1, 1, THIGH); worst = Math.min(worst, least());
  }
  assert.ok(plain < 0.03, 'the poses are no trial'); /* The thigh of the bench is 0.055 thick from its middle. */ assert.ok(worst > 0.07, `${worst.toFixed(3)} m from the middle of the thigh`);
});
test('the slant is exactly what the room asks for', () => { assert.equal(slant(9, 0.7, 1), 0); assert.ok(Math.abs(Math.cos(slant(0.35, 0.7, 1)) * 0.7 - 0.35) < 1e-9); assert.ok(AIR > 0); });

const built = existsSync(fileURLToPath(new URL('../../assets/built/characters/army/army.bin.gz', import.meta.url))), skip = built ? false : 'the built army is not on this machine', SHAFT = [-0.38009, 0.4492, -0.80855], AIMED = [0.397, -0.57, -0.719];
let data: ArmyData; const pack = () => (data ??= load());
/** One man in a clip, with what clear.ts tells the shader. With a `cloth` the picture after the last one, without it the first, where everything is already where it goes. Gives back a function from a point in the resting pose of a bone to where it is. */
function man(clip: string, held: string, wall: [number, number] | null, mates: [number, number][] = [], cloth?: number[][], arms?: [string, number], higher = 0) {
  const d = pack(), c = d.clip.get(clip)!, a = new Uint32Array(COMMAND_WORDS), bones = Array.from({ length: BONES * 3 }, () => [0, 0, 0, 0]); assert.ok(c, clip); for (const o of [4, 5, 6, 7]) a[o] = c.start | (c.start << 16); if (arms) { const u = d.clip.get(arms[0])!, f = u.start + Math.floor(u.count * arms[1]); a[6] = a[7] = f | (f << 16); a[10] = 0xffffffff; } a[17] = 16384 | (cloth ? 0 : 8192); a[18] = half2(1, 1); a[CLEAR] = half2(...REACH[held]); if (wall) a[35] = half2(...wall); mates.forEach((m, k) => (a[CLEAR + 1 + k] = half2(...m))); a[CLEAR + 5] = a[CLEAR + 6] = half2(higher, higher);
  shader(poseShader)({ frame: { dt: 1 / 60, time: 1, count: 1, now: 0, wind: [0, 0, 0, 0], camera: [0, 0, 0, 0] }, frames: d.frames, commands: a, rest: d.skeletons.flatMap((s) => Array.from({ length: BONES }, (_, b) => [s.rest[b * 3], s.rest[b * 3 + 1], s.rest[b * 3 + 2], s.parents[b]])), bones, cloth: cloth ?? Array.from({ length: 16 }, () => [0, 0, 0, 0]), appearance: new Uint32Array(64) })(0);
  const r = d.skeletons[0].rest, at = (b: number, p = [r[b * 3], r[b * 3 + 1], r[b * 3 + 2]]) => [0, 1, 2].map((k) => bones[b * 3 + k][0] * p[0] + bones[b * 3 + k][1] * p[1] + bones[b * 3 + k][2] * p[2] + bones[b * 3 + k][3]), [tip, butt] = REACH[held], s = butt < 0 ? AIMED : SHAFT, end = (l: number) => at(30, [0, 1, 2].map((k) => r[90 + k] + s[k] * l)); return { at, tip: end(tip), butt: end(-Math.abs(butt)) };
}
const far = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), stands = () => { const names = pack().clips.filter((c) => !c.unit && !c.skeleton && /^(idle|brace|ready|walk)/.test(c.name)).map((c) => c.name); assert.ok(names.length > 2, names.join()); return names; };
test('the lengths of the weapons are those of the built ones', { skip }, () => {
  const d = pack(), r = d.skeletons[0].rest; for (const [held, [tip, butt]] of Object.entries(REACH)) { const p = d.part.get(`held_${held}`); assert.ok(p, held); const s = butt < 0 ? AIMED : SHAFT, t = points(d, p, 30).map((q) => (q[0] - r[90]) * s[0] + (q[1] - r[91]) * s[1] + (q[2] - r[92]) * s[2]); assert.ok(Math.abs(Math.max(...t) - tip) < 0.05, `${held}: tip ${Math.max(...t)}`); assert.ok(Math.abs(-Math.min(...t) - Math.abs(butt)) < 0.05, `${held}: butt ${-Math.min(...t)}`); }
});
test('no end of a soldier\'s weapon is behind the wall, whichever way it stands', { skip }, () => {
  for (const clip of stands()) for (const held of ['spear', 'sword', 'halberd', 'crossbow']) for (const angle of [-Math.PI / 2, -0.8, 0, 2.5]) { const m = man(clip, held, [angle, 0.55]), n = [Math.cos(angle), Math.sin(angle)], behind = (p: number[]) => p[0] * n[0] + p[2] * n[1] - 0.55; assert.ok(Math.max(behind(m.tip), behind(m.butt)) < 0.12, `${clip} ${held} ${angle.toFixed(2)}: ${Math.max(behind(m.tip), behind(m.butt)).toFixed(2)} m`); }
});
test('a wall that comes nearer moves arm and weapon evenly, and far away it moves nothing', { skip }, () => {
  for (const clip of stands()) for (const held of ['spear', 'sword']) { const free = man(clip, held, null); let last = man(clip, held, [-Math.PI / 2, 3.3]); assert.ok(far(free.tip, last.tip) < 0.002, clip); for (let d = 2.4; d > 0.35; d -= 0.02) { const now = man(clip, held, [-Math.PI / 2, d]); for (const [what, a, b, most] of [['tip', now.tip, last.tip, 0.45], ['right elbow', now.at(15), last.at(15), 0.12], ['left hand', now.at(9), last.at(9), 0.12]] as const) assert.ok(far(a, b) < most, `${clip} ${held}: ${what} jumps ${far(a, b).toFixed(2)} m at ${d.toFixed(2)}`); last = now; } }
});
test('a spear goes past the man beside it', { skip }, () => { for (const clip of stands()) { const free = man(clip, 'spear', null), t = 0.6, at: [number, number] = [free.tip[0] * t + free.butt[0] * (1 - t) + 0.05, free.tip[2] * t + free.butt[2] * (1 - t)], m = man(clip, 'spear', null, [at]); let near = 9; for (let k = 0; k <= 40; k++) { const p = [0, 1, 2].map((i) => m.butt[i] + (m.tip[i] - m.butt[i]) * (k / 40)); if (p[1] > 0.8 && p[1] < 1.7) near = Math.min(near, Math.hypot(p[0] - at[0], p[2] - at[1])); } assert.ok(near > 0.14 || Math.hypot(...at) < 0.45, `${clip}: ${near.toFixed(2)} m from his middle`); } });
test('a pole raised before a wall does not stand in the ground with its other end', { skip }, () => {
  let met = 0; for (const clip of stands()) for (const held of ['spear', 'pitchfork', 'halberd']) for (const d of [0.45, 0.8]) { const free = man(clip, held, null); /* With hanging arms nobody holds a pole. */ if (free.at(30)[1] < 0.75) continue; met++; const m = man(clip, held, [-Math.PI / 2, d]), low = Math.min(m.butt[1], m.tip[1]); assert.ok(low > Math.min(-0.03, free.butt[1] - 0.01, free.tip[1] - 0.01), `${clip} ${held}, wall at ${d}: ${low.toFixed(2)} m`); }
  assert.ok(met > 6, `only ${met} of them hold it high enough`);
});
test('who turns towards a wall knows of it at once and not only when it is his turn to feel', () => {
  const ways = new Clearing(), words = new Uint32Array(COMMAND_WORDS), yaws = new Float32Array(words.buffer), ctx = { level: { world: walled(() => -0.6) }, snapshot: { vehicles: [] }, params: new URLSearchParams() } as never;
  const m = { id: 5, alive: true, speed: 0, distance: 15, aside: false, position: [0, 0, 0], seatX: 0, seatY: 0, seatZ: 0, outfit: { look: { held: 'spear', shield: 'none', height: 1 } } } as never; let yaw = Math.PI, knows = 0;
  for (let i = 0; i < 60; i++) { if (i === 40) yaw = 0; yaws[3] = yaw; ways.begin(); ways.add(m); ways.write(words, 35, CLEAR, m, ctx, 1 / 60, i === 0, true); const far = DataUtils.fromHalfFloat(words[35] >>> 16), angle = DataUtils.fromHalfFloat(words[35] & 65535); if (!knows && i >= 40 && words[35] && Math.abs(far - 0.6) < 0.25 && Math.cos(angle + Math.PI / 2) > 0.95) knows = i - 39; }
  assert.ok(knows > 0 && knows <= 8, `after ${knows} pictures`);
});
test('who kneels does not push his blade into the ground, and it stays in his hand', { skip }, () => { for (const held of ['sword', 'longsword', 'greatsword', 'cleaver', 'axe', 'mace']) for (const clip of ['kneel', 'pray_onehand']) for (const when of [0, 0.4, 0.8]) { const m = man(clip, held, null, [], undefined, [clip, when]), grip = m.at(30); assert.ok(m.tip[1] > -0.03, `${clip} ${held}: ${m.tip[1].toFixed(2)} m`); assert.ok(far(grip, m.at(16)) < 0.13, `${clip} ${held}: ${far(grip, m.at(16)).toFixed(2)} m from the hand`); } });
test('on a stair the man beside the spear stands higher or lower, and it goes past him too', { skip }, () => {
  let met = 0; for (const higher of [-0.8, 0.8]) for (const clip of stands()) for (const held of ['spear', 'halberd']) { const free = man(clip, held, null), high = (k: number) => free.butt[1] + (free.tip[1] - free.butt[1]) * k - higher; for (const t of [0.7, 0.9]) { if (high(t) < 0.95 || high(t) > 1.5) continue;
    const at: [number, number] = [free.tip[0] * t + free.butt[0] * (1 - t) + 0.05, free.tip[2] * t + free.butt[2] * (1 - t)]; if (Math.hypot(...at) < 0.5) continue; const m = man(clip, held, null, [at], undefined, undefined, higher); let near = 9; for (let k = 0; k <= 60; k++) { const p = [0, 1, 2].map((i) => m.butt[i] + (m.tip[i] - m.butt[i]) * (k / 60)); if (p[1] - higher > 0.8 && p[1] - higher < 1.65) near = Math.min(near, Math.hypot(p[0] - at[0], p[2] - at[1])); } met++; assert.ok(near > 0.13, `${clip} ${held}, ${higher} m: ${near.toFixed(2)} m from his middle`); } }
  assert.ok(met > 2, `only ${met} of them would touch him`);
});
test('whoever runs with a pole does not carry it through his own chest or head', { skip }, () => {
  const legs = pack().clips.filter((c) => !c.unit && !c.skeleton && /^(run|walk)/.test(c.name)).map((c) => c.name); assert.ok(legs.length > 1);
  for (const clip of legs) for (const held of ['spear', 'pitchfork', 'halberd']) for (const at of [0, 0.35, 0.7, 0.98]) { const m = man(clip, held, null, [], undefined, ['arms_pole_carry', at]), hips = m.at(0), neck = m.at(4), top = m.at(5).map((v, k) => v + (v - neck[k]) * 0.6); let near = 9; for (let i = 0; i <= 60; i++) { const p = m.tip.map((v, k) => v + (m.butt[k] - v) * (i / 60)); for (let l = 0; l <= 20; l++) near = Math.min(near, far(p, hips.map((v, k) => v + (top[k] - v) * (l / 20)))); } assert.ok(near > 0.12, `${clip} ${held}: ${near.toFixed(2)} m from the middle of him`); }
});
test('a man who crosses the spear, and a wall that is suddenly there, turn it no faster than an arm can', { skip }, () => {
  let gave = 0;
  for (const clip of stands()) {
    const cloth = Array.from({ length: 16 }, () => [0, 0, 0, 0]), free = man(clip, 'spear', null), t = 0.6, x = free.tip[0] * t + free.butt[0] * (1 - t), z = free.tip[2] * t + free.butt[2] * (1 - t), way = (m: { tip: number[]; butt: number[] }) => m.tip.map((v, k) => (v - m.butt[k]) / far(m.tip, m.butt)); let last = way(man(clip, 'spear', null, [], cloth)), most = 0, turned = 0;
    for (let i = 0; i < 90; i++) { const d = way(man(clip, 'spear', i > 60 ? [-Math.PI / 2, 0.5] : null, i < 50 ? [[x + 0.4 - i * 0.016, z]] : [], cloth)), k = Math.acos(Math.min(1, d[0] * last[0] + d[1] * last[1] + d[2] * last[2])); most = Math.max(most, k); turned += k; last = d; }
    assert.ok(most < 9.5 / 60, `${clip}: ${(most * 60).toFixed(0)} radians a second`); if (turned > 0.2) gave++;
  }
  assert.ok(gave > stands().length / 2, `only ${gave} of them give way at all`);
});

test('in a crowd every man near the lens keeps his spear out of his neighbours and his feet on the ground, not only the first dozen', { skip }, () => {
  // Only the nearest twelve were told of anybody: with fifty levies before the lens every other spear went through a chest (mission 3).
  let planted = 1; const levies: number[] = []; for (let n = 0; levies.length < 48 && n < 4000; n++) { const l = lookOf('levy', n); if (l.held === 'spear' && l.shield === 'none') levies.push(n); } assert.equal(levies.length, 48);
  const crowd = (off: boolean) => {
    const camera = new THREE.PerspectiveCamera(56, 16 / 9, 0.05, 900), nothing = () => {}; camera.position.set(0, 1.7, 9); camera.updateMatrixWorld();
    const n = levies.length, v = { count: n, id: Uint16Array.from(levies, (_, i) => i), unit: new Uint8Array(n).fill(UNITS.indexOf('levy')), look: Uint16Array.from(levies), flags: new Uint8Array(n), anim: new Uint8Array(n).fill(ANIMS.indexOf('walk')), x: Float32Array.from(levies, (_, i) => ((i % 8) - 3.5) * 0.64 + (((i * 7) % 5) - 2) * 0.05), y: new Float32Array(n), z: Float32Array.from(levies, (_, i) => -Math.floor(i / 8) * 0.68 + (((i * 3) % 5) - 2) * 0.05), yaw: new Float32Array(n).fill(Math.PI), phase: new Float32Array(n) };
    const snapshot = { tick: 0, players: [], soldiers: v, vehicles: [], props: [], people: [], pickups: [] }, ctx = { renderer: { backend: {} }, scene: new THREE.Scene(), camera, tier: 'high', environment: { weather: 'clear', hour: 12, day: 363, wetness: 0, snow: 0, wind: [0, 0, 0] }, assets: {}, transport: { playerId: 0 }, params: new URLSearchParams(off ? 'clear=0' : ''), alpha: 1, snapshot, previous: snapshot, local: { state: { id: 0, position: [0, 0, 9], velocity: [0, 0, 0], stance: 'stand', vehicle: null }, position: [0, 0, 9], yaw: 0, pitch: 0, aim: [0, 0, 0], zoom: 0, shoulder: 1, depth: -Infinity, seen: [0, 0, 9], shake: nothing }, level: { world: { ...walled(() => -400), groundHeight: () => 0 }, mission: {} }, world: { groundHeight: () => 0, floorBelow: () => 0, raycast: () => null } } as never;
    const troop = new Troop(ctx); let through = 0, looked = 0; for (let i = 0; i < 90; i++) { for (let k = 0; k < n; k++) v.z[k] += 1.2 / 30; troop.army.update(1 / 30, ctx); if (i < 45 || i % 5) continue;
      const men = [...troop.men(n, v.id)], rest = troop.data.skeletons[0].rest, end = (slot: number, l: number) => troop.at(slot, 30, [0, 1, 2].map((k) => rest[90 + k] + SHAFT[k] * l)); looked += men.length; if (!off) planted = Math.min(planted, men.filter((m) => m.tread?.planted).length / men.length);
      for (const m of men) { const a = end(m.slot, REACH.spear[0]), b = end(m.slot, -REACH.spear[1]); if (men.some((o) => { if (o === m) return false; const low = troop.at(o.slot, 0), high = troop.at(o.slot, 4); for (let k = 0; k <= 40; k++) { const p = [0, 1, 2].map((q) => b[q] + (a[q] - b[q]) * (k / 40)), t = (p[1] - low[1]) / (high[1] - low[1]); if (t > 0 && t < 1 && Math.hypot(p[0] - low[0] - (high[0] - low[0]) * t, p[2] - low[2] - (high[2] - low[2]) * t) < 0.09) return true; } return false; })) through++; } }
    return { through: through / looked, looked };
  };
  const before = crowd(true), now = crowd(false); if (process.env.SHOW) console.log(before, now); assert.ok(now.looked > 300, `${now.looked}`); assert.ok(before.through > 0.1, `the crowd is no trial: ${before.through.toFixed(3)}`); assert.ok(now.through < before.through / 4, `${now.through.toFixed(3)} of them, ${before.through.toFixed(3)} if nobody gave way`);
  // Behind the first ten all of them slid: 81 seconds of sliding feet in sight in the first half minute of mission 3.
  assert.equal(planted, 1);
});
test('a blow does not take the second hand off a weapon for two hands', { skip }, () => {
  // The clips of a blow throw both arms about: a crossbow, a halberd and a pitchfork hung in one hand, the other one up to 93 cm away.
  const d = pack(), rest = d.skeletons[0].rest, met = new Set<string>(), run = (a: Uint32Array, bones: number[][], cloth: number[][]) => shader(poseShader)({ frame: { dt: 1 / 30, time: 1, count: 1, now: 0, wind: [0, 0, 0, 0], camera: [0, 0, 0, 0] }, frames: d.frames, commands: a, rest: d.skeletons.flatMap((s) => Array.from({ length: BONES }, (_, b) => [s.rest[b * 3], s.rest[b * 3 + 1], s.rest[b * 3 + 2], s.parents[b]])), bones, cloth, appearance: new Uint32Array(64) })(0);
  for (const unit of ['crossbowman', 'spearman', 'levy'] as const) for (let n = 0; n < 60 && met.size < 6; n++) {
    const outfit = dressUp(d, lookOf(unit, n)), held = outfit.look.held; if (!['crossbow', 'halberd', 'pitchfork', 'scythe', 'spear', 'poleaxe'].includes(held) || !['pole', 'aim'].includes(outfit.stance) || met.has(held)) continue; met.add(held);
    for (const reaction of ['hit_front', 'hit_left', 'hit_right', 'hit_leg']) {
      const m = new Man(d, outfit, 7, 0, 0), a = new Uint32Array(COMMAND_WORDS), bones = Array.from({ length: BONES * 3 }, () => [0, 0, 0, 0]), cloth = Array.from({ length: 16 }, () => [0, 0, 0, 0]), at = (b: number, p = [0, 1, 2].map((k) => rest[b * 3 + k])) => [0, 1, 2].map((k) => bones[b * 3 + k][0] * p[0] + bones[b * 3 + k][1] * p[1] + bones[b * 3 + k][2] * p[2] + bones[b * 3 + k][3]);
      const v = { count: 1, id: Uint16Array.of(7), unit: new Uint8Array(1), look: new Uint16Array(1), flags: new Uint8Array(1), anim: Uint8Array.of(ANIMS.indexOf('brace')), x: new Float32Array(1), y: new Float32Array(1), z: new Float32Array(1), yaw: new Float32Array(1), phase: new Float32Array(1) }; let worst = 0;
      for (let i = 0; i < 45; i++) { if (i === 30) { v.anim[0] = ANIMS.indexOf('stagger'); m.reaction = reaction; } m.slot = 0; m.sample(v, 0, v, 0, 1, 1 / 30, i === 0); pose({ data: d, commands: a }, m, 0, {} as never, 1 / 30, i / 30, i === 0, false, 0); run(a, bones, cloth); /* From the braced grip to the other one he takes hold anew, which is over after a sixth of a second. */ if (i < 35) continue;
        const [tip, butt] = REACH[held], s = butt < 0 ? AIMED : SHAFT, end = (l: number) => at(30, [0, 1, 2].map((k) => rest[90 + k] + s[k] * l)), A = end(tip), B = end(-Math.abs(butt)), h = at(10), t = Math.max(0, Math.min(1, [0, 1, 2].reduce((q, k) => q + (h[k] - B[k]) * (A[k] - B[k]), 0) / far(A, B) ** 2)); worst = Math.max(worst, far(h, B.map((b, k) => b + (A[k] - b) * t))); }
      assert.ok(worst < 0.16, `${held}, ${reaction}: ${worst.toFixed(2)} m from the weapon`);
    }
  }
  assert.ok(met.has('crossbow') && met.size > 2, [...met].join());
});

test('turning across a closed door makes room for the fingers before the grip reaches it', () => {
  for (const hz of [30,60,120]) {
    const wall = walled(()=>-.4), clear = new Clear();
    let least = 1, jump = 0;
    for (let i=0; i<hz*.6; i++) {
      const yaw = Math.max(0,1.7-6*i/hz), x = Math.sin(yaw), z = -Math.cos(yaw);
      const before = clear.back;
      clear.step(1/hz,wall,[0,0,0],[.5*x,1.25,.5*z],[x,0,z],.2,false,false,true);
      least = Math.min(least,.4+z*(.5-clear.back));
      jump = Math.max(jump,Math.abs(clear.back-before));
    }
    assert.ok(least > .09, `${hz} Hz, ${least} m for the fingers`);
    assert.ok(jump*hz < 2.01, `${hz} Hz, ${jump*hz} m/s`);
  }
});
