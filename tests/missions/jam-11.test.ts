import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { boarding } from '../../content/missions/11-last-mile/wagons.ts';
import type { Vec3 } from '../../src/shared/types.ts';

test('a pickup rocking against a sedan at the wagons backs out even when the wheels keep turning', async () => {
  const mission = '11-last-mile', level = await levelFor(mission);
  const players = (['raghav', 'aadin', 'mohit', 'dhruv'] as const).map((character, id) => ({ id, character, name: '' }));
  const g = new Game({ seed: 1, mission, players }, level());
  startAt(g, 'bed');
  // They are through: the wagon in the middle, that the drawing leaves out from then on, was in their way.
  g.runtime.act({ signal: 'wagon/2/gone' });
  g.tick();
  const k = g.s.counters, truck = g.s.vehicles[k['hers/car']];
  k['hers/at'] = 21;
  g.s.time += 60;
  // The two abandoned cars and the motion reported by the motor in
  // four-player seed 1, from tick 13710 through the end of the run.
  for (const at of [[-1119.39, 19.71, 10.86], [-1115.84, 19.65, 10.76]] as Vec3[])
    g.runtime.act({ vehicle: 'sedan', at, yaw: 0.55 });
  const against = (t: number) => {
    g.s.time++;
    truck.position = [-1118.58 + 0.01 * Math.sin(t), 19.66, 15.58 + 0.01 * Math.cos(t)];
    truck.yaw = 0.49;
    truck.speed = 0.8 + 0.03 * Math.cos(t);
    boarding(g.runtime);
  };
  for (let t = 0; t < 90 && !k['hers/back']; t++) against(t);
  assert.ok(k['hers/back'] > g.s.time, 'she never reversed');
  // She has the keys of a car on tyres in her hands, and no speed out of nothing: a second and a half, and it has rolled back.
  const [x, , z] = truck.position, nose = [-Math.sin(truck.yaw), -Math.cos(truck.yaw)];
  for (let t = 0; t < 45; t++) g.tick();
  assert.ok(truck.speed < -1, `${truck.speed} m/s`);
  assert.ok((truck.position[0] - x) * nose[0] + (truck.position[2] - z) * nose[1] < -0.3, 'and away from it');
});
