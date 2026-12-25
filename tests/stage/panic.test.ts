// A crowd that runs for its life, without a graphics chip.
import assert from 'node:assert/strict';
import test from 'node:test';
import type { Vec3 } from '../../src/shared/types.ts';
import { lasts, moment, type Panic } from '../../src/client/stage/panic.ts';

const crowd = (n: number, seed = 5): Panic => ({
  seed, from: [0, 0, 8], ways: [[[-6, 0, 0], [-6, 0, -20], [0, 0, -34], [2, 0, -50]], [[6, 0, 0], [7, 0, -18], [3, 0, -36], [2, 0, -50]]], end: { at: [2, 0, -54], radius: 5 },
  people: Array.from({ length: n }, (_, i) => ({ id: 'p' + i, at: [((i * 7) % 15) - 7, 0, -((i * 5) % 9)] as Vec3, as: i % 9 === 4 ? 'old' : i % 9 === 7 ? 'child' : i % 11 === 6 ? 'limp' : undefined })),
});
const watch = (p: Panic, each: (t: number, all: Map<string, NonNullable<ReturnType<typeof moment>>>) => void, step = 1 / 20) => { for (let t = 0; t < lasts(p) + 8; t += step) each(t, new Map(p.people.map((q) => [q.id, moment(p, q.id, t)!]))); };

