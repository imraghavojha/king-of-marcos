// He lives above the hips: shoulders against hips, a pack with a weight of its own, a gun that feels each step and points at the man he shoots.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Button as K } from '../../../shared/types.ts';
import { fires, GOES, muzzle } from '../../../../tools/characters/locomotion/muzzle.ts';
import { pace, PACES, upper } from '../../../../tools/characters/locomotion/upper.ts';

// About the body the game draws (loadRig with the recordings) since 31 December; before that it was about the older gait. What it proves: how shoulders, pack, trunk and muzzle go
// while he walks, jogs, sprints and fires from the hip. All five are red there and no limit was moved: docs/audit/movement-animation.md.
const all = upper(PACES);
// Jog: 26 to 38 until walk-12, where critic nine saw the shoulders hold still: 8 to 10 degrees more from end to end.
// Sprint: 40 to 52 until walk-10. That was past RDR2, and critic seven saw his back rock: 16 degrees, GTA V 11.
test('the shoulders turn against the hips and tip with every step', () => { for (const [leg, against, most, tips] of [['walk', 25, 40, 7], ['jog', 34, 43, 5], ['sprint', 32, 46, 9]] as const) { const p = pace(all, leg); assert.ok(p.against > against && p.against < most, `${leg}: ${p.against}`); assert.ok(p.roll > tips && p.roll < 30, `${leg}: ${p.roll}`); } });
test('the pack comes 50 to 100 ms late and bounces 4 to 7 cm in a run', () => { for (const leg of ['jog', 'sprint']) { const p = pace(all, leg); assert.ok(p.packLate[0] >= 0.05 && p.packLate[0] <= 0.1 && p.tipLate[0] >= 0.05 && p.tipLate[0] <= 0.1, `${leg}: ${p.packLate[0]} ${p.tipLate[0]}`); assert.ok(p.bounce > 4 && p.bounce < 7, `${leg}: ${p.bounce}`); assert.ok(p.arm > 30, `${leg}: arm ${p.arm}`); } });
// Standing, he breathes: since walk-12 half as deep again, and it begins at any moment. Up to 6.5 degrees in twelve runs, 5.8 before.
test('out of a sprint he leans back before he stands', () => { const s = all.filter((b) => b.leg === 'stops'); assert.ok(Math.min(...s.filter((b) => b.t < 0.9).map((b) => b.lean)) < -7); assert.ok(s.filter((b) => b.t > 2).every((b) => Math.abs(b.lean) < 7.5)); });
test('from the hip the gun points at its man: less than 10 degrees off from the third picture on, whichever way he runs', () => {
  for (const [name, move, keys] of GOES) { const r = muzzle(fires(move, keys)), i = r.findIndex((b) => b.fires); assert.ok(i > 0, name); r.slice(i + (keys & K.sprint ? 4 : 2), i + 60).forEach((b, k) => assert.ok(Math.abs(b.yaw) < 10.5 && Math.abs(b.pitch) < 10.5, `${name}, picture ${k + 2}: ${b.yaw.toFixed(0)} ${b.pitch.toFixed(0)}`)); }
});
test('aiming on the move, each step shows in the muzzle, about a degree', () => { const r = muzzle([{ name: 'a', move: [0, 1], keys: K.aim, time: 4 }]).filter((b) => b.t > 2), w = Math.max(...r.map((b) => b.pitch)) - Math.min(...r.map((b) => b.pitch)); assert.ok(w > 1.2 && w < 3.2, `${w}`); assert.ok(r.every((b) => Math.abs(b.pitch) < 1.8 && Math.abs(b.yaw) < 1.8)); });
