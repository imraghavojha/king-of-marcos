import type { SimFactory } from '../../server/sim-contract.ts';
import { createHostedSim as battle } from './battle.ts';

/** The battle, whose second mission keeps the thread of the room busy for seven seconds, as a big one does on a slow laptop. */
export const createHostedSim: SimFactory = async (config) => {
  if (config.mission === 'battle-50') { const until = performance.now() + 7000; while (performance.now() < until); }
  return battle(config);
};
