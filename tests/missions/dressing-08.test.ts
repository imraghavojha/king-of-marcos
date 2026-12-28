// Mission 8: the block wall across each dressing room was only drawn, and one walked through it. Now one goes round by the door.
import assert from 'node:assert/strict';
import test from 'node:test';
import { levelFor } from '../../tools/lab/level.ts';
import { WALLS } from '../../src/client/core/leaves.ts';
import { Session } from '../../src/lab/session.ts';

const mission = '08-command-performance', { world } = new Session({ mission, seed: 1, players: [{ character: 'raghav', id: 0, name: '' }] }, (await levelFor(mission))()).game;
test('the brick wall in each dressing room stands in the way, and the doors beside it are free', () => {
  for (const [x, y, z, yaw, w] of WALLS) {
    const at = (u: number, v: number) => [x + u * Math.cos(yaw) + v * Math.sin(yaw), z - u * Math.sin(yaw) + v * Math.cos(yaw)] as const;
    for (let u = 0.3; u < w - 0.3; u += 0.4) { const [a, b] = at(u, 0); assert.ok(world.blocked(a, y, b, 0.3, 1.8), `one walks through it ${u.toFixed(1)} m along`); }
    for (const u of [-0.2, 0.6, w / 2, w + 0.2]) { const [a, b] = at(u, 1.5); assert.ok(!world.blocked(a, y, b, 0.3, 1.8), `no way ${u.toFixed(1)} m along, before it`); }
  }
});
