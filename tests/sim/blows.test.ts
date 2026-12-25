import assert from 'node:assert/strict';
import test from 'node:test';
import type { MissionContext } from '../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../src/shared/types.ts';
import { study } from '../../src/sim/bosses/champion.ts';
import { champion } from '../../content/missions/04-new-year/champion.ts';
import { bowl } from '../../content/missions/04-new-year/places.ts';
import { face, Ring } from './boss-ring.ts';

// Never more than two blows from close by on their way to one player at once, whoever strikes (the count in src/sim/front.ts). Until
// 25 December the head of an army was in no count: while the champion of mission 4 rode at somebody, two soldiers struck at the same man.
// Counted here from outside, by what one sees, and not by asking front.ts.

const MEN: UnitId[] = ['manAtArms', 'spearman', 'dog', 'manAtArms', 'levy', 'penitent', 'spearman', 'levy', 'dog', 'manAtArms'];
/** Ten men about him, who are never fewer. */
function company(c: MissionContext, at: Vec3) {
  for (const [k, unit] of MEN.entries()) c.act({ spawn: { unit, at: [at[0] + Math.sin(k * 0.63) * 6, 0, at[2] + Math.cos(k * 0.63) * 6], group: 'men', contingent: 'household', fixed: true } });
}
/** `head`: is his blow on its way in this tick? Returns the most at once, how often each side began, and the longest that he was kept waiting. */
function fight(r: Ring, seconds: number, head: () => boolean) {
  const a = r.g.s.army, v = a.view, was = new Map<number, number>();
  let most = 0, three = 0, soldiers = 0, heads = 0, riding = false;
  r.play(seconds, () => ({ yaw: r.slot < 0 ? 0 : face(r.p().position, r.boss) }), () => {
    r.p().health = 100;
    let n = 0;
    for (let i = 0; i < v.count; i++) {
      if (a.boss[i]) continue;
      if (a.hp[i] > 0) a.hp[i] = a.max[i];
      a.panic[i] = 0;
      if (a.wind[i] > (was.get(i) ?? 0)) soldiers++;
      was.set(i, a.wind[i]);
      if (a.wind[i] && !a.hurl[i] && a.hp[i] > 0) n++;
    }
    const now = head();
    if (now && !riding) heads++;
    riding = now;
    if (now) n++;
    most = Math.max(most, n);
    if (n > 2) three++;
    return false;
  });
  return { most, three, soldiers, heads };
}
const YARD = bowl(12, 31);
function mounted(seed: number) {
  const r = new Ring((c) => {
    if (!c.counters.ready) {
      c.counters.ready = 1;
      c.act({ spawn: { unit: 'boss', boss: 'champion', role: 'mounted', at: bowl(12, 12), group: 'champion', contingent: 'household', yaw: 0, fixed: true } });
      Object.assign(c.counters, { round: 4, r4: c.tick, 'ch/fought': 0, 'ch/mode': 0, 'ch/at': c.tick });
      company(c, YARD);
    }
    c.counters.r4 = c.tick;
    champion(c);
  }, 1, [YARD], {}, seed);
  return { r, rides: () => { const c = r.g.s.counters; return c['ch/mode'] === 1 || (c['ch/mode'] === 2 && !c['ch/ran']); } };
}

test('the champion of mission 4 rides at him while ten men are there: never three blows from close by at once', () => {
  for (const seed of [1, 2, 3]) {
    const { r, rides } = mounted(seed), f = fight(r, 60, rides);
    assert.ok(f.most <= 2, `seed ${seed}: ${f.most} at once, for ${f.three} ticks`);
    // Nobody freezes, and nothing is lost. Without the count it was three to six rides and 46 to 61 blows, with it four to six and 45 to 56 (seeds 1 to 6).
    assert.ok(f.heads >= 3, `seed ${seed}: he rides only ${f.heads} times in a minute`);
    assert.ok(f.soldiers >= 35, `seed ${seed}: the men strike only ${f.soldiers} times in a minute`);
  }
});
test('the head of an army with a file of its own: the same, in the saddle and on foot', () => {
  for (const seed of [1, 2, 3]) {
    const r = new Ring((c) => {
      study(c, { at: [0, 0, -40], yaw: Math.PI, middle: [0, 0, -15] });
      if (!c.counters.ready) { c.counters.ready = 1; company(c, [0, 0, 0]); }
    }, 1, [[0, 0, 0]], {}, seed);
    const m = (k: string) => r.mem('study/' + k), blow = () => (m('ride') !== undefined && (m('leg') ?? 0) < 2 && m('struck/0') === undefined) || (m('blow') !== undefined && m('whom') === 0 && r.t - m('blowAt') < m('long'));
    const f = fight(r, 60, blow);
    assert.ok(f.most <= 2, `seed ${seed}: ${f.most} at once, for ${f.three} ticks`);
    assert.ok(f.heads >= 6 && f.soldiers >= 35, `seed ${seed}: he began ${f.heads} times, the men ${f.soldiers}`);
  }
});
