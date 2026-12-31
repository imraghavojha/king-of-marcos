import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { bounds, substantial } from '../../tools/furniture/arba.mjs';

test('a new floor prop stops people at body height, including a turned, scaled or tipped piece', () => {
  const model = { low: [-0.5, 0, 0], high: [0.5, 0.6, 1] };
  const placed = (size, rx = 0) => bounds(['new', 20, 0, 4, Math.PI / 2, rx, 0, size], model);
  assert.deepEqual(placed(2).center, [19.4, 1, 4]);
  assert.ok(substantial('new', placed(1), 0));
  assert.ok(substantial('new', placed(1, Math.PI / 2), 0));
  assert.ok(!substantial('new', placed(0.4), 0));
  assert.ok(!substantial('new', placed(1), -2));
});

test(
  'the catalogue matches the installed panels and the live list including room edits',
  { skip: !existsSync('assets/built/city') },
  async () => {
    const { file, format, catalogue } = await import('../../tools/furniture/catalogue.mjs');
    assert.ok(readFileSync(file, 'utf8') === format(catalogue()), 'Run node --experimental-strip-types tools/furniture/catalogue.mjs --write');
  },
);

test('the venue seating agrees with both companion lists and the recorded library paths', async () => {
  const { campus } = await import('../../tools/furniture/campus.mjs');
  const list = JSON.parse(readFileSync(new URL('../../src/shared/campus-seats.json', import.meta.url), 'utf8'));
  assert.deepEqual(list, campus());
});
