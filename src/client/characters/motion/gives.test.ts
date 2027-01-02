// Struck from all sides he ducks where he stands, he never has two shoes on one spot, he turns by stepping, he brakes wide, and on a truck his feet belong to the truck.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { PLAN, struck } from '../../../../tools/characters/locomotion/struck.ts';
import { spot } from '../../../../tools/characters/locomotion/spot.ts';
import { ride } from '../../../../tools/characters/locomotion/deck.ts';

const clips = { skip: existsSync(new URL('../../../../assets/built/characters/players/moves.bin', import.meta.url)) ? false : 'the moves are not built' };
/** Sixty, thirty, twenty and fifteen pictures a second, and one that stumbles. */
const RATES: [string, number | number[]][] = [['60', 1], ['30', 2], ['20', 3], ['15', 4], ['uneven', [1, 3, 1, 5, 2, 1, 4]]];
const cm = (v: number) => (v * 100).toFixed(0);

// Until 1 January 2027 this asked for a step of a third of a metre away from the blow, before it fell. The game knew nothing of it and hurt him where he had stood: in the picture he got out of the way of the blow that hurt him.
// He ducks where he stands now, and goes back when he has been hit, because the game pushes him. So: his hips stay within 25 cm of his place, and he is no post.
for (const [name, slow] of RATES) test(`struck eleven times at ${name} pictures a second he ducks where the game has him, never the same answer twice`, clips, () => {
  const all = struck(PLAN, false, slow), home = all.find((x) => x.t >= 1.9)!, said: string[] = [];
  for (const [when] of PLAN) {
    const r = all.filter((x) => x.t >= when - 1e-6 && x.t < when + 1.4), f = r[0], far = Math.max(...r.map((x) => Math.hypot(x.x - home.x, x.z - home.z))), low = f.head - Math.min(...r.map((x) => x.head)), told = `at ${when} s: hips ${cm(far)} cm from his place, head ${cm(low)} cm down`;
    assert.ok(far < 0.25, `${told}; until today 46 to 85`); assert.ok(low > 0.05, `${told}: like a post`);
    for (const x of r) assert.ok(Math.hypot(x.feet[0][0] - x.feet[1][0], x.feet[0][2] - x.feet[1][2]) > 0.2, `${told}, two shoes on one spot at ${x.t.toFixed(2)}`);
    said.push((r.find((x) => x.t > when + 0.1) ?? r[1]).answer ?? '-');
  }
  for (let i = 1; i < said.length; i++) assert.notEqual(said[i], said[i - 1], said.join(' ')); assert.ok(new Set(said).size >= 3 && !said.includes('-'), said.join(' '));
});
for (const [name, slow] of RATES) test(`turning on the spot at ${name} pictures a second he steps: no two shoes on one spot, no hips over a shoe that stays`, clips, () => {
  const all = spot('', slow); for (const n of new Set(all.map((s) => s.name))) {
    const r = all.filter((s) => s.name === n), both = r.filter((s) => s.down[0] && s.down[1]), near = Math.min(...both.map((s) => s.apart)); assert.ok(near > 0.2, `${n}: ${cm(near)} cm apart; 13 in walk-13`); /* An eighth of a turn one foot may be enough for. */ const goes = [0, 1].filter((k) => r.some((s) => !s.down[k])).length; assert.ok(goes === 2 || (goes === 1 && /46$/.test(n)), `${n}: ${goes} of his feet go`);
    for (const k of [0, 1]) { let from = NaN, most = 0; for (const s of r) { if (s.down[k] && s.over[k] > 35) { if (Number.isNaN(from)) from = s.t; most = Math.max(most, s.t - from); } else from = NaN; } assert.ok(most < 0.27, `${n}: his hips are turned over a shoe that stays for ${most.toFixed(2)} s`); }
    /* That he bows by at least 6 degrees was asked of the older gait, which took deep quick steps under a stiff trunk. In the recording that is drawn since 27 December he comes round upright, 1 to 4 degrees, his head 4 % lower: as people do. (31 December 2026) */ assert.ok(Math.max(...r.map((s) => s.lean)) < 24, `${n}: bows ${Math.max(...r.map((s) => s.lean)).toFixed(0)} degrees`); assert.ok(Math.max(...r.at(-1)!.knees) < 42, `${n}: knees at rest ${Math.max(...r.at(-1)!.knees).toFixed(0)}`);
  }
});
for (const rate of [60, 30, 20, 15]) test(`on the bed of a truck at ${rate} pictures a second his feet stay with the truck, and he leans against its pull`, clips, () => {
  for (const aims of [false, true]) {
    const r = ride(rate, aims ? Math.PI : 0, aims), far = Math.max(...r.flatMap((b) => b.feet.map((f) => Math.hypot(...f)))), leg = (n: string, from: number, to: number) => r.filter((b) => b.leg === n && b.t > from && b.t < to), mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
    assert.ok(far < 0.5, `a foot ${cm(far)} cm from his place; until walk-13 it was left behind on the road`); assert.ok(Math.min(...r.map((b) => Math.hypot(b.feet[0][0] - b.feet[1][0], b.feet[0][1] - b.feet[1][1]))) > 0.2, 'two shoes on one spot');
    if (aims) continue; const calm = mean(leg('stands', 1, 2).map((b) => b.lean)), brake = leg('brakes', 14, 16).map((b) => b.lean);
    assert.ok(Math.min(...brake.slice(0, rate * 0.6 | 0)) < calm - 2, 'braking he is thrown forward first'); assert.ok(mean(brake.slice(rate)) > calm + 5, 'and leans back then'); assert.ok(mean(leg('left', 9.2, 10).map((b) => b.aside)) < -6 && mean(leg('right', 11.2, 12).map((b) => b.aside)) > 6, 'into the bend');
  }
});
test('behind his gun he gives less ground and stays before the lens', clips, () => {
  const all = struck(PLAN, true); for (const [when] of PLAN) { const r = all.filter((x) => x.t >= when - 1e-6 && x.t < when + 0.6), f = r[0], far = Math.max(...r.map((x) => Math.hypot(x.x - f.x, x.z - f.z))), low = f.head - Math.min(...r.map((x) => x.head)); assert.ok(far < 0.25, `at ${when} s: ${cm(far)} cm`); assert.ok(low < 0.17, `at ${when} s: head ${cm(low)} cm down`); for (const x of r) assert.ok(Math.hypot(x.feet[0][0] - x.feet[1][0], x.feet[0][2] - x.feet[1][2]) > 0.18, `at ${x.t.toFixed(2)} s two shoes on one spot`); }
});
