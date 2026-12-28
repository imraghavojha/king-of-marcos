import test from 'node:test';
import assert from 'node:assert/strict';
import { stage } from './bench.mjs';
import { OP } from '../../../src/client/audio/core.ts';

function throughWall(perform, obstruction) {
  const { scene, s, spoken, clock } = stage(1);
  clock.currentTime = 1;
  const { mixer } = scene;
  mixer.frame(0, 1.6, 0, 0, 0, -1);
  // The building shell is farther out than this soldier. A room wall is in the way.
  mixer.walls = 20;
  mixer.muffle = () => obstruction;
  s.z[0] = -14;
  scene.voices.pick = () => 'v:pilgrims.rally.00';
  perform(scene, s);
  const start = spoken.find(c => c[0] === OP.start);
  assert.ok(start, 'a man spoke');
  return { level: start[10], cutoff: start[11] };
}

for (const [kind, perform] of [
  ['shout', (scene, s) => scene.solo.shout(s)],
  ['crier', (scene, s) => scene.mass.speak(s, -1, 0, 1)],
  ['talk', (scene, s) => scene.mass.speak(s, 0, -1, 1)],
]) {
  test('a courtyard ' + kind + ' loses clarity behind a room wall', () => {
    const open = throughWall(perform, 0), shut = throughWall(perform, 1);
    assert.ok(shut.level < open.level * 0.4);
    assert.ok(shut.cutoff < open.cutoff * 0.1);
  });
}
