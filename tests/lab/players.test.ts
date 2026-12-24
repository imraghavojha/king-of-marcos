import { test } from 'node:test';
import assert from 'node:assert/strict';
import { levelFor } from '../../tools/lab/level.ts';
import { person } from '../../tools/lab/person.ts';
import { Body } from '../../tools/lab/players.ts';
import { Session, type Recipe } from '../../src/lab/session.ts';
import { vehicleHeight } from '../../src/shared/vehicle.ts';
import type { Snapshot, Vec3 } from '../../src/shared/types.ts';

// The person of the lab and a car. In 01 "drive" and 02 "gate" the marker stands on the car he is meant to take.
const mission = '01-quiet-hours', level = await levelFor(mission);
function beside(put: (car: Vec3, yaw: number, top: number) => Vec3, seconds: number, goal: (car: Vec3) => Vec3 = (car) => car) {
  const session = new Session({ mission, seed: 1, players: [{ id: 0, character: 'dana', name: '' }] } as Recipe, level()), { game } = session, who = person(game, 1), me = game.s.players[0];
  const car = game.s.vehicles.find((v) => /sedan|suburban|pickup/.test(v.kind) && v.health > 0 && v.held === undefined && !v.occupants.length && Math.abs(v.rotation[0]) + Math.abs(v.rotation[2]) < 0.05)!;
  const yaw = Math.atan2(2 * (car.rotation[3] * car.rotation[1] + car.rotation[0] * car.rotation[2]), 1 - 2 * (car.rotation[1] ** 2 + car.rotation[0] ** 2)), top = car.position[1] + vehicleHeight[car.kind], at = [...car.position] as Vec3;
  me.position = put(at, yaw, top); me.velocity = [0, 0, 0];
  let s = { tick: 0, players: game.s.players, soldiers: game.s.army.view, vehicles: game.s.vehicles, objective: game.s.objective, props: game.s.props, people: game.s.people, pickups: [] } as unknown as Snapshot, highest = -Infinity, sat = false, hangs = 0, longest = 0, y = 0;
  for (let t = 0; t < seconds * 30 && !sat; t++) {
    me.health = 100;
    s = session.step([who.play({ ...s, pickups: [], objective: { ...s.objective!, target: goal(at) } } as Snapshot)], who.look).snapshot;
    sat = s.players[0].vehicle === car.id;
    const now = s.players[0];
    hangs = now.stance === 'air' && Math.abs(now.position[1] - y) < 0.03 ? hangs + 1 : 0;
    y = now.position[1];
    longest = Math.max(longest, hangs / 30);
    highest = Math.max(highest, s.players[0].position[1] - top);
  }
  return { sat, highest, longest, last: s.players[0].position[1] - top };
}

test('the marker stands on a car: he gets in and does not climb onto it', () => {
  const r = beside(([x, y, z], yaw) => [x - Math.cos(yaw) * 3, y, z + Math.sin(yaw) * 3], 20);
  assert.ok(r.sat, 'he sits in it');
  assert.ok(r.highest < -0.3, `he never stood on the roof (${r.highest.toFixed(2)} m)`);
});

test('on the roof with the goal down in the street: he does not hang at the edge', () => {
  // Without a jump freePosition puts him back onto the roof with every step, on the old walk as well.
  const r = beside(([x, , z], _, top) => [x, top, z], 12, (car) => [car[0] + 12, car[1], car[2] + 12]);
  assert.ok(r.last < -0.6, `he is down (${r.last.toFixed(2)} m)`);
  assert.ok(r.longest < 1.8, `he hung for ${r.longest.toFixed(1)} s`);
});

test('a restart puts the clock back: he does not go on with the detour of before', () => {
  const session = new Session({ mission, seed: 1, players: [{ id: 0, character: 'dana', name: '' }] } as Recipe, level()), { game } = session, body = new Body(game.world, 1), me = game.s.players[0];
  const walk = (tick: number) => { const s = { tick, players: [me] } as unknown as Snapshot, f = body.blank(s, 0); body.walk(f, s, 0, 0); return f.yaw; };
  let turned = false;
  for (let t = 5000; t < 5100; t++) turned ||= Math.abs(walk(t)) > 0.01;
  assert.ok(turned, 'stuck, he tries another way');
  assert.equal(walk(1000), 0, 'and after the restart he goes where he wants to go');
});
