// He is the same man on a slow machine. All other tests of his body draw 60 pictures a second; walk-11 ran head down at 30 and fewer, and none of them saw it.
// Course (stairs, walls, corners) and fight (throws, blasts, running backwards) at 30, 20, 15, 10 and in a rhythm that stumbles: 16, 50, 120, 16 ms. See motion/span.ts.
import assert from 'node:assert/strict';
import test from 'node:test';
import { further, hardest, RATES, seen, type Seen } from '../../../../tools/characters/locomotion/rates.ts';
import { clipsHere } from './bench/today.ts';
import { MAN, O, ORDER, Ranks } from './crowd.ts';
import { Heft } from './heft.ts';
import { cuts, share, STEP } from './span.ts';

const clips = { skip: clipsHere() ? false : 'the built clips of the players are not on this machine' }, plain: Partial<Record<'course' | 'fight', Seen[]>> = {};
for (const route of ['course', 'fight'] as const) for (const [name, slow] of RATES) test(`${route}, ${name}${Number(name) ? ' pictures a second' : ''}: upright as at 60, and nothing of him leaps`, clips, () => {
  const all = seen(route, slow), at60 = (plain[route] ??= seen(route)), worst = further(all, at60)[0], low = all.reduce((a, b) => (b.over < a.over ? b : a)), { leap, turn } = hardest(all);
  assert.ok(all.length > 250, `${all.length} pictures`); assert.ok(worst.more < 10, `his trunk tips ${worst.more.toFixed(1)} degrees further than at 60, ${worst.t.toFixed(2)} s, ${worst.leg}`);
  assert.ok(low.over > 0.45, `his head is ${(low.over * 100).toFixed(0)} cm over his hips, ${low.t.toFixed(2)} s, ${low.leg}; 53 at 60`);
  // The limits of leaps.test.ts. A push in g is the same however long the picture; a turn is counted for each thirtieth of a second.
  assert.ok(leap.g <= 6, `${leap.g.toFixed(1)} g, ${leap.t.toFixed(2)} s, ${leap.leg}`); assert.ok(turn.by <= 25, `turns ${turn.by.toFixed(0)} degrees in a thirtieth of a second, ${turn.t.toFixed(2)} s, ${turn.leg}`);
});
test('no picture is lived through in steps longer than a sixtieth of a second', () => {
  assert.equal(cuts(1 / 60), 1); assert.equal(cuts(1 / 144), 1); assert.equal(cuts(1 / 30), 2); assert.equal(cuts(0.1), 6); for (let dt = 0.002; dt < 0.5; dt += 0.0007) assert.ok(dt / cuts(dt) <= STEP * 1.02, `${dt}`); assert.equal(cuts(3), 30, 'a pause is no movement');
  for (const k of [8, 12, 16]) { assert.ok(Math.abs(share(k, 1 / 60) - k / 60) < 1e-9); let v = 0; for (let i = 0; i < 6; i++) v += (1 - v) * share(k, 1 / 60); assert.ok(Math.abs(v - share(k, 0.1)) < 1e-9); }
});
test('soldiers: up a kerb and out of a start the hips are where they are at 60 pictures a second', () => {
  const run = (rate: number) => { const r = new Ranks(1), h = new Heft(), out: number[][] = []; for (let f = 0; f <= rate * 3; f++) { const t = f / rate, o = r.orders, up = t >= 1 ? 0.3 : 0; o[O.y] = up; o[O.size] = 1; o[O.lock] = 1; o[O.cycle] = 1.1; o[O.clip] = -0.1; o[O.clip + 3] = 0.1; r.step(0, 1 / rate, () => up); h.step(1 / rate, t >= 1 ? 2 : 0, 0, 0); if (Math.abs(t * 10 - Math.round(t * 10)) < 1e-6) out.push([r.men[35], h.roll]); } return out; };
  assert.ok(MAN > 35 && ORDER > 20); const at60 = run(60); for (const rate of [30, 20, 10]) run(rate).forEach((s, i) => { assert.ok(Math.abs(s[0] - at60[i][0]) < 0.06, `${rate}: hips ${(s[0] - at60[i][0]) * 100} cm off after ${i / 10} s`); assert.ok(Math.abs(s[1] - at60[i][1]) < 0.05, `${rate}: leans ${s[1]} instead of ${at60[i][1]}`); });
});
