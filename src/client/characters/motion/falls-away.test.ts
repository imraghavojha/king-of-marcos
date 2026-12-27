// A deck that tips and falls away under him is no stair. Mission 4, the tower: past 28 degrees he is no longer worked out in the frame of the deck, and his hips
// stayed up in the world while his feet went down with it: 60 cm too high, and then back in one picture.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Animator, type Shown } from '../players/animator.ts';
import { B } from '../players/data.ts';
import type { PlayerState } from '../../../shared/types.ts';
import { Steps } from '../physical/steps.ts';
import { ready } from '../../../../tools/characters/physical/course.ts';
import { clipsHere } from './bench/today.ts';

const clips = { skip: clipsHere() ? false : 'the built clips of the players are not on this machine' };
/** Hips over his feet, picture by picture, on a floor that starts to fall after a second and falls at `most` metres a second after another half; `piece`: the course knows it as a piece that moves. */
async function rides(most: number, piece: boolean, wish = 0) {
  const { rig } = await ready('assets/built/characters/players'), an = new Animator(rig), out: number[] = []; let y = 0, was = 0, now = 0;
  const speed = (t: number) => -most * Math.min(1, Math.max(0, (t - 30) / 15)), course = { def: { pieces: piece ? [{}] : undefined }, get now() { return now; }, under: () => (piece ? 0 : -1), speedAt: () => [0, speed(now), 0], state: {} };
  const world = { course, groundHeight: () => y, blocked: () => false }, s = { position: [0, 0, 0], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false } as unknown as Shown;
  for (now = 1; now <= 75; now++) {
    was = y; const to = was + speed(now) / 30; for (const k of [0.5, 1]) { y = was + (to - was) * k; s.position[1] = y; s.position[2] = -wish * (now - 1 + k) / 30; s.state = { id: 0, stance: 'stand', position: [0, to, s.position[2]], velocity: [0, 0, -wish], health: 100, weapon: 'carbine', vehicle: null, swimming: false, aiming: false, reloading: false } as unknown as PlayerState; an.update(1 / 60, s, world as never, null); out.push(an.pose.p[B.pelvis * 3 + 1]); }
  }
  return out;
}
test('whoever stands on a deck that falls away under him goes down with it: his hips stay over his feet and do not jump', clips, async () => {
  for (const wish of [0, 4]) {
    const still = (await rides(0, true, wish)).slice(60), falls = (await rides(6.7, true, wish)).slice(60), off = Math.max(...falls.map((h, i) => Math.abs(h - still[i]))), jump = Math.max(...falls.slice(1).map((h, i) => Math.abs(h - falls[i])));
    assert.ok(off < 0.15, `at ${wish} m/s his hips are ${off.toFixed(2)} m from where they belong`); assert.ok(jump < 0.08, `at ${wish} m/s they jump ${jump.toFixed(2)} m in one picture`);
  }
});
test('the feet of a man who stands stay on their own spot of a deck that tips, slides away sideways and falls: they do not trail behind it, and none sinks into it', clips, async () => {
  const { rig } = await ready('assets/built/characters/players'), an = new Animator(rig), at = [0, 0, 0], go = [4, -5, -2]; let now = 0;
  const speed = (t: number) => go.map((v) => v * Math.min(1, Math.max(0, (t - 30) / 15))), course = { def: { pieces: [{}] }, get now() { return now; }, under: () => 0, speedAt: () => speed(now), state: {} }, world = { course, groundHeight: () => at[1], blocked: () => false };
  const s = { position: [0, 0, 0], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false } as unknown as Shown, first: number[] = []; let off = 0;
  for (now = 1; now <= 75; now++) { const v = speed(now), from = [...at]; for (const k of [0.5, 1]) { for (let c = 0; c < 3; c++) s.position[c] = at[c] = from[c] + v[c] / 30 * k; s.state = { id: 0, stance: 'stand', position: from.map((x, c) => x + v[c] / 30), velocity: [0, 0, 0], health: 100, weapon: 'carbine', vehicle: null, swimming: false, aiming: false, reloading: false } as unknown as PlayerState; an.update(1 / 60, s, world as never, null);
    [B.toeL, B.toeR].forEach((b, n) => { for (let c = 0; c < 3; c++) { const q = an.pose.p[b * 3 + c]; if (now === 28 && k === 1) first[n * 3 + c] = q; else if (now > 28) off = Math.max(off, Math.abs(q - first[n * 3 + c])); } }); } }
  assert.ok(off < 0.08, `a toe is ${off.toFixed(2)} m from its spot`);
});
test('whoever leaves the frame of a leaning deck goes on from where he was drawn: neither his crouch counts twice nor does the lean drop off him in one picture', clips, async () => {
  const { rig } = await ready('assets/built/characters/players'), world = { groundHeight: () => 0, blocked: () => false };
  for (const [low, yaw] of [[0, 0], [0.35, 0], [0, 1.2], [0.35, 1.2]]) {
    const an = new Animator(rig), tilt = 0.5, c = Math.cos(tilt), n = Math.sin(tilt), h = B.pelvis * 3; Object.defineProperty(an.shock, 'drop', { get: () => low, set: () => {} });
    const s = { position: [0, 0, 0], yaw, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false, state: { id: 0, stance: 'stand', position: [0, 0, 0], velocity: [0, 0, 0], health: 100, weapon: 'carbine', vehicle: null, swimming: false, aiming: false, reloading: false } } as unknown as Shown;
    for (let i = 0; i < 60; i++) an.update(1 / 60, s, world as never, null);
    let [x, y, z] = an.pose.p.subarray(h, h + 3), most = 0; assert.equal(y < 0.75, low > 0, `his hips are at ${y.toFixed(2)} m`); // So he was drawn, on a deck that leans by half a radian about z. All in the world.
    const turn = (x: number, z: number, a: number) => [x * Math.cos(a) + z * Math.sin(a), z * Math.cos(a) - x * Math.sin(a)]; [x, z] = turn(x, z, yaw); [x, y] = [x * c - y * n, x * n + y * c];
    { const a = Math.sin(tilt / 2), w = Math.cos(tilt / 2), d = Math.sin(yaw / 2), e = Math.cos(yaw / 2); an.laid = Float32Array.of(-a * d, w * d, a * e, w * e); } an.crosses(); for (let i = 0; i < 30; i++) { an.update(1 / 60, s, world as never, null); const p = an.pose.p, [X, Z] = turn(p[h], p[h + 2], an.yaw); most = Math.max(most, Math.hypot(X - x, p[h + 1] - y, Z - z)); [x, y, z] = [X, p[h + 1], Z]; }
    assert.ok(most < 0.1, `${low} m lower and turned by ${yaw} his hips jump ${most.toFixed(2)} m in one picture`);
  }
});
test('the steps of the physical body go along with the floor', () => {
  const steps = new Steps(), f = steps.feet[0]; Object.assign(f, { x: 1, y: 2, z: 3, sx: 1, sy: 2, sz: 3, tx: 1, ty: 2, tz: 3, fx: 1, fy: 2, fz: 3 }); steps.goesWith(() => [0.1, -0.2, 0.3]);
  for (const k of ['', 's', 't', 'f'] as const) assert.deepEqual([f[`${k}x`], f[`${k}y`], f[`${k}z`]].map((v) => +v.toFixed(6)), [1.1, 1.8, 3.3]);
});

