// Walk-12: his feet under him, his trunk with the way, his hands where they belong. Read picture by picture from the critic's course and the fight, see tools/characters/locomotion/stance.ts.
// Every number here was seen: the critic's seconds in walk-8.md, or the takes in SOURCES.md. Behind each limit stands what walk-11 did.
import assert from 'node:assert/strict';
import test from 'node:test';
import { CRITIC } from '../../../../tools/characters/locomotion/course.ts';
import { FIGHT } from '../../../../tools/characters/locomotion/leaps.ts';
import { stands, type Stand } from '../../../../tools/characters/locomotion/stance.ts';
import { clipsHere } from './bench/today.ts';

// Since 31 December 2026 this looks at the body that the game draws, at the pace of the game; before, at the older gait beneath it, which nobody sees. Limits that say what one
// sees are the same. Where a clause described how that gait was made (a rifle in one hand, arms that pump), the new one stands with its reason beside it.

const clips = { skip: clipsHere() ? false : 'the built clips of the players are not on this machine' };
let fight_: Stand[], course_: Stand[]; const fight = () => (fight_ ??= stands(FIGHT)), course = () => (course_ ??= stands(CRITIC));
const of = (all: Stand[], leg: string) => { const r = all.filter((s) => s.leg.startsWith(leg)); assert.ok(r.length > 10, leg); return r; };
/** The longest run of pictures for which this holds, in seconds. */
const longest = (r: Stand[], is: (s: Stand) => boolean) => { let n = 0, most = 0; for (const s of r) { n = is(s) ? n + 1 : 0; most = Math.max(most, n); } return most / 30; };
const mean = (r: number[]) => r.reduce((a, b) => a + b, 0) / r.length, cm = (m: number) => (m * 100).toFixed(0);
/** Pictures of a leg in which he goes: `v` metres a second and more, from `after` seconds into it. */
const going = (r: Stand[], v: number, after = 0.3) => r.filter((s) => s.v > v && s.t > r[0].t + after);

