import assert from 'node:assert/strict';
import test from 'node:test';
import { Button as B } from '../../src/shared/types.ts';
import { archivist, type Library } from '../../src/sim/bosses/archivist.ts';
import { ended, TELL } from '../../src/sim/bosses/basis.ts';
import { face, far, Ring, shoot, toss, walk, type Keys } from './boss-ring.ts';
import { later } from './clock.ts';

// A dark floor, and one old man who hears everything.
const LIB: Library = { floor: 0, way: [[0, 0, -20], [12, 0, -20], [12, 0, -32], [-12, 0, -32]], book: [-9, 0, -13], desk: [0, 0, -27] };
const start = (players = 1, lib = LIB, difficulty?: 'easy' | 'hard') => new Ring((c) => archivist(c, lib), players, [[0, 0, 0], [2, 0, 0], [-2, 0, 0], [0, 0, 2]], {}, 5, difficulty);
const crouch = (): Keys => ({ buttons: B.crouch });
/** The lesson is over, and he is on his round again. */
const lesson = (r: Ring) => { r.play(12, crouch); assert.equal(r.count('archivist/rule/sound'), 1); return r; };
/** Beside him, at arm's length, without having been heard. Only the way there is skipped. */
const beside = (r: Ring, d = 1.6, n = 0) => { const p = r.p(n); p.position = [r.boss[0] + d, 0, r.boss[2]]; p.velocity = [0, 0, 0]; };

