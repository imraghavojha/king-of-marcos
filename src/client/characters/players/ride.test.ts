// Two on the bed of the pickup, and what the car does to them. Until driving 11 a wall at ninety was a small bow: motion/deck.ts smooths the blow away.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { drive, inside, WAYS, type Row } from '../../../../tools/characters/locomotion/bed.ts';

const clips = { skip: existsSync(new URL('../../../../assets/built/characters/players/moves.bin', import.meta.url)) ? false : 'the moves are not built' };
const WITHOUT = process.env.WITHOUT === '1', AT = 2, cm = (v: number) => (v * 100).toFixed(1), most = (v: number[]) => Math.max(...v), least = (v: number[]) => Math.min(...v);
const run = (name: string, asks = {}) => drive(WAYS[name], { without: WITHOUT, ...asks }), before = (rows: Row[]) => rows.filter((r) => r.t < AT).at(-1)!, after = (rows: Row[], long = 3.2) => rows.filter((r) => r.t >= AT && r.t < AT + long);
/** Metres a shoe that carries him moves over the floor before it is lifted again. */
const slips = (rows: Row[]) => { let far = 0; for (const n of [0, 1]) { const low = least(rows.map((r) => r.balls[n][1])); let from: number[] | null = null; for (const r of rows) { const b = r.balls[n]; if (b[1] > low + 0.008) { from = null; continue; } from ??= b; far = Math.max(far, Math.hypot(b[0] - from[0], b[2] - from[2])); } } return far; };
/** Metres any joint is in the cab, in a side or in the tailgate; a hand may lie on them. */
const outside = (r: Row, gun = false) => most([r.hips, r.head, r.chest, ...r.ankles, ...r.balls, ...r.knees, ...(gun ? [r.muzzle, r.gun] : [])].map(([x, y, z]) => Math.max(0, y < 0.46 ? Math.max(0.86 - z, z - 2.75, Math.abs(x) - 0.85) : y < 1.04 && Math.abs(x) < 0.74 ? 0.7 - z : 0)));

