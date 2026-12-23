import { sewellStage, type Flood } from '../../../src/shared/height.ts';
import type { MissionContext } from '../../../src/sim/mission.ts';
import { hurt, wound } from '../../../src/sim/combat.ts';
import { UNITS } from '../../../src/shared/constants.ts';
import { host } from '../06-home-court/host.ts';

/** Three metres of river held back. The front starts upstream when the last pin goes. */
export const closed: Flood = { startZ: 42, endZ: 265, frontZ: 32, drawdown: 3, crest: 1.35 };
const mail = new Set(['manAtArms', 'knight', 'porter'].map((u) => UNITS.indexOf(u as (typeof UNITS)[number])));

/**
 * The reach is wadeable at its ordinary level, so standing water alone would stop nobody. The front carries the dam's
 * timber: it strikes each person once as it passes, by how deep they stand. Drift comes from the simulation.
 */
export function release(c: MissionContext) {
  const g = host(c), a = g.s.army, v = a.view, ground = g.world.ground;
  const flood = sewellStage({ ...closed }, Math.round(c.elapsed * 30), 0);
  const last = sewellStage({ ...closed }, Math.round(c.elapsed * 30) - 1, 0).frontZ;
  c.act({ flood });
  if (!ground || flood.frontZ > closed.endZ) return;
  // A little behind the front the crest is at its height.
  const passed = (z: number) => z > last - 3 && z <= flood.frontZ - 3;
  const depth = (x: number, y: number, z: number) => ground.waterLevel(x, z) - y;
  for (let i = 0; i < v.count; i++) {
    if (a.hp[i] <= 0 || !passed(v.z[i])) continue;
    const d = depth(v.x[i], v.y[i], v.z[i]);
    if (d > 0.45) wound(g, i, d > 1.1 ? (mail.has(v.unit[i]) ? 200 : 85) : 45, [0, 2, 7], 'fall');
  }
  for (const p of g.s.players) if (p.health > 0 && passed(p.position[2])) {
    const d = depth(...p.position);
    if (d > 0.6) hurt(g, p, d > 1.1 ? 45 : 20, [p.position[0], p.position[1], p.position[2] - 3]);
  }
}
