import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { archivistYard, COUNTRY, LIBRARY, riderYard } from '../../content/missions/yard/bosses.ts';
import { Button as B, type Vec3 } from '../../src/shared/types.ts';
import { ignite, shoot } from '../../src/sim/combat.ts';
import { stands } from '../../src/sim/bosses/works.ts';
import { body, type C } from '../../src/sim/bosses/basis.ts';
import { def } from '../../src/sim/bosses/rider.ts';
import { face, far } from './boss-ring.ts';
import { Yard } from './boss-yard.ts';
import { later } from './clock.ts';

// The place does what more health would do elsewhere. So it has to be seen, it has to work, and it has to be possible to take it away.
const skip = existsSync(new URL('../../assets/built', import.meta.url)) ? false : 'no city on this machine';
const men = (y: Yard, group: string) => { const a = y.g.s.army, k = a.groups.indexOf(group); return [...Array(a.view.count).keys()].filter((i) => k > 0 && a.group[i] === k && a.hp[i] > 0); };
const seen = (y: Yard, n = 0) => { const p = y.p(n).position, b = y.boss; return !y.g.world.covered(p[0], p[1] + 1.6, p[2], b[0], b[1] + 1.3, b[2]); };
/** One rifle bullet from a place, at the middle of whatever is there. Nothing about the shot itself is under test. */
const bullet = (y: Yard, from: Vec3, to: Vec3) => { const d = to.map((v, k) => v - from[k]) as Vec3, l = Math.hypot(...d); shoot(y.g, 'leverAction', from, d.map((v) => v / l) as Vec3); };
/** Hurts whoever it is once, as a blast would. */
const hurt = (y: Yard) => { y.g.s.counters[`boss/${y.g.s.army.groups[y.g.s.army.group[y.slot]]}/struck`] = 1; };
const calm = (y: Yard) => { for (const p of y.g.s.players) p.health = 100; };
const pens = COUNTRY.pens!;
/** The captain, hurt, behind timber. */
function bound(players = 1) {
  const y = Yard.open(riderYard, players);
  y.play(6, () => {}, (q) => q.count('rider/tell/pass') > 0);
  hurt(y);
  y.play(14, () => {}, (q) => { calm(q); return q.count('rider/bound') > 0; });
  assert.equal(y.count('rider/bound'), 1);
  return y;
}
const pen = (y: Yard) => pens.reduce((a, b) => (far(a.at, y.boss) < far(b.at, y.boss) ? a : b));

