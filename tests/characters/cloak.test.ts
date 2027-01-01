// Cloaks and skirts: of somebody who runs (the pose shader, run here on the processor) and of somebody who is thrown or lies (army/cloth.ts).
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { Quaternion, Vector3 } from 'three/webgpu';
import { Cloth } from '../../src/client/characters/army/cloth.ts';
import { COMMAND_WORDS, poseShader } from '../../src/client/characters/army/compute.ts';
import { BONES, type ArmyData } from '../../src/client/characters/army/data.ts';
import { half2 } from '../../src/client/characters/army/crowd.ts';
import { load } from '../../tools/characters/contact/troop.ts';
import { shader } from '../../tools/characters/contact/wgsl.ts';

const skip = existsSync(fileURLToPath(new URL('../../assets/built/characters/army/army.bin.gz', import.meta.url))) ? false : 'the built army is not on this machine';
let data: ArmyData; const pack = () => (data ??= load());

/** He runs at `v` for a second and a half. For every picture of the last second: how high the lower end of his cloak is over its collar, and how far its middle stands off the line from his hips to his neck. */
function runs(name: string, v: number, hz: number) {
  const d = pack(), c = d.clip.get(name)!, a = new Uint32Array(COMMAND_WORDS), f = new Float32Array(a.buffer), bones = Array.from({ length: BONES * 3 }, () => [0, 0, 0, 0]), frame = { dt: 1 / hz, time: 0, count: 1, now: 0, wind: [1, 0, 0.3, 0], camera: [0, 0, 0, 0] }; assert.ok(c, name);
  const go = shader(poseShader)({ frame, frames: d.frames, commands: a, rest: d.skeletons.flatMap((s) => Array.from({ length: BONES }, (_, b) => [s.rest[b * 3], s.rest[b * 3 + 1], s.rest[b * 3 + 2], s.parents[b]])), bones, cloth: Array.from({ length: 16 }, () => [0, 0, 0, 0]), appearance: new Uint32Array(64) });
  const r = d.skeletons[0].rest, at = (b: number, down = 0) => { const p = [r[b * 3], r[b * 3 + 1] - down, r[b * 3 + 2]]; return new Vector3(...[0, 1, 2].map((k) => bones[b * 3 + k][0] * p[0] + bones[b * 3 + k][1] * p[1] + bones[b * 3 + k][2] * p[2] + bones[b * 3 + k][3]) as [number, number, number]); };
  let high = -9, off = 0; for (let i = 0; i < hz * 1.5; i++) {
    const t = i / hz, n = (t / c.seconds % 1) * c.count, k = c.start + Math.floor(n), two = k | ((c.start + (Math.floor(n) + 1) % c.count) << 16); for (const o of [4, 5, 6, 7]) a[o] = two; a[17] = 16384 | (i ? 0 : 8192); a[18] = half2(1, 1); f[2] = -v * t; f[31] = t / c.seconds % 1; frame.time = t; go(0);
    if (t < 0.5) continue; const neck = at(4), hips = at(0), knee = at(36, 0.38), back = new Vector3().subVectors(neck, hips).normalize(); high = Math.max(high, at(37, 0.4).y - at(36).y); off = Math.max(off, new Vector3().subVectors(knee, hips).addScaledVector(back, -new Vector3().subVectors(knee, hips).dot(back)).length());
  }
  return { high, off };
}
// Standing still: 0.77 m under the collar, middle 0.13 m. Running at 5 m/s it is 0.46 m and 0.34 m at the most; before, flee_a had 0.31 m and 0.38 m.
for (const hz of [30, 60]) test(`a cloak hangs down the back of whoever runs, bent or not, at ${hz} pictures a second`, { skip }, () => {
  for (const clip of ['flee_a', 'flee_b', 'run_a']) { const r = runs(clip, 5, hz); console.log(`# ${clip}: lower end ${r.high.toFixed(2)} m over the collar, middle ${r.off.toFixed(2)} m off his back`); assert.ok(r.high < -0.4, `${clip}: its lower end is ${r.high.toFixed(2)} m over the collar`); assert.ok(r.off < 0.36, `${clip}: its middle stands ${r.off.toFixed(2)} m off his back`); }
});

