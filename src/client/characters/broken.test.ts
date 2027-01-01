// Film of 25 December, mission 1, second 52: he landed from a jump, began to walk, and from then on only his head and one hand were drawn, at two pictures a second.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import type { World } from '../../sim/world.ts';
import { newMotion } from '../../shared/movement.ts';
import { broken, sound } from './broken.ts';
import { clipsHere } from './motion/bench/today.ts';
import { Mover, Moves } from './motion/moves.ts';
import { Animator, type Shown } from './players/animator.ts';
import { grips } from './players/data.ts';
import { Hang } from './players/hang.ts';
import { Pose, Rig } from './players/skeleton.ts';
import { played } from '../../../tools/characters/locomotion/recorded.ts';

const built = { skip: clipsHere() ? false : 'the built clips of the players are not on this machine' }, quiet = <T>(run: () => T): T => { const was = console.error; console.error = () => {}; try { return run(); } finally { console.error = was; } };
const from = fileURLToPath(new URL('../../../assets/built/characters/players/', import.meta.url));
function skeleton() {
  const ints = (n: string) => { const b = readFileSync(from + n); return new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, json = (n: string) => JSON.parse(readFileSync(from + n, 'utf8')), info = json('motion.json');
  return new Rig({ ...played(), frames: ints('motion.bin'), clips: Object.fromEntries(info.clips.map((c: { name: string }) => [c.name, c])), parent: info.parents, rest: Float32Array.from(info.rest.flat()), tips: info.tips }, grips(json('grips.json')));
}
const rig = built.skip ? (null as never) : skeleton(), world = { groundHeight: () => 0, blocked: () => false } as unknown as World;

test('who begins to walk with one of the first pictures of the recordings, or with none that fits, has a pose', built, () => {
  const { info, bin } = rig.motion.moves!;
  for (const at of [0, 1, 2, 3, 4, 5, 6, 7, 8, -1]) {
    const moves = new Moves(bin, info, rig, new Pose()), m = new Mover(moves, rig, new Pose(), new Pose()), out = new Pose(); moves.find = () => ({ at, cost: 0, now: Infinity });
    m.step(1 / 60, { vx: 0, vz: -1e-6, yaw: 0, ahead: new Float32Array(9) }, true, out, new Pose());
    assert.ok(m.frame >= 0, `picture ${at >> 1}${at & 1 ? ', mirrored' : ''}: he is at picture ${m.frame}`); assert.ok(sound(out.local, out.root), `picture ${at >> 1}: something in his pose is no number`);
  }
});

/** With the body of the game, or with the older gait, which shows while the recordings have not loaded. */
function walker(drawn = true) {
  const state = { id: 0, character: 'raghav', position: [0, 0, 0], velocity: [0, 0, -4], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'carbine', aiming: false, reloading: false, vehicle: null, floored: 0, motion: { ...newMotion(), wish: [0, -4] } } as unknown as Shown['state'];
  const s = { state, position: [0, 0, 0], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: true, cold: false, friend: null, watched: false } as unknown as Shown, a = new Animator(drawn ? rig : new Rig({ ...rig.motion, clean: undefined }, rig.grips));
  const go = (n: number) => { for (let i = 0; i < n; i++) { s.position[2] -= 4 / 60; state.position[2] = s.position[2]; a.update(1 / 60, s, world, null); } }; go(60); return { a, go, inner: a as unknown as Record<string, any> };
}
test('a body with something in it that is no number keeps its last good pose, goes on, and is counted once', built, () => quiet(() => {
  // 31 December: these five broke the older gait alone. The net did not hang under the body of the game at all.
  const older = [(o: any) => { o.lean = NaN; }, (o: any) => { o.dip = NaN; }, (o: any) => { o.walk.carriage.level = NaN; }, (o: any) => { o.eyeX = NaN; }, (o: any) => { o.inertia.fill(NaN); o.settle = 0; }];
  const mover = [(o: any) => { o.mover.yaw = NaN; }, (o: any) => { o.mover.turn = NaN; }, (o: any) => { o.mover.left.offset.fill(NaN); }, (o: any) => { o.mover.stride = NaN; }, (o: any) => { o.mover.lower = NaN; }];
  for (const [drawn, breaks] of [...older.map((f) => [false, f] as const), ...mover.map((f) => [true, f] as const)]) {
    const { a, go, inner } = walker(drawn), was = broken.length, hips = [...a.pose.root]; breaks(inner); go(1);
    assert.ok(sound(a.pose.local, a.pose.q, a.pose.p, a.pose.root, a.mountPosition, a.mountQuaternion), 'the broken pose was handed on'); assert.equal(broken.length, was + 1, 'not counted'); assert.match(broken.at(-1)!.who, /raghav/); assert.ok(Math.hypot(...hips.map((v, i) => v - a.pose.root[i])) < 0.1, 'he jumped');
    go(120); assert.equal(broken.length, was + 1, `it broke again: ${broken.at(-1)!.what}`); assert.ok(sound(a.pose.local, a.pose.p));
  }
}));
test('hips metres away from him are not handed on', built, () => quiet(() => {
  for (const drawn of [true, false]) { const { a, go, inner } = walker(drawn), was = broken.length, o = drawn ? inner.mover : inner, name = drawn ? 'update' : 'advance', one = o[name]; o[name] = function (...x: unknown[]) { one.apply(this, x); a.pose.root[0] = 3; }; go(1); delete o[name];
  assert.ok(Math.abs(a.pose.root[0]) < 0.3); assert.equal(broken.length, was + 1); assert.match(broken.at(-1)!.what, /3\.0 m/); go(60); assert.equal(broken.length, was + 1); }
}));
test('nothing is caught of a man who walks', built, () => { const was = broken.length, { go } = walker(); go(300); assert.equal(broken.length, was); });
test('clothes come back after one picture without numbers', built, () => quiet(() => {
  const { a, go } = walker(), h = new Hang(), bad = new Pose(); bad.local.fill(NaN); bad.p.fill(NaN); bad.q.fill(NaN); h.update(1 / 60, a.carried, rig, a.pose); h.update(1 / 60, a.carried, rig, bad);
  for (let i = 0; i < 30; i++) { go(1); h.update(1 / 60, a.carried, rig, a.pose); } assert.ok(Number.isFinite(h.pull) && Number.isFinite(h.sunk), `the straps pull ${h.pull}`); assert.ok(sound(a.pose.local, a.pose.p));
}));