/** A man on a leaning piece, first one stance and then another: the most his hips move in one picture after the change, and the deepest a toe is in the floor. */
async function changes(slope: number, first: string, then: string, duck: number, yaw = 0) {
  const { rig } = await ready('assets/built/characters/players'), an = new Animator(rig), h = B.pelvis * 3, height = (x: number, z: number) => slope * x; let most = 0, deep = 0;
  if (duck) Object.defineProperty(an.shock, 'drop', { get: () => duck, set: () => {} });
  const course = { def: { pieces: [{}] }, now: 0, under: () => 0, speedAt: () => [0, 0, 0], state: {} }, world = { course, groundHeight: height, blocked: () => false };
  const s = { position: [0, 0, 0], yaw, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false } as unknown as Shown;
  let old: number[] | null = null;
  for (let i = 0; i < 90; i++) {
    const stance = i < 60 ? first : then; s.state = { id: 0, stance, position: [0, 0, 0], velocity: [0, 0, 0], health: 100, weapon: 'carbine', vehicle: null, swimming: false, aiming: false, reloading: false, ...(stance === 'slide' ? { stunt: { kind: 'skid', on: 0, t: i } } : {}) } as unknown as PlayerState;
    an.update(1 / 60, s, world as never, null); const p = an.pose.p, hip = [p[h], p[h + 1], p[h + 2]], c = Math.cos(an.yaw), n = Math.sin(an.yaw);
    if (old && i >= 60) most = Math.max(most, Math.hypot(hip[0] - old[0], hip[1] - old[1], hip[2] - old[2])); old = hip;
    if (i >= 30 && stance !== 'air') for (const b of [B.toeL, B.toeR]) deep = Math.max(deep, (height(p[b * 3] * c + p[b * 3 + 2] * n, 0) - p[b * 3 + 1]) / Math.hypot(1, slope));
  }
  return { most, deep };
}

test('whoever lands in the middle of a duck goes into it, and is not in it from one picture to the next', clips, async () => {
  const { most } = await changes(0, 'air', 'stand', 0.25); assert.ok(most < 0.1, `his hips jump ${most.toFixed(2)} m`);
});

test('whoever leaves a leaning piece has his hips where they were: the short leg does not pull them down twice', clips, async () => {
  for (const yaw of [0, 1.5]) { const { most } = await changes(0.7, 'stand', 'air', 0, yaw); assert.ok(most < 0.08, `turned by ${yaw} his hips jump ${most.toFixed(2)} m`); }
});

test('no toe is in the boards of a leaning piece, however he slides on it or stands up there', clips, async () => {
  for (const yaw of [0, 1.5, 3, 4.5]) { const { deep } = await changes(0.6, 'slide', 'stand', 0, yaw); assert.ok(deep < 0.05, `turned by ${yaw} a toe is ${deep.toFixed(2)} m in them`); }
});
