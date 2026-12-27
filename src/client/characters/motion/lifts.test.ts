// A step of its own is lifted, the farther it goes the higher, and a foot in the air comes down again however often he changes his mind. Rule 5 of docs/CONTACT.md:
// mission 16 showed shoes that went half a metre two centimetres over the wall, and one that hung there for eight tenths of a second while he was pushed about.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Feet, going } from './feet.ts';

const flat = () => 0;
/** He stands, and at 0.5 s his place is `away` metres to the side of where his shoes are. `toggles`: pictures between "he walks" and "he stands", 0 never. */
function moved(away: number, rate: number, toggles = 0) {
  const feet = new Feet(), g = going(), dt = 1 / rate, out: { t: number; down: boolean[]; x: number[]; up: number[] }[] = [];
  for (let k = 0; k < rate * 4; k++) {
    const t = k * dt, x = t < 0.5 ? 0 : away; g.x = x; g.floor = true; for (const n of [0, 1]) { g.home[n * 3] = x + (n ? 0.14 : -0.14); g.home[n * 3 + 1] = 0; g.home[n * 3 + 2] = 0; }
    g.walks = toggles > 0 && t >= 0.5 && t < 3 && Math.floor(k / toggles) % 2 === 1; g.vx = g.walks ? 0.4 : 0; feet.step(dt, g, flat);
    out.push({ t, down: feet.foot.map((f) => f.down), x: feet.foot.map((f) => f.x), up: feet.foot.map((f) => f.y) });
  } return out;
}
for (const rate of [60, 30, 20]) test(`half a metre to the side at ${rate} pictures a second: the shoes are lifted for it, and what stands stays`, () => {
  const rows = moved(0.5, rate); for (const n of [0, 1]) {
    const air = rows.filter((r) => !r.down[n]); assert.ok(air.length, 'the shoe never left'); assert.ok(Math.max(...air.map((r) => r.up[n])) > 0.06, `lifted ${(Math.max(...air.map((r) => r.up[n])) * 100).toFixed(1)} cm`);
    // What is left of the way once the shoe is lower than that belongs to leaving and coming down.
    let low = 0; for (let i = 1; i < rows.length; i++) { if (rows[i].down[n] && rows[i - 1].down[n]) assert.ok(Math.abs(rows[i].x[n] - rows[i - 1].x[n]) < 1e-6, 'a shoe that stands slides'); if (rows[i].up[n] < 0.03 && rows[i - 1].up[n] < 0.03) low += Math.abs(rows[i].x[n] - rows[i - 1].x[n]); } assert.ok(low < 0.1, `${(low * 100).toFixed(0)} cm close to the floor`);
  }
});
for (const rate of [60, 30, 20]) for (const toggles of [2, 4]) test(`pushed about he changes his mind every ${toggles} pictures of ${rate}: no foot hangs in the air`, () => {
  const rows = moved(0.5, rate, toggles); for (const n of [0, 1]) { let from = NaN, most = 0; for (const r of rows) { if (r.down[n]) from = NaN; else { if (Number.isNaN(from)) from = r.t; most = Math.max(most, r.t - from); } } assert.ok(most < 0.6, `in the air for ${most.toFixed(2)} s`); }
});
for (const rate of [60, 30, 20]) test(`he comes to a stand out of a run at ${rate} pictures a second, whatever the moment: something carries him at once`, () => {
  // A run has moments with both shoes in the air. Whoever stops in one of them hung over the floor on two new steps until the first of them was over.
  for (let stop = 1; stop < 1.4; stop += 1 / 30) {
    const feet = new Feet(), g = going(), dt = 1 / rate; let x = 0, none = 0, most = 0;
    for (let k = 0; k < rate * 2.5; k++) {
      const t = k * dt, v = t < stop ? 4.5 : 0; x += v * dt; g.floor = true; g.walks = v > 0; g.vx = 0; g.vz = v; g.x = 0; g.z = x; for (const n of [0, 1]) { g.home[n * 3] = n ? 0.14 : -0.14; g.home[n * 3 + 1] = 0; g.home[n * 3 + 2] = x; }
      feet.step(dt, g, flat); none = t > stop && feet.foot.every((f) => !f.down) ? none + dt : 0; most = Math.max(most, none);
    }
    assert.ok(most < 0.14, `stopped at ${stop.toFixed(2)} s he has nothing under him for ${most.toFixed(2)} s`);
  }
});
