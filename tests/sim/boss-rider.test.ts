import { SADDLE } from '../../src/sim/bosses/ride.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import { Button as B, type Vec3 } from '../../src/shared/types.ts';
import { ended, TELL } from '../../src/sim/bosses/basis.ts';
import type { Fright } from '../../src/sim/bosses/ride.ts';
import { rider, TAG, type Country } from '../../src/sim/bosses/rider.ts';
import { face, far, Ring, shoot, walk, type Keys } from './boss-ring.ts';
import { later } from './clock.ts';

// A field, and a house that is only a line on the ground: what is behind x = 60 counts as inside.
const LAND: Country = {
  at: [0, 0, -40], yaw: Math.PI, field: { center: [0, 0, -20], radius: 40 },
  through: [[60, 0, 0], [70, 0, 0], [70, 0, 20], [90, 0, 20]], inside: (p) => p[0] > 60,
};
const start = (players = 1, more: Partial<Country> = {}, difficulty?: 'easy' | 'hard') => new Ring((c) => rider(c, { ...LAND, ...more }), players, [[0, 0, 0], [4, 0, 0], [-4, 0, 0], [0, 0, 5]], {}, 5, difficulty);
const look = (q: Ring, n = 0) => face(q.p(n).position, q.boss);
/** Runs to the side for two thirds of a second as soon as the line stands still. */
const dodge = () => {
  const left: number[] = [];
  return (n: number, q: Ring): Keys => {
    if (q.when('rider/line').at(-1) === q.t) left[n] = 20;
    return left[n]-- > 0 ? { yaw: look(q, n), moveX: 1, buttons: B.sprint } : { yaw: look(q, n) };
  };
};
/** The mission's own noise, beside him, whenever somebody wants it. */
const noise = () => {
  const now: Fright[] = [];
  return { now, frights: () => now.splice(0) };
};

