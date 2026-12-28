import assert from 'node:assert/strict';
import test from 'node:test';
import { stage } from './bench.mjs';
import { lines } from '../../../content/missions/09-top-down/lines.ts';

function gain(text, hidden) {
  const { scene, me, clock } = stage();
  scene.mission = '09-top-down';
  me.character = lines.see.speaker;
  clock.currentTime = 1;
  scene.mixer.frame(0, 1.6, 0, 0, 0, -1);
  Object.defineProperty(scene.host, 'secret', { value: hidden });
  let level;
  scene.mixer.heard = (kind, name, take, when, gain) => { if (kind === 'play') level = gain; };
  scene.cues.line({ type: 'line', speaker: me.character, id: text });
  scene.cues.update();
  return level;
}

test('the lookout can be heard over the horn before the enemy sees the party', () => {
  const normal = gain(lines.see.line, false);
  assert.ok(normal > 0);
  assert.equal(gain(lines.see.line, true), normal);
  assert.ok(gain('Keep low.', true) < normal / 2);
});
