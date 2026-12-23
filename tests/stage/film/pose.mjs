// node --experimental-strip-types tests/stage/film/pose.mjs 1 3.1 5: where the joints are in the waking scene, in its own frame.
import { load, standing } from './rig.ts';
import { Actor } from '../../../src/client/stage/film/actor.ts';
import { star, place } from '../../../src/client/stage/film/scenes/wake-acting.ts';
import { B } from '../../../src/client/characters/players/data.ts';
const { rig, animator } = load(), actor = new Actor(), at = [3517.84, -25.36, -294.47], s = standing(at, 0.7984);
for (let i = 0; i < 30; i++) animator.update(1 / 30, s, null, null);
for (const t of process.argv.slice(2).map(Number)) {
  animator.update(1 / 30, s, null, null); actor.play(star, t, place, animator, rig, at);
  console.log(`t ${t} weight ${actor.weight.toFixed(2)}`);
  for (const n of ['pelvis', 'chest', 'head', 'handL', 'handR', 'forearmL', 'calfL', 'footL', 'calfR', 'footR']) console.log('  ', n.padEnd(9), [...actor.joints.subarray(B[n] * 3, B[n] * 3 + 3)].map((v) => v.toFixed(2)).join(' '));
}
