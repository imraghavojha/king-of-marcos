import assert from 'node:assert/strict';
import test from 'node:test';
import { localTier, shardsFor, type Manifest } from '../../src/client/core/install-manifest.ts';

test('the desktop reads common and chosen quality packs without installing a second copy', () => {
  const packs = (['all', 'low', 'medium', 'high'] as const).map((tier, i) => ({ name: 'city', tier, shards: [i] }));
  const manifest: Manifest = { format: 1, build: 'app', local: 'all', files: {}, shards: [], shell: [], packs };
  for (const [index, tier] of (['low', 'medium', 'high'] as const).entries()) {
    assert.deepEqual(shardsFor(manifest, localTier(manifest.local, tier)), [0, index + 1]);
    assert.equal(localTier(undefined, tier), tier);
    assert.equal(localTier('low', tier), 'low');
  }
});
