import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { archivistYard, championYard, escortYard, heraldYard, riderYard, THROUGH } from '../../content/missions/yard/bosses.ts';
import { Button as B, type Vec3 } from '../../src/shared/types.ts';
import { breakGate } from '../../content/missions/15-open-gym/works.ts';
import { ended } from '../../src/sim/bosses/basis.ts';
import { face, far, type Keys } from './boss-ring.ts';
import { Yard } from './boss-yard.ts';
import { later } from './clock.ts';

// Each of them in the place that belongs to him, on the real map.
const skip = existsSync(new URL('../../assets/built', import.meta.url)) ? false : 'no city on this machine';
const go = (y: Yard, n: number, to: Vec3, buttons = 0): Keys => {
  const p = y.p(n).position;
  return { yaw: face(p, y.way(n, to)), moveY: far(p, to) > 1 ? 1 : 0, buttons };
};

test('the Archivist gets all the way round his shelves, and nobody who lies low is touched', { skip }, () => {
  const y = Yard.open(archivistYard), seen = new Set<string>();
  y.play(120, () => ({ buttons: B.crouch }), (q) => { seen.add(`${Math.round(q.boss[0] / 6)},${Math.round(q.boss[2] / 6)}`); return false; });
  assert.ok(seen.size > 12, `${seen.size} places`);
  assert.deepEqual(y.hurt, {});
});
test('whoever runs across the floor is found, more often than not', { skip }, () => {
  // A step more or less and it is another hunt. So several of them, each begun a little later.
  let found = 0;
  for (let n = 0; n < 8; n++) {
    const y = Yard.open(archivistYard);
    y.play(15 + n / 10, () => ({ buttons: B.crouch }), (q) => q.count('archivist/rule/sound') > 0);
    y.play(later(40), (i, q) => go(q, i, (q.t + n * 21) % later(400) < later(200) ? [-399, 17.4, 5] : [-394, 17.4, 76], B.sprint), (q) => !!q.hurt[0]);
    if (y.hurt[0] > 0) found++;
  }
  assert.ok(found >= 3, `${found} of 8`);
});
test('the rider follows into the gym, right through it and out at the other end', { skip }, () => {
  const y = Yard.open(riderYard), end = THROUGH.at(-1)!, inside: Vec3 = [-1125, 21.09, 88];
  // The 2.5 m stair door is for people on foot. Exercise the player's
  // open-gate choice using the same roll door as the herd in mission 15.
  breakGate(y.g.runtime, 'east');
  let near = Infinity;
  // Only him: the dogs are for another day. A matter of distance: with the new pace the player needs 30 s to the gym, and he is at its far end after 73 s and no longer after 55.
  y.play(later(75), (n, q) => { q.g.s.counters['boss/rider/dogs'] = q.t; return go(q, n, inside, B.sprint); }, (q) => { near = Math.min(near, far(q.boss, end)); return q.count('rider/outside') > 0; });
  assert.equal(y.count('rider/outside'), 1);
  assert.ok(near < 3, `${near.toFixed(1)} m from the end`);
  assert.equal(y.count('rider/thrown'), 0, 'no door throws him');
  assert.deepEqual(y.hurt, {}, 'and nobody beside his way is touched');
});
test('on the field his line has room on both sides', { skip }, () => {
  const y = Yard.open(riderYard);
  let left = 0;
  // Every new lance is fetched first, so a ride takes a while.
  y.play(later(75), (_, q) => {
    // The dogs are for another day.
    q.g.s.counters['boss/rider/dogs'] = q.t;
    if (q.when('rider/line').at(-1) === q.t) left = 20;
    const yaw = face(q.p().position, q.boss);
    return left-- > 0 ? { yaw, moveX: 1, buttons: B.sprint } : { yaw };
  });
  assert.ok(y.count('rider/pass') >= 4, `${y.count('rider/pass')} rides`);
  assert.equal(y.count('rider/thrown'), 0, 'she does not run into her own timber');
  assert.deepEqual(y.hurt, {});
});
test('the Herald: bow once, let the sky fall once, read his pages, give him his bow. Nobody has shot at him', { skip }, () => {
  const y = Yard.open(heraldYard, 1);
  const desk = heraldYard.acts![0] && ([146.421, -33.67, 257.901] as Vec3);
  let writes = -1;
  const won = y.play(150, (_, q) => {
    const p = q.p(), last = q.said.filter((s) => /^herald\/(writes|scene|true)/.test(s.what)).at(-1), t = last?.what.startsWith('herald/writes') && q.count('herald/rule/light') ? q.t - last.t : -1;
    writes = t;
    const yaw = face(p.position, q.boss), bow: Keys = { yaw, buttons: writes >= 3 && writes % 14 < 7 && writes < 34 ? B.crouch : 0 };
    if (q.count('herald/phase/dries')) return { yaw, buttons: q.t % 14 < 7 ? B.crouch : 0 };
    if (q.count('herald/phase/writes')) {
      // One and a half seconds at the desk while he is somewhere else.
      if (far(q.boss, desk) > 3) return far(p.position, desk) > 1.3 ? go(q, 0, desk) : { buttons: B.use };
      return far(p.position, q.boss) < 4 ? { yaw, moveX: 1, buttons: B.sprint } : bow;
    }
    if (writes >= 2 && writes < 7) return { yaw, pitch: 1.1, buttons: B.fire };
    return far(p.position, q.boss) < 3.4 && q.count('herald/scene/duel') ? { yaw, moveX: 1 } : { yaw };
  }, (q) => !!ended(q.g.runtime, 'herald'));
  assert.ok(won, y.said.slice(-12).map((s) => s.what).join(' '));
  assert.equal(ended(y.g.runtime, 'herald'), 'leaves');
});
test('on the real stage his porters find their places between him and the only player, and follow him', { skip }, () => {
  const y = Yard.open(escortYard, 1);
  let between = 0, all = 0, shields = 9;
  y.play(25, (_, q) => ({ yaw: face(q.p().position, q.boss) }), (q) => {
    // Only the wall counts here, so nobody may die of standing still.
    q.p().health = 100;
    const a = q.g.s.army, v = a.view, me = q.p().position, wall = [...Array(v.count).keys()].filter((k) => k !== q.slot && a.band[k] && a.hp[k] > 0 && v.shield[k]);
    if (q.t > 1) shields = Math.min(shields, wall.length);
    if (q.t < 60) return false;
    all++;
    if (wall.some((k) => far([v.x[k], 0, v.z[k]], me) < far(q.boss, me))) between++;
    return false;
  });
  assert.equal(y.count('restore'), 0);
  assert.equal(y.count('band/escort/form'), 1);
  assert.equal(shields, 2, 'nobody throws his shield away, however close one starts');
  assert.ok(all > 600 && between > all * 0.8, `${between} of ${all} ticks`);
});
test('the study for the Champion rides on the same field', { skip }, () => {
  const y = Yard.open(championYard);
  y.play(12, (_, q) => ({ yaw: face(q.p().position, q.boss) }), (q) => q.count('study/pass') > 0);
  assert.equal(y.count('study/pass'), 1);
});
