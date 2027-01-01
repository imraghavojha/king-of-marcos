import assert from 'node:assert/strict';
import test from 'node:test';
import mile from '../../content/missions/11-last-mile/index.ts';
import { aboard } from '../../content/missions/11-last-mile/bed.ts';
import { areas } from '../../content/missions/11-last-mile/places.ts';
import { COVER, PIN, WHEEL } from '../../content/missions/11-last-mile/wagons.ts';
import { SPECS } from '../../src/client/vehicles/specs.ts';
import { handling } from '../../src/shared/vehicle.ts';
import { riders } from '../../src/sim/bed.ts';
import { hurt, wound } from '../../src/sim/combat.ts';
import { Game } from '../../src/sim/index.ts';

function start(act = 'load', count = 4) {
  const [x, , z] = areas.before.center;
  const mission = { ...mile, areas: { ...mile.areas, before: { ...areas.before, center: [x, 0, z] as [number, number, number] } }, structures: [], acts: mile.acts!.map(a => ({ ...a, pressure: undefined })) };
  const players = (['raghav', 'aadin', 'dhruv', 'mohit'] as const).slice(0, count).map((character, id) => ({ id, name: '', character }));
  const g = new Game({ seed: 1, mission: mile.id, players }, { mission, capacity: 600 });
  for (const v of g.s.vehicles) v.position[1] = 0;
  for (const p of g.s.players) p.position[1] = 0;
  g.s.counters['pack/next'] = 1e9;
  if (act !== 'load') g.s.next = act;
  tick(g, 3);
  return g;
}
function tick(g: Game, ticks: number) {
  for (let i = 0; i < ticks; i++) g.tick();
}
function kill(g: Game, group: string) {
  const a = g.s.army;
  assert.ok(g.runtime.alive(group) > 0);
  for (let i = 0; i < a.view.count; i++) if (a.groups[a.group[i]] === group && a.hp[i] > 0) wound(g, i, 100000, [0, 0, 0], 'vehicle');
  assert.equal(g.runtime.alive(group), 0);
}
function use(g: Game, prop: string) {
  assert.ok(g.runtime.activate(g.s.props.findIndex(p => p.id === prop)));
}

test('killing all three on the way to the cab delays theft until a living driver reaches it', () => {
  const g = start(), truck = g.s.vehicles[0];
  use(g, 'cooler'); use(g, 'bonnet');
  tick(g, 20);
  kill(g, 'crew');
  tick(g, 47);
  assert.equal(g.s.counters.stolen, undefined);
  tick(g, 60);
  assert.equal(g.runtime.id, 'chase');
  assert.notEqual(aboard(g.runtime, truck)[0], undefined);
  assert.ok(truck.route?.length);
});

test('a wreck needs the bonnet seen to again before thieves can drive it', () => {
  const g = start(), truck = g.s.vehicles[0];
  truck.health = 0;
  use(g, 'cooler'); use(g, 'bonnet');
  tick(g, 20);
  assert.ok(truck.health > 0);
  truck.health = 0;
  tick(g, 60);
  assert.equal(g.s.counters.stolen, undefined);
  assert.equal(truck.held, undefined);
  use(g, 'bonnet');
  tick(g, 110);
  assert.equal(g.runtime.id, 'chase');
  assert.ok(truck.health > 0 && truck.route?.length);
});

test('four players and Ybarra have separate seats and the last rider can fall', () => {
  const g = start('ride'), car = g.s.vehicles[g.s.counters['hers/car']];
  assert.deepEqual(car.occupants, [WHEEL, 0, 1, 2, 3]);
  assert.ok(car.occupants.length <= handling.pickup.seats);
  const seats = SPECS.pickup.seats;
  assert.ok(seats.length >= car.occupants.length);
  for (let i = 2; i < 5; i++) for (let j = 2; j < i; j++)
    assert.ok(Math.hypot(seats[i].hip[0] - seats[j].hip[0], seats[i].hip[2] - seats[j].hip[2]) > 0.7);
  g.s.players[3].aiming = true;
  // 0.9 g is safe holding on, but not with a gun in both hands.
  car.velocity = [0, 0, 0];
  for (let i = 0; i < 65 && g.s.players[3].vehicle !== null; i++) riders(g, car, [0.29, 0, 0], 1);
  assert.equal(g.s.players[3].vehicle, null);
  assert.deepEqual(car.occupants, [WHEEL, 0, 1, 2]);
});
