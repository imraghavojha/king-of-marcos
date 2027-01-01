import assert from 'node:assert/strict';
import test from 'node:test';
import { stoppedAt } from '../../content/missions/02-toll-road/ines.ts';
import { blockAt, deck, jam, wreckAt } from '../../content/missions/02-toll-road/places.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import type { Vec3 } from '../../src/shared/types.ts';

// Seen by the third reviewer in mission 2: the pickup at full throttle against the cars that were left in the queue, for fifteen seconds, and not one of them moved by a centimetre.
// A car that somebody has left on a road weighs a ton and a half and stands on tyres.
const level = await levelFor('02-toll-road');
/** Full throttle for some seconds, from `run` metres away, square at the side or the end of it. */
function ram(act: string | undefined, at: Vec3, from: number, run = 14, seconds = 5) {
  const g = new Game({ seed: 5, mission: '02-toll-road', players: [{ id: 0, name: '', character: 'raghav' }] }, level());
  if (act) g.runtime.act({ goto: act });
  g.runtime.act({ director: false });
  const v = g.runtime.vehicle('truck')!, me = g.s.players[0], yaw = from, X = at[0] + Math.sin(yaw) * run, Z = at[2] + Math.cos(yaw) * run, a = g.s.army;
  for (let i = 0; i < a.view.count; i++) a.hp[i] = 0;
  me.vehicle = v.id; me.stance = 'driving'; v.occupants = [0];
  v.position = [X, g.world.groundHeight(X, Z, at[1] + 1.2), Z]; v.yaw = yaw; v.speed = 0; me.position = [...v.position];
  const along = () => (X - v.position[0]) * Math.sin(yaw) + (Z - v.position[2]) * Math.cos(yaw);
  for (let k = 0; k < seconds * 30; k++) { v.health = 500; me.health = 100; g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); }
  return { g, far: along() };
}
const NORTHWARDS = Math.atan2(stoppedAt[13][0] - stoppedAt[14][0], stoppedAt[13][2] - stoppedAt[14][2]);
for (const k of [14, 17]) test(`a pickup shoves stopped car ${k} along the road and is not stopped by it`, () => {
  const { far } = ram('strip', stoppedAt[k], NORTHWARDS);
  // With a run of 14 m its nose is at the car after 9. Against a wall it stays there; who shoves is, five seconds after he set off, where the middle of the car was.
  assert.ok(far > 14, `${far.toFixed(1)} m in 5 s`);
});
for (const k of [0, 3, 4, 7]) test(`and the cars on the way to the bridge: wreck ${k}`, () => {
  const to = deck(0, 0), yaw = Math.atan2(wreckAt[k][0] - to[0], wreckAt[k][2] - to[2]), { far } = ram(undefined, wreckAt[k], yaw);
  assert.ok(far > 14, `${far.toFixed(1)} m in 5 s`);
});
test('they stand on the road where the mission put them, each on its wheels', () => {
  const g = new Game({ seed: 5, mission: '02-toll-road', players: [{ id: 0, name: '', character: 'raghav' }] }, level());
  for (const at of [...stoppedAt, ...wreckAt]) {
    const near = [...(g.world.lot?.bodies.values() ?? [])].filter((c) => Math.hypot(c.state.x - at[0], c.state.z - at[2]) < 0.1);
    assert.equal(near.length, 1, `${near.length} bodies at ${at}`);
    const { x, y, z } = near[0].state, road = g.world.groundHeight(x, z, y + 0.6, true);
    assert.ok(Math.abs(road - y) < 0.12, `${(y - road).toFixed(2)} m over the road at ${at}`);
  }
});
test('the road block to the south holds, and concrete stands before every car of it, so that one sees why', () => {
  const k = 14, at = jam[k], block = blockAt[k], yaw = Math.atan2(block[0] - at[0], block[2] - at[2]), { g, far } = ram('strip', at, yaw);
  assert.ok(far < 11, `${far.toFixed(1)} m in 5 s`);
  // From the lane one meets the concrete first, all along the row, and it stands on the ground.
  for (const [i, b] of blockAt.entries()) {
    const ground = g.world.ground!.heightAt(b[0], b[2]), hit = g.world.ray(b[0] + Math.sin(yaw) * 2, b[1] + 0.5, b[2] + Math.cos(yaw) * 2, -Math.sin(yaw), 0, -Math.cos(yaw), 3);
    assert.ok(Math.abs(ground - b[1]) < 0.2, `block ${i} is ${(b[1] - ground).toFixed(2)} m off the ground`);
    assert.ok(hit >= 0 && g.world.distance < 1.75, `block ${i}: ${g.world.distance.toFixed(2)}`);
  }
});
