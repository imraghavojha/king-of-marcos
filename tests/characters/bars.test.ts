// The critic's five changes (reports/critique/physical-2.md) as limits, so that none of them creeps back. Measured by tools/characters/physical/bars.ts, over.ts and gaps.ts.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { gait } from '../../src/shared/gait.ts';

const skip = existsSync('assets/built/characters/players/motion.json') ? false : 'the players are not built here', army = existsSync('assets/built/characters/army') ? false : 'the army is not built here';
const bars = async (kind: 'throw' | 'throw-run' | 'dead' | 'push' | 'wall' | 'run' | 'man', n: number) => { gait.on = true; return (await import('../../tools/characters/physical/bars.ts')).bars(kind, n, 3); };
const middle = (a: number[]) => a.sort((x, y) => x - y)[a.length >> 1];

test('whoever is thrown is down within 0.65 s, the way he was thrown, his arms first', { skip }, async () => {
  const rows = await bars('throw', 12); let first = 0, along = 0;
  for (const r of rows) { assert.ok(+r.seat > 0.35 && +r.seat <= 0.65, `${r.to}: his hips were on the ground after ${r.seat} s`); assert.ok(+r.steps <= 1, `${r.to}: he took ${r.steps} steps`); assert.ok(+r.jump < 32, `${r.to}: a joint jumped ${r.jump} cm`); if (+r['hand at seat'] < 0.35) first++; if (+r['off the way'] <= 45) along++; }
  assert.equal(first, rows.length, 'a hand is near the ground when his hips are'); assert.ok(along >= rows.length * 0.9, `${along} of ${rows.length} lie along the way they were thrown`);
});
test('whoever is thrown on while he runs does not sail along on his feet', { skip }, async () => {
  for (const r of await bars('throw-run', 7)) { assert.ok(+r.seat > 0.3 && +r.seat <= 0.65, `${r.to}: his hips were on the ground after ${r.seat} s`); assert.ok(+r.steps <= 1, `${r.to}: he took ${r.steps} steps`); assert.ok(+r['off the way'] <= 45, `${r.to}: lies ${r['off the way']} degrees off the way`); }
});
test('dead means limp: no strength after 0.4 s, on the ground and flat after 1.5 s', { skip }, async () => {
  const rows = await bars('dead', 45); /* fifteen were too few: the middle of them swung by half a second */ for (const r of rows) { assert.ok(+r.limp >= 0 && +r.limp <= 0.4, `${r.to}: strength for ${r.limp} s`); assert.ok(+r['at 1.5'] < 0.35, `${r.to}: chest or head ${r['at 1.5']} m up after 1.5 s`); assert.ok(+r.end < 0.35, `${r.to}: ${r.end} m up at the end`); }
  assert.ok(middle(rows.map((r) => (+r.still < 0 ? 9 : +r.still))) < 1.7, 'half of them lie still');
});
test('a pushed man keeps a foot on the ground and goes on looking where he looked', { skip }, async () => {
  for (const r of await bars('push', 14)) { assert.ok(+r.both <= 0.02, `${r.to}: both feet off for ${r.both} s`); assert.ok(+r.spin <= 200, `${r.to}: turns ${r.spin} degrees a second`); assert.ok(+r.turned <= 45, `${r.to}: turned ${r.turned} degrees`); assert.ok(+r['turned at 1 s'] <= 10, `${r.to}: still ${r['turned at 1 s']} degrees away after a second`); assert.ok(+r.lag <= 0.255, `${r.to}: ${r.lag} m from the game`); assert.ok(+r.jump < 16, `${r.to}: a joint jumped ${r.jump} cm`); }
});
test('at a wall the palm is there before the trunk and the arm gives like a spring', { skip }, async () => {
  const rows = (await bars('wall', 16)).filter((_, i) => i % 4 !== 2); // with his back to it he has no arms for it
  const late: string[] = [];
  let met = 0; for (const r of rows) { if (+r.near < 0.5) met++; /* further off he never got to it and needs no hand there */ if (+r.near < 0.5 && +r.trunk > 0.22 && !(+r.palm >= 0 && +r.before >= 0.07)) late.push(`${r.to}: palm ${r.palm}, trunk ${r.trunk}`); /* sooner than that no hand gets there */ assert.ok(+r.near > 0.2, `${r.to}: his chest is ${r.near} m from it`); assert.ok(+r.arm >= 0.27, `${r.to}: the arm folds to ${r.arm} m`); }
  assert.deepEqual(late, []); assert.ok(met >= 6, `only ${met} of ${rows.length} came to the wall`);
  for (const r of await bars('run', 3)) { assert.ok(+r.before >= 0.08, `running: palm ${r.palm}, trunk ${r.trunk}`); assert.ok(+r.give >= 0.12 && +r.give < 0.4 /* his palm is there 13 cm earlier than before critic five, his chest comes no nearer */, `running: the arm gives ${r.give} m`); assert.ok(+r.arm >= 0.27); assert.ok(+r.off < 1.2, `running: comes off at ${r.off} m/s`); }
  for (const r of await bars('man', 3)) { assert.ok(+r.twist >= 20 && +r.twist <= 45, `into a man: the trunk turns ${r.twist} degrees`); assert.ok(+r.arm >= 0.2, `into a man: the arm folds to ${r.arm} m`); }
});
test('nobody hangs over a low wall, and it never goes through his chest', { skip }, async () => {
  const { over } = await import('../../tools/characters/physical/over.ts'), rows = await over(2, 24); assert.ok(rows.length > 8);
  for (const r of rows) { assert.ok(r.hang <= 0.6, `hangs for ${r.hang.toFixed(2)} s`); assert.ok(r.deep < 0.03, `the wall is ${r.deep.toFixed(2)} m inside of his chest`); }
});
test('dying soldiers stay in one piece', { skip: skip || army }, async () => {
  const { gaps } = await import('../../tools/characters/physical/gaps.ts'), g = await gaps(36, 1.2, 4); assert.ok(g.pictures > 500); assert.deepEqual(g.torn, {}); assert.ok(g.chest < 0.02, `the chest is ${g.chest.toFixed(2)} m from the waist`);
});
test('no push lifts him off both feet, not even one that comes while his feet are on their way home', { skip }, async () => {
  gait.on = true; const { airs } = await import('../../tools/characters/physical/airs.ts');
  for (const r of await airs()) { assert.ok(r.air <= 0.02, `${r.name}: both soles in the air for ${r.air} s`); assert.ok(r.cm <= 4, `${r.name}: ${r.cm} cm up`); }
});
test('hit in the head he drops where he stands', { skip: skip || army }, async () => {
  const { run } = await import('../../tools/characters/physical/soldiers.ts');
  for (const who of ['levy', 'knight'] as const) { const r = await run('headRifle', who, 'b', { folder: 'assets/built/characters/players' }); assert.ok(r.log.some((l) => l.includes('drops')), r.log.join('; ')); assert.equal(r.row.steps, 0); assert.ok(r.row['head low'] < 0.35, `${who}: his head stays ${r.row['head low']} m up`); }
});
test('nobody stands on his shoulders: no foot goes 40 cm above his hips in any throw, and whoever lands on his belly stays on it', { skip }, async () => {
  gait.on = true; const { feet } = await import('../../tools/characters/physical/feet.ts'), rows = await feet(36, 1); let belly = 0, over = 0;
  for (const r of rows) { assert.ok(r.seat > 0, `${r.to}: he never lay down`); assert.ok(r.one < 0.4, `${r.to}: a foot is ${r.one} m above his hips after ${r.at} s, ${r.when}`); if (r.lies < -0.4) { belly++; if (r.over > 0.9) over++; } }
  assert.ok(belly >= 6 && over <= belly * 0.2, `${over} of ${belly} went from their belly on to their back`);
});
test('thrown by the game itself: a car at 40 km/h from four sides, and his body stays with him', { skip }, async () => {
  gait.on = true; const { real } = await import('../../tools/characters/physical/real.ts');
  for (const from of [0, 90, 180, 270]) { const r = await real('car', from); assert.ok(r.floored > 20 && r.told.includes('fall/vehicle'), `from ${from}: the game did not throw him: ${r.told}`); assert.equal(r.lost, 0, `from ${from}: his body was lost`); assert.ok(r.off < 1.4, `from ${from}: ${r.off} m from the game`); assert.ok(r.one < 0.4, `from ${from}: a foot is ${r.one} m above his hips`); }
});
test('a soldier who is kicked over gets up by hand and knee, and stands when the game has him strike', { skip: skip || army }, async () => {
  gait.on = true; const { kicked } = await import('../../tools/characters/physical/kicked.ts');
  for (const who of ['levy', 'knight', 'spearman'] as const) {
    const r = await kicked(who); assert.equal(r.lost, 0); assert.ok(r.rises > 0 && r.rises <= r.up, `${who}: rises at ${r.rises} s, the game has him up at ${r.up} s`); assert.ok(r.stands > 0 && r.stands <= r.strikes + 0.32, `${who}: stands at ${r.stands} s and strikes at ${r.strikes} s`); assert.ok(r.off < 0.85, `${who}: ${r.off} m from the game`); assert.ok(r.feet < 0.4, `${who}: a foot is ${r.feet} m above his hips`); assert.ok(r.jump < 0.34, `${who}: a joint jumps ${r.jump} m`);
  }
  const a = await kicked('levy', { id: 3, stays: true }), b = await kicked('knight', { id: 3, stays: true }), c = await kicked('levy', { id: 1, stays: true }); assert.ok(a.knee > 0.6 && b.knee > 0.6 && !c.knee, 'one in three stays on one knee when the game leaves him the time'); assert.ok(b.free > a.free + 0.3, 'somebody in plate takes longer');
});
