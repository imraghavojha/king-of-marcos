import assert from 'node:assert/strict';
import test from 'node:test';
import { stage } from './bench.mjs';

function queue(roar, ...words) {
  const { scene, heard } = stage();
  scene.fight.roarUntil = roar;
  scene.bank.seconds = () => 1.3;
  for (const id of words) scene.cues.line({ type: 'line', speaker: 'mate', id });
  scene.cues.update();
  return heard.map(h => h.at);
}

test('directions wait out the first hit, not a long rumbling tail', () => {
  const [clear] = queue(0, 'Run through the hole!');
  const [urgent, next] = queue(3.6, 'Run through the hole!', 'Duck under it! Keep going!');
  assert.ok(clear >= 0.2 && clear < 0.25);
  assert.ok(urgent > clear && urgent < 0.4);
  assert.ok(next >= urgent + 1.3);
  assert.ok(queue(3.6, 'You hear the dogs?')[0] >= 2.5);
});
