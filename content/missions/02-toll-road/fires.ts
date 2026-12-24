import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { host } from '../06-home-court/host.ts';

/** Fires that somebody feeds. They are the simulation's own, so they light, burn and spread like any other. Radius in metres. */
export function keepFires(c: MissionContext, list: readonly (readonly [at: Vec3, radius: number])[]) {
  if (c.tick % 15) return;
  const s = host(c).s;
  for (const [at, radius] of list) {
    const old = s.fires.find((f) => f.position[0] === at[0] && f.position[2] === at[2]);
    if (old) old.ticks = 220;
    else if (s.fires.length < 64 && c.near(at, 170)) s.fires.push({ position: [...at], radius, ticks: 220 });
  }
}
