import assert from 'node:assert/strict';
import test from 'node:test';
import { stoppedAt } from '../../content/missions/02-toll-road/ines.ts';
import { deck, wreckAt } from '../../content/missions/02-toll-road/places.ts';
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
