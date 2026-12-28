import assert from 'node:assert/strict';
import test from 'node:test';
import { stage } from './bench.mjs';

function volley({ words = true, missing = false, muted = false, reverse = false } = {}) {
  const { scene, ctx, heard } = stage(), id = '02-toll-road';
  scene.mission = id;
  scene.mixer.trim.line = muted ? 0 : 1;
  scene.bank.has = key => !missing || !key.startsWith('line.');
  ctx.level = { mission: { id, areas: {}, objectives: [] } };
  ctx.snapshot.props = [];
  const events = [{ type: 'mission', id, phase: 'volley/line', at: [0, 0, -8] }];
  if (words) events.push({ type: 'line', speaker: 'sergeant', id: 'Open! Loose! Close up!' });
  scene.events(reverse ? events.reverse() : events);
  return heard.map(s => s.id);
}

test('a voiced order replaces the generic battle cry without moving either shield beat', () => {
  for (const reverse of [true, false]) {
    const hits = volley({ reverse });
    assert.ok(!hits.includes('strike.shout'));
    assert.equal(hits.filter(id => id === 'shield.clack').length, 2);
  }
});

test('the volley is still announced if the order cannot be heard', () => {
  for (const options of [{ words: false }, { missing: true }, { muted: true }]) {
    assert.ok(volley(options).includes('strike.shout'));
  }
});
