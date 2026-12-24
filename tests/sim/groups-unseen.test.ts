import { later } from './clock.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { field, alive, band, phases, run, wall, type Game } from './groups-field.ts';
import '../../src/sim/groups/index.ts';

const watch = (_t: number, g: Game, k: number) => (g.s.players[k].health = 100);
/** A wall between them and him, six metres high and forty wide. */
const between = [wall([0, 3, -12], [20, 3, 0.2])];

test('out of his sight engineers go to the car they were sent to, and burn it', () => {
  const { g } = field({
    kind: 'engineers', walls: between,
    mission: { setup: [{ vehicle: 'pickup', at: [12, 0, -22], tag: 'truck' }, ...['engineer', 'engineer', 'pavise', 'crossbowman'].map((unit, i) => ({ spawn: { unit: unit as 'engineer', at: [i * 1.3, 0, -26] as [number, number, number], yaw: Math.PI, fixed: true, group: 'group' } })), { band: 'group', plan: 'engineers', goal: 'burn', about: { car: 'truck' } }, { alert: true }] },
  });
  const life = g.s.vehicles[0].health,
    all = run(g, 40, watch);
  assert.ok(phases(all, 'garage/picks/group').length > 5, 'he hears them');
  assert.ok(g.s.vehicles[0].health < life * 0.2, `${g.s.vehicles[0].health} of ${life}`);
});
test('out of his sight a shield wall that is to hold a place stands there, and does not come for him one by one', () => {
  const { g } = field({ kind: 'shields', walls: between, band: { goal: 'hold', about: { at: [4, 0, -24] } } });
  run(g, 25, watch);
  assert.ok(band(g));
  const v = g.s.army.view;
  for (const i of alive(g)) assert.ok(Math.hypot(v.x[i] - 4, v.z[i] + 24) < 5, `${v.x[i].toFixed(1)}, ${v.z[i].toFixed(1)}`);
});
/** He is inside, and the door is on the far side. */
const house = [wall([0, 2, -5], [5, 2, 0.1]), wall([-5, 2, 0], [0.1, 2, 5]), wall([5, 2, 0], [0.1, 2, 5]), wall([0, 2, 5], [5, 2, 0.1], { opening: [-1, -2, 1, 0.2] })];
test('out of his sight engineers sent to shut him in build their wall, and do not stand about waiting for him', () => {
  for (const seed of [1, 2, 3]) {
    const { g } = field({ kind: 'engineers', seed, walls: house, band: { goal: 'door', about: { player: 0 } } }),
      all = run(g, later(40), watch);
    assert.ok(phases(all, 'band/engineers/built').length, `seed ${seed}: ${band(g)?.phase}`);
  }
});