test('hurt, the captain rides behind timber with the shield over the back, and from the field nobody has a shot', { skip }, () => {
  const y = Yard.open(riderYard);
  y.play(6, () => {}, (q) => q.count('rider/tell/pass') > 0);
  hurt(y);
  y.play(1.5);
  assert.equal(y.count('rider/slings'), 1);
  // A bullet from behind stops in the shield, one from the side does not. The riders at the captain's side would be in the way of this.
  const from = (turn: number) => {
    const q = Yard.open(riderYard);
    q.play(6, () => {}, (r) => r.count('rider/tell/pass') > 0);
    hurt(q);
    q.play(1.4);
    for (const i of men(q, 'rider/beside')) q.g.runtime.retire(q.g.s.army.view.id[i]);
    const was = q.hp;
    q.play(1.2, () => {
      const a = q.g.s.army.view.yaw[q.slot] + turn, at = q.boss, x = at[0] + Math.sin(a) * 5, z = at[2] + Math.cos(a) * 5, y = q.g.world.groundHeight(x, z, at[1] + 1);
      q.p().position = [x, y, z];
      return { yaw: face([x, y, z], at), pitch: Math.atan2(at[1] - y - 0.4, 5), buttons: B.aim | B.fire };
    }, () => q.count('rider/bound') > 0 || q.hp < was);
    return { lost: was - q.hp, ward: q.count('rider/ward') };
  };
  const back = from(0), side = from(Math.PI / 2);
  assert.ok(back.ward > 0 && back.lost < 1, `${JSON.stringify(back)} from behind`);
  // The breastplate is still a breastplate.
  assert.ok(side.ward === 0 && side.lost > 30, `${JSON.stringify(side)} from the side: guns are as deadly as ever`);
  const z = bound();
  let hidden = 0, all = 0;
  z.play(5, () => {}, (q) => { calm(q); all++; if (!seen(q)) hidden++; return q.count('rider/lance') > 0; });
  assert.ok(all > 60 && hidden === all, `out of sight for ${hidden} of ${all} ticks`);
});
test('whoever walks in at the side sees the captain, and drives them on to the next pen, but not for ever', { skip }, () => {
  const y = bound();
  const v = y.g.s.army.view;
  for (let round = 0; round < 3; round++) {
    const p = pen(y), way = [-4.2, 4.2].map((r): Vec3 => [p.at[0] + Math.cos(p.yaw) * r + Math.sin(p.yaw) * 4, 0, p.at[2] - Math.sin(p.yaw) * r + Math.cos(p.yaw) * 4])[0];
    y.p().position = [way[0], y.g.world.groundHeight(way[0], way[2], 25), way[2]];
    y.play(0.2, () => {}, (q) => { calm(q); return false; });
    const from = y.boss, flushed = y.count('rider/flushed');
    y.play(14, () => {}, (q) => { calm(q); return q.count('rider/flushed') > flushed || q.count('rider/lance') > 0 || (far(from, q.boss) > 12 && q.g.s.counters['boss/rider/handed'] !== undefined); });
  }
  y.play(20, () => {}, (q) => { calm(q); return q.count('rider/lance') > 0; });
  assert.equal(y.count('rider/flushed'), 2);
  assert.ok(y.count('rider/lance') >= 1, 'the third time the captain turns and fights');
  assert.ok(Number.isFinite(v.x[y.slot]));
});
test('fire drives the captain out, and the timber burns down', { skip }, () => {
  const y = bound(), p = pen(y);
  const at: Vec3 = [p.at[0] + Math.sin(p.yaw) * -3.2, p.at[1] + 0.3, p.at[2] + Math.cos(p.yaw) * -3.2];
  ignite(y.g, at, 2);
  y.play(3, () => {}, (q) => { calm(q); return q.count('rider/rears') > 1; });
  assert.ok(y.count('rider/open/rears') > 0, 'she shies at the flames');
  y.play(40, () => {}, (q) => { calm(q); return q.events.some((e) => e.type === 'panelBreak'); });
  y.play(30, () => {}, (q) => { calm(q); return false; });
  const c = y.g.runtime as unknown as C;
  assert.equal(stands(body(c, def(COUNTRY))!, p), false, 'nobody is hidden there any more');
});
test('five rifle bullets make a hole', { skip }, () => {
  const y = Yard.open(riderYard);
  y.play(0.2);
  const p = pens[0], f = (r: number, b: number): Vec3 => [p.at[0] + Math.cos(p.yaw) * r + Math.sin(p.yaw) * b, p.at[1] + 1.2, p.at[2] - Math.sin(p.yaw) * r + Math.cos(p.yaw) * b];
  const open = () => !y.g.world.covered(...f(1.3, -12), ...f(1.3, 0));
  assert.equal(open(), false);
  let n = 0;
  while (!open() && n < 20) bullet(y, f(1.3, -12), f(1.3, 0)), n++;
  assert.ok(n >= 4 && n <= 6, `${n} bullets`);
});
test('the riders at the captain\'s side get between, strike nobody, and are men like any others', { skip }, () => {
  for (const players of [1, 4]) {
    const y = Yard.open(riderYard, players), count = men(y, 'rider/beside').length;
    let near = 0, all = 0;
    y.play(12, (n, q) => ({ yaw: face(q.p(n).position, q.boss) }), (q) => {
      const row = men(q, 'rider/beside'), a = q.g.s.army.view;
      // They form up behind the goal, 29 m from him, and have come up to him after three seconds.
      if (q.t > 90) { all++; if (row.some((i) => far([a.x[i], 0, a.z[i]], q.boss) < 5)) near++; }
      return false;
    });
    const row = men(y, 'rider/beside');
    assert.equal(row.length, [1, 2, 3, 4][players - 1], `${count} at the start`);
    assert.ok(near > all * 0.8, `${near} of ${all}`);
    const a = y.g.s.army, i = row[0], at: Vec3 = [a.view.x[i], a.view.y[i] + 1.2, a.view.z[i]], yaw = a.view.yaw[i] + Math.PI / 2;
    for (let k = 0; k < 4 && a.hp[i] > 0; k++) bullet(y, [at[0] + Math.sin(yaw) * 1.5, at[1], at[2] + Math.cos(yaw) * 1.5], at);
    assert.ok(a.hp[i] <= 0, 'two or three bullets, as for every rider');
  }
});
test('while the wound is bound they come at you, more of them for four than for two, and none if you are alone', { skip }, () => {
  const n = [2, 4].map((players) => {
    const y = bound(players);
    y.play(0.2);
    assert.equal(y.count('rider/sends'), 1);
    const row = men(y, 'rider/beside'), v = y.g.s.army.view;
    for (const i of row) assert.ok(!v.pose[i], 'one of the army again');
    y.play(later(15), () => {}, (q) => { calm(q); return false; });
    assert.ok(row.some((i) => v.id[i] && Math.min(...y.g.s.players.map((p) => far(p.position, [v.x[i], 0, v.z[i]]))) < 12), 'they have come over');
    return row.length;
  });
  assert.deepEqual(n, [3, 5]);
  const y = bound(1);
  y.play(3, () => {}, (q) => { calm(q); return false; });
  assert.equal(y.count('rider/sends'), 0);
});

