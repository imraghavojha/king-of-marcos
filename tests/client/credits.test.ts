import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readable } from '../../src/client/ui/credits.ts';

test('the credits name everybody the licences ask for, and nothing of our workshop', () => {
  for (const file of ['../../CREDITS.md', '../../tools/audio/CREDITS.md']) {
    const lines = readable(readFileSync(new URL(file, import.meta.url), 'utf8'));
    assert.ok(lines.length > 10);
    for (const { text } of lines) assert.ok(!/`|\]\(|src\/|tools\/|^\|/.test(text), text);
  }
  const all = readable(readFileSync(new URL('../../CREDITS.md', import.meta.url), 'utf8')).map((l) => l.text).join('\n');
  for (const name of ['OpenStreetMap', 'Open Motion Project', '100STYLE', 'Carnegie Mellon', 'three.js', 'CC BY 4.0']) assert.ok(all.includes(name), name);
});
