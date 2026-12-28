import { existsSync, readFileSync } from 'node:fs';
import { led, place } from '../../src/lab/adapter.ts';
import { hurt } from '../../src/sim/combat.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { startAt } from '../../src/sim/start-at.ts';
import { hosted, loadGame } from '../../server/host-sim.ts';
import type { SimFactory } from '../../server/sim-contract.ts';

/**
 * The game as the server starts it, for four-pages.mjs. The file STEER names holds { mission, act, lead }: that mission begins with its last act, and
 * with `lead` everybody is brought to the goal, with `use` the thing of that name is used once everybody is there, `marks` are the moments that the acts before would have left behind, and each time `down` grows everybody is struck down at once. How the act ends, the last scene and all that follows are the game's own. Any other mission is left alone.
 */
export const createHostedSim: SimFactory = async (config) => {
  const game = await loadGame(config), sim = hosted(game), tick = sim.tick, file = process.env.STEER!;
  const read = () => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) as { mission: string; act?: string; lead?: boolean; down?: number; use?: string; marks?: string[] } : null), wish = read();
  if (wish?.mission !== config.mission) return sim;
  if (wish.act) startAt(game, wish.act);
  // What the acts before this one would have left behind, for an ending that asks for it.
  for (const mark of wish.marks ?? []) game.s.counters[mark] ??= game.s.time;
  let n = 0, fell = 0;
  sim.tick = () => {
    if (++n % 30 === 0 && read()?.lead) {
      const goal = led(game, { ...game.s, objective: game.s.objective } as never).objective?.target;
      // Whoever rides or drives is brought there with what he sits in.
      if (goal) game.s.players.forEach((p, i) => { const v = p.vehicle === null ? null : game.s.vehicles[p.vehicle]; if (v && v.occupants[0] === p.id && Math.hypot(v.position[0] - goal[0], v.position[2] - goal[2]) > 8) v.position = [goal[0] + (i % 2) * 2.4 - 1.2, game.world.groundHeight(goal[0], goal[2], goal[1] + 0.6), goal[2] + (i >> 1) * 3.4 - 1.7]; });
      if (goal) game.s.players.forEach((p, i) => { if (p.vehicle === null && p.health > 0 && Math.hypot(p.position[0] - goal[0], p.position[2] - goal[2]) > 4) place(game, i, [goal[0] + (i % 2) * 1.4 - 0.7, goal[1], goal[2] + (i >> 1) * 1.4 - 0.7] as Vec3); });
    }
    // Where the last thing to do is a key (the lamp of mission 5), somebody presses it.
    const thing = n % 150 === 0 ? read()?.use : undefined, prop = thing ? game.s.props.findIndex((q) => q.id === thing) : -1;
    if (prop >= 0 && game.s.props[prop].active) game.runtime.activate(prop);
    const down = n % 10 === 0 ? read()?.down ?? 0 : 0;
    if (down > fell) { for (const p of game.s.players) if (p.health > 0) hurt(game, p, 999, p.position, true); if (game.s.players.every((p) => p.health <= 0)) fell = down; }
    return tick();
  };
  return sim;
};