/** A man of bones who stands, turned by `turn` and moved by `move` in every picture. Gives the lower end of each piece of cloth against where it hangs on him. */
const thrown = (each: (i: number) => { at: Vector3; turn: Quaternion }, pictures: number, loose: number, floor?: () => number) => {
  const rig = pack().skeletons[0], rest = Array.from({ length: BONES }, (_, b) => new Vector3().fromArray(rig.rest, b * 3)), P = rest.map(() => new Vector3()), Q = rest.map(() => new Quaternion()), cloth = new Cloth(), pelvis = rest[0], was: Vector3[] = []; let fast = 0;
  for (let i = 0; i < pictures; i++) { const { at, turn } = each(i); for (let b = 0; b < BONES; b++) { P[b].subVectors(rest[b], pelvis).applyQuaternion(turn).add(at); Q[b].copy(turn); } cloth.step(rest, rig.parents, P, Q, 1, 1 / 60, loose, [0, 0, 0], floor); for (let b = 32; b < 39; b++) { const tip = new Vector3(0, b < 36 ? -0.42 : -0.36, 0).applyQuaternion(Q[b]).add(P[b]); assert.ok(Number.isFinite(tip.x + tip.y + tip.z), `bone ${b} is no number`); if (i) fast = Math.max(fast, tip.distanceTo(was[b])); was[b] = tip; } }
  return { P, Q, tips: was, fast };
};
const UP = new Vector3(0, 0.95, 0), still = new Quaternion();
test('whoever stands has his clothes where the shader had them: nothing jumps when his body takes over', { skip }, () => { const { Q, tips } = thrown(() => ({ at: UP, turn: still }), 60, 0); for (let b = 32; b < 38; b++) assert.ok(Q[b].angleTo(still) < 0.2, `bone ${b} hangs ${(Q[b].angleTo(still) * 57.3).toFixed(0)} degrees off`); void tips; });
test('a thrown man turns over, and his cloak comes after him instead of turning like a board', { skip }, () => {
  // Forward at 7 m/s, and over backwards in half a second: the air gets under it.
  const way = (i: number) => ({ at: new Vector3(0, 1.2, -7 * i / 60), turn: new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), i / 60 * 3) }), { Q, fast } = thrown(way, 30, 1), body = way(29).turn; assert.ok(Q[36].angleTo(body) > 0.3, `${(Q[36].angleTo(body) * 57.3).toFixed(0)} degrees: it is a board`); assert.ok(Q[32].angleTo(body) < 1, 'his skirt is over his head'); assert.ok(fast < 0.45, `${fast.toFixed(2)} m in one picture`);
});
test('of a man who lies, on his back or his face, no cloth hangs through the floor', { skip }, () => { for (const side of [-1, 1]) { const { tips } = thrown(() => ({ at: new Vector3(0, 0.14, 0), turn: new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), side * Math.PI / 2) }), 120, 1, () => 0); for (let b = 32; b < 38; b++) assert.ok(tips[b].y > -0.05, `bone ${b}: ${tips[b].y.toFixed(2)} m`); } });
test('the reader refuses what the graphics chip refuses: && beside || without brackets', () => {
  const text = (e: string) => `@compute @workgroup_size(1) fn main(@builtin(global_invocation_id) id: vec3u) { let a = 1u; if (${e}) { let b = 2u; } }`; assert.throws(() => shader(text('a == 1u && a == 2u || a == 3u')), /brackets/); assert.throws(() => shader(text('(a & 1u + 2u) == 1u')), /brackets/); shader(text('(a == 1u && a == 2u) || a == 3u'));
});