test('hurt, the Archivist is gone between his shelves: nobody sees him, his lamp is out, the book is on his back', { skip }, () => {
  for (const start of [[-398, 17.4, 47], [-405, 17.4, 58], [-398, 17.4, 20]] as Vec3[]) {
    const y = Yard.open(archivistYard);
    y.g.s.counters['boss/archivist/rule/sound'] = 0;
    y.play(3, () => ({ buttons: B.crouch }));
    const to = y.boss;
    y.p().position = [...start];
    hurt(y);
    y.play(0.2, () => ({ buttons: B.crouch }));
    assert.equal(y.count('archivist/slings'), 1);
    y.play(later(12), () => ({ buttons: B.crouch }), (q) => q.count('archivist/gone') > 0);
    assert.equal(y.count('archivist/gone'), 1);
    assert.ok(LIBRARY.nooks!.some((n) => far(n, y.boss) < 1.2), y.boss.join());
    assert.equal(seen(y), false, `from ${start}`);
    assert.ok(far(to, y.boss) > 5);
    // And he can be found: by the tap, some seconds later.
    assert.ok(y.play(12, () => ({ buttons: B.crouch }), (q) => q.count('archivist/tap') > 0));
  }
});
test('he puts out the lamps he passes, and only those', { skip }, () => {
  const y = Yard.open(archivistYard), lit = () => LIBRARY.lamps!.filter((l) => y.g.s.props.find((p) => p.id === l.id)?.active).length, all = lit();
  assert.equal(all, LIBRARY.lamps!.length);
  y.g.s.counters['boss/archivist/rule/sound'] = 0;
  y.play(8, () => ({ buttons: B.crouch }));
  assert.equal(lit(), all, 'not before he has been hurt');
  hurt(y);
  y.play(40, () => ({ buttons: B.crouch }));
  assert.ok(lit() < all && lit() > 0, `${lit()} of ${all}`);
  assert.equal(y.count('archivist/dark'), all - lit());
});
test('his staff breaks a shelf in two blows, and only that one', { skip }, () => {
  const y = Yard.open(archivistYard);
  y.play(0.2);
  const w = y.g.world, shelf = w.boxes.findIndex((b, i) => b.panel.furnishing && b.owner === i && b.panel.half[0] > 3.5 && far(b.panel.center, [-405, 0, 51]) < 9 && Math.abs(b.panel.center[1] - 18.5) < 0.3), { panel: p, c, s } = w.boxes[shelf];
  const whole = () => w.boxes.filter((b, i) => b.panel.furnishing && b.owner === i && w.hp[i] > 0).length, before = whole();
  const at: Vec3 = [p.center[0] + s * 0.9 + c, 17.4, p.center[2] + c * 0.9 - s];
  for (let k = 0; k < 2; k++) {
    const count = y.g.s.counters, i = y.slot, v = y.g.s.army.view;
    [v.x[i], v.z[i]] = [at[0] + s, at[2] + c];
    Object.assign(count, { 'boss/archivist/rule/sound': 0, 'boss/archivist/goes': y.t - 20, 'boss/archivist/heardAt': y.t, 'boss/archivist/toX': at[0], 'boss/archivist/toY': 17.4, 'boss/archivist/toZ': at[2] });
    y.play(6, () => ({ buttons: B.crouch }), (q) => q.count('archivist/open/staff') > k);
    assert.equal(whole(), before - k, `after ${k + 1}`);
    y.play(4, () => ({ buttons: B.crouch }));
  }
});
