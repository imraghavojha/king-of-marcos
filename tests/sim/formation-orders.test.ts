import test from 'node:test';
import assert from 'node:assert/strict';
import { Band, dissolve, formBand } from '../../src/sim/bands.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, config } from './arenas.ts';

test('a new shield wall replaces individual orders and leaves unassigned men alone', () => {
  const units = ['manAtArms', 'manAtArms', 'crossbowman', 'dog'] as const;
  const g = new Game(config(), { mission: arena({
    setup: units.map((unit, i) => ({ spawn: { unit, at: [i * 1.6, 0, -12], fixed: true } })),
  }), capacity: 32 });
  const { army: a } = g.s;
  const orders = [a.cast, a.sent, a.round, a.flank, a.slotUntil];
  for (const order of orders) order.fill(1);
  assert.ok(formBand(g, 'shields', [0, 1, 2, 3]));
  const data = g.s.bands[0], c = new Band().load(g, data);
  assert.deepEqual(c.men, [0, 1, 2]);
  for (const order of orders) assert.deepEqual([...order.slice(0, 4)], [0, 0, 0, 1]);
  data.formed = true;
  const before = [a.panic[3], a.morale[3], a.stun[3], a.cast[3]];
  dissolve(g, data, true);
  assert.deepEqual([a.panic[3], a.morale[3], a.stun[3], a.cast[3]], before);
});
