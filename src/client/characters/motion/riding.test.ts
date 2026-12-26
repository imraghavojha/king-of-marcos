// The truck in the garage of mission 11 is no vehicle but a piece of the course: he walks about on its bed and has no seat. His feet belong to it all the same.
// Until walk-14 he was drawn as a man who runs at ten metres a second, with one leg through the tailgate.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { aboard } from '../../../../tools/characters/locomotion/riding.ts';

const clips = { skip: existsSync(new URL('../../../../assets/built/characters/players/moves.bin', import.meta.url)) ? false : 'the moves are not built' };
const cm = (v: number) => (v * 100).toFixed(0), share = (v: number[], q: number) => [...v].sort((a, b) => a - b)[Math.floor((v.length - 1) * q)];
for (const rate of [60, 30, 20, 15]) test(`standing on the bed of the truck at ${rate} pictures a second his feet stay on it all the way up the garage`, clips, async () => {
  const rows = await aboard(rate), on = rows.filter((r) => r.on); assert.ok(on.length > 0.95 * rows.length, `only ${on.length} of ${rows.length} pictures know that the floor drives`);
  const far = Math.max(...on.flatMap((r) => r.feet.map((f) => Math.hypot(f[0], f[2])))), high = share(on.flatMap((r) => r.feet.map((f) => f[1])), 0.95); assert.ok(far < 0.6, `a foot ${cm(far)} cm from his place`); assert.ok(high < 0.2, `ankles ${cm(high)} cm over the bed`);
  const moves = on.slice(1).flatMap((r, i) => r.feet.map((f, n) => Math.hypot(...f.map((v, k) => v - on[i].feet[n][k])) * rate)); assert.ok(share(moves, 0.5) < 0.1, `half the time his feet go faster than ${share(moves, 0.5).toFixed(2)} m/s over the bed; he stands`);
  const bows = Math.max(...on.map((r) => r.lean)); assert.ok(bows < 33, `he bows ${bows.toFixed(0)} degrees`); assert.ok(bows > 6, 'he does not feel the drive');
});
test('he gets on and off without a leg that stays behind', clips, async () => {
  const rows = await aboard(60, true); assert.ok(rows.some((r) => r.on) && rows.some((r) => !r.on)); for (const r of rows.slice(1)) for (const f of r.feet) assert.ok(Math.hypot(f[0], f[2]) < 0.8, `at ${r.t.toFixed(2)} s a foot is ${cm(Math.hypot(f[0], f[2]))} cm from him`);
});
for (const [name, looks] of [['to the tailgate', Math.PI], ['ahead', 0], ['over the side', Math.PI / 2]] as const) test(`close to the tailgate, looking ${name}, no shoe goes through the boards`, clips, async () => {
  const on = (await aboard(30, false, [-0.55, 0.72, 2.6], looks)).filter((r) => r.on); assert.ok(on.length > 500); const most = Math.max(...on.map((r) => r.through)); assert.ok(most < 0.01, `a shoe sticks ${cm(most)} cm through`);
  const lifted = Math.max(...on.flatMap((r) => r.knees)); assert.ok(lifted < 100, `a knee bends ${lifted.toFixed(0)} degrees`);
});
test('when he holds on to the truck for the leap he goes low and his feet stay on the bed', clips, async () => {
  const rows = await aboard(30, false, [-0.4, 0.72, 2.4], 0, true), held = rows.filter((r) => r.does === 'climb'), low = held.filter((r) => r.t > 5); assert.ok(held.length > 100 && rows.every((r) => r.on), 'the bed lets go of him');
  const hips = Math.max(...low.map((r) => r.hips)), high = share(low.flatMap((r) => r.feet.map((f) => f[1])), 0.95), most = Math.max(...rows.map((r) => r.through)), far = Math.max(...rows.filter((r) => r.t > 3.5 && r.t < 9).flatMap((r) => r.feet.map((f) => Math.hypot(f[0], f[2]))));
  assert.ok(hips < 0.7, `his hips stay ${cm(hips)} cm high`); assert.ok(high < 0.2, `ankles ${cm(high)} cm over the bed`); assert.ok(most < 0.01, `a shoe sticks ${cm(most)} cm through`); assert.ok(far < 0.75, `a foot ${cm(far)} cm from his place`);
});
for (const [z, holds] of [[2.4, false], [2.4, true], [2.6, false]] as const) test(`when the simulation answers late he stays where he is on the bed, ${z} m back${holds ? ', holding on' : ''}`, clips, async () => {
  const at: [number, number, number] = [-0.6, 0.72, z], all = await aboard(60, false, at, 0, holds, true), rows = all.filter((r) => r.t > 0.5), off = Math.max(...rows.map((r) => Math.hypot(...r.at.map((v, i) => v - at[i])))), most = Math.max(...rows.map((r) => r.through));
  assert.ok(all.every((r) => r.on), `the bed lets go of him in ${all.filter((r) => !r.on).length} of ${all.length} pictures`); assert.ok(off < 0.03, `he slides ${cm(off)} cm over the bed`); assert.ok(most < 0.01, `a shoe sticks ${cm(most)} cm through`);
});
