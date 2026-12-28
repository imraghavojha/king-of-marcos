import assert from 'node:assert/strict';
import test from 'node:test';
import { lastRoom, ticketFor } from '../../src/client/core/transport.ts';

test('a ticket for his place in a room is shown however old it is: only the room knows whether it keeps the place', () => {
  const kept = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v), removeItem: (k: string) => kept.delete(k) };
  try {
    const url = 'ws://localhost:1/ws', put = (age: number) => kept.set('kom-room', JSON.stringify({ url, code: 'ABCDE', token: 'his', at: Date.now() - age }));
    // The page of mission 16 took three minutes on a busy machine. All four then read "That game is full.", because their own places were kept.
    put(180_000);
    assert.equal(ticketFor('ABCDE', url), 'his');
    assert.equal(lastRoom(), null, 'the menu does not offer to go back after that');
    assert.equal(ticketFor('ABCDF', url), undefined); assert.equal(ticketFor('ABCDE', 'ws://elsewhere/ws'), undefined); assert.equal(ticketFor(undefined, url), undefined);
    kept.set('kom-room', '{'); assert.equal(ticketFor('ABCDE', url), undefined);
    kept.clear(); assert.equal(ticketFor('ABCDE', url), undefined);
  } finally { delete (globalThis as { localStorage?: unknown }).localStorage; }
});
