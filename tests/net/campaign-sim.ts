import { existsSync } from 'node:fs';
import { hosted, loadGame } from '../../server/host-sim.ts';
import type { SimFactory } from '../../server/sim-contract.ts';

/** The game as the server starts it, only that a mission is over when the file says so. */
export const createHostedSim: SimFactory = async (config) => {
  const game = await loadGame(config), sim = hosted(game), tick = sim.tick, end = new URL('../../end-now', import.meta.url);
  let n = 0;
  sim.tick = () => { if (++n % 15 === 0 && !game.s.next && existsSync(end)) game.s.next = 'complete'; return tick(); };
  return sim;
};
