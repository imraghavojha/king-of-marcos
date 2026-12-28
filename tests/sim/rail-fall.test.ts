// Whoever falls past the rail of a stair with his chest against it goes on falling beside it. He used to stand on top of it in one tick, 64 cm higher.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';

const level = await levelFor('12-quiet-floor');

test('nobody who falls against the rail of the stair is lifted onto it (Mission 12)', () => {
  const g = new Game({ mission: '12-quiet-floor', seed: 2, players: [{ id: 0, name: '', character: 'raghav' }] }, level()), p = g.s.players[0], faults: string[] = [];
  g.tick();
  for (const z of [15.8, 15.839, 15.88]) for (const speed of [1.5, 2.7, 4]) for (const moveY of [0, 0.8]) for (const height of [7.812, 7.7, 7.9]) {
    p.position = [-396.704, height, z];
    p.velocity = [-0.4, -0.3, speed];
    p.stance = 'air';
    p.health = 100;
    delete p.stunt; delete p.floored;
    let before = height;
    for (let t = 0; t < 45; t++) {
      g.input(0, { seq: g.s.time + 1, moveX: 0, moveY, yaw: 3.1, pitch: 0, weaponSlot: 0, buttons: 0 });
      g.tick();
      if (p.position[1] - before > 0.4) faults.push(`${z} ${height} ${speed} ${moveY}: ${(p.position[1] - before).toFixed(2)} m up in tick ${t}`);
      before = p.position[1];
    }
  }
  assert.deepEqual(faults, []);
});