for (const rate of [60, 30, 20, 15]) test(`from ninety into a wall, ${rate} pictures a second: thrown at the cab, on a knee, a hand on the bed, up again`, clips, () => {
  for (const [n, rows] of run('wall', { rate }).entries()) {
    const was = before(rows), blow = after(rows), who = n ? 'the right one' : 'the left one', thrown = was.hips[2] - least(blow.map((r) => r.hips[2])), low = least(blow.map((r) => r.hips[1])), down = blow.filter((r) => r.hips[1] < was.hips[1] - 0.3);
    assert.ok(thrown > 0.12, `${who} is thrown ${cm(thrown)} cm`); assert.ok(low < 0.56, `${who} goes down to ${cm(low)} cm`); const knee = least(blow.flatMap((r) => r.knees.map((k) => k[1]))); assert.ok(knee < 0.13 && knee > 0.05, `${who} has his knee ${cm(knee)} cm over the floor`);
    // From the floor to his feet: how long he is there, and in two stages.
    const lies = down.at(-1)!.t - down[0].t, up = blow.find((r) => r.t > down.at(-1)!.t && r.hips[1] > was.hips[1] - 0.06)!.t, half = blow.filter((r) => r.t > down.at(-1)!.t - 0.1 && r.hips[1] > low + 0.12 && r.hips[1] < was.hips[1] - 0.12);
    assert.ok(lies > 0.9 && lies < 1.75, `${who} is down for ${lies.toFixed(2)} s`); assert.ok(up - AT > 1.7 && up - AT < 2.9, `${who} is up after ${(up - AT).toFixed(2)} s`); assert.ok(up - down.at(-1)!.t > 0.45, `${who} springs up in ${(up - down.at(-1)!.t).toFixed(2)} s`);
    if (rate === 60) { const pace = blow.map((r, i) => (i > 5 ? (r.hips[1] - blow[i - 6].hips[1]) * 10 : 0)), from = blow.findIndex((r) => r.t > down.at(-1)!.t - 0.25), rest = blow.findIndex((r, i) => i > from + 12 && pace[i] < 0.15), on = blow.findIndex((r, i) => i > rest && pace[i] > 0.4); assert.ok(rest > 0 && on > rest && blow[rest].hips[1] < was.hips[1] - 0.12 && blow[rest].hips[1] > low + 0.12, `${who} gets up in one go`); assert.ok(blow[rest].knee < 0.1 && blow[rest].hand > 0.98, 'there he has a foot under him and his hand on the car'); }
    else assert.ok(half.length > 0.3 * rate, `${who} gets up in one go`);
    const all = blow.filter((r) => r.hand > 0.98), held = all.filter((r) => Math.hypot(...r.hold.map((v, i) => v - all[0].hold[i])) < 0.002), slid = most(held.flatMap((r) => r.hands[0].map((v, i) => Math.abs(v - held[0].hands[0][i])))); assert.ok(held.length > 0.25 * rate, `${who} holds on to nothing`); assert.ok(slid < 0.03, `the hand of ${who} slides ${cm(slid)} cm`); const off = Math.hypot(...held[0].hands[0].map((v, i) => v - held[0].hold[i])); assert.ok(off < 0.12, `his hand is ${cm(off)} cm from what it holds`);
    // The head comes last.
    const ahead = (v: (r: Row) => number) => blow.reduce((a, r) => (v(r) < v(a) ? r : a)).t; assert.ok(ahead((r) => r.head[2]) >= ahead((r) => r.chest[2]) - 1.5 / rate, 'his head is there before his chest');
    const room = least(blow.flatMap((r) => r.knees.map((k) => k[2]))) - 0.86; assert.ok(room > 0.04, `the middle of a knee of ${who} is ${cm(room)} cm from the wall of the cab`);
    assert.ok(slips(rows.filter((r) => r.t > 1)) < 0.02, `a shoe slips ${cm(slips(rows.filter((r) => r.t > 1)))} cm`); const o = most(rows.map((r) => outside(r, r.t > 1))); assert.ok(o < 0.005, `${who} is ${cm(o)} cm in the car`);
  }
});
test('the two never do it at the same time and never alike', clips, () => {
  const [a, b] = run('wall').map((rows) => after(rows)), low = (r: Row[]) => r.find((x) => x.hips[1] < 0.6)!.t, up = (r: Row[]) => r.filter((x) => x.hips[1] < 0.6).at(-1)!.t; assert.ok(Math.abs(low(a) - low(b)) > 0.04, 'both are down at once'); const apart = Math.abs(up(a) - up(b)); assert.ok(apart > 0.3 && apart < 0.5, `they get up ${apart.toFixed(2)} s apart`);
  assert.ok(least(a.map((r, i) => Math.hypot(...r.head.map((v, k) => v - b[i].head[k])))) > 0.45, 'their heads meet'); const x = a.find((r) => r.hand > 0.9)!.hold, y = b.find((r) => r.hand > 0.9)!.hold; assert.ok(Math.hypot(x[0] - y[0], x[2] - y[2]) > 0.3, 'both take hold of the same place');
});
test('the harder the wall, the longer he is down', clips, () => {
  const lies = (v: number) => drive({ speed: (t) => (t < AT ? v : 0), long: 6 }, { without: WITHOUT }).map((rows) => rows.filter((r) => r.knee > 0.98).length / 60); const fifty = lies(14.5), ninety = lies(25); for (const i of [0, 1]) { assert.ok(fifty[i] > 0.8 && ninety[i] < 1.5, `${fifty[i].toFixed(2)} and ${ninety[i].toFixed(2)} s`); assert.ok(ninety[i] > fifty[i] + 0.08, 'as long at fifty as at ninety'); }
});
for (const does of ['aims', 'shoots', 'walks'] as const) for (const late of [0.1, 0.7, 1.2]) test(`control does not wait for the picture: who ${does} ${late} s after the wall is up at once`, clips, () => {
  for (const rows of run('wall', { wants: { at: AT + late, does } })) { const was = before(rows), on = rows.filter((r) => r.t >= AT + Math.max(late, 0.22) + 0.36), low = was.hips[1] - least(on.map((r) => r.hips[1])); assert.ok(least(after(rows, late + 0.1).map((r) => r.hips[1])) < was.hips[1] - 0.05, 'nothing threw him'); assert.ok(low < 0.09, `he is still ${cm(low)} cm down`); assert.ok(on.every((r) => r.knee < 0.01 && r.hand < 0.01), 'a knee or a hand is not his yet'); const all = rows.filter((r) => r.t > 1), o = most(all.map((r) => outside(r, does !== 'aims'))); assert.ok(o < 0.005, `${cm(o)} cm in the car`); }
});
test('forty and a wall: a step and a hand, no knee', clips, () => {
  for (const rows of run('knock')) { const was = before(rows), blow = after(rows), thrown = was.hips[2] - least(blow.map((r) => r.hips[2])), low = was.hips[1] - least(blow.map((r) => r.hips[1])); assert.ok(thrown > 0.08 && low > 0.03 && low < 0.2, `thrown ${cm(thrown)}, down ${cm(low)} cm`); assert.ok(blow.some((r) => r.hand > 0.98), 'he holds on to nothing'); assert.ok(blow.every((r) => r.knee < 0.01), 'he is on a knee'); assert.ok(slips(rows.filter((r) => r.t > 1)) < 0.02, 'a shoe slips'); assert.ok(most(rows.map((r) => outside(r))) < 0.005, 'he is in the car'); }
});
for (const [name, looks] of [['back', Math.PI], ['left', Math.PI / 2], ['right', -Math.PI / 2], ['askew', 0.7]] as const) test(`looking ${name} into the wall he stays on the bed`, clips, () => {
  for (const rows of run('wall', { looks })) { const all = rows.filter((r) => r.t > 1), was = before(rows), o = most(all.map((r) => outside(r))), down = was.hips[1] - least(after(rows).map((r) => r.hips[1])); assert.ok(o < 0.005, `${cm(o)} cm in the car`); assert.ok(slips(all) < 0.02, `a shoe slips ${cm(slips(all))} cm`); assert.ok(down > 0.15, `his knees give ${cm(down)} cm`); }
});
test('who aims keeps the muzzle where it points and both hands on the gun', clips, () => {
  const way = (r: Row) => r.muzzle.map((v, i) => (v - r.gun[i]) / 0.55); for (const rows of run('wall', { zoom: 1 })) { const was = way(before(rows)), off = most(after(rows).map((r) => Math.acos(Math.min(1, way(r).reduce((s, v, i) => s + v * was[i], 0))))) * 180 / Math.PI; assert.ok(off < 3, `the muzzle goes ${off.toFixed(1)} degrees`); assert.ok(after(rows).every((r) => r.hand < 0.05), 'he lets go of the gun'); assert.ok(before(rows).hips[1] - least(after(rows).map((r) => r.hips[1])) > 0.12, 'he does not feel it'); }
});
/** Degrees his whole body leans to the right, from his shoes to his head, and how far his knees are bent, both together. */
const leans = (r: Row) => Math.atan2(r.head[0] - (r.ankles[0][0] + r.ankles[1][0]) / 2, r.head[1] - 0.07) * 180 / Math.PI;
const bent = (r: Row) => { let all = 0; for (const n of [0, 1]) { const a = r.ankles[n], k = r.knees[n], h = [r.hips[0] + (n ? 0.09 : -0.09), r.hips[1], r.hips[2]], u = a.map((v, i) => v - k[i]), v = h.map((x, i) => x - k[i]); all += 180 - Math.acos(u.reduce((s, x, i) => s + x * v[i], 0) / Math.hypot(...u) / Math.hypot(...v)) * 180 / Math.PI; } return all / 2; };
for (const rate of [60, 20]) test(`in a street bend he leans six to ten degrees into it while it is there, his knees soft and his feet where they were, ${rate} pictures a second`, clips, () => {
  for (const way of [1, -1]) for (const rows of drive({ ...WAYS.bend, turns: (t) => way * WAYS.bend.turns!(t) }, { rate, without: WITHOUT })) {
    const was = before(rows), x = rows.filter((r) => r.t > AT + 0.55 && r.t < AT + 1.8), lean = x.map((r) => (leans(was) - leans(r)) * way), knees = x.map((r) => was.hips[1] - r.hips[1]); assert.ok(least(lean) > 5.5 && most(lean) < 10.5, `he leans ${least(lean).toFixed(1)} to ${most(lean).toFixed(1)} degrees`); assert.ok(least(knees) > 0.02 && most(knees) < 0.12, `his hips go down ${cm(least(knees))} to ${cm(most(knees))} cm`); assert.ok(x.every((r) => bent(r) > bent(was) + 3), `his knees are as stiff as before: ${bent(was).toFixed(0)}, now ${least(x.map(bent)).toFixed(0)} degrees`);
    const feet = most(rows.filter((r) => r.t > 1.5 && r.t < AT + 1.9).flatMap((r) => r.balls.map((b, i) => Math.hypot(b[0] - was.balls[i][0], b[2] - was.balls[i][2])))); assert.ok(feet < 0.03, `a foot goes ${cm(feet)} cm`); const over = rows.filter((r) => r.t > AT + 2.9).map((r) => Math.abs(leans(r) - leans(was))); assert.ok(most(over) < 2, `long after it he still leans ${most(over).toFixed(1)} degrees`); assert.ok(rows.every((r) => !r.lost), 'the bend throws him'); assert.ok(most(rows.filter((r) => r.t > 1).map((r) => outside(r))) < 0.005, 'he is in the car');
  }
});
test('the kerb goes into his knees', clips, () => { for (const rows of run('kerb')) { const was = before(rows), x = after(rows, 1), down = was.hips[1] - least(x.map((r) => r.hips[1])); assert.ok(down > 0.03 && down < 0.15, `his knees give ${cm(down)} cm`); assert.ok(rows.every((r) => !r.lost), 'the kerb throws him'); } });
test('driver and passenger go forward and back once, and the driver keeps the wheel', clips, () => {
  for (const [n, rows] of inside(WAYS.wall, { without: WITHOUT }).entries()) { const was = rows.filter((r) => r.t < AT).at(-1)!, blow = rows.filter((r) => r.t >= AT), ahead = blow.map((r) => r.head - was.head), far = most(ahead), top = ahead.indexOf(far); assert.ok(far > 0.1 && far < 0.3, `the head goes ${cm(far)} cm`); assert.ok(blow[top].t - AT < 0.35, 'too late'); assert.ok(least(ahead.slice(top)) < -0.005, 'he does not come back');
    assert.ok(most(ahead.slice(top + 40)) < 0.05, 'he goes twice'); if (!n) assert.ok(most(blow.flatMap((r) => r.hands.map((h, i) => Math.hypot(...h.map((v, k) => v - was.hands[i][k]))))) < 0.03, 'his hands leave the wheel'); }
});
test('a picture that comes late is no blow: at ninety straight on nobody goes down, whatever the clock of the picture does', clips, () => {
  const way = { ...WAYS.wall, speed: () => 25 }, high = { ...way, high: (t: number) => -t * 1.25 };
  for (const rate of [60, 144, 30]) for (const [name, w] of [['flat', way], ['downhill', high]] as const) for (const rows of drive(w, { rate, uneven: true, without: WITHOUT })) { const x = rows.filter((r) => r.t > 1).map((r) => r.hips[1]), up = most(x) - least(x); assert.ok(rows.every((r) => !r.lost), `${name}, ${rate} pictures a second: thrown by ${most(rows.map((r) => r.lost)).toFixed(1)} m/s`); assert.ok(up < 0.03, `${name}, ${rate} pictures a second: his hips go up and down by ${cm(up)} cm`); }
  for (const rows of inside(way, { uneven: true, without: WITHOUT })) { const x = rows.filter((r) => r.t > 1).map((r) => r.head); assert.ok(most(x) - least(x) < 0.03, 'the driver nods'); }
});
test('and a wall is a wall then too', clips, () => { for (const rows of run('wall', { uneven: true })) { assert.ok(before(rows).hips[1] - least(after(rows).map((r) => r.hips[1])) > 0.25, 'he does not go down'); assert.ok(most(rows.map((r) => outside(r, r.t > 1))) < 0.005, 'he is in the car'); } });
for (const slides of [0.5, -0.5, 1.2, -1.2]) test(`sliding into a wall, ${slides} across, no knee goes through the side of the bed`, clips, () => {
  for (const looks of [0, 1.2, -1.2]) { // It goes along z, and its nose points `slides` radians beside that.
    const steps = Array.from({ length: 130 }, (_, k) => ({ at: [0, 0, -Math.min(k, AT * 30) * 0.7], q: [0, Math.sin(slides / 2), 0, Math.cos(slides / 2)] }));
    for (const rows of drive({ speed: () => 0, long: 4.2, steps }, { looks, ease: true, without: WITHOUT })) { const o = most(rows.filter((r) => r.t > 1).map((r) => outside(r))); assert.ok(o < 0.015, `sliding ${slides}, looking ${looks}: ${cm(o)} cm in the car`); }
  }
});
test('the brake is no wall', clips, () => { for (const rows of run('brake')) assert.ok(rows.every((r) => !r.lost), 'the brake throws him'); });
test('the same drive twice is the same: no chance in it', clips, () => { const own = () => JSON.stringify(run('street').map((rows) => rows.map((r) => [r.lost, r.knee, r.hand, r.hold]))); assert.ok(own() === own(), 'two drives differ'); });
// ---- the lead's three faults of 26 December (reports/handoff/driving.md), and what a bend, the brake and a jump ask of a hand and of the knees
test('a tenth of a second after a wall his body has gone, and the pose follows', clips, () => {
  for (const name of ['wall', 'street']) for (const rows of run(name)) { const was = before(rows), at = (t: number) => rows.find((r) => r.t >= AT + t - 1e-6)!, x = at(0.1); assert.ok(was.hips[2] - x.hips[2] > 0.17, `${name}: his hips have gone ${cm(was.hips[2] - x.hips[2])} cm`); /* In the street the front gives way for two steps first. */ assert.ok(was.chest[2] - x.chest[2] > (name === 'wall' ? 0.27 : 0.24), `${name}: his chest has gone ${cm(was.chest[2] - x.chest[2])} cm`); assert.ok(was.head[2] - x.head[2] > was.chest[2] - x.chest[2] + 0.05, `${name}: his head does not go on`); }
});
test('down on his knee he is alive: he breathes, shakes his head, and takes another hold', clips, () => {
  for (const [n, rows] of run('wall').entries()) { const x = rows.filter((r) => r.knee > 0.98), way = (v: (r: Row) => number[]) => { let far = 0; for (let k = 6; k < x.length; k += 6) far += Math.hypot(...v(x[k]).map((c, i) => c - v(x[k - 6])[i])); return far / (x.length / 60); }; assert.ok(way((r) => r.hands[0]) > 0.08, `${n}: his hand lies there like wood, ${cm(way((r) => r.hands[0]))} cm/s`); assert.ok(most(x.map((r) => r.shake)) - least(x.map((r) => r.shake)) > 0.25, `${n}: he does not shake his head`); assert.ok(most(x.map((r) => r.chest[1])) - least(x.map((r) => r.chest[1])) > 0.015, `${n}: he does not breathe`); }
});
test('and never still: in every quarter of a second down there his head goes its seven centimetres', clips, () => {
  for (const [n, rows] of run('wall').entries()) { const x = rows.filter((r) => r.knee > 0.98), far = (k: number) => Math.hypot(...x[k].head.map((c, i) => c - x[k - 5].head[i])); for (let k = 15; k < x.length; k += 5) { const way = far(k) + far(k - 5) + far(k - 10); assert.ok(way > 0.07, `${n}: ${cm(way)} cm until ${x[k].t.toFixed(2)} s`); } }
});
test('the two take the wall in two ways', clips, () => {
  const [a, b] = run('wall').map((rows) => after(rows, 2.6)), low = (r: Row[]) => r.find((x) => x.hips[1] < 0.6)!.t; assert.ok(Math.abs(low(a) - low(b)) > 0.2, `both are down within ${Math.abs(low(a) - low(b)).toFixed(2)} s`);
  const same = (v: (r: Row) => number) => { const A = a.map(v), B = b.map(v), m = (q: number[]) => q.reduce((s, c) => s + c, 0) / q.length, ma = m(A), mb = m(B); let n = 0, p = 0, q = 0; A.forEach((c, i) => { n += (c - ma) * (B[i] - mb); p += (c - ma) ** 2; q += (B[i] - mb) ** 2; }); return n / Math.sqrt(p * q); }; assert.ok(same((r) => r.hips[1]) < 0.75, `their hips go alike: ${same((r) => r.hips[1]).toFixed(2)}`); assert.ok(a.filter((r, i) => Math.abs(r.chest[2] - b[i].chest[2]) < 0.04).length < a.length * 0.5, 'from the side one hides the other');
});
for (const name of ['bend', 'brake']) test(`${name}: his free hand takes hold of the car before it is over, and lets go again`, clips, () => {
  for (const rows of run(name)) { const x = after(rows, 1.8), first = x.find((r) => r.hand > 0.95); assert.ok(first, 'he holds on to nothing'); assert.ok(first!.t - AT < 0.8, `only after ${(first!.t - AT).toFixed(2)} s`); const off = Math.hypot(...first!.hands[0].map((v, i) => v - first!.hold[i])); assert.ok(off < 0.12, `his hand is ${cm(off)} cm from what it holds`); assert.ok(rows.at(-1)!.hand < 0.05, 'he never lets go'); assert.ok(most(rows.filter((r) => r.t > 1).map((r) => outside(r))) < 0.005, 'he is in the car'); }
  for (const rows of run(name, { zoom: 1 })) assert.ok(rows.every((r) => r.hand < 0.05), 'who aims has both hands on the gun');
});
test('a jump: long legs in the air, deep knees when it lands, and a hand on the car', clips, () => {
  for (const rows of run('jump')) { const was = before(rows), air = rows.filter((r) => r.t > 2.6 && r.t < 3.05), down = rows.filter((r) => r.t > 3.1 && r.t < 3.7), low = was.hips[1] - least(down.map((r) => r.hips[1])); assert.ok(most(air.map((r) => r.hips[1])) - was.hips[1] > 0.012, 'his legs are not longer in the air'); assert.ok(low > 0.2 && low < 0.4, `his knees take ${cm(low)} cm`); const bottom = down.reduce((a, r) => (r.hips[1] < a.hips[1] ? r : a)).t; assert.ok(bottom - 3.12 < 0.3, 'too late'); assert.ok(down.some((r) => r.hand > 0.9), 'he holds on to nothing'); assert.ok(Math.abs(rows.at(-1)!.hips[1] - was.hips[1]) < 0.03, 'he does not come up again'); assert.ok(slips(rows.filter((r) => r.t > 1)) < 0.02, 'a shoe slips'); }
});
test('in the aisle of the bus he takes the rail over his head when it brakes or turns', clips, () => {
  for (const name of ['bend', 'brake']) for (const rows of run(name, { bus: true })) { const x = after(rows, 1.8), first = x.find((r) => r.hand > 0.95); assert.ok(first, 'he holds on to nothing'); const off = Math.hypot(...first!.hands[0].map((v, i) => v - first!.hold[i])); assert.ok(off < 0.12, `his hand is ${cm(off)} cm from the rail`); assert.ok(first!.hold[1] > 1.5, 'that is no rail'); assert.ok(rows.at(-1)!.hand < 0.05, 'he never lets go'); }
});

test('aiming while braced brings the free hand back from the rim in a continuous reach', clips, () => {
  for (const rate of [30, 60]) for (const [name, at] of [['wall', 2.7], ['brake', 2.65]] as const) {
    const rows = run(name, { rate, wants: { at, does: 'aims' } })[0];
    const release = rows.filter((r) => r.t > at - 0.06 && r.t < at + 0.35);
    assert.ok(release[0].hand > 0.95 && release.at(-1)!.hand < 0.01);
    for (let i = 1; i < release.length; i++) {
      const distance = Math.hypot(...release[i].hands[0].map((x, k) => x - release[i - 1].hands[0][k]));
      assert.ok(distance * rate < 4.5, `${name} at ${rate} Hz: wrist moved ${cm(distance)} cm in one frame`);
    }
  }
});
