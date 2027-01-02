import assert from 'node:assert/strict';
import test from 'node:test';
import { stage } from './bench.mjs';

function intro(mission, act, weather, still = false) {
  const { scene, ctx } = stage();
  scene.mission = mission;
  ctx.snapshot.objective = { id: act };
  ctx.environment.weather = weather;
  ctx.film = { active: true };
  const held = [];
  scene.mixer.hold = (...args) => held.push(args);
  if (still) scene.film.hear({ id: 'dogs/stop', position: [0, 0, 0] });
  scene.around.update(0.2);
  return held.filter(h => h[0] === 'rain');
}

test('the turtle scene carries quiet rain into the same weather loop as the storm', () => {
  const rain = intro('07-high-water', 'rain', 'storm');
  assert.equal(rain.length, 1);
  assert.equal(rain[0][1], 'rain.heavy');
  assert.ok(rain[0][5] < -2);
});

test('only the held silence and dry weather stay clear', () => {
  assert.deepEqual(intro('07-high-water', 'rain', 'storm', true), []);
  assert.deepEqual(intro('07-high-water', 'rain', 'clear'), []);
  assert.equal(intro('07-high-water', 'after', 'storm').length, 1);
  assert.equal(intro('02-toll-road', 'line', 'storm').length, 1);
});
