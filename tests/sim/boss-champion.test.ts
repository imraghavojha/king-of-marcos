import assert from 'node:assert/strict';
import test from 'node:test';
import { Button as B } from '../../src/shared/types.ts';
import { ended } from '../../src/sim/bosses/basis.ts';
import { study, type Lists } from '../../src/sim/bosses/champion.ts';
import { face, far, Ring, type Keys } from './boss-ring.ts';

// A study of three phases, for the author of mission 4. Not his Champion.
const LISTS: Lists = { at: [0, 0, -35], yaw: Math.PI, middle: [0, 0, -15] };
const start = (players = 1) => new Ring((c) => study(c, LISTS), players, [[0, 0, 0], [4, 0, 0], [-4, 0, 0], [0, 0, 5]]);
const look = (q: Ring) => face(q.p().position, q.boss);
const jumps = (side: (n: number) => number) => {
  let left = 0, n = 0;
  return (_: number, q: Ring): Keys => {
    if (q.said.at(-1)?.what === 'study/line' && q.said.at(-1)!.t === q.t) { left = 22; n++; }
    return left-- > 0 ? { yaw: look(q), moveX: side(n), buttons: B.sprint } : { yaw: look(q) };
  };
};
/** On foot, with no wound yet. */
function onFoot() {
  const r = start();
  r.play(3);
  const m = r.g.s.counters;
  r.g.s.army.view.flags[r.slot] &= ~8;
  m['boss/study/phase'] = 1;
  m['boss/study/phaseAt'] = r.t;
  delete m['boss/study/ride'];
  r.said.length = 0;
  return r;
}

test('jump to the same side every time and he has learnt it, but he says so first', () => {
  const r = start();
  r.play(60, jumps(() => 1), (q) => q.count('study/struck') > 0);
  const learnt = r.said.find((s) => s.what.startsWith('study/learns/'));
  assert.ok(learnt && r.count('study/struck') === 1);
  assert.ok(r.when('study/struck')[0] - learnt.t > 60, 'two seconds to understand the salute');
});
test('jump to the other side now and then and he learns nothing', () => {
  const r = start();
  r.play(60, jumps((n) => (n % 2 ? 1 : -1)));
  assert.deepEqual(r.hurt, {});
  assert.equal(r.said.some((s) => s.what.startsWith('study/learns/')), false);
});
test('on foot he answers whoever only stays away with a run behind the shield, after a gesture', () => {
  const r = onFoot();
  r.play(40, (_, q) => (far(q.p().position, q.boss) < 11 ? { yaw: look(q), moveY: -1, buttons: B.sprint } : { yaw: look(q) }), (q) => q.count('study/learns/far') > 0);
  assert.equal(r.count('study/learns/far'), 1);
  const from = r.t;
  r.play(12, (_, q) => ({ yaw: look(q) }), (q) => q.said.some((s) => s.what.startsWith('study/tell/') && s.t > from));
  const next = r.said.find((s) => s.what.startsWith('study/tell/') && s.t > from)!;
  assert.ok(next.t - from >= 44, `${next.t - from} ticks`);
});
test('when he has lost he strikes nobody who does not strike him, and holds out his sword after six seconds', () => {
  const r = onFoot(), m = r.g.s.counters;
  m['boss/study/phase'] = 2;
  m['boss/study/wounds'] = 2;
  const from = r.t;
  r.play(20, (_, q) => (far(q.p().position, q.boss) > 1.8 ? { yaw: look(q), moveY: 1 } : {}), (q) => !!ended(q.g.runtime, 'study'));
  assert.equal(ended(r.g.runtime, 'study'), 'yields');
  assert.ok((r.t - from) / 30 >= 5.9);
  assert.deepEqual(r.hurt, {});
});
