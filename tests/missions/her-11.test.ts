import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { addVehicle, enter } from '../../src/sim/vehicles.ts';
import type { SimEvent, Vec3 } from '../../src/shared/types.ts';
import mile from '../../content/missions/11-last-mile/index.ts';
import { roads } from '../../content/missions/11-last-mile/places.ts';
import { HER } from '../../content/missions/11-last-mile/guest.ts';
import { track } from '../../content/missions/11-last-mile/wheel.ts';

// Wherever the one who has Mrs. Ybarra comes to grief, she is there, and not nine hundred metres back beside the first truck.
const add = (g: Game, at: Vec3, yaw: number) => { addVehicle(g, 'sedan', at, yaw); return g.s.vehicles.at(-1)!; };
/** On the way home in another car. The truck they began with stands at the other end of the street, and a rider has her. */
function taken(at = 200) {
  const mission = { ...mile, structures: [], acts: mile.acts!.map((a) => ({ ...a, pressure: undefined })) };
  const g = new Game({ seed: 5, mission: mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission, capacity: 600 }), { counters: k } = g.s, t = track(roads.out);
  for (const v of g.s.vehicles) v.position[1] = 0;
  g.s.next = 'gold';
  Object.assign(k, { 'pack/next': 1e9, rival: 0 });
  const spot = (n: number, side = 0): Vec3 => { const dx = t.x[n + 1] - t.x[n], dz = t.z[n + 1] - t.z[n], d = Math.hypot(dx, dz); return [t.x[n] - (dz / d) * side, 0, t.z[n] + (dx / d) * side]; };
  run(g, 0.2);
  const p = g.s.players[0], truck = g.s.vehicles[0], yaw = Math.atan2(t.x[at] - t.x[at + 1], t.z[at] - t.z[at + 1]);
  truck.occupants.length = 0;
  p.vehicle = null;
  truck.position = spot(4);
  const car = add(g, spot(at - 12), yaw);
  p.position = [...car.position];
  assert.ok(enter(g, p));
  assert.equal(p.vehicle, car.id);
  g.runtime.act({ spawn: { unit: 'cavalry', at: spot(at), yaw, pose: 'guard', fixed: true, group: 'test' } });
  const v = g.s.army.view, i = v.count - 1;
  Object.assign(k, { lid: 1, knock: 1, her: HER.taken, 'her/car': car.id, 'her/by': v.id[i], 'her/since': g.s.time - 100, 'her/pace': 12, 'her/took': 2 });
  g.s.people = g.s.people.filter((o) => o.id !== 'ybarra');
  return { g, i, k, car, truck, spot, yaw, horse: spot(at) };
}
function run(g: Game, seconds: number) {
  const events: SimEvent[] = [];
  for (let n = 0; n < Math.round(seconds * 30); n++) { g.s.players[0].health = 100; events.push(...g.tick().events); }
  return events;
}
const far = (g: Game, from: Vec3) => { const o = g.s.people.find((q) => q.id === 'ybarra'); assert.ok(o, 'she is on the street'); return Math.hypot(o.position[0] - from[0], o.position[2] - from[2]); };

test('he falls in the open: she stands beside his horse', () => {
  const { g, i, k, horse } = taken();
  g.s.army.hp[i] = 0;
  run(g, 0.1);
  assert.equal(k.her, HER.road);
  assert.ok(far(g, horse) < 4, `${far(g, horse).toFixed(0)} m`);
});
test('he falls between wrecks, where there is no room for her feet: she stands a step farther on, and not beside the first truck', () => {
  const { g, i, k, spot, yaw, horse } = taken();
  for (const side of [-1.3, 1.3]) { const w = add(g, spot(200, side), yaw); w.health = 0; }
  g.s.army.hp[i] = 0;
  run(g, 0.1);
  assert.equal(k.her, HER.road);
  assert.ok(far(g, horse) < 25, `${far(g, horse).toFixed(0)} m from where he fell`);
});
test('he is not there any more from one tick to the next: she stands where he was last', () => {
  const { g, i, k, horse } = taken();
  run(g, 0.2);
  assert.equal(k.her, HER.taken);
  g.s.army.view.id[i] = 9999;
  run(g, 0.1);
  assert.equal(k.her, HER.road);
  assert.ok(far(g, horse) < 25, `${far(g, horse).toFixed(0)} m from where he was`);
});

test('a wreck off the road with both doors blocked lets her out locally before she heads to the kerb', () => {
  const { g, k, spot, yaw } = taken();
  const wreck = add(g, spot(200, 14), yaw);
  wreck.health = 0;
  for (const side of [11.6, 16.4]) add(g, spot(200, side), yaw).health = 0;
  k.her = HER.car;
  k['her/car'] = wreck.id;
  run(g, 1 / 30);
  assert.equal(k.her, HER.road);
  assert.ok(far(g, wreck.position) < 3.9, 'appeared ' + far(g, wreck.position) + ' m from the wreck');
  const [x, y, z] = g.s.people.find(p => p.id === 'ybarra')!.position;
  assert.ok(!g.world.blocked(x, y + 0.15, z, 0.3, 1.6));
});
