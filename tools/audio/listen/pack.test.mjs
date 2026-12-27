import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join, basename } from 'node:path';
import { pack } from './pages.mjs';

test('an explicit pack cannot silently select the published or stand-in sounds', (t) => {
  const dir = mkdtempSync(join(process.cwd(), 'listen-pack-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  assert.throws(() => pack({ pack: dir }), /Missing sounds.json in requested --pack/);
  writeFileSync(join(dir, 'sounds.json'), '{}');
  assert.equal(pack({ pack: dir }), '/' + basename(dir) + '/');
});
