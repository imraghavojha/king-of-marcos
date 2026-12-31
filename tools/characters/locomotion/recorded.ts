// The recordings of mover/poses.bin, as the game loads them on every tier. Without them the rulers measured the older walk, which no player has seen since the Mover owns his legs.
import { readFileSync } from 'node:fs';
import { Database } from '../../../src/client/characters/mover/database.ts';

/** `drawn`: the body of the game. Set to false, a ruler measures the older gait underneath, which the game only shows while the recordings have not loaded.
 *  Only for tests that still describe that one: loaded-walk, upper, under, and one test of leaps (31 December 2026). They are to be moved over one by one. */
export const body = { drawn: true };
let base: Database | undefined;
export function recorded(): Database {
  if (!base) { const b = readFileSync(new URL('../../../src/client/characters/mover/poses.bin', import.meta.url)); base = new Database(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }
  return base;
}
