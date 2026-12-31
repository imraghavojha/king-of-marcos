import { test } from 'node:test';
import assert from 'node:assert/strict';
import { levelFor } from '../../tools/lab/level.ts';
import { person } from '../../tools/lab/person.ts';
import { Session, type Recipe } from '../../src/lab/session.ts';
import { vehicleHeight } from '../../src/shared/vehicle.ts';
import type { Snapshot, Vec3 } from '../../src/shared/types.ts';

// The person of the lab and a car. In 01 "drive" and 02 "gate" the marker stands on the car he is meant to take. In 01 it is locked until it runs.
const mission = '02-toll-road', level = await levelFor(mission);
function beside(put: (car: Vec3, yaw: number, top: number) => Vec3, seconds: number, goal: (car: Vec3) => Vec3 = (car) => car) {
  const session = new Session({ mission, seed: 1, players: [{ id: 0, character: 'aadin', name: '' }] } as Recipe, level()), { game } = session, who = person(game, 1), me = game.s.players[0];
  const car = game.s.vehicles.find((v) => /sedan|suburban|pickup/.test(v.kind) && v.health > 0 && v.held === undefined && !v.occupants.length && Math.abs(v.rotation[0]) + Math.abs(v.rotation[2]) < 0.05)!;
  const yaw = Math.atan2(2 * (car.rotation[3] * car.rotation[1] + car.rotation[0] * car.rotation[2]), 1 - 2 * (car.rotation[1] ** 2 + car.rotation[0] ** 2)), top = car.position[1] + vehicleHeight[car.kind], at = [...car.position] as Vec3;
  // With its first step the mission puts whoever stands at the truck into it. That would be no getting in of his own.
  session.step([]);
  if (me.vehicle !== null) { game.s.vehicles[me.vehicle].occupants = []; me.vehicle = null; me.stance = 'stand'; }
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

// 14 "site": seven bullets in one column, and the main stair of Sima Hall is gone from the third floor up, with the floor under the marker.
// The other two stairs still stand. They have no railing, and the way to them leads away from the marker first.
// One game is chance, so it is a share of sixteen. Of 224 games on the sound code he missed the goal in 15 (6.7 %) and fell in 143 (64 %): 5 or more misses in 16 come by chance in 0.31 % of the runs, a fall in all 16 in 0.08 %, together 1 in 250. If he really arrived in 75, 60 or 50 % only, this would be red in 37, 83 or 96 % of the runs.
test('the stair breaks above him: he takes the other one, and gets there in three of four games', async () => {
  const id = '14-office-hours', other = await levelFor(id), GAMES = 16, missed: string[] = [];
  let fell = 0;
  for (let seed = 1; seed <= GAMES; seed++) {
    const session = new Session({ mission: id, seed, act: 'site', players: [{ id: 0, character: 'raghav', name: '' }] } as Recipe, other()), { game } = session, w = game.world, who = person(game, seed), me = game.s.players[0];
    me.position = [-793.6, 7, 267.3]; me.velocity = [0, 0, 0];
    let s = session.step([], who.look).snapshot, lost = 0, y = me.position[1], top = 0;
    const at = [...s.objective!.target!] as Vec3;
    for (let t = 0; t < 150 * 30 && !top; t++) {
      // This is about the stairs. Nobody shoots at him, and he sees nobody: men without health who still stand held him in a fight for most of the time.
      game.s.army.hp.fill(0);
      if (t === 90) for (const j of w.around(-795.2, 264.5, 1)) { const { panel } = w.boxes[j]; if (panel.kind === 'column' && Math.abs(panel.center[1] - 9.5) < 1) w.damage(game, j, 1e5, [0, 0, -1], panel.center); }
      s = session.step([who.play({ ...s, soldiers: { ...s.soldiers, count: 0 }, objective: { ...s.objective!, target: at } } as Snapshot)], who.look).snapshot;
      const p = s.players[0].position;
      // Since mission 14 has its new stair he steps down 1.3 m from the broken flight before he turns round. That is no fall.
      if (y - p[1] > 2) lost++;
      if (t % 15 === 0) y = p[1];
      if (Math.hypot(p[0] - at[0], p[2] - at[2]) < 4 && Math.abs(p[1] - at[1]) < 1.5) top = t / 30;
    }
    assert.ok(w.groundHeight(at[0], at[2], at[1] + 1) < at[1] - 10, `the floor under the marker is gone (seed ${seed})`);
    if (!top) missed.push(`seed ${seed} at ${s.players[0].position.map((v) => v.toFixed(1))}`);
    if (lost) fell++;
  }
  assert.ok(missed.length <= GAMES / 4, `he gets there in three of four games (not: ${missed.join('; ')})`);
  assert.ok(fell < GAMES, 'he falls in every game');
});
