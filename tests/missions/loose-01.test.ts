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

// It rode down a neighbour on the way to the passage, who then lay between the rifle and the men. And each time it turned it pushed the police car
// nearer to the wall, until three others stood stuck behind it.
test('the loose horse rides down no neighbour, and leaves the police car where it stands', async () => {
  const s = new Session({ mission: '01-quiet-hours', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }], act: 'run' }, (await levelFor('01-quiet-hours'))()), { game } = s, g = game.s;
  s.do({ do: 'god', on: true });
  s.step([{ buttons: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, seq: 0 } as never]);
  const horse = g.vehicles.find((v) => v.tag === 'loose')!, police = g.vehicles.find((v) => v.tag === 'left/police')!, at = [...police.position], who = g.people.find((h) => h.id === 'runner2')!;
  const from = game.mission.acts![g.step].big!.steps.findIndex((step) => step.id === 'lot');
  let turns = 0, east = false, least = 99;
  for (let t = 1; t < 620; t++) {
    g.acts.big!.step = from;
    // He stands where the horse wants to go, for the first two times it comes by. Then the way is free, and it may run.
    who.mode = 'wait';
    delete g.errands[who.id];
    who.position = t < 300 ? [3579, game.world.groundHeight(3579, -353.6, -31), -353.6] : [3560, game.world.groundHeight(3560, -345, -31), -345];
    g.players[0].position = [3588, game.world.groundHeight(3588, -338, -31), -338];
    s.step([{ buttons: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, seq: t } as never]);
    least = Math.min(least, Math.hypot(horse.position[0] - who.position[0], horse.position[2] - who.position[2]));
    assert.ok(!who.down, `tick ${t}: it rode them down`);
    const moved = Math.hypot(police.position[0] - at[0], police.position[2] - at[2]);
    assert.ok(moved < 0.1, `tick ${t}: it pushed the car ${moved.toFixed(2)} m`);
    if (horse.position[0] > 3581.5 !== east) { east = !east; turns++; }
  }
  assert.ok(turns >= 2, 'it ran to the far place and back: ' + turns);
  assert.ok(least < 4, 'it never came near them: ' + least.toFixed(1));
});
