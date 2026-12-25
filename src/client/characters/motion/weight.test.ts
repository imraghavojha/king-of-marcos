// Weight, in the numbers the critics asked for: he falls into his first step, and a sprint goes from leg to leg. See tools/characters/locomotion/weight.ts.
import assert from 'node:assert/strict';
import test from 'node:test';
import { body, LEGS, onset, sprint, type Beat } from '../../../../tools/characters/locomotion/weight.ts';
import { clipsHere } from './bench/today.ts';
import { shoe, type Foot } from './feet.ts';

const clips = { skip: clipsHere() ? false : 'the built clips of the players are not on this machine' }; let done: Beat[] | null = null; const all = () => (done ??= body(LEGS));
test('he sets off by falling: chest and head go first, the first step is low and soon', clips, () => {
  for (const [leg, chest] of [['jog', 9.5], ['sprint', 12]] as const) {
    const o = onset(all(), leg), told = `${leg}: ${JSON.stringify(o)}`; assert.ok(o.chest[1] >= chest && o.chest[1] < 17, told); assert.ok(o.sinksBy15 > 0.028 && o.sinksBy15 < 0.06, told); assert.ok(o.foot < 0.2 && o.thigh < 50, told); assert.ok(o.lands - o.off < 0.3, told);
  }
  const chest = (t: number) => all().find((b) => b.leg === 'sprint' && b.t >= t)!.chest; for (let t = 0.05; t < 0.8; t += 1 / 60) assert.ok(chest(t + 1 / 60) - chest(t) > -1, `the chest swings back at ${t.toFixed(2)} s`);
});
test('a sprint goes from leg to leg: the head travels three and a half per cent of his height and more, over the foot that carries', clips, () => {
  // Twist: up to 16 to each side until walk-9. The shoulders of RDR2 (rdr2-run 28 to 30 s) tip by 19 degrees; ours, leaning as far, need a twist of 25 for that. The twist itself cannot be measured there.
  const s = sprint(all()), told = JSON.stringify({ ...s, row: 0 }); assert.ok(s.head > 3.4 && s.head < 4.2, told); assert.ok(s.twist > 18 && s.twist < 26, told); assert.ok(s.hips > 2.9 && s.hips < 5, told); assert.ok(s.bob > 6 && s.bob < 11, told);
  // Left foot down: head left of where it is with the right one down.
  const mean = (n: number) => { const r = s.row.filter((b) => b.down[n] && !b.down[1 - n]); return r.reduce((a, b) => a + b.side, 0) / r.length; }; assert.ok(mean(1) - mean(0) > 0.03, `${mean(0)} to ${mean(1)} m`);
});
test('into a sharp turn the eyes go first, then the hips, and the trunk leans with the legs', clips, () => {
  const F: [number, number] = [0, 1], turn = body([{ name: 'stand', time: 1 }, { name: 'jog', move: F, time: 1.8 }, { name: 'right', move: [1, 0], time: 1.2 }, { name: 'left', move: F, time: 1.2 }, { name: 'round', move: [0, -1], time: 1.6 }]), off = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
  for (const [leg, all] of [['right', 90], ['left', 90], ['round', 180]] as const) {
    const rows = turn.filter((b) => b.leg === leg), from = turn[turn.indexOf(rows[0]) - 1], half = (k: number) => rows.find((b) => off(b.yaws[k], from.yaws[0]) > all * 0.5)!.t, told = `${leg}: hips ${half(0).toFixed(2)} s, head ${half(2).toFixed(2)} s`;
    assert.ok(half(0) - half(2) > 0.05, told); assert.ok(half(2) <= 0.13, told); for (const b of rows) assert.ok(off(b.yaws[2], b.yaws[0]) < 75, `${leg}: the head is turned by ${off(b.yaws[2], b.yaws[0]).toFixed(0)} degrees at ${b.t.toFixed(2)} s`);
  }
  const bend = turn.filter((b) => b.leg === 'right' && b.t > 0.15 && b.t < 0.5), mean = (k: number) => bend.reduce((a, b) => a + Math.abs(b.leans[k]), 0) / bend.length; assert.ok(mean(1) > mean(0) * 0.66 && mean(1) > 9 && mean(1) < 18, `trunk ${mean(1)} of ${mean(0)} degrees`);
});
test('a heel that comes up to the thigh is held back softly and never drops by a hand between two pictures', () => {
  const quat = () => Float32Array.from([0, 0, 0, 1]), ankle = new Float32Array(4), leg = 0.86; let was = NaN, most = 0;
  // The shoe comes nearer to the hip by three millimetres at a time, a long way behind him, as when he goes downstairs.
  for (let y = 0.15; y < 0.75; y += 0.003) { shoe({ load: 0, tilt: 0, y, base: 0, clear: 0.012 } as Foot, 0, quat(), quat(), 0, 0, y, 0.4, 0, 0.84, 0, leg, ankle); if (!Number.isNaN(was)) most = Math.max(most, Math.abs(ankle[1] - was)); was = ankle[1]; }
  assert.ok(most < 0.02, `${(most * 100).toFixed(1)} cm`);
});
