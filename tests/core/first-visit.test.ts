import assert from 'node:assert/strict';
import test from 'node:test';
import { Bank } from '../../src/client/audio/bank.ts';

const never = new Promise<void>(() => {});
const bank = async (afterStart?: Promise<void>) => {
  const sounds = { sfx: { near: { loop: 0, v: [[0, 4, 1]] }, late: { extra: true, loop: 0, v: [[0, 4, 1]] } } };
  const assets = { afterStart, ensure: async () => {}, json: async () => sounds, buffer: async () => new ArrayBuffer(8) };
  const b = new Bank({ decodeAudioData: async () => ({ length: 1, numberOfChannels: 1 }) } as never, assets as never, 'low');
  await b.open();
  return b;
};

test('a first visit never waits, before the start, for a sound that comes after the start', async () => {
  const b = await bank(never);
  const won = await Promise.race([b.opening(['near', 'late']).then(() => 'open'), new Promise((r) => setTimeout(r, 300, 'locked'))]);
  assert.equal(won, 'open');
  assert.ok(b.ready('near')); assert.ok(!b.ready('late'));
});
test('later visits have everything ready at once', async () => { const b = await bank(); await b.opening(['near', 'late']); assert.ok(b.ready('near') && b.ready('late')); });