test('he shows what he does to a sound before he does it to anybody', () => {
  const r = start();
  // Somebody runs about right under his nose from the first moment.
  // Ten metres through the dark, and he goes as much slower as everybody since the new pace: he strikes after 9.1 s, that was within 9.
  r.play(later(9), (_, q) => walk(q, 0, [-9, 0, -13], B.sprint), (q) => q.count('archivist/blow/staff') > 0);
  assert.equal(r.count('archivist/book'), 1);
  assert.equal(r.count('archivist/blow/staff'), 1);
  assert.deepEqual(r.hurt, {}, 'the first blow is for the book');
});
test('whoever stands still is not there, whoever walks is', () => {
  const still = lesson(start());
  beside(still);
  still.play(1, () => ({}));
  assert.deepEqual(still.hurt, {});
  for (let k = 0; k < 40; k++) { beside(still); still.play(0.5, () => ({})); }
  assert.deepEqual(still.hurt, {}, 'twenty seconds beside him');
  const loud = lesson(start());
  // Up to him and no further. The blow is announced for longer now, and whoever runs on round him meanwhile is no longer where he strikes.
  loud.play(15, (_, q) => walk(q, 0, [q.boss[0] + 1.6, 0, q.boss[2]]), (q) => !!q.hurt[0]);
  assert.ok(loud.hurt[0] > 0);
});
test('somebody with eyes may send him to a place, and not again and again to the same one', () => {
  // A novice rings every four seconds for the lamp of somebody who does not move.
  const lib: Library = { ...LIB, told: (c) => (c.tick % 120 === 0 ? c.players[0] : undefined) };
  const r = lesson(start(1, lib)), p = r.p();
  p.position = [6, 0, -8];
  let blows = 0;
  r.play(60, crouch, (q) => { p.health = 100; blows += +(q.when('archivist/blow/staff').at(-1) === q.t && far(q.boss, p.position) < 4); return false; });
  assert.ok(blows >= 1, 'he comes for them');
  assert.ok(blows <= 2, `${blows} blows in a minute`);
});
test('out of breath one is heard even standing, and crouching holds it', () => {
  for (const hush of [false, true]) {
    const r = lesson(start());
    r.p().position = [0, 0, 60];
    r.play(4, () => ({ yaw: 0, moveY: 1, buttons: B.sprint }));
    // Out of a run one slides first, and that is not quiet.
    r.play(1, () => (hush ? { buttons: B.crouch } : {}));
    r.said.length = 0;
    for (let k = 0; k < 6; k++) { beside(r, 3); r.play(0.2, () => (hush ? { buttons: B.crouch } : {})); }
    assert.equal(r.said.some((s) => s.what === 'archivist/hears/somebody' || s.what === 'archivist/tell/staff'), !hush);
  }
});
test('between the raised staff and the blow there is time to walk out of it, on every difficulty', () => {
  for (const d of ['easy', undefined, 'hard'] as const) {
    const r = lesson(start(1, LIB, d));
    r.play(20, (_, q) => walk(q, 0, q.boss), (q) => q.count('archivist/tell/staff') > 1);
    r.play(3, () => ({ yaw: Math.PI, moveY: 1 }), (q) => q.count('archivist/blow/staff') > 1);
    const told = r.when('archivist/blow/staff')[1] - r.when('archivist/tell/staff')[1];
    assert.ok(told >= TELL && told / 30 >= 0.45, `${told} ticks`);
    assert.deepEqual(r.hurt, {}, `${d}`);
  }
});
test('he keeps coming for as long as it goes on', () => {
  const r = lesson(start());
  // Somebody runs in circles, twelve metres away.
  const from = [...r.boss], mid = [r.boss[0], 0, r.boss[2] + 12];
  r.p().position = [mid[0] + 2, 0, mid[2]];
  r.play(later(3), (_, q) => { const p = q.p().position, a = Math.atan2(p[0] - mid[0], p[2] - mid[2]) + 0.8; return walk(q, 0, [mid[0] + Math.sin(a) * 2, 0, mid[2] + Math.cos(a) * 2], B.sprint); }, (q) => q.count('archivist/tell/staff') > 1);
  assert.ok(far(r.boss, from) > 6, `${far(r.boss, from).toFixed(1)} m in the time for it`);
});
test('running past him is the worst idea of all, and dodging him is no way to win', () => {
  const r = lesson(start());
  const from = [r.boss[0] - 9, 0, r.boss[2] + 1], to = [r.boss[0] + 30, 0, r.boss[2] + 1];
  r.p().position = [from[0], 0, from[2]];
  r.play(5, (_, q) => walk(q, 0, to, B.sprint), (q) => !!q.hurt[0]);
  assert.ok(r.hurt[0] > 0, 'straight on into the staff');
  const d = lesson(start());
  // In and out again, for a minute and a half.
  d.play(90, (_, q) => {
    const tell = q.when('archivist/tell/staff').at(-1) ?? 0, away = q.t - tell < 40;
    q.p().health = 100;
    return away ? { yaw: face(q.p().position, q.boss) + Math.PI, moveY: 1, buttons: B.sprint } : walk(q, 0, q.boss);
  });
  assert.ok(d.count('archivist/misses') > 3);
  assert.equal(d.mem('archivist/phase'), 0);
});
test('a bottle leads him away from somebody', () => {
  const r = lesson(start());
  r.p().holding = 'bottle';
  const to = [r.boss[0] + 14, 0, r.boss[2] + 10];
  r.play(0.2, (_, q) => toss(q, 0, to, false));
  r.play(0.1, (_, q) => toss(q, 0, to, true));
  r.play(12, crouch, (q) => q.count('archivist/blow/staff') > 1);
  assert.ok(far(r.boss, to) < 5, `he stands ${far(r.boss, to).toFixed(1)} m from where it fell`);
  assert.deepEqual(r.hurt, {});
});
/** The second phase without a wound: three blows into nothing. */
function second(players = 1) {
  const r = lesson(start(players));
  r.g.s.counters['boss/archivist/fooled/0'] = 2;
  r.p().holding = 'bottle';
  const to = [8, 0, -12];
  r.play(0.2, (_, q) => toss(q, 0, to, false));
  r.play(0.1, (_, q) => toss(q, 0, to, true));
  r.play(15, crouch, (q) => q.count('archivist/phase/listens') > 0);
  assert.equal(r.count('archivist/phase/listens'), 1);
  r.said.length = 0;
  return r;
}
test('then he is the quiet one, and his tap finds whoever stands in the open', () => {
  for (const down of [false, true]) {
    const r = second();
    for (let k = 0; k < 90; k++) {
      const p = r.p();
      if (!r.said.some((s) => s.what === 'archivist/hears/somebody')) p.position = [r.boss[0], 0, r.boss[2] + 6];
      r.play(0.2, () => (down ? { buttons: B.crouch } : {}));
    }
    assert.equal(r.count('archivist/chain'), 0, 'no chain to hear any more');
    assert.ok(r.count('archivist/tap') >= 2);
    assert.equal(r.said.some((s) => s.what === 'archivist/hears/somebody'), !down);
    const raised = r.when('archivist/raises')[0], tap = r.when('archivist/tap')[0];
    assert.ok(tap - raised >= TELL, 'and he raises the staff first');
  }
});
test('now a bottle tells him where the arm was, if he is close enough to hear the arm', () => {
  const r = second();
  r.play(0.1, crouch);
  r.p().position = [r.boss[0], 0, r.boss[2] + 8];
  r.p().holding = 'bottle';
  const from = [...r.p().position], to = [r.boss[0] + 12, 0, r.boss[2]];
  r.play(0.2, (_, q) => ({ ...toss(q, 0, to, false), buttons: B.throwItem | B.crouch }));
  r.play(0.1, (_, q) => ({ ...toss(q, 0, to, true), buttons: B.crouch }));
  r.play(8, crouch, (q) => q.count('archivist/tell/staff') > 0);
  assert.ok(far(r.boss, from) < 3.2, `${far(r.boss, from).toFixed(1)} m from the thrower`);
});
test('a ringing phone deafens him, and one can run past', () => {
  const r = second();
  r.g.s.phones.push({ id: 900, position: [r.boss[0] + 3, 0, r.boss[2]], until: r.t + 140 });
  r.p().position = [r.boss[0] - 8, 0, r.boss[2] + 4];
  r.play(3, () => ({ yaw: 0, moveY: 1, buttons: B.sprint }));
  assert.equal(r.count('archivist/deaf'), 1);
  assert.equal(r.count('archivist/hears/somebody'), 0);
  r.play(4, crouch);
  assert.equal(r.mem('archivist/fooled/1'), 1, 'and he is one mistake closer to giving up');
});
/** The last phase without a wound. */
function third() {
  const r = second();
  r.g.s.counters['boss/archivist/fooled/1'] = 1;
  // Nine metres off: near enough to deafen him, too far to hurt him when it goes off at the end.
  r.g.s.phones.push({ id: 901, position: [r.boss[0] + 9, 0, r.boss[2]], until: r.t + 30 });
  r.play(3, crouch, (q) => q.count('archivist/phase/asks') > 0);
  r.play(12, crouch, (q) => q.count('archivist/asks') > 0);
  assert.equal(r.count('archivist/asks'), 1);
  return r;
}
test('at the end he can be talked to: walk up so that he hears it, weapon down', () => {
  const r = third();
  r.p().position = [r.boss[0], 0, r.boss[2] + 8];
  r.play(14, (_, q) => (far(q.p().position, q.boss) > 2.5 ? walk(q, 0, q.boss) : { yaw: 0 }), (q) => !!ended(q.g.runtime, 'archivist'));
  assert.equal(ended(r.g.runtime, 'archivist'), 'talks');
  assert.equal(r.hp, 340, 'nobody has touched him');
  assert.deepEqual(r.hurt, {});
});
test('whoever creeps up on him, or points a gun, is only one more ghost', () => {
  for (const buttons of [B.crouch, B.aim]) {
    const r = third();
    r.p().position = [r.boss[0], 0, r.boss[2] + 6];
    r.play(12, (_, q) => (far(q.p().position, q.boss) > 2.5 ? walk(q, 0, q.boss, buttons) : { yaw: 0, buttons }));
    assert.equal(ended(r.g.runtime, 'archivist'), null);
  }
});
test('from the front the book on his chest stops a bullet, from behind nothing does', () => {
  const front = lesson(start());
  front.p().position = [front.boss[0], 0, front.boss[2] + 9];
  front.g.s.army.view.yaw[front.slot] = Math.PI;
  front.play(0.3, (_, q) => shoot(q));
  assert.ok(front.count('archivist/ward') > 0);
  assert.equal(front.count('archivist/wound/1'), 0);
  const back = lesson(start());
  back.p().position = [back.boss[0], 0, back.boss[2] + 9];
  back.g.s.army.view.yaw[back.slot] = 0;
  back.play(0.6, (_, q) => { back.g.s.army.view.yaw[back.slot] = 0; return shoot(q); }, (q) => q.count('archivist/wound/1') > 0);
  assert.equal(back.count('archivist/wound/1'), 1);
});
test('with a friend one makes the noise and the other walks', () => {
  const r = lesson(start(2));
  r.p(0).position = [r.boss[0] + 14, 0, r.boss[2] + 4];
  r.p(1).position = [r.boss[0] - 7, 0, r.boss[2]];
  // Fourteen metres off one runs on the spot from side to side; seven metres off the other one walks by.
  r.play(4, (n, q) => (n === 0 ? { yaw: 0, moveX: q.t % 24 < 12 ? 1 : -1, moveY: 0.2, buttons: B.sprint } : { yaw: 0, moveY: 1 }));
  assert.equal(r.hurt[1], undefined);
});
