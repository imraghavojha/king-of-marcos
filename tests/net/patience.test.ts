import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Worker } from 'node:worker_threads';
import { Patience } from '../../server/outlive.ts';
import type { FromRoom, RoomData } from '../../server/room-worker.ts';

test('a room that builds a mission on a slow laptop is waited for, one that hangs in play is not', () => {
  const room = new Patience(0);
  assert.equal(room.over(100_000), false, 'its first mission');
  room.hear('building', 100_000);
  // What it says about itself while it waits for a file is no sign that it is done.
  room.hear('stats', 105_000);
  assert.equal(room.over(200_000), false);
  room.hear('built', 200_000);
  assert.equal(room.over(229_000), false);
  assert.equal(room.over(231_000), true);
  room.hear('building', 231_000);
  assert.equal(room.over(400_000), false);
  assert.equal(room.over(412_000), true, 'but not for ever');
});

test('a room says when it begins to build and when it is done', { timeout: 60_000 }, async () => {
  const worker = new Worker(new URL('../../server/room-worker.ts', import.meta.url), {
    workerData: { code: 'ABCDE', mission: 'battle-10', missions: ['battle-10'], sim: new URL('./battle.ts', import.meta.url).href } satisfies RoomData,
  });
  const said: string[] = [];
  try {
    await new Promise<void>((resolve, reject) => {
      worker.on('error', reject);
      worker.on('message', (m: FromRoom) => { if (m.k !== 'send') said.push(m.k); if (m.k === 'built') resolve(); });
      worker.postMessage({ k: 'join', connection: 1, hello: { t: 'hello', protocol: '', action: 'create' } });
    });
  } finally { await worker.terminate(); }
  assert.deepEqual(said.filter((k) => k !== 'stats'), ['building', 'built']);
});
