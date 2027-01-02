// The simulation of a friends' room for next-mission-two.mjs: the real one, but mission 1 begins at its last act, with the hand of last-act.mjs in it. Later missions are left alone.
import { hosted, loadGame } from '../../server/host-sim.ts';
import type { SimFactory } from '../../server/sim-contract.ts';
// @ts-expect-error plain module of the tests
import { lastAct } from './last-act.mjs';

export const createHostedSim: SimFactory = async (config) => {
  const game = await loadGame(config), sim = hosted(game); if (config.mission !== '01-quiet-hours') return sim;
  const hand = lastAct(game), tick = sim.tick.bind(sim);
  sim.tick = () => { hand.before(); const now = tick(); hand.after(now.events); return now; };
  return sim;
};
