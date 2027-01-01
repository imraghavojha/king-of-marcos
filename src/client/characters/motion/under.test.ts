// What critic nine asked for (walk-9): legs under him at every stop, elbows and a free arm that work, a wide brake, a sinking start and turn, a stair with the whole body.
// Numbers of the bench: tools/characters/locomotion/halts.ts and leaps.ts. In brackets what walk-12 did.
import assert from 'node:assert/strict';
import test from 'node:test';
import type { Leg } from '../../../../tools/characters/locomotion/course.ts';
import { CRITIC } from '../../../../tools/characters/locomotion/course.ts';
import { halts, hung, plank } from '../../../../tools/characters/locomotion/halts.ts';
import { shots } from '../../../../tools/characters/locomotion/leaps.ts';
import { Button as K } from '../../../shared/types.ts';
import { B } from '../players/data.ts';
import { clipsHere } from './bench/today.ts';
import { Balance } from './mass.ts';

// About the body the game draws since 31 December; before that it was about the older gait. What it proves: where hips, head, elbows and feet are against each other while he starts,
// turns, crouches, brakes and takes stairs. Seven of eight are red there and no limit was moved: docs/audit/movement-animation.md.
const clips = { skip: clipsHere() ? false : 'the built clips of the players are not on this machine' }, F: [number, number] = [0, 1], deg = 180 / Math.PI;
interface Seen { t: number; leg: string; down: boolean[]; v: number; /** Metres over the ground of the world. */ hips: number; head: number; ground: number; /** Degrees forwards. */ lean: number; /** Against the hips: across and forwards. */ feet: [number, number][]; hands: [number, number][]; elbows: [number, number][]; knees: number[] }
/** `t` counts from the beginning of the leg, for the course from the beginning of the film. */
function look(legs: Leg[], whole = false): Seen[] {
  const out: Seen[] = []; let was = '', from = 0, x = NaN, z = NaN;
  shots(legs, {}, (a, t, leg) => {
    if (leg !== was) { was = leg; from = t; } const p = a.pose.p, last = (a as unknown as { last: number[] }).last, y = last[1], q = (b: number, c: number) => p[b * 3 + c], hx = (q(B.thighL, 0) + q(B.thighR, 0)) / 2, hy = (q(B.thighL, 1) + q(B.thighR, 1)) / 2, hz = (q(B.thighL, 2) + q(B.thighR, 2)) / 2, at = (b: number): [number, number] => [q(b, 0) - hx, hz - q(b, 2)];
    const v = Math.hypot(last[0] - x, last[2] - z) * 60; x = last[0]; z = last[2];
    out.push({ t: whole ? t : t - from, leg, down: [...a.going.down], v, hips: y + q(B.pelvis, 1), head: y + q(B.head, 1), ground: y, lean: Math.atan2(hz - q(B.neck, 2), q(B.neck, 1) - hy) * deg, feet: [at(B.footL), at(B.footR)], hands: [at(B.handL), at(B.handR)], elbows: [at(B.forearmL), at(B.forearmR)], knees: [q(B.calfL, 0), q(B.calfR, 0)] });
  });
  return out;
}
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
let filmed: Seen[] | null = null; const film = (from: number, to: number) => (filmed ??= look(CRITIC, true)).filter((s) => s.t >= from && s.t <= to);
export { look };
/** From one end to the other, metres. */
const wide = (a: number[]) => Math.max(...a) - Math.min(...a);

test('wherever he stops and however the view swings, his legs do not lean like a plank', clips, () => {
  const r = halts(), told = `plank ${r.filter(plank).length}, hung ${r.filter(hung).length}, over 25 cm ${r.filter((s) => hung(s) && s.off > 0.25).length}, stands beside his feet ${r.filter((s) => s.off > 0.15 && s.down === '##' && s.v < 0.5).length} of ${r.length}`;
  assert.ok(r.filter(plank).length < 90, `${told} (177)`); assert.ok(r.filter(hung).length < 60, `${told} (110)`); assert.ok(r.filter((s) => hung(s) && s.off > 0.25).length < 12, `${told} (30)`); assert.ok(r.filter((s) => s.off > 0.15 && s.down === '##' && s.v < 0.5).length < 4, `${told} (16)`);
});