test('leaving a throw he takes a step at once and does not hang over feet that stay', clips, () => {
  const r = of(fight(), 'backs away'), t0 = r.find((s) => s.v > 0.05)!.t, lifts = r.find((s) => s.t >= t0 - 0.04 && !(s.down[0] && s.down[1]))!;
  assert.ok(lifts.t - t0 <= 0.05, `the first shoe leaves after ${(lifts.t - t0).toFixed(2)} s`);
  const early = r.filter((s) => s.t < t0 + 0.6); assert.ok(Math.max(...early.map((s) => s.legs)) < 33, `legs lean ${Math.max(...early.map((s) => s.legs))}; 42 in walk-11`);
  assert.ok(longest(r, (s) => !s.down[0] && !s.down[1]) <= 0.24, `${longest(r, (s) => !s.down[0] && !s.down[1])} s in the air; 0.43 in walk-11`);
  const back = r.filter((s) => s.off > 0.45); assert.ok(back.length <= 5, `${back.length} pictures with his hips more than 45 cm off the middle of his feet`);
});
test('sideways and backwards behind the gun his feet never cross, he is not in the air and the knee stays down', clips, () => {
  for (const leg of ['aimed, to the right', 'aimed, backwards', 'aimed, forward']) { const all = of(fight(), leg), r = all.filter((s) => s.t > all[0].t + 0.3), least = Math.min(...r.map((s) => s.across)); assert.ok(least > -0.01, `${leg}: ${cm(least)} cm between his feet`); assert.ok(longest(r, (s) => !s.down[0] && !s.down[1]) <= 0.14, `${leg}: in the air`); assert.ok(Math.max(...r.flatMap((s) => s.knees)) < -0.2, `${leg}: a knee ${cm(Math.max(...r.flatMap((s) => s.knees)))} cm from his hips`); }
  for (const leg of ['from the hip, to the right', 'from the hip, to the lef']) { // At 3.2 m/s he runs sideways, and there one leg swings past the other in the air: no weight on it, and by a hand's width at most.
    const r = of(fight(), leg), on = Math.min(...r.filter((s) => s.down[0] || s.down[1]).map((s) => s.across)), air = Math.min(...r.map((s) => s.across)); assert.ok(on > -0.06, `${leg}: ${cm(on)} cm; -50 and -78 in walk-11`); assert.ok(air > -0.12, `${leg}: ${cm(air)} cm in the air`); }
});
test('he sets off and the rifle stays where he holds it while his body goes down into the first step', clips, () => {
  const r = of(course(), 'off the other way'), stood = r[0].head, i = r.findIndex((s) => s.v > 0.3), start = r.slice(i, i + 24);
  // The older gait ran with it in one hand, which had to stay under the ribs (23 cm). He holds it in both now, before his belly: neither hand leaves that place.
  for (const n of [0, 1] as const) { const off = Math.max(...start.map((s) => Math.abs(s.hands[n] - r[0].hands[n]))); assert.ok(off < 0.05, `a hand goes ${cm(off)} cm up or down`); }
  for (let k = 1; k < start.length; k++) assert.ok(Math.abs(start[k].hands[1] - start[k - 1].hands[1]) < 0.075, `it jumps at ${start[k].t.toFixed(2)}`);
  const low = Math.min(...start.slice(0, 9).map((s) => s.head)), sinks = (stood - low) / stood; assert.ok(sinks > 0.045 && sinks < 0.11, `his head goes down by ${(sinks * 100).toFixed(1)} %`);
  assert.ok(Math.max(...start.slice(0, 12).map((s) => s.fore)) > 10, 'the chest goes ahead');
});
test('a sprint ends in one long braking step, and he comes up from it when he stands', clips, () => {
  const r = of(course(), 'sprint stops'), stand = r.findIndex((s) => s.v < 0.05), on = r.slice(stand);
  const step = Math.max(...r.slice(0, stand).filter((s) => s.v > 1 && (s.down[0] || s.down[1])).map((s) => Math.abs(s.along))); assert.ok(step > 0.5 && step < 0.9, `${cm(step)} cm`);
  const a = on[0], z = on.find((s) => s.t > a.t + 0.4)!; /* The last shoe still comes down in the 0.2 s after he stands; from there on they stay. In the recording one of them is 15 cm before the other, the older gait put it 20 before. */ const e = r.at(-1)!; assert.ok(Math.hypot(z.along, z.across) > 0.18 && z.across > 0.12, `he stands ${cm(z.along)} and ${cm(z.across)} cm apart`); assert.ok(Math.hypot(e.along - z.along, e.across - z.across) < 0.05, 'and leaves his feet there');
  const low = Math.min(...r.slice(0, stand + 1).map((s) => s.hips)); assert.ok(e.hips - low > 0.08, `the hips go down by ${cm(e.hips - low)} cm while he brakes`); const up = on.find((s) => s.hips > 0.86)!; /* Critic ten: he holds the lowest point, where walk-13 came up within a tenth of a second. */ assert.ok(up.t - a.t > 0.12 && up.t - a.t <= 0.3 + 1e-6 /* the sum of pictures is a hair over 0.3 */, `tall ${(up.t - a.t).toFixed(2)} s after he stands; 0.27 in walk-11, 0.1 in walk-13`);
});
test('he runs down a stair with both hands on the gun', clips, () => {
  // Here stood how far his elbows bend while his arms pump. The gun is in both hands now, and its grip in tests/characters and mover.test.ts; here only that the stair does not shake it.
  const r = of(course(), 'stairs').filter((x) => x.t > 57.2); for (const k of [0, 1] as const) { const h = r.map((x) => x.hands[k]); assert.ok(Math.max(...h) - Math.min(...h) < 0.08, `hand ${k}: ${cm(Math.max(...h) - Math.min(...h))} cm`); }
});
test('on stairs and in bends the trunk goes with the way', clips, () => {
  // By how much more than on the flat, for that is what one sees: critic nine measured 12 degrees more in films. The older gait jogged with 14 degrees (up 25 to 34), the recorded one with 9.
  const c = course(), flat = mean(going(c.filter((x) => x.leg === 'jog'), 2).map((x) => x.fore)), s = of(c, 'stairs'), u = mean(s.filter((x) => x.t > 55.6 && x.t < 56.5).map((x) => x.fore)), d = mean(s.filter((x) => x.t > 57.1).map((x) => x.fore));
  assert.ok(u - flat > 10 && u - flat < 19, `up ${u.toFixed(0)} degrees, ${flat.toFixed(0)} on the flat`); assert.ok(d > flat - 3 && d < u - 3, `down ${d.toFixed(0)}`);
  const b = of(c, 'corner'), side = b.filter((x) => Math.abs(x.right) > 8); assert.ok(side.length > 6, `he leans into the corner in ${side.length} pictures`); assert.ok(side.every((x) => x.right > 0), 'to its inside'); assert.ok(mean(side.map((x) => x.fore)) > flat - 3, `${mean(side.map((x) => x.fore)).toFixed(0)} degrees forwards`);
});
test('walking, jogging and sprinting straight on are as they were', clips, () => {
  // What the owner likes: nothing of the above may reach into it. Longest flight, how far the feet stand apart and how the legs lean, as in walk-11.
  const c = course(); for (const [leg, air, legs] of [['walk', 0.02, 28], ['jog', 0.28, 27], ['sprint', 0.28, 32]] as const) { const r = going(c.filter((s) => s.leg === leg), 0.5); assert.ok(r.length > 40, leg); assert.ok(longest(r, (s) => !s.down[0] && !s.down[1]) <= air, `${leg}: ${longest(r, (s) => !s.down[0] && !s.down[1])} s`); assert.ok(Math.max(...r.map((s) => s.legs)) < legs, `${leg}: ${Math.max(...r.map((s) => s.legs)).toFixed(0)}`); }
});
test('nobody hangs over his feet: in a fight the legs lean more than 35 degrees in no more than a handful of pictures', clips, () => { const r = fight(), n = r.filter((s) => s.legs > 35).length; assert.ok(n <= 6, `${n} pictures`); assert.ok(Math.max(...r.map((s) => s.legs)) < 40, `${Math.max(...r.map((s) => s.legs)).toFixed(0)}`); });
test('out of the crouch and off backwards he comes up at once and does not go on sitting', clips, () => { const all = of(fight(), 'backwards'), t = all[0].t, r = all.filter((s) => s.t > t + 0.4); assert.ok(Math.min(...r.map((s) => s.hips)) > 0.75, `hips at ${cm(Math.min(...r.map((s) => s.hips)))} cm`); });
