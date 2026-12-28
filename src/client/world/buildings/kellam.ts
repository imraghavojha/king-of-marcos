import { layerOf, UV_SCALE, type MeshData } from './mesh.ts';

// The office on eight was packed with the whiteboard, ORBIT stand and pot in the landing
// zone. Move them behind the desks, as in jc-kellam/offices.mjs, until the
// next city bake. The same pass handles the false doors on nine.
const c = Math.cos(2.509524), s = Math.sin(2.509524);
export const landingSlabs = [1197, 1205, 1206, 1299];
export function clearLanding(p: Float32Array | Int16Array, index: Uint32Array, first: number, count: number, panel: number) {
  if (!landingSlabs.includes(panel)) return;
  // Full meshes are relative to Kellam. The compact tile stores 1/128 m
  // relative to the corner (128, 0, 0) of the square containing these props.
  const tile = p instanceof Int16Array, scale = tile ? 128 : 1;
  if (panel === 1299) {
    // In the packed tower the two decorative lift fronts on nine are
    // part of the floor, with no wall or shaft behind them. Keep the
    // slab and its ranges intact. The working lift on 3–5 is separate.
    const inFront = (v: number) => {
      const j = v * (tile ? 10 : 3), h = p[j + 1] / scale - (tile ? -3.73 : 30.23);
      const x = p[j] / scale - (tile ? 13.855 : 0), z = p[j + 2] / scale - (tile ? 59.71 : 0);
      return h >= -0.01 && h < 2.73 && Math.abs(x*c - z*s + 3) < 1.7 && Math.abs(-x*s - z*c + 0.95) < 0.22;
    };
    for (let k = first; k + 2 < first + count; k += 3) {
      if (inFront(index[k]) && inFront(index[k + 1]) && inFront(index[k + 2])) index[k + 1] = index[k + 2] = index[k];
    }
    return;
  }
  const dx = tile ? Math.round(-6 * s * scale) : -6 * s, dz = tile ? Math.round(-6 * c * scale) : -6 * c;
  let moved = false;
  for (let i = first; i < first + count; i++) {
    const j = index[i] * (tile ? 10 : 3), h = p[j + 1] / scale - (tile ? -7.39 : 26.57);
    if (h < -0.01 || h > 2.23) continue;
    const X = p[j] / scale - (tile ? 13.855 : 0), Z = p[j + 2] / scale - (tile ? 59.71 : 0);
    const x = X * c - Z * s, y = -X * s - Z * c;
    if (panel === 1197 ? Math.abs(x + 3) > 1.14 || Math.abs(y - 4.35) > 0.33
      : panel === 1205 ? Math.abs(x - 2.26) > 0.52 || Math.abs(y - 5) > 0.23
                      : Math.hypot(x - 4.75, y - 4.73) > 0.65) continue;
    // A shared corner is outside the old footprint on its next visit.
    p[j] += dx;
    p[j + 2] += dz;
    moved = true;
  }
  if (moved) return { dx: dx / scale, dz: dz / scale };
}

// A slab in the packed tower has its own UV origin. The grid of suspension rails and
// the carpet run straight through the office, including where slabs are later torn away.
const ceiling = layerOf('ceilingTile'), carpet = layerOf('carpet');
export function lineUpFinishes(m: MeshData) {
  for (let i = 0; i < m.tint.length; i += 4) {
    const layer = m.tint[i + 3];
    if (layer === ceiling ? m.normal[i + 1] > -126 : layer !== carpet || m.normal[i + 1] < 126) continue;
    const v = i / 4, x = m.position[v * 3], z = m.position[v * 3 + 2];
    m.uv[2 * v] = Math.round((128 + c * x - s * z) * UV_SCALE);
    m.uv[2 * v + 1] = Math.round((128 - s * x - c * z) * UV_SCALE);
  }
}

// The workstation's steel cap covers its top. A kick rail closes the gap at
// the floor. Reuse the two hidden horizontal faces for the two sides of that
// rail so each divider keeps its twelve triangles and its original footprint.
const cloth = layerOf('canvas'), steel = layerOf('steel');
export function finishDividers(m: MeshData) {
  const { position, tint, normal, uv } = m;
  const length = (v: number) => {
    const a = 3 * v;
    return Math.hypot(position[a + 3] - position[a], position[a + 5] - position[a + 2]);
  };
  const metal = (i: number) => tint.set([82, 79, 72, steel], 4 * i);
  let changed = 0;
  // Draw.box in theatre-center/kit.mjs stores four independent vertices per face.
  for (let v = 0; v + 24 <= position.length / 3; v++) {
    if (tint[v * 4 + 3] !== cloth || normal[v * 4 + 1] !== -127 || normal[(v + 4) * 4 + 1] !== 127) continue;
    const bottom = position[3 * v + 1], h = position[3 * (v + 4) + 1] - bottom;
    const back = Math.abs(h - 1.63) < 0.002, side = Math.abs(h - 1.67) < 0.002;
    if (!back && !side) continue;
    if (Math.abs(length(v) - (back ? 1.91 : 0.065)) > 0.003 || Math.abs(length(v + 1) - (back ? 0.074 : 1.34)) > 0.003) continue;
    let complete = true;
    for (let i = v; i < v + 24; i++) if (tint[4 * i + 3] !== cloth || (i >= v + 8 && normal[4 * i + 1] !== 0)) { complete = false; break; }
    if (!complete) continue;
    const floor = bottom - (back ? 0.027 : 0.005), lip = floor + 0.115;
    for (const shift of [0, 4]) {
      const panel = v + (back ? 8 : 12) + 2 * shift, end = v + (back ? 12 : 8) + 2 * shift;
      for (let k = 0; k < 4; k++) {
        const a = panel + k, b = v + shift + k;
        metal(end + k); metal(b);
        position.set(position.subarray(3 * a, 3 * a + 3), 3 * b);
        position[3 * b + 1] = k < 2 ? floor : lip;
        normal.set(normal.subarray(4 * a, 4 * a + 4), 4 * b);
        uv[2 * b] = uv[2 * a]; uv[2 * b + 1] = k < 2 ? 0 : Math.round(0.115 * UV_SCALE);
        if (k < 2) {
          position[3 * (end + k) + 1] = floor;
          position[3 * a + 1] = lip;
          // Deepest shade at the foot where the cloth tucks into the channel.
          for (let c = 0; c < 3; c++) tint[4 * a + c] = Math.round(tint[4 * a + c] * 0.78);
        }
      }
    }
    changed++; v += 23;
  }
  return changed;
}
