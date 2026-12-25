import type { Game } from './index.ts';
import type { Vec3 } from '../shared/types.ts';

// Smoke that soldiers throw by themselves. It grows out of the ground instead of standing there all at once.

/** A cloud that is not yet as large as it will be. */
export interface Growing {
  /** Its number in the list of smoke. */
  cloud: number;
  since: number;
  ground: number;
  radius: number;
}
/** Ticks until it has its full size. */
export const GROW = 36;

export function smokeAt(g: Game, growing: Growing[], x: number, ground: number, z: number, radius: number, ticks: number) {
  // Nobody carries this one, so it stays where it lies. The number only has to be its own.
  const pot = { cloud: 60000 + (g.s.serial++ % 5000), since: g.s.time, ground, radius },
    cloud = { soldier: pot.cloud, position: [x, ground, z] as Vec3, radius: 0, ticks };
  swell(cloud, pot, 0);
  g.s.smoke.push(cloud);
  growing.push(pot);
}
export function smokeTick(g: Game, growing: Growing[]) {
  for (let n = growing.length - 1; n >= 0; n--) {
    const pot = growing[n],
      cloud = g.s.smoke.find((c) => c.soldier === pot.cloud),
      t = Math.min(1, (g.s.time - pot.since) / GROW);
    if (cloud) swell(cloud, pot, t);
    if (!cloud || t === 1) growing.splice(n, 1);
  }
}
function swell(cloud: { position: Vec3; radius: number }, pot: Growing, t: number) {
  const e = t * (2 - t);
  cloud.radius = 0.8 + (pot.radius - 0.8) * e;
  cloud.position[1] = pot.ground + 0.3 + 0.7 * e;
}
