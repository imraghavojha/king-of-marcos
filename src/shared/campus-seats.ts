import seats from './campus-seats.json' with { type: 'json' };
import type { CompiledBuilding, Furniture } from './city.ts';
import type { Vec3 } from './types.ts';

// The same local placements drive decor.mjs and the prediction and authority worlds.
type Place = [id: number, x: number, y: number, z: number, angle: number, kind: string];
export function places(slug: keyof typeof seats) {
  return (seats[slug]?.rows as Place[]) ?? [];
}

const done = new WeakSet<CompiledBuilding>();
export function campusSeats(buildings: CompiledBuilding[], mission: string) {
  const slug = mission === '12-quiet-floor' ? 'alkek' : mission === '13-bus-loop' ? 'lbj-center' : undefined;
  if (!slug) return;
  const site = seats[slug],
    b = buildings.find((b) => b.name === site.name);
  if (!b || done.has(b)) return;
  done.add(b);
  const c = Math.cos(site.yaw),
    s = Math.sin(site.yaw);
  for (const [id, x, y, z, a, kind] of places(slug)) {
    const p = b.panels[id],
      yaw = a + site.yaw;
    if (!p) continue;
    function add(h: number, half: Vec3, surface: Furniture['surface'], offset = 0) {
      const center: Vec3 = [
        site.origin[0] + c * x - s * y + Math.sin(yaw) * offset,
        z + h,
        site.origin[2] - s * x - c * y + Math.cos(yaw) * offset,
      ];
      (p.furniture ??= []).push({ center, half, yaw, surface });
    }
    if (kind === 'monitor') {
      add(1.073, [0.28, 0.172, 0.04], 'metal');
      continue;
    }
    const theatre = kind === 'theatre';
    // Alkek already packs the 46 cm solid bench under each theatre row.
    if (!theatre || slug !== 'alkek') add(0.25, theatre ? [0.307, 0.25, 0.26] : [0.227, 0.245, 0.22], 'cloth');
    add(theatre ? 0.812 : 0.716, theatre ? [0.287, 0.34, 0.105] : [0.22, 0.193, 0.055], 'cloth', theatre ? 0.187 : 0.206);
  }
}
