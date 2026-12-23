// Same surveyed world outline and surface as the Arba water renderer.
// The courtyard cut extends past the coping so cannot be used as the mask.
import site from '../../tools/city/heroes/arba-club/fixtures.json' with { type: 'json' };
const pool = site.waters.find((w) => w.kind === 'pool')!;
const edge = pool.outline!;
export const poolLevel = pool.y!;
const xs = edge.map((p) => p[0]),
  zs = edge.map((p) => p[1]);
const west = Math.min(...xs),
  east = Math.max(...xs),
  north = Math.min(...zs),
  south = Math.max(...zs);
export function inPool(x: number, z: number) {
  if (x < west || x > east || z < north || z > south) return false;
  let inside = false;
  for (let i = 0, j = edge.length - 1; i < edge.length; j = i++) {
    const a = edge[i],
      b = edge[j];
    if (a[1] > z !== b[1] > z && x < a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1])) inside = !inside;
  }
  return inside;
}
