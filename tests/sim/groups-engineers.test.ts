import { gait } from './clock.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { PLAIN, alive, field, band, go, gunner, has, look, middle, phases, run, wound, type Game } from './groups-field.ts';
import { shoot } from '../../src/sim/combat.ts';
import '../../src/sim/groups/index.ts';

const ID = 'engineers';
const watch = (_t: number, g: Game, k: number) => {
  const m = middle(g);
  g.s.players[k].health = 100;
  if (m) look(g, k, m.x, m.z);
};
const walls = (g: Game) => [...Array(g.s.army.view.count).keys()].filter((i) => g.s.army.view.engine[i] && g.s.army.hp[i] > 0);

test('engineers: hammering is heard for seconds before anything stands, and nothing flies before two do', () => {
  for (const level of ['easy', 'regular', 'hard'] as const) {
    const { g } = field({ kind: ID, level });
    let bolt = -1;
    const all = run(g, 32, (t, g, k) => {
        watch(t, g, k);
        if (bolt < 0 && g.s.missiles.some((m) => m.enemy)) bolt = t;
      }),
      knock = phases(all, 'garage/picks/group').map((e) => e.t),
      built = phases(all, `band/${ID}/built`).map((e) => e.t);
    assert.ok(built.length >= 2 && built[0] - knock[0] > 100, `${level}: ${built[0] - knock[0]} ticks of hammering`);
    assert.ok(bolt > built[1] + 40, `${level}: a bolt at ${bolt}, the second wall at ${built[1]}`);
  }
});
test('engineers: a wall grows under the hammers, stops nothing where it has no boards yet, and falls apart if they are driven off', () => {
  const { g } = field({ kind: ID }), a = g.s.army, v = a.view, seen: number[] = [], through: number[] = [];
  const stops = (i: number, side: number) => {
    const s = Math.sin(v.yaw[i]), c = Math.cos(v.yaw[i]), at = [v.x[i] + c * side, v.y[i] + 1.3, v.z[i] - s * side];
    const n = g.events.length;
    shoot(g, 'pistol', [at[0] - s * 0.6, at[1], at[2] - c * 0.6], [s, 0, c]);
    return g.events.slice(n).some((e) => e.type === 'soldierHit' && e.soldier === v.id[i]);
  };
  run(g, 25, (t, g, k) => {
    watch(t, g, k);
    const i = walls(g)[0];
    if (i === undefined || seen.at(-1) === 1) return;
    seen.push(v.phase[i]);
    if (v.phase[i] > 0.6 && v.phase[i] < 0.9 && !through.length) through.push(+stops(i, -0.5), +stops(i, 0.5));
  }, () => band(g)?.phase === 'build' && seen.at(-1)! > 0.99 && walls(g).length > 1);
  assert.ok(seen[0] < 0.1, `it begins at ${seen[0]}`);
  assert.ok(seen.length > 100, `${seen.length} ticks from the first beam to the last board`);
  assert.ok(seen.every((p, k) => !k || Math.abs(p - seen[k - 1]) < 0.06), 'it is there from one step to the next');
  assert.deepEqual(through, [1, 0], 'the half with boards stops a bullet, the other does not');
  // The second one is half done.
  const half = walls(g)[1];
  assert.ok(v.phase[half] < 1);
  for (const i of has(g, 'engineer')) wound(g, i, 999, [0, 0, 0], 'bullet');
  run(g, 1, watch);
  assert.equal(band(g), undefined);
  assert.ok(!(a.hp[half] > 0), 'half a wall stands with nobody at it');
});
test('engineers: what they build stands where they built it, and they stop at four', () => {
  const { g } = field({ kind: ID });
  run(g, 20, watch, (e) => e.some((x) => x.type === 'mission' && x.phase === `band/${ID}/built`));
  const [i] = walls(g), v = g.s.army.view, x = v.x[i], z = v.z[i];
  run(g, 50, watch);
  assert.ok(Math.hypot(v.x[i] - x, v.z[i] - z) < 0.1);
  assert.ok(walls(g).length <= 4 && walls(g).length >= 3, `${walls(g).length}`);
});
test('engineers: with big shields before them it is over far sooner from the side than from the front', () => {
  const mean = (round: boolean) => {
    let sum = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const { g } = field({ kind: ID, seed, weapons: ['carbine', 'pistol'], units: ['engineer', 'engineer', 'pavise', 'pavise', 'crossbowman'] }),
        hands = gunner(seed, undefined, undefined, round, PLAIN);
      run(g, 60, (t, g, k) => {
        g.s.players[k].health = 100;
        hands(t, g, k);
      }, () => g.s.time > 90 && !band(g));
      sum += g.s.time / 360;
    }
    return sum;
  };
  const front = mean(false), side = mean(true);
  // Running round them takes him longer now.
  assert.ok(side < front / (gait.on ? 1.6 : 2), `${side.toFixed(1)} s from the side, ${front.toFixed(1)} s from the front`);
});
test('engineers: behind their wall for a second and a half, a wall burnt down, or both hammers silent, and it is over', () => {
  for (const how of ['behind', 'wall', 'hammers'] as const) {
    const { g } = field({ kind: ID });
    run(g, 25, watch, () => band(g)?.phase === 'wait');
    if (how === 'wall') wound(g, walls(g)[0], 9999, [0, 0, 0], 'fire');
    if (how === 'hammers') for (const i of has(g, 'engineer')) wound(g, i, 999, [0, 0, 0], 'bullet');
    const all = run(g, how === 'behind' ? 9 : 1, (t, g, k) => {
      watch(t, g, k);
      const m = middle(g);
      if (how === 'behind' && m) go(g, k, m.x + 5, m.z + (g.s.players[k].position[0] < m.x + 4 ? 4 : -3));
    });
    assert.equal(phases(all, `band/${ID}/broken`).length, 1, how);
  }
});
test('engineers: sent to burn a car, they go to it, not to the player, and seconds of hammering later it burns', () => {
  const { g } = field({
    kind: ID, far: 26,
    mission: { setup: [{ vehicle: 'pickup', at: [16, 0, -20], tag: 'truck' }, ...['engineer', 'engineer', 'pavise', 'crossbowman'].map((unit, i) => ({ spawn: { unit: unit as 'engineer', at: [i * 1.3, 0, -26] as [number, number, number], yaw: Math.PI, fixed: true, group: 'group' } })), { band: 'group', plan: ID, goal: 'burn', about: { car: 'truck' } }, { alert: true }] },
  });
  const all = run(g, 25, watch, () => g.s.fires.length > 0);
  assert.ok(g.s.fires.length > 0, 'it burns');
  const f = g.s.fires[0].position;
  assert.ok(Math.hypot(f[0] - 16, f[2] + 20) < 2);
  assert.equal(phases(all, `band/${ID}/there`).length, 1);
  assert.ok(phases(all, 'garage/picks/group').length > 5);
  run(g, 1, watch);
  assert.ok(band(g) && !g.s.army.burn.some((n) => n > 0), 'and none of them stands in it');
  const car = g.s.vehicles[0], life = car.health;
  run(g, 2, watch);
  assert.ok(car.health < life && car.health > 0, 'and it harms the car, slowly');
  // Somebody drives it out of the fire.
  car.position[0] += 9;
  const saved = car.health;
  run(g, 5, watch);
  assert.ok(g.s.vehicles[0].health >= saved - 1, `${g.s.vehicles[0].health} of ${saved}`);
});
test('engineers: what they built stays standing when they are gone, and nobody has to shoot it for the group to count as beaten', () => {
  const { g } = field({ kind: ID });
  run(g, 40, watch, () => walls(g).length >= 2 && band(g)?.phase === 'wait');
  const v = g.s.army.view, was = walls(g).map((i) => [v.x[i], v.z[i]]);
  for (const i of alive(g)) wound(g, i, 999, [0, 0, 0], 'bullet');
  run(g, 15, watch);
  assert.equal(was.length, 2);
  walls(g).forEach((i, n) => assert.ok(Math.hypot(v.x[i] - was[n][0], v.z[i] - was[n][1]) < 0.1));
  assert.equal(g.runtime.alive(), 0);
});
