import assert from 'node:assert/strict';
import { test } from 'node:test';
import { moment, MOMENTS } from './moments.ts';

const SAYS: Record<keyof typeof MOMENTS, string> = {
  hang: 'he jumps short, hangs, moves along and pulls himself up, and his friend sees it',
  lift: 'a friend takes his wrist and pulls him up',
  'let go': 'the friend lets go in the middle of it, and he hangs again',
  drag: 'who is dragged glides, and who drags hears only the gun he holds',
  hook: 'on the rope he is where his friends see him, and a friend frees him',
  throw: 'one bottle flies, even over a line that is stuck, and no grenade is shown',
  truce: 'while weapons are down nobody sees a shot of his own, and afterwards he shoots again',
  gather: 'a big moment brings in all four, and each closes his eyes over the jump',
  ground: 'the ground goes from under both, and an edge opens while he jumps for it',
};
for (const [name, says] of Object.entries(SAYS)) for (const ping of [80, 150]) test(`${says}, at ${ping} ms`, async () => assert.deepEqual((await moment(name, ping)).wrong, []));
test('every scene has a sentence', () => assert.deepEqual(Object.keys(MOMENTS), Object.keys(SAYS)));