test('a jog and a sprint work with both elbows: the arm with the rifle swings too, and its elbow opens behind him', clips, () => {
  for (const [name, keys, hand, side] of [['jog', 0, 0.36, 0.02], ['sprint', K.sprint, 0.5, 0.02]] as const) {
    const r = look([{ name: 'a', time: 0.5 }, { name: 'go', move: F, keys, time: 4 }]).filter((s) => s.leg === 'go' && s.t > 2), swings = wide(r.map((s) => s.hands[1][1])), back = r.filter((s) => s.elbows[1][1] < Math.min(...r.map((x) => x.elbows[1][1])) + 0.05), front = r.filter((s) => s.elbows[1][1] > Math.max(...r.map((x) => x.elbows[1][1])) - 0.05), opens = mean(back.map((s) => s.elbows[1][0])) - mean(front.map((s) => s.elbows[1][0]));
    assert.ok(swings > hand, `${name}: the rifle hand goes ${swings.toFixed(2)} m`); assert.ok(opens > side, `${name}: elbow ${opens.toFixed(3)} m wider behind than in front (jog -0.04)`);
  }
});
test('out of a sprint he brakes wide: feet well apart, the last one before him, the trunk back and the free arm out', clips, () => {
  const r = film(11.38, 11.6), apart = r.map((s) => s.feet[1][0] - s.feet[0][0]), ahead = Math.max(...r.map((s) => Math.max(s.feet[0][1], s.feet[1][1]))), back = Math.min(...r.map((s) => s.lean)), out = Math.max(...r.map((s) => -s.hands[0][0]));
  const told = `apart ${Math.min(...apart).toFixed(2)}, ahead ${ahead.toFixed(2)}, trunk ${back.toFixed(0)}, hand ${out.toFixed(2)}`; assert.ok(Math.min(...apart) > 0.2, `${told} (0.16)`); assert.ok(ahead > 0.25, told); assert.ok(back < -9.5 && back > -15, `${told} (-8)`); assert.ok(out > 0.31, `${told} (0.27)`);
});
test('setting off he sinks, the free arm goes out and back, and the first shoe leaves within 0.3 s', clips, () => {
  const r = film(15.02, 15.5), at = r[0], out = Math.max(...r.filter((s) => s.t < 15.3).map((s) => -s.hands[0][0])), back = Math.min(...r.filter((s) => s.t < 15.32).map((s) => s.hands[0][1])), sinks = at.head - Math.min(...r.map((s) => s.head)), first = r.find((s) => !s.down[0])!.t - 15.03, knees = Math.min(...r.map((s) => s.knees[1] - s.knees[0]));
  const told = `out ${out.toFixed(2)}, back ${back.toFixed(2)}, sinks ${sinks.toFixed(2)}, first ${first.toFixed(2)} s, knees ${knees.toFixed(2)}`; assert.ok(out - -at.hands[0][0] > 0.14, `${told} (0.02)`); assert.ok(at.hands[0][1] - back > 0.15, `${told} (0)`); assert.ok(sinks > 0.12, told); assert.ok(first < 0.3, `${told} (0.34)`); assert.ok(knees > 0.2, `${told} (0.13)`);
});
test('turning on the spot he goes down in his knees, and neither feet nor knees cross', clips, () => {
  const r = film(13.27, 14.3), sinks = r[0].head - Math.min(...r.map((s) => s.head)), knees = r.map((s) => s.knees[1] - s.knees[0]), feet = Math.min(...r.map((s) => Math.hypot(s.feet[1][0] - s.feet[0][0], s.feet[1][1] - s.feet[0][1])));
  const told = `sinks ${sinks.toFixed(3)}, knees ${Math.min(...knees).toFixed(2)} to ${Math.max(...knees).toFixed(2)}, feet ${feet.toFixed(2)}`; assert.ok(sinks > 0.07 && sinks < 0.12, `${told} (0.04)`); assert.ok(Math.min(...knees) > 0.12 && Math.max(...knees) < 0.5, `${told} (0.03)`); assert.ok(feet > 0.15, told);
});
test('he climbs a stair and a block with the whole body: leaning into it, elbows working, the hips up only when the shoe stands', clips, () => {
  const up = film(55, 55.9); assert.ok(mean(up.map((s) => s.lean)) > 25, `trunk ${mean(up.map((s) => s.lean)).toFixed(0)} (20)`); assert.ok(wide(up.map((s) => s.elbows[1][1])) > 0.28, `elbow ${wide(up.map((s) => s.elbows[1][1])).toFixed(2)} (0.27)`);
  const b = film(39.4, 40), low = b.find((s) => s.ground > 0.3)!, high = Math.max(...b.map((s) => s.hips)), from = [...b].reverse().find((s) => s.t < 39.9 && s.hips < 0.95)!, to = b.find((s) => s.hips > high - 0.02)!;
  assert.ok(low.hips < 0.97, `hips at ${low.hips.toFixed(2)} m when the game has him on top (1.08)`); assert.ok(to.t - from.t > 0.13 && to.t - from.t < 0.3, `up in ${(to.t - from.t).toFixed(2)} s`);
  const lands = film(41.7, 42), sink = Math.max(...lands.map((s) => s.hips)) - Math.min(...lands.map((s) => s.hips)); assert.ok(sink > 0.05, `lands ${sink.toFixed(2)}`);
});
test('down a stair his elbows stand out and work, both of them', clips, () => {
  const r = film(57.3, 58.3), out = [mean(r.map((s) => -s.elbows[0][0])), mean(r.map((s) => s.elbows[1][0]))], swing = [0, 1].map((n) => wide(r.map((s) => s.elbows[n][1]))), told = `out ${out.map((x) => x.toFixed(2))}, swing ${swing.map((x) => x.toFixed(2))}`;
  assert.ok(out[0] > 0.25 && out[1] > 0.27, `${told} (0.24 0.25)`); assert.ok(swing[0] > 0.12 && swing[1] > 0.22, `${told} (0.11 0.13)`);
});
test('while the physical body has him the balance lets go, softly, and takes him back afterwards', () => {
  const b = new Balance(), feet = [0.4, 0, 1, 0.5, 0, 1], run = (n: number) => { let most = 0; for (let i = 0; i < n; i++) { const was = b.x; b.step(1 / 60, 0, 0, feet, 0, 0, 1); most = Math.max(most, Math.abs(b.x - was)); } return most; };
  run(60); const held = b.x; assert.ok(held > 0.1, `${held}`); b.yields = true; assert.ok(run(60) < 0.03); assert.ok(Math.abs(b.x) < 1e-3 && b.legs[0] === 0, `${b.x}`); b.yields = false; run(60); assert.ok(Math.abs(b.x - held) < 1e-3);
});