test('before the first ride everybody sees what the horse is like', () => {
  const r = start();
  r.play(6, () => ({}), (q) => q.count('rider/tell/pass') > 0);
  const shown = r.when('rider/rule/horse')[0], first = r.when('rider/tell/pass')[0];
  assert.ok(shown && first - shown > 45);
});
test('whoever stays on the line is ridden down, whoever leaves it when it stands still is not, on every difficulty', () => {
  const stays = start();
  stays.play(later(12), (_, q) => ({ yaw: look(q) }), (q) => q.count('rider/struck') > 0);
  assert.ok(stays.hurt[0] > 0 && stays.hurt[0] < 100, 'one ride does not kill anybody');
  for (const d of ['easy', undefined, 'hard'] as const) {
    const leaves = start(1, {}, d);
    leaves.play(later(40), dodge());
    assert.ok(leaves.count('rider/pass') >= 5, `${d}`);
    assert.deepEqual(leaves.hurt, {}, `${d}`);
    const lines = leaves.when('rider/line'), rides = leaves.when('rider/pass');
    assert.ok(lines.length >= rides.length, `${d}: ${rides.length} rides, only ${lines.length} times was the line shown`);
    lines.forEach((t, k) => rides[k] && assert.ok(rides[k] - t >= TELL, `${d}: ${rides[k] - t} ticks between the fixed line and the first stride`));
  }
});
test('the falcon can be shot, and she does not come back', () => {
  const r = start();
  r.play(8, dodge(), (q) => q.g.s.birds.length > 0);
  assert.equal(r.g.s.birds.length, 1);
  // As a shot at a bird does it, see birds in army.ts.
  r.g.s.army.disabled[r.slot] = 1;
  r.g.s.birds.length = 0;
  r.play(40, dodge());
  assert.equal(r.g.s.birds.length, 0);
  assert.equal(r.count('rider/falcon/shot'), 1);
});
/** Frightens her twice in one ride after the other. */
function unhorse(players = 1) {
  const n = noise(), r = start(players, { frights: n.frights }), d = dodge();
  r.play(60, d, (q) => q.count('rider/pass') > 0);
  n.now.push({ at: r.boss, reach: 5 });
  r.play(0.3, d);
  assert.equal(r.count('rider/thrown'), 0, 'once he still holds on');
  r.play(20, d, (q) => q.count('rider/pass') > 1);
  n.now.push({ at: r.boss, reach: 5 });
  r.play(0.3, d);
  assert.equal(r.count('rider/thrown'), 1);
  return r;
}
test('frighten her twice and he lies in the grass without a shot, for two and a half seconds', () => {
  const r = unhorse();
  assert.equal(r.hp, 340);
  assert.equal(r.boss.length, 3);
  const horse = r.g.s.vehicles.at(-1)!;
  assert.ok(horse && !horse.occupants.length);
  const until = r.t + 60;
  r.play(2, (_, q) => ({ yaw: look(q) }));
  assert.ok(r.t >= until - 1 && r.count('rider/tell/sabre') === 0);
});
test('whoever takes the horse has won: he whistles twice, and then he gives up his sabre', () => {
  const r = unhorse(), hurt = { ...r.hurt };
  // Up to her, into the saddle, and away.
  r.play(20, (_, q) => {
    const p = q.p(), h = q.g.s.vehicles.at(-1)!;
    if (p.vehicle === null) return { ...walk(q, 0, h.position, B.sprint), buttons: far(p.position, h.position) < 2.4 && q.t % 8 < 4 ? B.use : B.sprint };
    return { yaw: 0, moveY: 1 };
  }, (q) => q.p().vehicle !== null);
  assert.notEqual(r.p().vehicle, null, 'in the saddle');
  // Round him in a wide bend and off. Straight on she would run him down, and that is another way to win.
  const from = r.t;
  r.play(45, (_, q) => (far(q.p().position, q.boss) > 60 ? {} : { moveY: 1, moveX: q.t - from < 40 ? 1 : 0 }), (q) => !!ended(q.g.runtime, 'rider'));
  assert.equal(r.count('rider/whistle'), 2);
  assert.equal(ended(r.g.runtime, 'rider'), 'yields');
  assert.equal(r.hp, 340, 'not one shot');
  assert.deepEqual(r.hurt, hurt);
});
test('standing beside her is enough, for whoever does not dare to ride', () => {
  const r = unhorse();
  r.play(later(60), (_, q) => {
    const h = q.g.s.vehicles.at(-1)!, d = far(q.p().position, h.position);
    return d > 1.6 ? walk(q, 0, h.position) : {};
  }, (q) => q.count('rider/ignored') > 0 || q.hurt[0] > 60);
  assert.ok(r.count('rider/ignored') > 0);
});
test('if nobody cares about her she comes when he whistles, and it begins again', () => {
  const r = unhorse();
  const from: Vec3 = [...r.boss];
  // Far away from both.
  r.play(30, (_, q) => (far(q.p().position, from) < 70 ? { yaw: look(q) + Math.PI, moveY: 1, buttons: B.sprint } : {}), (q) => q.count('rider/mounts') > 0);
  assert.equal(r.count('rider/mounts'), 1);
  const whistle = r.when('rider/whistle')[0], mounts = r.when('rider/mounts')[0];
  assert.ok(mounts - whistle >= 45, 'a whistle of one and a half seconds comes first');
  assert.ok(r.g.s.army.view.flags[r.slot] & 8);
});
test('in the house he is heard before he is there, and slow at every corner', () => {
  const r = start();
  r.play(60, (n, q) => walk(q, n, [80, 0, 14]), (q) => q.count('rider/outside') > 0);
  assert.ok(r.count('rider/phase/house') === 1);
  assert.ok(r.when('rider/inside')[0] - r.when('rider/comes')[0] >= 9);
  const corners = r.when('rider/open/slips').filter((t) => t > r.when('rider/inside')[0]);
  assert.ok(corners.length >= 2, `${corners.length} corners`);
  assert.ok(r.when('rider/hooves').length > 8);
  assert.deepEqual(r.hurt, {}, 'and six metres off his way nobody is in danger');
});
test('dogs come for whoever sits in there for good, but never more than there are people and one', () => {
  for (const players of [1, 4]) {
    const r = start(players, { kennel: [95, 0, 10] });
    let most = 0;
    r.play(75, (n, q) => { most = Math.max(most, q.g.runtime.alive('rider/dogs')); return walk(q, n, [82 + n, 0, 6]); });
    assert.ok(most >= 1 && most <= Math.min(4, players + 1), `${most} dogs for ${players}`);
  }
});
test('a rifle works as well: two wounds, and the second takes him out of the saddle', () => {
  const r = start(1), d = dodge();
  r.play(later(90), (n, q) => { const k = d(n, q); return k && k.moveX ? k : far(q.p().position, q.boss) < 32 ? shoot(q) : { yaw: look(q) }; }, (q) => !!ended(q.g.runtime, 'rider') || q.p().health <= 0);
  assert.equal(r.count('rider/wound/1'), 1);
  assert.equal(r.count('rider/thrown'), 1);
  assert.ok(ended(r.g.runtime, 'rider'));
});

test('the rider travels the last metres off the saddle and back onto it one step at a time', () => {
  const n = noise(), r = start(1, { frights: n.frights }), d = dodge();
  let before: Vec3 | undefined, mounted = false;
  const positions: number[] = [];
  function record() {
    // Where his hips are: in the saddle they are two feet higher above the same ground.
    const now = !!(r.g.s.army.view.flags[r.slot] & 8), at: Vec3 = [r.boss[0], r.boss[1] + (now ? SADDLE : 0), r.boss[2]];
    if (before && now !== mounted) positions.push(Math.hypot(at[0]-before[0], at[1]-before[1], at[2]-before[2]));
    before = at; mounted = now;
    return false;
  }
  for (const pass of [1,2]) {
    r.play(60, d, q => { record(); return q.count('rider/pass') >= pass; });
    n.now.push({at:r.boss, reach:5});
    r.play(0.3, d, record);
  }
  assert.equal(r.count('rider/thrown'), 1);
  const horse = r.g.s.vehicles.at(-1)!;
  assert.ok(far(horse.position, r.boss) > 1.3, 'he comes to rest clear of the horse');
  const from: Vec3 = [...r.boss];
  r.play(30, (_, q) => far(q.p().position, from)<70 ? { yaw: look(q)+Math.PI, moveY:1, buttons:B.sprint } : {}, q => {
    record(); return q.count('rider/mounts') > 0;
  });
  assert.equal(positions.length, 2);
  for (const delta of positions) assert.ok(delta <= 0.45, 'change of saddle ' + delta);
});
