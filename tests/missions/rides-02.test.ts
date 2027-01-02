import test from 'node:test';
import assert from 'node:assert/strict';
import { levelFor } from '../../tools/lab/level.ts';
import { Game } from '../../src/sim/index.ts';
import { Button } from '../../src/shared/types.ts';
import type { Vec3 } from '../../src/shared/types.ts';

// "Get in the car", said Rosa, and the blind player of 2 January walked round the big one to its door: both drove off. The blue one stopped at his knees, he pressed E, and
// it drove away while he was getting in.
const level = await levelFor('02-toll-road');
function paid(at: Vec3) {
  const g = new Game({ seed: 5, mission: '02-toll-road', players: [{ id: 0, name: '', character: 'raghav' }] }, level()), p = g.s.players[0], c = g.runtime;
  c.act({ goto: 'gate' });
  for (const v of g.s.vehicles) v.occupants = [];
  p.vehicle = null; p.velocity = [0, 0, 0]; p.position = [at[0], g.world.groundHeight(at[0], at[2], at[1] + 1.5), at[2]];
  const tick = (buttons = 0, move = [0, 0], yaw = 0) => { p.health = 100; g.s.army.hp.fill(0); g.input(0, { seq: g.s.time + 1, moveX: move[0], moveY: move[1], yaw, pitch: 0, weaponSlot: 0, buttons }); g.tick(); };
  const one = c.vehicle('one')!, two = c.vehicle('two')!, from = [one, two].map((v) => [...v.position]), gone = () => [one, two].map((v, i) => Math.hypot(v.position[0] - from[i][0], v.position[2] - from[i][2]));
  return { g, p, c, n: g.s.counters, one, two, tick, gone };
}
test('after the receipt: nobody drives off while he walks about beside the cars, and with E he gets into one of them', () => {
  const { g, p, n, two, tick, gone } = paid([2406, -29, -392]);
  for (let t = 0; t < 30 * 30; t++) tick(0, [0, 0.6], Math.floor(t / 20) * Math.PI);
  assert.ok(n.seated !== undefined, 'they sit in the cars');
  assert.ok(Math.max(...gone()) < 1, `they drove off without him: ${gone()}`);
  p.position = [two.position[0] + 1.4, two.position[1], two.position[2] + 2.6]; p.velocity = [0, 0, 0];
  const yaw = Math.atan2(p.position[0] - two.position[0], p.position[2] - two.position[2]);
  let walks = 0;
  for (let t = 0; t < 30 * 8 && p.vehicle === null; t++) { tick(t % 30 > 8 && t % 30 < 12 ? Button.use : 0, [0, 0], yaw); if (p.boards) walks++; }
  assert.ok(p.vehicle !== null && g.s.vehicles[p.vehicle].tag?.match(/one|two/), `he sits in ${p.vehicle}, and had ${walks} ticks to walk`);
});
test('a car that is already rolling stands still for whoever walks round it to its door', () => {
  const { p, two, tick, n } = paid([2480, -31, -400]);
  for (let t = 0; t < 30 * 40 && !(two.speed > 2 && n['lead/two'] > 0); t++) tick();
  assert.ok(two.speed > 2, 'nobody is beside them: they go');
  p.boards = { car: two.id } as never;
  const at = [...two.position];
  for (let t = 0; t < 45; t++) { p.boards = { ...p.boards!, car: two.id }; p.position = [two.position[0] + 4, two.position[1], two.position[2] + 4]; n['boards/0'] = n.time ?? 0; tick(); if (!p.boards) p.boards = { car: two.id } as never; }
  assert.ok(Math.abs(two.speed) < 0.3 && Math.hypot(two.position[0] - at[0], two.position[2] - at[2]) < 4, `it goes on at ${two.speed} m/s`);
});
test('whoever only stands there is waited for, and then they go ahead all the same', () => {
  const { n, tick, gone } = paid([2412, -29, -391]);
  let sat = -1, left = -1;
  for (let t = 0; t < 30 * 40 && left < 0; t++) { tick(); if (sat < 0 && n.seated !== undefined) sat = t; if (gone()[0] > 2) left = t; }
  assert.ok(left - sat > 10 * 30, `after ${(left - sat) / 30} s`);
  assert.ok(left > 0 && left - sat < 20 * 30, `after ${(left - sat) / 30} s`);
});
