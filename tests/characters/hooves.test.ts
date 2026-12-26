// A hoof that is down stays where it came down: the pose shader of the army, run on the processor, and what beasts.ts tells it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Beast } from '../../src/client/characters/army/beasts.ts';
import { COMMAND_WORDS, poseShader } from '../../src/client/characters/army/compute.ts';
import { bits, half2, unorm2 } from '../../src/client/characters/army/crowd.ts';
import { BONES, type ArmyData } from '../../src/client/characters/army/data.ts';
import { load } from '../../tools/characters/contact/troop.ts';
import { shader } from '../../tools/characters/contact/wgsl.ts';

const skip = existsSync(fileURLToPath(new URL('../../assets/built/characters/army/army.bin.gz', import.meta.url))) ? false : 'the built army is not on this machine', DT = 1 / 60, HOOVES = [10, 17, 23, 27];
let data: ArmyData;
/** A horse on flat ground. `ride` says for each picture its gait, how fast it goes and how many radians beside its head. Gives back the metres its hooves slid while they bore, the deepest and the longest jump of a joint. */
function goes(stands: boolean, pictures: number, ride: (i: number) => { clip: string; v: number; beside: number }) {
  const d = (data ??= load()), S = d.skeletons[1].rest, a = new Uint32Array(COMMAND_WORDS), bones = Array.from({ length: BONES * 3 }, () => [0, 0, 0, 0]), at = (b: number, p: number[]) => [0, 1, 2].map((k) => bones[b * 3 + k][0] * p[0] + bones[b * 3 + k][1] * p[1] + bones[b * 3 + k][2] * p[2] + bones[b * 3 + k][3]);
  const run = shader(poseShader)({ frame: { dt: DT, time: 1, count: 1, now: 0, wind: [0, 0, 0, 0], camera: [0, 0, 0, 0] }, frames: d.frames, commands: a, rest: d.skeletons.flatMap((s) => Array.from({ length: BONES }, (_, b) => [s.rest[b * 3], s.rest[b * 3 + 1], s.rest[b * 3 + 2], s.parents[b]])), bones, cloth: Array.from({ length: 16 }, () => [0, 0, 0, 0]), appearance: new Uint32Array(64) });
  let x = 0, z = 0, cycle = 0, last: number[][] | null = null, slid = 0, deep = 0, knee = 0, old: number[][] | null = null;
  for (let i = 0; i < pictures; i++) {
    const { clip, v, beside } = ride(i), c = d.clip.get(clip)!; x += Math.sin(beside) * v * DT; z -= Math.cos(beside) * v * DT; cycle = (cycle + (c.stride ? (v * DT * Math.cos(beside)) / c.stride : DT / c.seconds) + 1) % 1; const f = cycle * c.count, n = Math.floor(f);
    a.fill(0); a[0] = bits(x); a[2] = bits(z); a[4] = (c.start + n) | ((c.start + ((n + 1) % c.count)) << 16); a[8] = unorm2(f - n, 0); a[17] = (1 << 16) | (i ? 0 : 8192); a[18] = half2(1, 1); a[35] = stands ? (v ? 1 : 2) : 0; run(0);
    const now = HOOVES.map((h) => at(h, [S[h * 3], 0, S[h * 3 + 2] - 0.06])), knees = [9, 16, 22, 26].map((k) => at(k, [S[k * 3], S[k * 3 + 1], S[k * 3 + 2]])); for (let h = 0; h < 4; h++) { deep = Math.min(deep, now[h][1]); if (last && now[h][1] < 0.012 && last[h][1] < 0.012) slid += Math.hypot(now[h][0] - last[h][0], now[h][2] - last[h][2]); if (old) knee = Math.max(knee, Math.hypot(...knees[h].map((q, k) => q - old![h][k]))); }
    last = now; old = knees;
  }
  return { slid, deep, knee };
}
test('straight on, the hooves do what the clip does', { skip }, () => { for (const [clip, v] of [['horse_walk', 1.5], ['horse_trot', 3.7], ['horse_gallop', 9]] as const) { const m = goes(true, 180, () => ({ clip, v, beside: 0 })), w = goes(false, 180, () => ({ clip, v, beside: 0 })); assert.ok(m.slid <= w.slid + 0.02 && m.slid < v * 3 * 0.02, `${clip}: ${m.slid} m, by itself ${w.slid}`); assert.ok(m.knee < w.knee + 0.03, `${clip}: a knee moves ${m.knee} m in a picture, by itself ${w.knee}`); } });
test('beside its head and backward a hoof that is down stands', { skip }, () => { for (const beside of [0.5, -0.8, Math.PI]) { const m = goes(true, 240, () => ({ clip: 'horse_walk', v: 1.4, beside })), w = goes(false, 240, () => ({ clip: 'horse_walk', v: 1.4, beside })); assert.ok(m.slid < 0.1 + w.slid * 0.05 && m.knee < w.knee + 0.05, `${beside}: ${m.slid} m, without ${w.slid}, knee ${m.knee}, without ${w.knee}`); if (Math.abs(beside) < 3) assert.ok(w.slid > m.slid * 6, `${beside}: ${w.slid} m without`); } });
test('when it stops, starts and changes its gait no hoof slides and none sinks in', { skip }, () => { const ride = (i: number) => (i < 60 ? { clip: 'horse_trot', v: 3.5, beside: 0 } : i < 120 ? { clip: 'horse_idle', v: 0, beside: 0 } : i < 200 ? { clip: 'horse_walk', v: 1.6, beside: 0 } : { clip: 'horse_gallop', v: 8, beside: 0 }), m = goes(true, 280, ride), w = goes(false, 280, ride); assert.ok(m.slid < 0.2, `${m.slid} m`); assert.ok(w.slid > m.slid * 3, `${w.slid} m without`); assert.ok(m.deep > -0.02, `${m.deep} m deep`); });
test('the horse looks the way it goes, slowly, and its rider still looks at you', () => {
  const b = Object.assign(Object.create(Beast.prototype) as Beast, { aside: 0, gait: 1, back: false }) as unknown as { aside: number; back: boolean; gait: number; heed(m: object, dt: number, fresh: boolean): void }, go = (angle: number, v = 3) => ({ yaw: 0, speed: v, vx: -Math.sin(angle) * v, vz: -Math.cos(angle) * v });
  let last = 0; for (let i = 0; i < 90; i++) { b.heed(go(0.6), DT, false); assert.ok(Math.abs(b.aside - last) <= 3 * DT + 1e-9); last = b.aside; } assert.ok(Math.abs(b.aside - 0.6) < 0.01, `${b.aside}`); for (let i = 0; i < 90; i++) b.heed(go(1.6), DT, false); assert.ok(b.aside <= 0.8 + 1e-9 && !b.back); for (let i = 0; i < 120; i++) b.heed(go(Math.PI - 0.1), DT, false); assert.ok(b.back && Math.abs(b.aside + 0.1) < 0.01, `${b.aside}`);
});
test('at the border of two gaits it does not flicker', () => { const b = Object.assign(Object.create(Beast.prototype) as Beast, { aside: 0, gait: 1, back: false }) as unknown as { gait: number; heed(m: object, dt: number, fresh: boolean): void }; let changes = 0, last = 1; for (let i = 0; i < 300; i++) { const v = 2.4 + 0.2 * Math.sin(i); b.heed({ yaw: 0, speed: v, vx: 0, vz: -v }, DT, false); if (b.gait !== last) changes++; last = b.gait; } assert.ok(changes <= 1, `${changes}`); });
