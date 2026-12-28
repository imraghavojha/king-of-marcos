import test from 'node:test';
import assert from 'node:assert/strict';
import { Band } from '../../src/sim/bands.ts';
import { front, gathered } from '../../src/sim/groups/ground.ts';
import { field } from './groups-field.ts';

test('peeking at a walking shield wall pauses its clock without replaying its call', () => {
  const { g } = field({ kind: 'shields' });
  const c = new Band().load(g, g.s.bands[0]), f = front(c);
  c.enter('walk');
  const once = g.events.length;
  g.s.time += 51;
  f.hid = 12;
  assert.ok(gathered(c, f));
  assert.equal(c.age, 39);
  g.s.time += 24;
  f.hid = 6;
  assert.ok(gathered(c, f));
  assert.equal(c.age, 57);
  assert.equal(f.hid, 0);
  assert.equal(g.events.length, once);
});
