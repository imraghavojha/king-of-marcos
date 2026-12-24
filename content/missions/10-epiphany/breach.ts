import type { Vec3 } from '../../../src/shared/types.ts';
import type { MissionContext } from '../../../src/sim/mission.ts';
import { host } from '../06-home-court/host.ts';

/** Takes down the wall pieces standing at these points. Panel numbers change whenever a block is rebuilt, positions do not. */
export function breach(c: MissionContext, points: Vec3[]): number {
  const g = host(c), w = g.world, hit = new Map<number, number[]>();
  for (const q of w.boxes) {
    const [x, y, z] = q.panel.center;
    if (q.panel.kind !== 'wall' && q.panel.kind !== 'parapet' && q.panel.build !== 'drywall') continue;
    if (points.some((p) => Math.hypot(p[0] - x, p[2] - z) < 0.6 && Math.abs(p[1] - y) < 1)) hit.set(q.b, [...(hit.get(q.b) ?? []), q.id]);
  }
  for (const [building, panels] of hit) c.act({ collapse: building, panels });
  return [...hit.values()].flat().length;
}
