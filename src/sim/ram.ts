import { hasTyres, heft } from '../shared/car.ts';
import { handling, type DrivingState } from '../shared/vehicle.ts';
import type { World } from './world.ts';

/**
 * Something heavy hits a wall. Asks `gives` for every panel in front of it whether that panel gives way to so much, and takes from
 * its speed what the hole has cost. The server breaks the wall. The driver's own machine only expects it, see client/core/mirror.ts.
 */
export function ram(W: World, v: DrivingState, dx: number, dz: number, gives: (panel: number, force: number) => boolean) {
  const h = handling[v.kind], p = v.position, sign = Math.sign(v.speed);
  if (hasTyres(v.kind)) return plough(W, v, dx, dz, sign, gives);
  for (const offset of [0, -0.8 * h.width, 0.8 * h.width]) {
    const j = W.ray(p[0] - dz * offset, p[1] + 0.7, p[2] + dx * offset, dx * sign, 0, dz * sign, h.length + 1.5);
    if (j < 0) continue;
    const { panel } = W.boxes[j], loss = panel.surface === 'glass' ? 0.96 : panel.kind === 'rail' || panel.surface === 'wood' ? 0.86 : 0.66;
    if (!gives(j, v.speed * v.speed)) continue;
    v.health = Math.max(0, v.health - Math.abs(v.speed) * (1 - loss) * 3);
    v.speed *= loss;
  }
}

/** Joules that a point of health of a wall costs, and the share of its weight that has to be pushed along before it lets go. */
const TOUGH = 40, SHARE = 0.5;
/** What a front does to a wall, against one point of it. The cars without tyres struck three times, with three rays: walls count on that. */
const FRONT = 3;
/**
 * The same for a car with tyres: everything its front meets, over its whole width, one after the other, as long as it breaks. What it
 * costs is what it weighs and how strong it was: planks hardly anything, a brick wall a third of the speed of a pickup, concrete all of it.
 */
function plough(W: World, v: DrivingState, dx: number, dz: number, sign: number, gives: (panel: number, force: number) => boolean) {
  const h = handling[v.kind], p = v.position, m = heft(v), reach = sign * (h.length - h.width), slip = v.slip ?? 0;
  const x = p[0] + dx * (reach + v.speed / 30) - (dz * slip) / 30, z = p[2] + dz * (reach + v.speed / 30) + (dx * slip) / 30;
  for (let n = 0; n < 16 && Math.abs(v.speed) > 3; n++) {
    if (!W.blocked(x, p[1], z, h.width + 0.06, 1.5, true) || W.stopped < 0) return;
    const j = W.stopped, { panel } = W.boxes[W.boxes[W.stopped].panel.furnishing ? W.boxes[W.stopped].owner : W.stopped], strong = Math.max(0, Math.min(1e5, W.hp[W.boxes[j].panel.furnishing ? W.boxes[j].owner : j]));
    // Twice the weight does not break twice as much, it breaks a little more.
    if (!gives(j, FRONT * v.speed * v.speed * Math.sqrt(m / 2050))) return;
    const before = Math.abs(v.speed), left = Math.sqrt(Math.max(0, before * before - (2 * strong * TOUGH) / m)) * (m / (m + SHARE * Math.min(3000, panel.mass || 20)));
    v.health = Math.max(0, v.health - (before - left) * (panel.surface === 'glass' ? 1 : 3));
    v.speed = sign * left;
    v.slip = slip * (left / before);
  }
}
