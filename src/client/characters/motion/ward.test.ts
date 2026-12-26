// Men who strike at him: he ducks under a high blow and leans away from a thrust, before it lands and every time, and never jumps.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Peril, type Danger } from './peril.ts';
import { REACHES, Ward } from './ward.ts';

const calm: Danger = { heat: 0, heatAt: 0, chased: false, chaseAt: 0, chaseUp: 0, quake: 0, runs: false, free: true };
/** One blow of 0.7 s every `every` seconds from where `at` says. */
function struck(seconds: number, at: (n: number) => number, above: boolean, o: { every?: number; far?: number; free?: boolean; rate?: number } = {}) {
  const p = new Peril(), rate = o.rate ?? 60, rows: { t: number; land: number; drop: number; tip: number; roll: number; arm: number }[] = [];
  for (let t = 0; t < seconds; t += 1 / rate) { const every = o.every ?? 2.5, n = Math.floor(t / every), u = (t - n * every) / 0.7; if (u < 1) p.ward.sees(o.far ?? 1.8, at(n), u, above); p.step(1 / rate, { ...calm, free: o.free ?? true }); rows.push({ t, land: n * every + 0.7, drop: p.drop, tip: p.tip, roll: p.roll, arm: p.arm }); }
  return rows;
}
test('under a blow from above he is down with an arm over his head when it lands, and up again within a second', () => {
  const r = struck(2.5, () => 0.3, true), lands = r.find((x) => x.t >= 0.68)!, later = r.find((x) => x.t > 1.7)!, early = r.find((x) => x.t > 0.3)!;
  assert.ok(lands.drop > 0.09 && lands.drop < 0.15, `${lands.drop} m down`); assert.ok(lands.tip > 0.18 && lands.arm > 0.7, `${lands.tip} ${lands.arm}`); assert.ok(early.drop < 0.005, `not before he sees it: ${early.drop}`); assert.ok(later.drop < 0.01, `${later.drop} a second later`);
});
test('from a thrust he leans away: to the other side, and back instead of forward', () => {
  for (const at of [0.8, -0.8]) { const r = struck(2.5, () => at, false), x = r.find((q) => q.t >= 0.68)!; assert.ok(x.roll * at < 0 && Math.abs(x.roll) > 0.1, `${x.roll}`); assert.ok(x.tip < -0.08, `${x.tip}`); }
});
test('every blow, not once in twenty seconds; five men at once press him hardly deeper than one; aiming he does about half', () => {
  const r = struck(20, (n) => (n % 2 ? 1 : -1), true); for (let n = 0; n < 8; n++) assert.ok(Math.max(...r.filter((x) => x.t > n * 2.5 && x.t < n * 2.5 + 1.5).map((x) => x.drop)) > 0.1, `blow ${n}`);
  const w = new Ward(); for (let i = 0; i < 120; i++) { for (let k = 0; k < 5; k++) w.sees(1.5, k - 2, 1, k % 2 === 0); w.step(1 / 60, 0); } assert.ok(w.drop <= 0.17 && w.tip <= 0.31, `${w.drop} ${w.tip}`);
  const tip = (free: boolean) => Math.max(...struck(2.5, () => 0.3, true, { free }).map((x) => x.tip)); assert.ok(tip(false) < tip(true) * 0.55 && tip(false) > tip(true) * 0.3);
});
test('nobody near, no duck; and at 15 pictures a second he goes as deep as at 60', () => {
  assert.equal(Math.max(...struck(2.5, () => 0, true, { far: REACHES + 0.1 }).map((x) => x.drop)), 0);
  const deep = (rate: number) => Math.max(...struck(2.5, () => 0.3, true, { rate }).map((x) => x.drop)), a = deep(60); for (const rate of [30, 20, 15, 10]) assert.ok(Math.abs(deep(rate) - a) < 0.025, `${rate}: ${deep(rate)} against ${a}`);
  const r = struck(6, (n) => (n % 2 ? 1 : -1), true, { every: 0.9 }); for (let i = 1; i < r.length; i++) assert.ok(Math.abs(r[i].drop - r[i - 1].drop) < 0.02 && Math.abs(r[i].tip - r[i - 1].tip) < 0.045, `jumps at ${r[i].t}`);
});
