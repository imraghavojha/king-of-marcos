// Measured in mission 7: one wading man under the bow, and a coasting boat had 6.9 m/s instead of 8.4 a tenth of a second later. He weighs 85 kg and she four tons.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../../../src/sim/index.ts';
import { arena, config } from '../arenas.ts';
import { keys } from './both.ts';

function coasts(men: number) {
  const g = new Game(config(3), { mission: arena({ setup: [{ vehicle: 'glassBoat', at: [0, 0, 0] }, ...(men ? [{ spawn: { unit: 'levy', count: men, at: [0, 0, -7.5], fixed: true } }] : [])], flood: { level: 0.6, target: 0.6, rate: 0 } } as never) });
  const p = g.s.players[0], v = g.s.vehicles[0], { view: b } = g.s.army; g.tick(); p.vehicle = 0; p.stance = 'driving'; v.occupants = [0];
  for (let i = 0; i < b.count; i++) { b.x[i] = men > 1 ? (i % 3) * 0.6 - 0.6 : 0; b.z[i] = -7.5 - Math.floor(i / 3) * 0.7; g.s.army.passive[i] = 1; }
  v.speed = v.driveSpeed = 9; v.velocity = [0, 0, -9]; const at: number[] = [];
  for (let t = 0; t < 15; t++) { g.input(0, keys({ seq: t + 1 })); g.tick(); if (process.env.SEE) console.log(t, men, v.speed.toFixed(2), v.position[2].toFixed(2), Array.from({ length: b.count }, (_, i) => `${b.x[i].toFixed(1)},${b.z[i].toFixed(1)},${g.s.army.hp[i]}`).join(' ')); at.push(Math.abs(v.speed)); }
  return { at, hit: Array.from({ length: b.count }, (_, i) => i).filter((i) => g.s.army.hp[i] <= 0 || g.s.army.stun[i]).length };
}
test('a man under the bow costs a boat what he weighs, and a crowd no more than all of them weigh', () => {
  const free = coasts(0).at.at(-1)!, one = coasts(1), crowd = coasts(9), cost = free - one.at.at(-1)!, all = free - crowd.at.at(-1)!;
  assert.ok(one.hit === 1 && crowd.hit >= 7, `${one.hit} and ${crowd.hit} hit`);
  assert.ok(cost > 0.08 && cost < 0.5, `one costs ${cost.toFixed(2)} m/s of ${free.toFixed(2)}`); assert.ok(all > cost * 3 && all < 3, `nine cost ${all.toFixed(2)}`);
});
