import { BroadcastChannel } from 'node:worker_threads';
import { hosted, loadGame } from '../../server/host-sim.ts';
import type { SimFactory } from '../../server/sim-contract.ts';
import { led } from '../../src/lab/adapter.ts';
import { person } from '../../tools/lab/person.ts';

/** The game as the server starts it, in the thread of its room. Beside it somebody thinks for every player and tells their machines what to press. */
export const createHostedSim: SimFactory = async (config) => {
  const game = await loadGame(config), sim = hosted(game), channel = new BroadcastChannel('brains'), minds = new Map<number, { place: number; mind: ReturnType<typeof person> }>();
  channel.unref();
  return {
    ...sim, get viewDistance() { return sim.viewDistance; }, set lag(source: typeof sim.lag) { sim.lag = source; },
    tick() {
      const out = sim.tick(), s = out.snapshot;
      if (s.objective) s.players.forEach((p, i) => {
        let m = minds.get(p.id);
        if (m?.place !== i) minds.set(p.id, (m = { place: i, mind: person(game, 1 + p.id * 31, i) }));
        channel.postMessage({ id: p.id, frame: m.mind.play(led(game, s)) });
      });
      return out;
    },
  };
};
