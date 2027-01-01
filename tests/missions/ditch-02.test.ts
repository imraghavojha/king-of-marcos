// The third review of driving, 2 `line`: at 70 km/h into an open grass ditch at the edge of town, and then three minutes in it. At a line that nobody could see the mission took 18 % of every car's speed in every
// tick, wherever it was heading out of town, ditch or road ("spikes", of which none lay there); and on the wet banks inside the town the rear wheels alone could not do it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';

const level = (await levelFor('02-toll-road' as never))();
function at(x: number, z: number, yaw: number, kmh = 0) {
  const S = new Session({ mission: '02-toll-road', seed: 1, act: 'line', players: [{ id: 0, character: 'raghav', name: '' }] } as never, level), { s, world: W } = S.game;
  S.do({ do: 'god', on: true } as never);
  const step = (moveY = 0) => S.step([{ seq: 0, moveX: 0, moveY, yaw: s.players[0].yaw, pitch: 0, buttons: 0, weaponSlot: 0 }] as never);
  for (let i = 0; i < 10; i++) step();
  const v = s.vehicles[s.players[0].vehicle!], speed = kmh / 3.6;
  v.position = [x, W.groundHeight(x, z, 200) + 0.1, z]; v.yaw = yaw; v.speed = speed; v.velocity = [-Math.sin(yaw) * speed, 0, -Math.cos(yaw) * speed];
  // It has rained for a while.
  v.chassis![24] = 12;
  return { v, go: (seconds: number) => { const [a, , b] = v.position; for (let i = 0; i < seconds * 30; i++) step(1); return Math.hypot(v.position[0] - a, v.position[2] - b); } };
}
test('at 64 km/h into the ditch, as the reviewer drove: it goes on', () => { const { v, go } = at(2803.1, -739, 0, 64); go(2.5); const far = go(6); assert.ok(far > 25, `${far.toFixed(1)} m in 6 s, ${v.position.map((n) => n.toFixed(0))}`); });
for (const [x, z, yaw] of [[2806, -779, 0], [2811, -777, 0.8]]) test(`from rest in the ditch, at ${x}, ${z}: out of it with the key`, () => { const far = at(x, z, yaw).go(6); assert.ok(far > 20, `${far.toFixed(1)} m in 6 s`); });
test('the wet banks inside the town, 16 to 24 %: from rest up each of them', () => {
  for (const [x, z, yaw] of [[2787, -737, 3.9], [2634, -459, 2], [2674, -496, 1.6], [2650, -470, 0], [2621, -554, 3.5], [2564, -484, 3.9], [2556, -466, 4.7]]) { const far = at(x, z, yaw).go(3); assert.ok(far > 3, `${x}, ${z}: ${far.toFixed(1)} m in 3 s`); }
});
