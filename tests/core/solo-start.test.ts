import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { startSolo } from '../../src/client/core/solo.ts';
import type { ToSolo } from '../../src/client/core/solo-worker.ts';

function open(t: TestContext, search: string) {
  const sent: ToSolo[] = [];
  let closed = false, receive!: (data: object) => void;
  class FakeWorker {
    constructor() { receive = (data) => this.onmessage({ data }); }
    onmessage!: (event: { data: object }) => void;
    postMessage(data: ToSolo) { sent.push(data); }
    terminate() { closed = true; }
  }
  for (const [key, value] of Object.entries({ Worker: FakeWorker, location: { search } })) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, key, previous);
      else Reflect.deleteProperty(globalThis, key);
    });
  }
  const solo = startSolo({ mission: '01-quiet-hours', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, null);
  return { solo, sent, receive, closed: () => closed };
}

test('solo can prepare the scene immediately and reads the save only after worker readiness', async (t) => {
  const { solo, sent, receive, closed } = open(t, '?resume=1');
  assert.equal(solo.playerId, 0);
  assert.equal(solo.resumed, undefined);
  assert.equal(sent.length, 0);
  receive({ type: 'listening' });
  assert.equal(sent.length, 1);
  const start = sent[0];
  assert.equal(start.type, 'start');
  assert.equal(start.save, 'resume');
  const resumed = { choices: [{ tick: 5, signal: 'gate' }], yaw: 2, guns: ['bow'], selected: 0 };
  receive({ type: 'ready', resumed });
  await solo.ready;
  assert.deepEqual(solo.resumed, resumed);
  assert.equal(sent.length, 1);
  solo.close();
  assert.equal(closed(), true);
});

test('a failed solo start rejects the loading barrier', async (t) => {
  const { solo, receive } = open(t, '');
  receive({ type: 'listening' });
  receive({ type: 'failed', message: 'mission unavailable' });
  await assert.rejects(solo.ready, /mission unavailable/);
  solo.close();
});
