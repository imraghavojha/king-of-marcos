import { test } from 'node:test';
import assert from 'node:assert/strict';
import { levelFor } from '../../tools/lab/level.ts';
import { person } from '../../tools/lab/person.ts';
import { Session, type Recipe } from '../../src/lab/session.ts';
import type { Snapshot, Vec3 } from '../../src/shared/types.ts';

// The person of the lab and a car that is the goal itself, as in 11 "run", where Mrs. Ybarra sits in it, and then somebody carries her off.
// In mission 1 the only car is locked until it runs, in 11 all are until the chase.
const mission = '02-toll-road', level = await levelFor(mission);
/** He starts beside a car with the marker on it. Once he sits in it `then` says where the goal is. Seconds until he sat, and for how long he stayed after that. */
function ride(seconds: number, then: (car: Vec3, since: number) => Vec3) {
  const session = new Session({ mission, seed: 1, players: [{ id: 0, character: 'aadin', name: '' }] } as Recipe, level()), { game } = session, who = person(game, 1), me = game.s.players[0];
  const car = game.s.vehicles.find((v) => /sedan|suburban|pickup/.test(v.kind) && v.health > 0 && v.held === undefined && !v.occupants.length && Math.abs(v.rotation[0]) + Math.abs(v.rotation[2]) < 0.05)!;
  const yaw = Math.atan2(2 * (car.rotation[3] * car.rotation[1] + car.rotation[0] * car.rotation[2]), 1 - 2 * (car.rotation[1] ** 2 + car.rotation[0] ** 2)), at = [...car.position] as Vec3;
  // With its first step the mission puts whoever stands at the truck into it. That would be no getting in of his own.
  session.step([]);
  if (me.vehicle !== null) { game.s.vehicles[me.vehicle].occupants = []; me.vehicle = null; me.stance = 'stand'; }
  me.position = [at[0] - Math.cos(yaw) * 2.2, at[1], at[2] + Math.sin(yaw) * 2.2]; me.velocity = [0, 0, 0];
  let s = { tick: 0, players: game.s.players, soldiers: game.s.army.view, vehicles: game.s.vehicles, objective: game.s.objective, props: game.s.props, people: game.s.people, pickups: [] } as unknown as Snapshot, sat = -1, out = -1;
  for (let t = 0; t < seconds * 30 && out < 0; t++) {
    me.health = 100; game.s.army.hp.fill(0);
    const target = sat < 0 ? at : then([...car.position] as Vec3, t - sat);
    s = session.step([who.play({ ...s, pickups: [], objective: { ...s.objective!, target } } as Snapshot)], who.look).snapshot;
    const inside = s.players[0].vehicle === car.id;
    if (inside && sat < 0) sat = t; else if (!inside && sat >= 0) out = t;
  }
  return { sat: sat < 0 ? Infinity : sat / 30, stayed: sat < 0 ? 0 : ((out < 0 ? seconds * 30 : out) - sat) / 30 };
}

test('the marker stands on a car: he gets in at once instead of standing beside it', () => { const { sat } = ride(20, (car) => car); assert.ok(sat < 6, `after ${sat} s`); });
test('the goal lies still beside him: he gets out', () => { let at: Vec3 | null = null; const { stayed } = ride(24, (car) => (at ??= [car[0] + 3.5, car[1], car[2]])); assert.ok(stayed < 6, `after ${stayed} s`); });
test('the goal rides off beside him: he stays at the wheel', () => {
  // Always four metres from the car and on the move, as a rider is who cannot shake him off. Not longer: after 17 s on one spot he gives up any car.
  const { sat, stayed } = ride(15, (car, t) => [car[0] + Math.cos(t / 45) * 4, car[1], car[2] + Math.sin(t / 45) * 4]);
  assert.ok(sat < 6); assert.ok(stayed > 15 - sat - 0.5, `only ${stayed.toFixed(1)} s`);
});
