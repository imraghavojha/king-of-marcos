import { Button } from '../../src/shared/types.ts';
import { newMotion } from '../../src/shared/movement.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { areas } from '../../content/missions/16-first-day/places.ts';

test('the household ladder passes through open wells all the way from the ward to the ridge', async () => {
  const level = (await levelFor('16-first-day'))();
  const g = new Game({ seed: 1, mission: level.mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, level);
  startAt(g, 'king');
  for (let tick = 0; tick < 120; tick++) g.tick();
  for (const { center: [x, y, z] } of [areas.walk, areas.ladder]) {
    for (const dx of [-0.5, 0, 0.5]) for (const dz of [-0.5, 0, 0.5]) {
      const panel = g.world.ray(x + dx, y + 0.4, z + dz, 0, 1, 0, 23.6 - y);
      assert.equal(panel, -1, `ladder at ${x + dx},${z + dz} goes through ${g.world.boxes[panel]?.panel.kind}`);
    }
  }
});

test('the approach from the east stair has a floor and a guard at both ladder wells', async () => {
  const level = (await levelFor('16-first-day'))();
  const g = new Game({ seed: 1, mission: level.mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, level);
  startAt(g, 'king');
  g.tick();
  const p = g.s.players[0];
  for (const y of [4.97, 10.72]) {
    // Footfall in the missing bay at 54 seconds, outside climbing range.
    assert.ok(Math.abs(g.world.groundHeight(11.27, -12.04, y + 0.25) - y) < 0.05);
    for (const z of [-13.2, -12.75, -12.04]) {
      p.position = [12.45, y, z];
      p.velocity = [0, 0, 0];
      p.motion = newMotion();
      p.stance = 'stand';
      for (let i = 0; i < 18; i++) {
        g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw: Math.PI / 2, pitch: 0, weaponSlot: 0, buttons: Button.sprint });
        g.tick();
        assert.ok(p.position[1] >= y - 0.06, `fell beside the ladder at ${p.position}`);
        assert.notEqual(p.motion?.action, 'ladder');
      }
      assert.ok(p.position[0] < 12.3 && p.position[0] > 11.55, `expected to stop at the railing, got ${p.position}`);
    }
  }
});
