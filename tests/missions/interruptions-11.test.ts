import assert from 'node:assert/strict';
import test from 'node:test';
import mile from '../../content/missions/11-last-mile/index.ts';
import { aboard } from '../../content/missions/11-last-mile/bed.ts';
import { guest, HER } from '../../content/missions/11-last-mile/guest.ts';
import { areas } from '../../content/missions/11-last-mile/places.ts';
import { COVER, PIN, WHEEL } from '../../content/missions/11-last-mile/wagons.ts';
import { lines } from '../../content/missions/11-last-mile/lines.ts';
import { key } from '../../src/client/stage/film/scenes/last-mile.ts';
import { SPECS } from '../../src/client/vehicles/specs.ts';
import { handling } from '../../src/shared/vehicle.ts';
import { riders } from '../../src/sim/bed.ts';
import { enter } from '../../src/sim/vehicles.ts';
import { hurt, wound } from '../../src/sim/combat.ts';
import { Game } from '../../src/sim/index.ts';
import { resumeWhole } from '../../src/sim/start-at.ts';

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

test('one friend at Academy cannot take Ybarra there from the Square', () => {
  const g = start('run'), truck = g.s.vehicles[0];
  Object.assign(g.s.counters, { stolen: 0, lid: 1, her: HER.car, 'her/car': truck.id });
  const [x, , z] = areas.before.center;
  g.s.players[0].position = [x, 0, z];
  tick(g, 3);
  assert.equal(g.runtime.id, 'run');
  truck.position = [x + 4, 0, z];
  delete truck.chassis;
  tick(g, 3);
  assert.equal(g.runtime.id, 'wagons');
});

test('an open chain still waits for the guest, then she walks from a distant sedan', () => {
  const g = start('run', 2), sedan = g.s.vehicles[1];
  Object.assign(g.s.counters, { stolen: 0, lid: 1, her: HER.car, 'her/car': sedan.id });
  const [x, , z] = COVER;
  sedan.position = [x, 0, z];
  g.s.players[0].position = [x + 5, 0, z];
  tick(g, 3);
  assert.equal(g.runtime.id, 'wagons');
  g.s.players[0].position = [PIN[0], 0, PIN[2]];
  sedan.position = [x + 180, 0, z];
  use(g, 'pin');
  tick(g, 16);
  assert.equal(g.runtime.id, 'wagons');
  sedan.position = [x + 42, 0, z];
  tick(g, 4);
  assert.equal(g.runtime.id, 'bed');
  assert.equal(g.s.counters.her, HER.road);
  assert.ok(g.runtime.person('ybarra')!.position[0] > x + 36);
  tick(g, 340);
  assert.ok(g.s.counters['hers/wheel'] !== undefined);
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

test('the four-second lift does not revive a downed passenger', () => {
  const g = start('ride'), p = g.s.players[3];
  hurt(g, p, 105, p.position, true);
  assert.equal(p.stance, 'downed');
  tick(g, 121);
  assert.equal(p.stance, 'downed');
  assert.equal(p.health, 0);
  assert.equal(p.vehicle, null);
  assert.ok(g.s.kit[3].bleed > 0);
});

test('the replacement pickup clears the wreck and takes the driver only once', () => {
  const g = start('ride'), wreck = g.s.vehicles[g.s.counters['hers/car']];
  wreck.health = 0;
  g.tick();
  const car = g.s.vehicles[g.s.counters['hers/car']];
  assert.notEqual(car.id, wreck.id);
  assert.ok(Math.hypot(car.position[0] - wreck.position[0], car.position[2] - wreck.position[2]) > 5.4);
  assert.equal(car.occupants[0], WHEEL);
  assert.ok(!wreck.occupants.includes(WHEEL));
  for (const p of g.s.players) assert.deepEqual(g.s.vehicles.filter(v => v.occupants.includes(p.id)).map(v => v.id), p.vehicle === null ? [] : [p.vehicle]);
});

test('a full Continue keeps foot travel and the passenger where they were', () => {
  const g = start('run'), truck = g.s.vehicles[0];
  Object.assign(g.s.counters, { stolen: 0, lid: 1, her: HER.car, 'her/car': truck.id });
  g.s.players[0].position = [-583, 0, 167];
  resumeWhole(g, g.save());
  g.tick();
  assert.ok(g.s.players.every(p => p.vehicle === null));
  assert.ok(Math.abs(g.s.players[0].position[0] + 583) < 1);
  assert.equal(g.s.counters['her/car'], truck.id);
});

test('no petting prompt or reunion for a dog killed on the Square', () => {
  const g = start();
  kill(g, 'life/dog');
  tick(g, 2);
  assert.equal(g.runtime.prop('life/dog')?.active, false);
  g.s.next = 'porch';
  g.s.players[0].position = [...areas.porch.center];
  tick(g, 3);
  assert.equal(g.runtime.alive('life/home'), 0);
});

function walking() {
  const g = start('run', 2);
  Object.assign(g.s.counters, { her: HER.road, lid: 1, 'her/down': g.s.time });
  g.runtime.act({ person: 'ybarra', kind: 'neighbour', at: [-171, 0, 693] });
  g.runtime.act({ person: 'ybarra', mode: 'follow', player: 0 });
  return g;
}
test('the guide who stays with her takes over from one who runs away', () => {
  const g = walking();
  g.s.players[0].position = [-270, 0, 693];
  g.s.players[1].position = [-170, 0, 693];
  guest(g.runtime);
  assert.equal(g.runtime.person('ybarra')?.player, 1);
});

test('a full bike has no place for her', () => {
  const g = walking(), bike = g.runtime.vehicle('bike')!;
  bike.position = [-169, 0, 693];
  for (const p of g.s.players) { p.vehicle = bike.id; bike.occupants.push(p.id); }
  guest(g.runtime);
  assert.equal(g.s.counters.her, HER.road);
  assert.ok(g.runtime.person('ybarra'));
});

test('a driver can take her on a bike, reserving its only passenger place', () => {
  const g = walking(), bike = g.runtime.vehicle('bike')!;
  bike.position = [-169, 0, 693];
  g.s.players[0].vehicle = bike.id;
  bike.occupants.push(0);
  guest(g.runtime);
  assert.equal(g.s.counters['her/car'], bike.id);
  g.s.players[1].position = [...bike.position];
  assert.equal(enter(g, g.s.players[1], false, bike), false);
});

test('the cooler reminder waits for the opening to return control and plays once', () => {
  const g = start('load', 1), at: number[] = [];
  while (g.s.time < 16 * 30) {
    for (const e of g.tick().events) if (e.type === 'line' && e.id === lines.cooler.line) at.push(g.s.time);
  }
  assert.equal(at.length, 1);
  assert.ok(at[0] > key.control * 30, 'reminder at tick ' + at[0]);
});
