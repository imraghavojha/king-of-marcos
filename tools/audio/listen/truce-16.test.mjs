import assert from 'node:assert/strict';
import test from 'node:test';
import { ANIMS, UNITS } from '../../../src/shared/constants.ts';
import { stage } from './bench.mjs';

test('the truce keeps the king’s steps and armour but stops calls from the army below', () => {
  const { scene, ctx, s } = stage(27);
  scene.mission = '16-first-day';
  ctx.snapshot.objective = { id: 'king' };
  s.anim.fill(ANIMS.indexOf('walk'));
  s.unit[0] = UNITS.indexOf('boss');
  s.look[0] = 1;
  s.z.fill(-11);
  s.z[0] = -2;
  const sounds = [];
  scene.mixer.play = (id) => sounds.push(id);
  scene.ground = () => 'foot.wood';
  let calls = 0;
  scene.solo.survey = scene.mass.survey = scene.voices.speak = () => { calls++; };
  for (let i = 0; i < 16; i++) {
    s.x[0] += 0.14;
    scene.host.update(0.06);
  }
  assert.equal(calls, 0);
  assert.ok(sounds.includes('foot.wood') && sounds.includes('plate.move'));
  assert.ok(sounds.every((s) => s === 'foot.wood' || s === 'plate.move'));
  ctx.snapshot.objective = { id: 'hill' };
  scene.host.update(0.2);
  assert.ok(calls > 0);
});
