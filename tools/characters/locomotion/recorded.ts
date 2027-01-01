// The recordings of mover/poses.bin, as the game loads them on every tier. Without them the rulers measured the older walk, which no player has seen since the Mover owns his legs.
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Motion } from '../../../src/client/characters/players/data.ts';
import { Database } from '../../../src/client/characters/mover/database.ts';

/** `drawn`: the body of the game. Set to false, a ruler measures the older gait underneath, which the game only shows while the recordings have not loaded.
 *  Only for tests that still describe that one: loaded-walk, upper, under, and one test of leaps (31 December 2026). They are to be moved over one by one. */
export const body = { drawn: true };
let base: Database | undefined;
export function recorded(): Database {
  if (!base) { const b = readFileSync(new URL('../../../src/client/characters/mover/poses.bin', import.meta.url)); base = new Database(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }
  return base;
}
/** All that the game loads for how he moves, beside the clips of the pack: the recordings, and the moves of the older gait underneath (players/data.ts). Every ruler that draws a player takes it from here,
 *  mostly through `loadRig`. Until 31 December ten of them drew the older gait and called it the player. */
export function played(folder = fileURLToPath(new URL('../../../assets/built/characters/players/', import.meta.url))): Pick<Motion, 'clean' | 'moves'> {
  const at = (n: string) => `${folder.replace(/\/$/, '')}/${n}`, bin = existsSync(at('moves.bin')) ? readFileSync(at('moves.bin')) : null;
  return { ...(body.drawn && { clean: recorded() }), ...(bin && { moves: { info: JSON.parse(readFileSync(at('moves.json'), 'utf8')), bin: new Int16Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength)) } }) };
}
