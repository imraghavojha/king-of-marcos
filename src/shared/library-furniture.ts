import type { CompiledBuilding, Furniture, Panel } from './city.ts';
import { panelCovers } from './city-load.ts';
import pieces from './library-furniture.json' with { type: 'json' };
import type { Vec3 } from './types.ts';

// Only the score of Quiet Floor draws these rooms. The other missions that load
// the same city tile get the normal library. See tests/missions/rooms-12.solids.ts.
export const libraryId = 26;
const attached = new WeakSet<CompiledBuilding>();
export function floorUnder(p: Panel, x: number, y: number, z: number) {
  if (p.kind !== 'floor' || Math.abs(p.center[1] + p.half[1] - y) > 0.12) return false;
  const c = Math.cos(p.yaw),
    s = Math.sin(p.yaw),
    dx = x - p.center[0],
    dz = z - p.center[2];
  return panelCovers(p, dx * c - dz * s, dx * s + dz * c);
}

export function libraryRooms(buildings: CompiledBuilding[]) {
  const b = buildings.find((b) => b.id === libraryId && b.name === 'Albert B. Alkek Library');
  if (!b || attached.has(b)) return;
  attached.add(b);
  const floors = b.panels.filter((p) => p.kind === 'floor');
  for (const list of pieces)
    for (const { kind, center, half, yaw } of list) {
      const [x, y, z] = center,
        owner = floors.find((p) => floorUnder(p, x, y - half[1], z));
      if (!owner) continue;
      const surface: Furniture['surface'] = /^(fireCan|copierDown|machines|stewPot)$/.test(kind) ? 'metal' : 'wood';
      (owner.furniture ??= []).push({ surface, center: center as Vec3, half: half as Vec3, yaw });
    }
}
