// Walk-12: his feet under him, his trunk with the way, his hands where they belong. Read picture by picture from the critic's course and the fight, see tools/characters/locomotion/stance.ts.
// Every number here was seen: the critic's seconds in walk-8.md, or the takes in SOURCES.md. Behind each limit stands what walk-11 did.
import assert from 'node:assert/strict';
import test from 'node:test';
import { CRITIC } from '../../../../tools/characters/locomotion/course.ts';
import { FIGHT } from '../../../../tools/characters/locomotion/leaps.ts';
import { stands, type Stand } from '../../../../tools/characters/locomotion/stance.ts';
import { clipsHere } from './bench/today.ts';
import { body } from '../../../../tools/characters/locomotion/recorded.ts';

// These describe the older gait, not the body the game draws: see recorded.ts. Open, to be moved over.
body.drawn = false;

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
  for (const leg of ['from the hip, to the right', 'from the hip, to the lef']) { const least = Math.min(...of(fight(), leg).map((s) => s.across)); assert.ok(least > -0.06, `${leg}: ${cm(least)} cm; -50 and -78 in walk-11`); }
});
test('he sets off and the rifle stays under his ribs while his body goes down into the first step', clips, () => {
  const r = of(course(), 'off the other way'), stood = r[0].head, i = r.findIndex((s) => s.v > 0.3), start = r.slice(i, i + 24);
  const high = Math.max(...start.map((s) => s.hands[1])); assert.ok(high < 0.23, `the rifle hand ${cm(high)} cm over his hips; 35 in walk-11`);
  for (let k = 1; k < start.length; k++) assert.ok(Math.abs(start[k].hands[1] - start[k - 1].hands[1]) < 0.075, `it jumps at ${start[k].t.toFixed(2)}`);
  const low = Math.min(...start.slice(0, 9).map((s) => s.head)), sinks = (stood - low) / stood; assert.ok(sinks > 0.045 && sinks < 0.11, `his head goes down by ${(sinks * 100).toFixed(1)} %`);
  assert.ok(Math.max(...start.slice(0, 12).map((s) => s.fore)) > 10, 'the chest goes ahead');
});
test('a sprint ends in one long braking step, and he comes up from it when he stands', clips, () => {
  const r = of(course(), 'sprint stops'), stand = r.findIndex((s) => s.v < 0.05), on = r.slice(stand);
  const step = Math.max(...r.slice(0, stand).filter((s) => s.v > 1 && (s.down[0] || s.down[1])).map((s) => Math.abs(s.along))); assert.ok(step > 0.5 && step < 0.9, `${cm(step)} cm`);
  const a = on[0], z = on.find((s) => s.t > a.t + 0.4)!; assert.ok(Math.abs(a.along) > 0.2 && a.across > 0.12, `he stands ${cm(a.along)} and ${cm(a.across)} cm apart`); assert.ok(Math.hypot(a.along - z.along, a.across - z.across) < 0.05, 'and leaves his feet there');
  assert.ok(Math.min(...r.slice(0, stand).map((s) => s.hips)) < 0.78, 'the hips go down while he brakes'); const up = on.find((s) => s.hips > 0.86)!; /* Critic ten: he holds the lowest point, where walk-13 came up within a tenth of a second. */ assert.ok(up.t - a.t > 0.12 && up.t - a.t <= 0.3, `tall ${(up.t - a.t).toFixed(2)} s after he stands; 0.27 in walk-11, 0.1 in walk-13`);
});
test('he runs down a stair with the arms of a run and not with those of a walk', clips, () => {
  const r = of(course(), 'stairs').filter((x) => x.t > 57.2 && x.t < 58.3); for (const k of [0, 1] as const) { const bent = mean(r.map((x) => x.elbows[k])); assert.ok(bent > 60 && bent < 108, `elbow bent ${bent.toFixed(0)} degrees; 52 and 50 with the arms of the walk down, about 80 without the pump of walk-13`); }
});
test('on stairs and in bends the trunk goes with the way', clips, () => {
  const s = of(course(), 'stairs'), up = s.filter((x) => x.t > 55 && x.t < 55.9), down = s.filter((x) => x.t > 57.1); const u = mean(up.map((x) => x.fore)), d = mean(down.map((x) => x.fore)); /* Up, critic nine wanted 12 degrees more than on the flat: 15 to 26 until walk-12. */ assert.ok(u > 25 && u < 34, `up ${u.toFixed(0)} degrees`); assert.ok(d > 8 && d < u - 3, `down ${d.toFixed(0)}`);
  const b = of(course(), 'corner'), side = b.filter((x) => Math.abs(x.right) > 8); assert.ok(side.length > 6, 'he leans into the corner'); assert.ok(mean(side.map((x) => x.fore)) > 12, `${mean(side.map((x) => x.fore)).toFixed(0)} degrees forwards`);
});
test('walking, jogging and sprinting straight on are as they were', clips, () => {
  // What the owner likes: nothing of the above may reach into it. Longest flight, how far the feet stand apart and how the legs lean, as in walk-11.
  const c = course(); for (const [leg, air, legs] of [['walk', 0.02, 28], ['jog', 0.28, 27], ['sprint', 0.28, 32]] as const) { const r = going(c.filter((s) => s.leg === leg), 0.5); assert.ok(r.length > 40, leg); assert.ok(longest(r, (s) => !s.down[0] && !s.down[1]) <= air, `${leg}: ${longest(r, (s) => !s.down[0] && !s.down[1])} s`); assert.ok(Math.max(...r.map((s) => s.legs)) < legs, `${leg}: ${Math.max(...r.map((s) => s.legs)).toFixed(0)}`); }
});
test('nobody hangs over his feet: in a fight the legs lean more than 35 degrees in no more than a handful of pictures', clips, () => { const r = fight(), n = r.filter((s) => s.legs > 35).length; assert.ok(n <= 6, `${n} pictures`); assert.ok(Math.max(...r.map((s) => s.legs)) < 40, `${Math.max(...r.map((s) => s.legs)).toFixed(0)}`); });
test('out of the crouch and off backwards he comes up at once and does not go on sitting', clips, () => { const all = of(fight(), 'backwards'), t = all[0].t, r = all.filter((s) => s.t > t + 0.4); assert.ok(Math.min(...r.map((s) => s.hips)) > 0.75, `hips at ${cm(Math.min(...r.map((s) => s.hips)))} cm`); });
