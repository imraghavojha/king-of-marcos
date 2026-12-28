import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';

test('the jacket rail and both costume racks stop a running player and leave the changing aisle clear', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '08-command-performance';
  const { world } = new Session({ mission, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor(mission))()).game;
  for (const [x, z, yaw] of [[135.642, 271.492, 0], [135.643, 269.773, 0.145], [141.313, 273.998, 0.145]]) {
    for (const d of [-1.45, 0, 1.45]) {
      assert.ok(world.blocked(x + d * Math.cos(yaw), -35.29, z - d * Math.sin(yaw), 0.32, 1.8));
    }
  }
  for (const d of [-1.5, -1, -0.5, 0, 0.5, 1, 1.5]) assert.ok(!world.blocked(135.642 + d, -35.29, 270.592 - d * 0.07, 0.32, 1.8));
});
