// The lens while the simulation throws him: his body falls in the game's own hook and the game's own lens looks at it (critic four on bodies, point 1).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rows } from '../../src/client/stage/bowl/stands.ts';
import { TURNS as MOST } from '../../src/client/core/fallen.ts';
import { fall, judge, line, type Seen } from '../../tools/characters/locomotion/fall.ts';

const TURNS = [0, 90, 180, 270];
/** In the open: whole, near the middle, four metres off, looking down 15 to 20 degrees (further over a car that stopped beside him), never near the ground one sees. The car stays in the picture and may hide him for as long as the lens needs to come round it. */
const open = (s: Seen, n: string) => { assert.ok(s.hidden <= 0.6, n); assert.ok(s.partly <= 1.2, n); assert.ok(s.cut <= 0.25, n) /* the tip of a foot, while the lens swings round the car; hips and chest stay in the middle */; assert.ok(s.aside <= 0.3, n); assert.ok(s.over >= 0.6, n); assert.ok(s.far >= 2.5, n); const looks = (s.looks * 180) / Math.PI; assert.ok(looks >= 15 && looks <= 60, n); assert.ok(s.fast < 12, n); assert.ok(s.turns < MOST + 1, n); };
test('the first row of the stadium: board and rail as high as they are drawn, stairs and ways in free', () => {
  // tools/city/heroes/stadium/finish.mjs, bleacherDetails: 0.95 m of board round 0.62 m, square to a slope of 25.4 degrees, the rail 1.12 m, all from 0.18 m up.
  const lean = Math.atan(0.38 / 0.8), board = 0.18 + 0.62 + 0.475 * Math.cos(lean), out = 0.475 * Math.sin(lean), rail = 0.18 + 1.12 + 0.053 / 2;
  for (const side of [1, -1]) { assert.ok(Math.abs(rows(side * (40 - out), 26.5)![1] - board) < 0.04); assert.ok(Math.abs(rows(side * 40, 26.5)![1] - rail) < 0.01); assert.equal(rows(side * 39.6, 26.5), null); assert.equal(rows(side * 41, 33), null); }
});
for (const place of ['open', 'mud']) test(`a car throws him, ${place}: whole, near the middle, over the ground one sees`, async () => {
  let fell = 0; for (const from of TURNS) { const all = await fall('car', from, { place }); if (!all.length) continue; fell++; const s = judge(all); open(s, line(`${place} car ${from}`, s)); } assert.ok(fell >= 2, `only ${fell} falls`);
});
test('slow and uneven machines, and he runs off at once', async () => {
  for (const o of [{ rhythm: [2] }, { rhythm: [4] }, { rhythm: [1, 3, 7, 1] }, { runs: true }]) { const all = await fall('car', 0, o); assert.ok(all.length); const s = judge(all); open(s, line(JSON.stringify(o), s)); }
});
test('at a wall, in a corner, in an alley: seen, and never in the ground', async () => {
  for (const place of ['wall', 'corner', 'alley']) for (const from of [0, 90]) { const all = await fall('car', from, { place }); if (!all.length) continue; const s = judge(all), n = line(`${place} car ${from}`, s); assert.ok(s.hidden <= (place === 'alley' ? 1 : 0.6) /* the car stops right beside him, and the lens has no way round it */, n); assert.ok(s.over >= 0.4, n); assert.ok(s.far >= 2.5, n); assert.ok(s.cut <= 1, n); assert.ok(s.turns < MOST + 1, n); }
});
test('nothing solid between them: never hidden, and no whirl at a wall or in a corner', async () => {
  for (const place of ['wall', 'corner', 'room']) for (const from of [0, 30]) { const all = await fall('blast', from, { place }); if (!all.length) continue; const s = judge(all), n = line(`${place} blast ${from}`, s); assert.ok(s.hidden <= 0.2, n); assert.ok(s.turns < MOST + 1.5, n); }
});
test('he aims while he is still getting up: he stays in the picture', async () => {
  let seen = 0; for (const cause of ['blast', 'car'] as const) for (const from of [0, 90, 180]) {
    const all = (await fall(cause, from, { aims: true })).filter((s) => s.aims && s.falls); seen += all.length; const out = all.filter((s) => [s.hips, s.ends[0]].every(([x, y]) => Math.abs(x) > 1 || Math.abs(y) > 1));
    assert.ok(out.length <= 6, `${cause} ${from}: ${out.length} of ${all.length} pictures without him, ${out.slice(0, 4).map((s) => `${s.t.toFixed(2)} hips ${s.hips.map((v) => v.toFixed(2))} head ${s.ends[0].map((v) => v.toFixed(2))} far ${s.far.toFixed(1)}`).join('; ')}`);
  } assert.ok(seen > 30, `only ${seen} pictures in which he aims and is not up yet`);
});
