import type { SessionConfig, UnitId } from '../../src/shared/types.ts';
import { registerMission, type Spawn } from '../../src/sim/index.ts';
import { createHostedSim as host } from '../../server/host-sim.ts';

/** The game's own simulation with a crowd dropped into a car park. Same mission names as battle.ts. */
export async function createHostedSim(config: SessionConfig) {
  const size = Number(/battle-(\d+)/.exec(config.mission)?.[1] ?? 600), units: UnitId[] = ['levy', 'manAtArms', 'spearman', 'crossbowman', 'longbowman', 'knight', 'penitent', 'cavalry'];
  const spawns = units.flatMap((unit, u) => [0, 1, 2, 3].map((side): Spawn => {
    const angle = (side / 4 + u / 32) * Math.PI * 2, far = 35 + u * 12;
    return { unit, at: [Math.cos(angle) * far, 0, Math.sin(angle) * far], count: Math.round(size / 32), fixed: true };
  }));
  registerMission({
    id: config.mission, start: [0, 0, 0], areas: {}, setup: [...spawns.map((spawn) => ({ spawn })), { alert: true }],
    objectives: [{ id: 'hold', kind: 'survive', seconds: 3600 }],
  });
  return host(config);
}
