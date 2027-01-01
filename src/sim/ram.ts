import { hasTyres, heft } from '../shared/car.ts';
import type { DrivingState } from '../shared/vehicle.ts';
import type { World } from './world.ts';

/** Joules that a point of health of a wall costs, and the share of its weight that has to be pushed along before it lets go. */
const TOUGH = 40, SHARE = 0.5;
/** What a front does to a wall, against one point of it. */
const FRONT = 3;
/** Boards with so much health a horse breaks with its breast, as in horse.ts. What is stronger stops it: one galloped through the wall of a house and stood in the bedroom. */
export const LIGHT = 60;
/**
 * Something heavy runs into walls: `panels` is what it touches, by the engine. Asks `gives` for each whether it gives way to so much, and takes from its speed what
 * the hole has cost. The server breaks the wall. The driver's own machine only expects it, see client/core/mirror.ts.
 */
export function ram(W: World, v: DrivingState, panels: readonly number[], gives: (panel: number, force: number) => boolean) {
  const tyres = hasTyres(v.kind), m = tyres ? heft(v) : 0, sign = Math.sign(v.speed);
  for (const j of panels) {
    if (Math.abs(v.speed) <= 3) return;
    const own = W.boxes[W.boxes[j].owner].panel.furnishing ? W.boxes[j].owner : j, { panel } = W.boxes[own], before = Math.abs(v.speed);
    if (!tyres) {
      if (v.kind === 'horse' && !(panel.kind === 'rail' && panel.surface === 'wood' && panel.health <= LIGHT)) continue;
      const loss = panel.surface === 'glass' ? 0.96 : panel.kind === 'rail' || panel.surface === 'wood' ? 0.86 : 0.66;
      // Its bumper is broad, and strikes with all of it.
      for (let n = 0; n < FRONT; n++) {
        if (!gives(j, v.speed * v.speed)) continue;
        v.health = Math.max(0, v.health - before * (1 - loss) * 3);
        v.speed *= loss;
        break;
      }
      continue;
    }
    // Everything its front meets, one after the other, as long as it breaks. What that costs is what it weighs and how strong it was: planks hardly anything, a brick
    // wall a third of the speed of a pickup, concrete all of it. Twice the weight does not break twice as much, it breaks a little more.
    const strong = panel.tips ? panel.mass : Math.max(0, Math.min(1e5, W.hp[own]));
    if (!gives(j, FRONT * v.speed * v.speed * Math.sqrt(m / 2050))) continue;
    const left = Math.sqrt(Math.max(0, before * before - (2 * strong * TOUGH) / m)) * (m / (m + SHARE * Math.min(3000, panel.mass || 20)));
    v.health = Math.max(0, v.health - (before - left) * (panel.surface === 'glass' ? 1 : 3));
    v.slip = (v.slip ?? 0) * (left / before);
    v.speed = sign * left;
  }
}
