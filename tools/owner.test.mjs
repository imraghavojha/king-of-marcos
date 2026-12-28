import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { pool } from './lab/pool.ts';

test('the owner guard carries worker ready, jobs, results and disconnect', { timeout: 10_000 }, async (t) => {
  const guard = fileURLToPath(new URL('./owner.mjs', import.meta.url));
  const worker = `
    if (process.send) {
      process.on('message', ({ job }) => process.send({ out: job * 2 }));
      process.on('disconnect', () => process.exit(0));
      process.send({ ready: true });
    }
  `;
  const child = spawn(process.execPath, [guard, process.execPath, '-e', worker], {
    stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
  });
  t.after(() => { if (child.exitCode === null) child.kill(); });
  const messages = [];
  child.on('message', msg => {
    messages.push(msg);
    if (messages.length <= 2) child.send({ job: messages.length });
    else child.disconnect();
  });
  const [code] = await once(child, 'exit');
  assert.equal(code, 0);
  assert.deepEqual(messages, [{ ready: true }, { out: 2 }, { out: 4 }]);
});

test('pool rejects an exit before ready, even with status zero', async () => {
  // The pool module alone never calls worker().
  const file = fileURLToPath(new URL('./lab/pool.ts', import.meta.url));
  await assert.rejects(pool(file, [1], '', () => {}), /before ready/);
});
