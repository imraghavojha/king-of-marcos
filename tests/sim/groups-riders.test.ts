import test from 'node:test';
import assert from 'node:assert/strict';
import { field, band, go, has, look, middle, pain, phases, run, wall, wound, type Game } from './groups-field.ts';
import '../../src/sim/groups/index.ts';

const ID = 'ridersFoot';
interface Riders { px: number; pz: number; dx: number; dz: number }
const state = (g: Game) => band(g)?.state as Riders | undefined;
const watch = (_t: number, g: Game, k: number) => {
  const m = middle(g);
  g.s.players[k].health = 100;
  if (m) look(g, k, m.x, m.z);
};
/** Until the first ride is over. `ride` is what he does once they go. */
function charge(seed: number, ride: (g: Game, k: number, since: number, s: Riders) => void) {
  const { g } = field({ kind: ID, seed, far: 26 }),
    at = { line: -1, go: -1 };
  // Only the riders count here.
  for (const i of has(g, 'spearman')) g.s.army.delay[i] = 9999;
  const all = run(g, 25, (t, g, k) => {
    watch(t, g, k);
    const b = band(g);
    if (b?.phase === 'line' && at.line < 0) at.line = t;
    if (b?.phase === 'charge' && at.go < 0) at.go = t;
    if (at.go >= 0 && state(g)) ride(g, k, t - at.go, state(g)!);
  }, () => at.go >= 0 && band(g)?.phase === 'turn');
  return { all, at, g };
}
test('riders: over a second between lowering the lances and riding off, and two more until they are there', () => {
  for (const seed of [1, 2, 3]) {
    const { all, at } = charge(seed, () => {});
    assert.ok(at.line > 0 && at.go - at.line >= 33, `${at.go - at.line} ticks`);
    const hit = all.find((e) => e.type === 'playerHurt');
    assert.ok(hit && hit.t - at.go > 30, `hit ${hit && hit.t - at.go} ticks after they rode off`);
  }
});
test('riders: they come from the side, not from behind the spears', () => {
  const { g } = field({ kind: ID, far: 26 });
  run(g, 25, watch, () => band(g)?.phase === 'charge');
  const s = state(g)!, m = middle(g)!, p = g.s.players[0].position,
    a = Math.atan2(s.px - p[0], s.pz - p[2]), b = Math.atan2(m.x - p[0], m.z - p[2]),
    apart = Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  assert.ok(apart > 0.9 && apart < 2.1, `${apart.toFixed(2)} rad between spears and riders`);
});
test('riders: four steps out of the line, once they ride, and they miss him', () => {
  let stood = 0, stepped = 0;
  for (let seed = 1; seed <= 6; seed++) {
    stood += pain(charge(seed, () => {}).all);
    stepped += pain(charge(seed, (g, k, since, s) => {
      const p = g.s.players[k].position,
        side = (p[0] - s.px) * -s.dz + (p[2] - s.pz) * s.dx >= 0 ? 1 : -1;
      if (since < 60) go(g, k, p[0] - s.dz * side * 4, p[2] + s.dx * side * 4);
    }).all);
  }
  assert.ok(stood > 100, `${stood} standing still`);
  assert.ok(stepped < stood * 0.2, `${stepped} stepping aside, ${stood} standing still`);
});
test('riders: behind a fence nobody rides at him, and after a while they give it up', () => {
  const g = field({
    kind: ID, far: 26,
    walls: [wall([0, 0.5, -5], [6, 0.5, 0.06]), wall([0, 0.5, 5], [6, 0.5, 0.06]), wall([-6, 0.5, 0], [0.06, 0.5, 5]), wall([6, 0.5, 0], [0.06, 0.5, 5])],
  }).g;
  const all = run(g, 30, watch);
  assert.equal(phases(all, `band/${ID}/charge`).length, 0);
  assert.equal(phases(all, `band/${ID}/loose`).length, 1);
});
test('riders: both horses shot, or one on fire, and it is over', () => {
  for (const how of ['shot', 'fire'] as const) {
    const { g } = field({ kind: ID, far: 26 });
    run(g, 6, watch);
    if (how === 'shot') for (const i of has(g, 'cavalry')) wound(g, i, 999, [0, 0, -1], 'bullet');
    else g.s.army.burn[has(g, 'cavalry')[0]] = 60;
    assert.equal(phases(run(g, 1, watch), `band/${ID}/broken`).length, 1, how);
  }
});
