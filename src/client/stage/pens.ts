import type { CompiledBuilding } from '../../shared/city.ts';
import type { World } from '../../sim/world.ts';
import type { Frame } from './score.ts';

/** How far the middle of a wall lies over the ground it was put on, see `planks` in src/sim/bosses/works.ts: 2.4 m over it, half a metre into it. */
const MIDDLE = 0.95;
/**
 * The timber walls round the lances on the field of mission 15. They are ordinary panels of the world and stop everybody, but the
 * city draws only its own houses: they stood there and nobody saw them. What is broken is drawn by the rubble of the city.
 */
export function pens(f: Pick<Frame, 'put'>, world: Pick<World, 'panelBase' | 'hp'>, structures: readonly CompiledBuilding[] = []) {
  for (const b of structures) {
    const base = b.name === 'Lances' ? world.panelBase(b.id) : undefined;
    if (base === undefined) continue;
    b.panels.forEach((p, k) => { if (world.hp[base + k] > 0) f.put(`pen/${b.id}/${k}`, 'boardWall', [p.center[0], p.center[1] - MIDDLE, p.center[2]], { yaw: p.yaw, far: 220 }); });
    // Right behind the front wall, which are the first two. Nobody can stand between them.
    const [l, r] = b.panels, yaw = l.yaw, back = 0.36;
    f.put(`pen/${b.id}/lances`, 'lanceRack', [(l.center[0] + r.center[0]) / 2 + Math.sin(yaw) * back, l.center[1] - MIDDLE, (l.center[2] + r.center[2]) / 2 + Math.cos(yaw) * back], { yaw, far: 220 });
  }
}
