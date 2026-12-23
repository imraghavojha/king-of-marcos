import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSim } from '../src/sim/index.ts';
import type { SessionConfig } from '../src/shared/types.ts';

const config: SessionConfig = { mission: 'test', seed: 7, players: [{ id: 0, character: 'raghav', name: '' }] };

test('walking forward at yaw 0 moves toward -z and acknowledges the input', async () => {
  const sim = await createSim(config);
  sim.input(0, { seq: 5, moveX: 0, moveY: 1, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 });
  let last = sim.tick();
  for (let i = 0; i < 29; i++) last = sim.tick();
  const [player] = last.snapshot.players;
  assert.ok(player.position[2] < -1, `z was ${player.position[2]}`);
  assert.ok(Math.abs(player.position[0]) < 0.01);
  assert.equal(player.ackSeq, 5);
});

test('the same seed and inputs give the same result', async () => {
  const run = async () => {
    const sim = await createSim(config);
    let out = '';
    for (let i = 0; i < 60; i++) {
      sim.input(0, { seq: i, moveX: Math.sin(i), moveY: 1, yaw: i / 40, pitch: 0, buttons: 0, weaponSlot: 0 });
      out = JSON.stringify(sim.tick().snapshot.players);
    }
    return out;
  };
  assert.equal(await run(), await run());
});
