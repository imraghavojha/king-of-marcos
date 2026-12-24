import test from 'node:test';
import assert from 'node:assert/strict';
import { field, band, go, has, look, middle, pain, phases, run, wall, wound, type Game } from './groups-field.ts';
import '../../src/sim/groups/index.ts';

const ID = 'archersFoot';
const watch = (_t: number, g: Game, k: number) => {
  const m = middle(g);
  g.s.players[k].health = 100;
  if (m) look(g, k, m.x, m.z);
};
const at = { kind: ID, far: 34 } as const;
/** How close the nearest man with a blade is. */
const nearest = (g: Game) => Math.min(...[...has(g, 'levy'), ...has(g, 'manAtArms')].map((i) => g.crowd.distance[i]));

test('archers: the men in front step back first, and for a second and a half nothing flies', () => {
  for (const level of ['easy', 'regular', 'hard'] as const) {
    const { g } = field({ ...at, level, far: 26 });
    let arrow = -1;
    const all = run(g, 25, (t, g, k) => {
        watch(t, g, k);
        if (arrow < 0 && g.s.missiles.some((m) => m.enemy)) arrow = t;
      }),
      nock = phases(all, `band/${ID}/nock`)[0].t;
    assert.ok(arrow - nock > 60, `${level}: ${arrow - nock} ticks between the sign and the first arrow`);
  }
});
test('archers: under the arrows the others come closer, and nobody strikes with a blade until the rain is over', () => {
  const { g } = field(at);
  run(g, 25, watch, () => band(g)?.phase === 'rain');
  const before = nearest(g);
  run(g, 15, watch, () => band(g)?.phase === 'rush');
  assert.ok(nearest(g) < before - 8, `${before.toFixed(1)} to ${nearest(g).toFixed(1)}`);
  assert.ok(nearest(g) > 6);
});
test('archers: whoever moves when an arrow is announced is not where it comes down', () => {
  let stood = 0, moved = 0;
  for (let seed = 1; seed <= 5; seed++)
    for (const moves of [false, true]) {
      const { g } = field({ ...at, seed });
      // Only the arrows count here.
      for (const unit of ['levy', 'manAtArms'] as const) for (const i of has(g, unit)) g.s.army.delay[i] = 9999;
      let to = 0;
      const all = run(g, 30, (t, g, k) => {
        watch(t, g, k);
        if (!moves) return;
        if (g.events.some((e) => e.type === 'rangedWarning')) to = to > 0 ? -3 : 3;
        go(g, k, to, 0);
      });
      if (moves) moved += pain(all);
      else stood += pain(all);
    }
  assert.ok(stood > 200, `${stood} standing still`);
  assert.ok(moved < stood * 0.35, `${moved} moving, ${stood} standing still`);
});
test('archers: under a roof no arrow is shot, and those with blades come alone', () => {
  const { g } = field({ ...at, walls: [wall([0, 3, 0], [3, 0.12, 3])] });
  const all = run(g, 35, watch);
  assert.equal(all.filter((e) => e.type === 'rangedWarning' && e.unit === 'longbowman').length, 0);
  assert.ok(phases(all, `band/${ID}/rush`).length >= 1);
});
test('archers: while they pull arrows out of the ground nothing flies, for four seconds', () => {
  const { g } = field(at);
  run(g, 30, watch, () => band(g)?.phase === 'rush');
  const all = run(g, 4, watch);
  assert.equal(all.filter((e) => e.type === 'rangedWarning' && e.unit === 'longbowman').length, 0);
});
test('archers: somebody right at the bows, or no bow left, and it is over', () => {
  for (const how of ['close', 'shot'] as const) {
    const { g } = field(at);
    run(g, 30, watch, () => band(g)?.phase === 'rush');
    if (how === 'shot') for (const i of has(g, 'longbowman')) wound(g, i, 999, [0, 0, -1], 'bullet');
    else {
      const m = middle(g)!;
      g.s.players[0].position = [m.x + 5, 0, m.z + 2];
    }
    assert.equal(phases(run(g, 2, watch), `band/${ID}/broken`).length, 1, how);
  }
});
test('archers: on a roof they stay on it and shoot from there', () => {
  const { g } = field({
    ...at, walls: [wall([0, 1.5, -34], [6, 1.5, 4])],
    mission: { setup: [
      ...['longbowman', 'longbowman', 'longbowman'].map((unit, i) => ({ spawn: { unit: unit as 'longbowman', at: [i * 1.3 - 1.3, 3, -31.5] as [number, number, number], yaw: Math.PI, fixed: true, group: 'group' } })),
      ...['levy', 'levy', 'manAtArms'].map((unit, i) => ({ spawn: { unit: unit as 'levy', at: [i * 1.3 - 1.3, 0, -26] as [number, number, number], yaw: Math.PI, fixed: true, group: 'group' } })),
      { band: 'group', plan: ID, goal: 'hold' }, { alert: true }] },
  });
  const all = run(g, 25, watch), v = g.s.army.view;
  assert.ok(all.some((e) => e.type === 'rangedWarning' && e.unit === 'longbowman'));
  for (const i of has(g, 'longbowman')) assert.ok(v.y[i] > 2.8, `${v.y[i].toFixed(1)} m up`);
});
