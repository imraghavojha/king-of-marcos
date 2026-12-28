import assert from 'node:assert/strict';
import test from 'node:test';
import { levelFor } from '../../tools/lab/level.ts';
import { Session } from '../../src/lab/session.ts';
import { drive } from '../../src/sim/vehicles.ts';
import { dress, shy } from '../../content/missions/01-quiet-hours/dropped.ts';

test('the loose horse can bolt and wheel by building four without putting its head through the brickwork', async () => {
  const level = await levelFor('01-quiet-hours');
  const { game } = new Session({ mission: '01-quiet-hours', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }], act: 'run' }, level());
  dress(game.runtime);
  game.tick();
  const { s, world } = game, horse = s.vehicles.find((v) => v.tag === 'loose')!;
  s.acts.big!.step = game.mission.acts![s.step].big!.steps.findIndex((step) => step.id === 'lot');
  assert.equal(game.runtime.big, 'lot');
  let east = false, back = false;
  for (let t = 0; t < 680; t++) {
    s.time++;
    s.players[0].position = [3586, -32.2, -319 - Math.min(40, t * 0.06)];
    shy(game.runtime);
    drive(game);
    const [x, y, z] = horse.position;
    if (x > 3581) east = true;
    if (east && x < 3574) back = true;
    for (const [dir, length] of [[-1, 1.45], [1, 1.1]]) for (const up of [1.05, 1.45]) {
      const panel = world.ray(x, y + up, z, dir * Math.sin(horse.yaw), 0, dir * Math.cos(horse.yaw), length);
      assert.equal(panel, -1, `tick ${t}, ${x} ${z} facing ${horse.yaw}`);
    }
  }
  assert.ok(back);
});
