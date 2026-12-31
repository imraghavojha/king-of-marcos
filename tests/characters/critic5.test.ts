// What critic five measured (reports/critique/physical-5.md), so that it does not creep back: a car bends him at the first touch, a helpless man does not lie like a picture, his hands are there for the fall,
// and a light push moves his trunk before his feet. At every rhythm.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { Body } from '../../src/client/characters/physical/body.ts';
import { J } from '../../src/client/characters/physical/parts.ts';
import { gait } from '../../src/shared/gait.ts';
import { bars } from '../../tools/characters/physical/bars.ts';
import { pace } from '../../tools/characters/physical/course.ts';
import { gives } from '../../tools/characters/physical/gives.ts';
import { hands } from '../../tools/characters/physical/hands.ts';
import { lying } from '../../tools/characters/physical/lying.ts';
import { nudge } from '../../tools/characters/physical/nudges.ts';
import { RHYTHMS } from '../../tools/characters/physical/rates.ts';
import { real } from '../../tools/characters/physical/real.ts';

const skip = existsSync('assets/built/characters/players/motion.json') ? false : 'the players are not built here', each = Object.entries(RHYTHMS);
/** All of them, not only the first that is wrong. */
const list = () => { const bad: string[] = []; return { must: (ok: boolean, what: string) => { if (!ok && bad.at(-1) !== what) bad.push(what); }, end: () => assert.deepEqual(bad, []) }; };
test('a car from the side: hips and knees give at the first touch', { skip }, async () => { const { must, end } = list();
  for (const [name, rhythm] of each) for (const from of [90, 270]) { const r = await gives(from, 25, { rhythm }), what = `25 km/h from ${from}, ${name}: knee ${r.knee}, hip ${r.hip}`; must(r.knee[1] >= 90, what); must(r.hip[1] >= 45, what); }
  end();
});
test('helpless on the ground he draws up a knee, a hand goes to his belly, and he breathes', { skip }, async () => { const { must, end } = list();
  const show = Body.prototype.show; gait.on = true;
  for (const [name, rhythm] of each) for (const from of [0, 90]) { let up = 0, near = 9, low = 9, high = -9, moved = 0, x = 0, z = 0;
    Body.prototype.show = function (pose) { show.call(this, pose); if (this.state !== 'down' || this.grounded < 2) return; const p = this.out.p, d = (a: number, b: number) => Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]); for (const [t, k] of [[J.thighL, J.calfL], [J.thighR, J.calfR]]) { /* how far his hip is bent: on his back the knee then points up, on his side it comes before his belly */ let dot = 0, a = 0, b = 0; for (let c = 0; c < 3; c++) { const u = p[k * 3 + c] - p[t * 3 + c], v = p[c] - p[J.chest * 3 + c]; dot += u * v; a += u * u; b += v * v; } up = Math.max(up, Math.acos(dot / Math.sqrt(a * b)) * 180 / Math.PI); } near = Math.min(near, d(J.handL, J.spine1), d(J.handR, J.spine1)); low = Math.min(low, p[J.chest * 3 + 1]); high = Math.max(high, p[J.chest * 3 + 1]); if (!x) { x = p[0]; z = p[2]; } moved = Math.max(moved, Math.hypot(p[0] - x, p[2] - z)); };
    try { await real('blast', from, 1, { last: true, dist: 2.4, rhythm }); } finally { Body.prototype.show = show; }
    const what = `from ${from}, ${name}: a hip bent by ${up.toFixed(0)} degrees, hand ${near.toFixed(2)} m from his belly, chest goes ${((high - low) * 100).toFixed(1)} cm, slides ${moved.toFixed(2)} m`; if (process.env.SAY) console.log(what);
    must(up >= 60, what); must(near < 0.3, what); must(high - low > 0.004 && high - low < 0.12, what); must(moved < 0.2, what); }
  end();
});
test('beside a horse his hand is on the ground before his chest is', { skip }, async () => { const { must, end } = list();
  for (const [name, rhythm] of each) for (const from of [0, 90, 180, 270]) { const r = await hands('horse', from, { rhythm }), what = `from ${from}, ${name}: a hand after ${r.hand} s, his chest ${r.high} m up then, the elbow gives to ${r.gives}`; if (process.env.SAY) console.log(what); const picture = Math.max(...rhythm) / 1000; must(r.hand <= 0.53 + picture, what); /* he falls with 9.81 now, not with 18, and the horse lifts him first */ must(r.hand < r.chest + picture, what); if (picture < 0.03) must(r.high >= 0.25, what); /* fewer pictures: he may be down between two of them */ must(r.gives >= 60, what); }
  end();
});
test('a horse from before him lays him on a hip and a hand, not on his seat', { skip }, async () => { const { must, end } = list();
  for (const [name, rhythm] of each) for (const from of [0, 20, 340]) { const r = await hands('horse', from, { rhythm }), what = `from ${from}, ${name}: hips tilted by ${r.hip} degrees, a hand after ${r.hand} s, his chest down after ${r.chest} s`; if (process.env.SAY) console.log(what); must(r.hip >= (Math.max(...rhythm) > 60 ? 30 : 40), what); /* at 15 pictures a second once 33 */ must(r.hand < r.chest + Math.max(...rhythm) / 1000, what); }
  end();
});
test('once he lies his legs come down: no foot hangs in the air', { skip }, async () => { const { must, end } = list();
  for (const [name, rhythm] of each) for (const [fall, from] of [['horse', 20], ['horse', 180], ['blast', 20]] as const) { const r = await lying(fall, from, rhythm), what = `${fall} from ${from}, ${name}: the higher foot up to ${r.high} m, ${r.up * 100} % of ${r.lay} s over 0.3 m`; if (process.env.SAY) console.log(what); must(r.lay > 0.3, what); must(r.high < 0.27, what); }
  end();
});
// On the body that is drawn. It used to ask a solver nobody saw, which let him stand for 0.45 s: the car takes him along at 2.5 m/s, and by then his hips would be a metre from his shoes.
test('a light push moves his trunk before his feet', { skip }, async () => { const { must, end } = list();
  for (const [name, rhythm] of each) for (const from of [0, 90, 270]) { const r = await nudge(9, from, { rhythm }), what = `9 km/h from ${from}, ${name}: lean ${r.lean}, first step after ${r.first} s`; if (process.env.SAY) console.log(what); must(!r.fell, what); must(r.lean[1] >= 4, what); must(Math.max(...r.lean) >= 5 && Math.max(...r.lean) <= 15, what); must(r.lean[3] >= 3, what); must(r.first > 0.12, what); }
  end();
});
test('he runs into a wall: his elbows fold and a shoulder comes to it, but not into it', { skip }, async () => { const { must, end } = list(), beat = pace.beat; gait.on = true;
  try { for (const [name, rhythm] of each) { pace.beat = [...rhythm]; for (const r of await bars('run', 3, 3)) { const what = `${r.to}, ${name}: shoulder ${r.shoulder} m from it, arm ${r.arm} m, chest ${r.near} m, stays ${r.stays} s`; if (process.env.SAY) console.log(what); must(+r.shoulder <= 0.13 + (Math.max(...rhythm) > 60 ? 0.03 : 0), what); /* at 15 pictures the nearest moment lies between two of them */ must(+r.shoulder >= 0.01, what); must(+r.arm <= 0.36 && +r.arm >= 0.25, what); must(+r.stays >= 0.4, what); } } } finally { pace.beat = beat; }
  end();
});
