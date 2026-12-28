import assert from 'node:assert/strict';
import test from 'node:test';
import { devAssets, directAssets, fetchManifest } from '../../src/client/core/assets.ts';
import type { Manifest } from '../../src/client/core/install-manifest.ts';

const manifest: Manifest = {
  build: 'test', format: 1, local: 'all', shell: [],
  packs: [{ name: 'city', tier: 'all', shards: [0] }], shards: [{ id: 'tiles', size: 12 }],
  files: { street: { s: 0, o: 6, n: 3 } },
};

test('a new mission can read its local tiles after two temporary connection failures', async t => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    assert.equal(url, '/packs/tiles.pack');
    assert.equal(new Headers(init.headers).get('range'), 'bytes=6-8');
    if (++calls < 3) throw new TypeError('Failed to fetch');
    return new Response(new Uint8Array([2, 3, 5]), { status: 206 });
  });
  const bytes = await directAssets(manifest, 'low').buffer('street');
  assert.deepEqual([...new Uint8Array(bytes)], [2, 3, 5]);
  assert.equal(calls, 3);
});

// The build 2 policy also retries a missing local file. Preserve its original failure reason.
test('each failed fetch has exactly three delays, including a persistent 404', async t => {
  const waits: number[] = [];
  t.mock.method(globalThis, 'setTimeout', (done: () => void, ms: number) => { waits.push(ms); queueMicrotask(done); });
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    if (++calls <= 4) return new Response(null, { status: 404 });
    throw new TypeError('Failed to fetch');
  });
  const reader = directAssets(manifest, 'low');
  await assert.rejects(reader.buffer('street'), { reason: 'outdated' });
  assert.equal(calls, 4);
  assert.deepEqual(waits.splice(0), [500, 1500, 4000]);
  await assert.rejects(reader.buffer('street'), /Failed to fetch/);
  assert.equal(calls, 8);
  assert.deepEqual(waits, [500, 1500, 4000]);
});

test('manifest, JSON and loose files each recover from two interrupted transfers', async t => {
  const waits: number[] = [];
  t.mock.method(globalThis, 'setTimeout', (done: () => void, ms: number) => { waits.push(ms); queueMicrotask(done); });
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async (path: string) => {
    ++calls;
    if (calls % 3 === 1) return new Response(null, { status: 503 });
    if (calls % 3 === 2) return new Response(new ReadableStream({ start(c) { c.error(new TypeError('connection reset')); } }), { headers: { 'Content-Type': 'application/json' } });
    return path.endsWith('.json') ? Response.json(manifest) : new Response('xyz');
  });
  assert.deepEqual(await fetchManifest(), manifest);
  assert.deepEqual(await devAssets().json('test.json'), manifest);
  assert.equal(new TextDecoder().decode(await devAssets().buffer('test.bin')), 'xyz');
  assert.equal(calls, 9);
  assert.deepEqual(waits, [500, 1500, 500, 1500, 500, 1500]);
});
