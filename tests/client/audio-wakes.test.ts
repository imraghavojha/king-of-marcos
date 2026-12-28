import assert from 'node:assert/strict';
import test from 'node:test';
import { waker } from '../../src/client/audio/index.ts';

test('the sound comes back after sleep, another output or a call, and not while nobody can hear it', async () => {
  let asked = 0, hidden = false, refuse = false;
  const context = { state: 'interrupted', resume: async () => { asked++; if (refuse) throw new Error('NotAllowedError'); context.state = 'running'; } };
  const wake = waker(context, () => hidden);
  wake(); wake();
  await Promise.resolve();
  assert.equal(asked, 1);
  assert.equal(context.state, 'running');
  wake(); assert.equal(asked, 1);
  context.state = 'suspended'; hidden = true; wake(); assert.equal(asked, 1);
  hidden = false; refuse = true; wake(); await new Promise((r) => setTimeout(r, 5));
  refuse = false; wake(); await new Promise((r) => setTimeout(r, 5));
  assert.equal(context.state, 'running');
  context.state = 'closed'; wake(); assert.equal(asked, 3);
});
