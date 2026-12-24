import { handling, type DrivingState } from '../shared/vehicle.ts';
import type { World } from './world.ts';

/**
 * Something heavy hits a wall. Asks `gives` for every panel in front of it whether that panel gives way to so much, and takes from
 * its speed what the hole has cost. The server breaks the wall. The driver's own machine only expects it, see client/core/mirror.ts.
 */
export function ram(W: World, v: DrivingState, dx: number, dz: number, gives: (panel: number, force: number) => boolean) {
  const h = handling[v.kind], p = v.position, sign = Math.sign(v.speed);
  for (const offset of [0, -0.8 * h.width, 0.8 * h.width]) {
    const j = W.ray(p[0] - dz * offset, p[1] + 0.7, p[2] + dx * offset, dx * sign, 0, dz * sign, h.length + 1.5);
    if (j < 0) continue;
    const { panel } = W.boxes[j], loss = panel.surface === 'glass' ? 0.96 : panel.kind === 'rail' || panel.surface === 'wood' ? 0.86 : 0.66;
    if (!gives(j, v.speed * v.speed)) continue;
    v.health = Math.max(0, v.health - Math.abs(v.speed) * (1 - loss) * 3);
    v.speed *= loss;
  }
}
