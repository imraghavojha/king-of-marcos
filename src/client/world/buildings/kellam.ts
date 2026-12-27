// The office on eight was packed with the ORBIT stand and pot in the landing
// zone. Move them behind the desks, as in jc-kellam/offices.mjs, until the
// next city bake. Only these two slab interiors carry the old furniture.
const c = Math.cos(2.509524), s = Math.sin(2.509524);
export const landingSlabs = [1205, 1206];
export function clearLanding(p: Float32Array | Int16Array, index: Uint32Array, first: number, count: number, panel: number) {
  if (!landingSlabs.includes(panel)) return;
  // Full meshes are relative to Kellam. The compact tile stores 1/128 m
  // relative to the corner (128, 0, 0) of the square containing these props.
  const tile = p instanceof Int16Array, scale = tile ? 128 : 1;
  const dx = tile ? Math.round(-6 * s * scale) : -6 * s, dz = tile ? Math.round(-6 * c * scale) : -6 * c;
  let moved = false;
  for (let i = first; i < first + count; i++) {
    const j = index[i] * (tile ? 10 : 3), h = p[j + 1] / scale - (tile ? -7.39 : 26.57);
    if (h < -0.01 || h > 2.23) continue;
    const X = p[j] / scale - (tile ? 13.855 : 0), Z = p[j + 2] / scale - (tile ? 59.71 : 0);
    const x = X * c - Z * s, y = -X * s - Z * c;
    if (panel === 1205 ? Math.abs(x - 2.26) > 0.52 || Math.abs(y - 5) > 0.23
                      : Math.hypot(x - 4.75, y - 4.73) > 0.65) continue;
    // A shared corner is outside the old footprint on its next visit.
    p[j] += dx;
    p[j + 2] += dz;
    moved = true;
  }
  if (moved) return { dx: dx / scale, dz: dz / scale };
}
