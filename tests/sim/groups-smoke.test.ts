import test from 'node:test';
import assert from 'node:assert/strict';
import { field, band, explode, go, has, look, middle, pain, phases, run, wound, type Game } from './groups-field.ts';
import { ignite } from '../../src/sim/combat.ts';
import '../../src/sim/groups/index.ts';

const ID = 'smokeRush';
const watch = (_t: number, g: Game, k: number) => {
  const m = middle(g);
  g.s.players[k].health = 100;
  if (m) look(g, k, m.x, m.z);
};
const at = { kind: ID, far: 18 } as const;
const foot = (g: Game) => [...has(g, 'levy'), ...has(g, 'penitent')];
/** Until the first rush is over. `then` is what he does from the cry on. */
function rush(seed: number, then: (g: Game, k: number, since: number) => void) {
  const { g } = field({ ...at, seed });
  let cry = -1;
  const all = run(g, 40, (t, g, k) => {
    watch(t, g, k);
    if (cry < 0 && band(g)?.phase === 'cry') cry = t;
    if (cry >= 0) then(g, k, t - cry);
  }, () => band(g)?.phase === 'open');
  return { g, all, cry };
}

test('smoke: clouds for seconds, then a second of quiet, then a cry, and only then they come', () => {
  for (const level of ['easy', 'regular', 'hard'] as const) {
    const { g } = field({ ...at, level });
    const all = run(g, 30, watch, () => band(g)?.phase === 'open'),
      when = (p: string) => phases(all, `band/${ID}/${p}`)[0].t,
      hurt = all.find((e) => e.type === 'playerHurt')!.t;
    assert.ok(when('quiet') - when('gather') > 150, level);
    assert.ok(when('cry') - when('quiet') >= 30 && when('rush') - when('cry') >= 20, level);
    assert.ok(hurt - when('cry') > 45, `${level}: hurt ${hurt - when('cry')} ticks after the cry`);
  }
});
test('smoke: while they gather nobody can see them through it', () => {
  const { g } = field(at);
  run(g, 30, watch, () => band(g)?.phase === 'quiet');
  const v = g.s.army.view, p = g.s.players[0].position;
  const hidden = foot(g).filter((i) => g.s.smoke.some((c) => {
    const dx = v.x[i] - p[0], dz = v.z[i] - p[2], d = Math.hypot(dx, dz);
    return Math.abs((c.position[0] - p[0]) * dz - (c.position[2] - p[2]) * dx) / d < c.radius * 0.8;
  }));
  assert.equal(hidden.length, foot(g).length);
});
test('smoke: whoever is somewhere else after the cry is hardly touched, and then they stand there without breath', () => {
  let stood = 0, left = 0;
  for (let seed = 1; seed <= 5; seed++) {
    stood += pain(rush(seed, () => {}).all);
    const r = rush(seed, (g, k, since) => {
      const p = g.s.players[k];
      g.s.kit[k].frame.buttons = since < 90 ? 8 : 0;
      go(g, k, p.position[0] + 5, 6);
    });
    left += pain(r.all);
    const all = run(r.g, 2.5, watch);
    assert.equal(all.filter((e) => e.type === 'playerHurt').length, 0, 'nobody strikes while he gets his breath back');
  }
  assert.ok(stood > 150, `${stood} standing still`);
  assert.ok(left < stood * 0.35, `${left} gone, ${stood} standing still`);
});
test('smoke: fire at the edge, a blast into it, a storm, or no censer, and it is over before they come', () => {
  for (const how of ['fire', 'blast', 'storm', 'censer'] as const) {
    const { g } = field(at);
    if (how === 'storm') g.s.weather = 'storm';
    run(g, 30, watch, () => band(g)?.phase === 'gather' && g.s.time - band(g)!.since > 100);
    const m = middle(g)!;
    if (how === 'fire') ignite(g, [m.x, 0, m.z + 2], 2);
    if (how === 'blast') explode(g, [m.x, 0.5, m.z + 1.5], 7, 'dynamite', 1);
    if (how === 'censer') for (const i of has(g, 'censer')) wound(g, i, 999, [0, 0, -1], 'bullet');
    const all = run(g, 8, watch);
    assert.equal(phases(all, `band/${ID}/broken`).length, 1, how);
    assert.equal(phases(all, `band/${ID}/rush`).length, 0, how);
  }
});
test('smoke: sent to a door, they run to the door and not to him', () => {
  const { g } = field({ ...at, band: { goal: 'door', about: { at: [14, 0, -12] } } });
  const all = run(g, 40, watch, () => band(g)?.phase === 'open'),
    m = middle(g)!;
  assert.equal(phases(all, `band/${ID}/rush`).length, 1);
  assert.ok(Math.hypot(m.x - 14, m.z + 12) < 2, `${m.x.toFixed(1)}, ${m.z.toFixed(1)}`);
});
