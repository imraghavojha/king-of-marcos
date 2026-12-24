import { FLOAT, TALL, type Dive } from '../shared/dive.ts';
import { hurt } from './combat.ts';
import type { Game } from './index.ts';

declare module './world.ts' {
  interface World {
    /** Set by installDive(). */
    dive?: Dive;
    waterHeight(x: number, z: number, y?: number): number;
  }
}

// What being under water means for everybody else. How a diver moves and breathes is src/shared/dive.ts. See DIVING.md.

/** Health a second without air, in blows of 5. */
export const DROWN = 10;

export function diveTick(g: Game) {
  for (const p of g.s.players) {
    if (p.vehicle !== null || p.stance === 'dead') {
      delete p.under;
      delete p.air;
    }
    // In other hands, or carried off by the water: that has its own rules.
    if (p.under && p.stunt) delete p.under;
    if (p.under && p.air === 0 && p.health > 0 && g.s.time % 15 === 0) hurt(g, p, DROWN / 2, p.position);
  }
}

/** Metres of water between the surface and the highest part of a diver. */
const covered = (g: Game, [x, y, z]: readonly number[]) => (g.world.dive ? g.world.waterHeight(x, z, y + FLOAT / 2) - y - TALL : 0);
/**
 * Runs a part of the tick as if whoever is under water, and deeper than `deep`, were not there. For all of the army somebody without
 * health is nobody: he is not seen, not aimed at, not walked to and not hit. So nothing in its files has to know about water.
 */
export function unseen(g: Game, deep: number, run: (g: Game) => void) {
  if (!g.world.dive) return run(g);
  const gone = g.s.players.filter((p) => p.under && p.health > 0 && covered(g, p.position) >= deep), health = gone.map((p) => p.health);
  for (const p of gone) p.health = 0;
  run(g);
  gone.forEach((p, k) => (p.health = health[k]));
}
