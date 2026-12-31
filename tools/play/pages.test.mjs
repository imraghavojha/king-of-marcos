import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seats } from './pages.mjs';

test('count the whole session once, including while it waits', () => {
  assert.equal(seats(['/bin/node', '/tools/play/play.mjs', 'serve', 'host']), 1);
  assert.equal(seats(['node', 'tools/play/play.mjs', 'do', 'host', 'wait']), 0);
  assert.equal(seats(['node', '--experimental-strip-types', 'tools/play/together.mjs']), 2);
  assert.equal(seats(['node', 'tools/play/together.mjs', '--players', '4']), 4);
  assert.equal(seats(['sh', 'node', 'tools/play/together.mjs']), 0);
});
