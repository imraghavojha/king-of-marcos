import { existsSync } from 'node:fs';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';

export const built = { skip: !existsSync('assets/built/' + INDEX_PATH) };
/** Mission 2 after its first step, alone. */
export async function game() {
  const id = '02-toll-road', g = new Game({ mission: id, seed: 1, players: [{ id: 0, name: 'A', character: CHARACTERS[0] }] }, (await levelFor(id))());
  return { g, snapshot: structuredClone(g.tick().snapshot), mission: g.mission, world: g.world };
}
