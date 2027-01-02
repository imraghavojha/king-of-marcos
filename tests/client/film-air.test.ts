import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Scene } from '../../src/client/audio/engine.ts';
import { Film } from '../../src/client/audio/film.ts';
import { Mixer } from '../../src/client/audio/mixer.ts';
import { Surroundings } from '../../src/client/audio/place.ts';

function camera(mission = '03-dine-in', act = 'home') {
  const ac = { currentTime: 60 }, bank = { manifest: { sfx: {} }, pick: () => ({ slot: 1, seconds: 8.24 }), ids: () => [] };
  const mixer = new Mixer(ac as BaseAudioContext, bank as unknown as Scene['bank'], { rate: 48000, say() {} } as unknown as Scene['core'], 'low');
  const ctx = { film: { active: true }, environment: { weather: 'clear', hour: 16, wind: [0, 0, 0] } };
  const space = { place: 'open', indoors: 0, tone: 'tone.room', pitch: 1 };
  const scene = { mixer, bank, ctx, space, mission, act, fight: { heat: 0 }, picture: { back: 0, nature: () => 0 }, enemies: () => true } as unknown as Scene;
  const film = new Film(scene), around = new Surroundings(Object.assign(scene, { film }));
  const changes: string[] = [];
  mixer.heard = (kind, id) => { if (id.startsWith('tone.') || id.startsWith('rain.')) changes.push(kind + ' ' + id); };
  function run(scans: number) {
    for (let i = 0; i < scans; i++) {
      ac.currentTime += 0.1;
      mixer.frame(0, 0, 0, 0, 0, -1);
      around.update(0.1);
      mixer.sweep();
    }
  }
  return { run, changes, ctx, film, space };
}

test('the same air lasts from play through the gaps between the boots and the drag, and back', () => {
  const { run, changes, ctx, film } = camera();
  ctx.film.active = false; run(5);
  ctx.film.active = true; run(105);
  ctx.film.active = false; run(5);
  assert.deepEqual(changes, ['loop tone.outside']);
  assert.ok(film.opening().includes('tone.outside'));
});

test('a camera crossing a threshold trades air for room tone and keeps the pause after the dogs', () => {
  const { run, changes, film, space } = camera();
  run(6); space.indoors = 0.5; run(6); space.indoors = 1; run(6);
  assert.deepEqual(changes, ['loop tone.outside', 'loop tone.room', 'cut tone.outside']);
  film.hear({ id: 'dogs/stop', position: [0, 0, 0] });
  space.indoors = 0; run(20);
  assert.equal(changes.at(-1), 'cut tone.room');
  run(20);
  assert.equal(changes.at(-1), 'loop tone.outside');
});

test('the camera keeps the rain at the motel, under the net and off the bus, including after completion', () => {
  for (const [mission, act, weather, sound] of [
    ['02-toll-road', 'motel', 'rain', 'rain.open'], ['03-dine-in', 'home', 'rain', 'rain.open'],
    ['03-dine-in', '', 'rain', 'rain.open'], ['13-bus-loop', '', 'storm', 'rain.heavy'],
  ]) {
    const { ctx, run, changes, space } = camera(mission, act);
    ctx.environment.weather = weather;
    run(5);
    assert.ok(changes.includes('loop ' + sound), mission);
    space.indoors = 1; run(5);
    assert.ok(changes.includes('loop rain.inside') && changes.includes('cut ' + sound), mission);
  }
  // An opening keeps its weather too, or the rain would start with the first step (docs/audit/mix.md, 4). Dry ones stay dry.
  const opening = camera('03-dine-in', 'supper');
  opening.ctx.environment.weather = 'rain'; opening.run(5);
  assert.deepEqual(opening.changes, ['loop tone.outside', 'loop rain.open']);
});