test('all of them run, and come to a stop where it is over', () => {
  for (const seed of [1, 2, 3, 4]) {
    const p = crowd(30, seed), end = lasts(p);
    assert.ok(end > 12 && end < 45, `${end.toFixed(1)} s`);
    for (const q of p.people) { const { at, pose } = moment(p, q.id, end + 9)!; assert.ok(Math.hypot(at[0] - 2, at[2] + 54) < 6.5, `${q.id} stopped at ${at.map((v) => v.toFixed(1))}, seed ${seed}`); assert.ok(!['flee', 'startle', 'frozen', 'trip', 'led', 'breathless'].includes(pose), `${q.id} ${pose}`); }
  }
});
test('at most one in five freezes, somebody falls and is pulled up, and nobody stays behind', () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const p = crowd(30, seed), seen = new Map<string, Set<string>>();
    watch(p, (_, all) => all.forEach((m, id) => (seen.get(id) ?? seen.set(id, new Set()).get(id)!).add(m.pose)));
    const who = (pose: string) => [...seen].filter(([, s]) => s.has(pose)).map(([id]) => id);
    assert.ok(who('frozen').length >= 1 && who('frozen').length <= 6, `${who('frozen').length} froze`);
    assert.deepEqual(who('frozen').filter((id) => !seen.get(id)!.has('led')), [], 'nobody came for them');
    assert.ok(who('trip').length >= 1, 'nobody fell');
    assert.deepEqual(who('trip').filter((id) => !seen.get(id)!.has('hauled')), [], 'left where they fell');
    assert.equal(who('haul').length, who('hauled').length);
    assert.ok(who('hug').length >= 4 && who('urge').length >= 2);
  }
});
test('nobody is faster than a sprinter, jumps, or runs through others', () => {
  const p = crowd(30), was = new Map<string, Vec3>(); let near = 0, all_ = 0;
  watch(p, (t, all) => {
    const list = [...all];
    for (const [id, m] of list) { const o = was.get(id); if (o) assert.ok(Math.hypot(m.at[0] - o[0], m.at[2] - o[2]) < 7.6 / 20, `${id} at ${t.toFixed(2)} s`); was.set(id, m.at); }
    for (let i = 0; i < list.length; i++) for (let j = 0; j < i; j++) { const [a, b] = [list[i][1], list[j][1]]; if (['startle', 'led', 'lead', 'hug', 'haul', 'hauled', 'frozen'].includes(a.pose) || ['startle', 'led', 'lead', 'hug', 'haul', 'hauled', 'frozen'].includes(b.pose)) continue; all_++; if (Math.hypot(a.at[0] - b.at[0], a.at[2] - b.at[2]) < 0.3) near++; }
  });
  assert.ok(near / all_ < 0.002, `${near} of ${all_} pairs inside each other`);
});
test('they stay on the ways that are free', () => {
  const p = crowd(30); let worst = 0;
  watch(p, (t, all) => { if (t > 6) for (const m of all.values()) { if (m.at[2] < -46) continue; const far = Math.min(...p.ways.map((w) => Math.min(...w.slice(1).map((b, i) => { const a = w[i], dx = b[0] - a[0], dz = b[2] - a[2], k = Math.max(0, Math.min(1, ((m.at[0] - a[0]) * dx + (m.at[2] - a[2]) * dz) / (dx * dx + dz * dz))); return Math.hypot(m.at[0] - a[0] - dx * k, m.at[2] - a[2] - dz * k); })))); worst = Math.max(worst, far); } });
  assert.ok(worst < 3, `${worst.toFixed(1)} m beside the way`);
});
test('the same for everybody: whatever the order of the list, and whenever somebody joins', () => {
  const p = crowd(24), q = { ...p, people: [...p.people].reverse() };
  for (const t of [31, 0.4, 7, 3, 16]) for (const { id } of p.people) assert.deepEqual(moment(p, id, t), moment(q, id, t));
});
test('thirty people are rehearsed in a moment and then cost nothing', () => {
  // What this process computes, not what the clock says: next to other tests it now and then waited longer than it worked.
  // The best of fifteen: after five the engine has not always finished translating it, and half of the time was that.
  const own = () => { const { user, system } = process.cpuUsage(); return (user + system) / 1000; };
  let ms = Infinity, look = Infinity;
  for (let k = 0; k < 15; k++) { const p = crowd(30, k + 20), t0 = own(); lasts(p); ms = Math.min(ms, own() - t0); const t1 = own(); for (const q of p.people) moment(p, q.id, 8); look = Math.min(look, own() - t1); }
  console.log(`rehearsal ${ms.toFixed(1)} ms, one picture ${look.toFixed(3)} ms`);
  assert.ok(ms < 40 && look < 0.3, `${ms.toFixed(1)} and ${look.toFixed(3)} ms`);
});
test('they stop where it is over, also when the way goes on, and nobody pushes for a place', () => {
  for (const seed of [1, 2, 3, 4]) {
    const base = crowd(30, seed), p = { ...base, end: { at: [4, 0, -28] as Vec3, radius: 5 } }, still = new Map<string, number>();
    watch(p, (t, all) => all.forEach((m, id) => { assert.ok(m.at[2] > -36, `${id} ran on to ${m.at[2].toFixed(1)}`); const o = moment(p, id, Math.max(0, t - 0.05))!; const v = Math.hypot(m.at[0] - o.at[0], m.at[2] - o.at[2]) * 20; still.set(id, m.pose === 'flee' && v < 0.3 ? (still.get(id) ?? 0) + 0.05 : 0); assert.ok(still.get(id)! < 2.6, `${id} runs on the spot at ${t.toFixed(1)} s, seed ${seed}`); }));
  }
});
test('nobody takes the way past the danger if there is another, and helpers come from the same way', () => {
  const ways: Vec3[][] = [[[1, 0, 0], [1, 0, 20], [30, 0, 20]], [[-5, 0, 0], [-5, 0, -40]]], p: Panic = { seed: 3, from: [1, 0, 12], ways, end: { at: [-5, 0, -40], radius: 4 }, people: Array.from({ length: 12 }, (_, i) => ({ id: 'p' + i, at: [(i % 4) - 1, 0, -(i % 3)] as Vec3 })) };
  watch(p, (t, all) => all.forEach((m, id) => assert.ok(m.at[2] < 1.5, `${id} at ${t.toFixed(1)} s`)));
  const two = crowd(30, 2), side = new Map<string, number>(); let far = 0;
  watch(two, (t, all) => { for (const [id, m] of all) if (t > 4 && !side.has(id) && m.at[2] < -8 && m.at[2] > -18) side.set(id, Math.sign(m.at[0])); if (t > 5) for (const [, m] of all) if (m.at[2] < -8 && m.at[2] > -18 && Math.abs(m.at[0]) < 2.5) far++; });
  assert.equal(far, 0, 'somebody crossed between the two ways');
});
