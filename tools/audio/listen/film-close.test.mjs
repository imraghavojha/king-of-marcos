import assert from 'node:assert/strict';
import test from 'node:test';
import { stage } from './bench.mjs';
import { broom } from '../../../src/client/stage/film/scenes/open-gym.ts';
import { siege } from '../../../src/client/stage/film/scenes/first-day.ts';

for (const [mission, act, reel, bed, hits] of [
  ['15-open-gym', 'stable', broom, 'horse.herd.far', ['film.straw.rustle', 'film.straw.rustle', 'film.straw.rustle', 'horse.snort', 'horse.breath']],
  ['16-first-day', 'wall', siege, 'fire.small', ['spoon', 'spoon', 'spoon']],
]) {
  test(mission + ' preloads the details the camera hears and releases the bed on exit', () => {
    const { scene, ctx } = stage();
    scene.mission = mission;
    ctx.snapshot.objective = { id: act };
    ctx.film = { active: true };
    const ready = scene.film.opening(), played = [], held = [];
    scene.mixer.play = id => played.push(id);
    scene.mixer.hold = (_, id) => held.push(id);
    scene.film.update();
    for (const noise of reel.noises) {
      assert.ok(noise.at < reel.control);
      scene.film.hear(noise);
    }
    assert.deepEqual(played, hits);
    assert.deepEqual(held, [bed]);
    for (const id of [...held, ...played]) assert.ok(ready.includes(id));
    ctx.film.active = false;
    scene.film.hear(null);
    scene.film.update();
    assert.deepEqual(held, [bed]);
  });
}
