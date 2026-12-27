import type { Panel } from '../../../shared/city.ts';
import type { TierName, Vec3 } from '../../../shared/types.ts';
import { layerOf, UV_SCALE, type MeshData } from './mesh.ts';
import { seeded } from './wounds.ts';

// Cut the actual facade, including the window returns, cornice and arch stones.
// x,y are in the plane of the wall. z points inwards. The rest of each vertex
// stays in the building shader's units, so a new vertex samples the same texel.
type Vertex = number[];
type Face = Vertex[];
export interface Stone {
  first: number;
  end: number;
  center: Vec3;
  half: Vec3;
}
export interface Fracture extends MeshData {
  stones: Stone[];
  panel: number;
}
export function masonry(p: Panel) {
  return (p.kind === 'wall' || p.kind === 'parapet') && !p.pitch && ['limestone', 'brick', 'block', 'concrete', 'tiltUp', 'studBrick', 'studStone'].includes(p.build);
}

/** In the city worker. Each plane splits both the old faces and the caps of earlier cuts. */
export function fracture(m: MeshData, origin: Vec3, p: Panel, panel: number, tier: TierName): Fracture | null {
  const first = m.ranges[panel * 2],
    count = m.ranges[panel * 2 + 1];
  if (!count || count > 9000) return null;
  const [X, Y, Z] = p.center,
    c = Math.cos(p.yaw),
    s = Math.sin(p.yaw),
    depth = p.half[2];
  const read = (v: number) => {
    const x = m.position[3 * v] + origin[0] - X,
      z = m.position[3 * v + 2] + origin[2] - Z;
    return [
      x * c - z * s,
      m.position[3 * v + 1] + origin[1] - Y,
      x * s + z * c,
      m.normal[4 * v],
      m.normal[4 * v + 1],
      m.normal[4 * v + 2],
      m.uv[2 * v],
      m.uv[2 * v + 1],
      ...m.tint.subarray(4 * v, 4 * v + 4),
      ...m.info.subarray(4 * v, 4 * v + 4),
    ];
  };
  const faces: Face[] = [];
  for (let i = first; i < first + count; i += 3) {
    if (m.index[i] !== m.index[i + 1]) faces.push([read(m.index[i]), read(m.index[i + 1]), read(m.index[i + 2])]);
  }
  const random = seeded(panel * 7537 + 13),
    raw = layerOf('concreteBroken');
  const position: number[] = [],
    normal: number[] = [],
    uv: number[] = [],
    tint: number[] = [],
    info: number[] = [],
    index: number[] = [],
    stones: Stone[] = [];
  const world = (x: number, y: number, z: number): Vec3 => [X + x * c + z * s, Y + y, Z - x * s + z * c];
  const facing = p.build === 'limestone';
  // Even a shallow concrete parapet needs separate fractures. An area budget
  // alone can keep the whole five-metre span intact on Low.
  const concrete = p.build === 'concrete';
  const bed = -depth + 0.24;
  let front = -depth, back = depth, backing = false;
  const area = tier === 'high' ? 1.4 : tier === 'medium' ? 2.5 : 4;
  function split(list: Face[], level: number) {
    let x0 = Infinity,
      y0 = Infinity,
      z0 = Infinity,
      x1 = -Infinity,
      y1 = -Infinity,
      z1 = -Infinity;
    for (const f of list)
      for (const v of f) {
        x0 = Math.min(x0, v[0]);
        x1 = Math.max(x1, v[0]);
        y0 = Math.min(y0, v[1]);
        y1 = Math.max(y1, v[1]);
        z0 = Math.min(z0, v[2]);
        z1 = Math.max(z1, v[2]);
      }
    const w = x1 - x0,
      h = y1 - y0;
    if (!list.length) return;
    // A few large slabs alongside much smaller wedges. Stop at thin sections of the arch.
    const facingStone = facing && !backing;
    const fine = facingStone && Math.abs((y0 + y1) * 0.5 + 1.8) < 0.52;
    const small = w * h < area * (facingStone ? (fine ? 0.046 : 0.215) : concrete ? 0.12 : 1) * (0.3 + 2.8 * random() ** 2) || Math.min(w, h) < 0.13;
    const width = Math.max(w, h);
    const span = concrete ? (tier === 'low' ? 1.02 : 0.69) : 1.7;
    const compact = width <= (facing ? (backing ? 2.5 * (back - front) : 0.599) : span);
    if (level >= (facing ? 14 : 8) || (small && compact)) {
      const start = position.length / 3;
      // Clip planes cross the diagonals of the original triangles. Share the
      // resulting vertices within a stone only, retaining every hard edge and UV seam.
      const seen = new Map<string, number>();
      for (const f of list) {
        const corners: number[] = [];
        for (const v of f) {
          const key = v.map((n, i) => Math.round(i < 3 ? n * 1e5 : n)).join('/');
          let id = seen.get(key);
          if (id === undefined) {
            id = position.length / 3;
            seen.set(key, id);
            position.push(...world(v[0], v[1], v[2]));
            normal.push(Math.round(v[3]), Math.round(v[4]), Math.round(v[5]), 0);
            uv.push(Math.round(v[6]), Math.round(v[7]));
            tint.push(Math.round(v[8]), Math.round(v[9]), Math.round(v[10]), Math.round(v[11]));
            info.push(Math.round(v[12]), Math.round(v[13]), Math.round(v[14]), Math.round(v[15]));
          }
          corners.push(id);
        }
        for (let i = 2; i < corners.length; i++) index.push(corners[0], corners[i - 1], corners[i]);
      }
      stones.push({ first: start, end: position.length / 3, center: world((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), half: [w / 2, h / 2, (z1 - z0) / 2] });
      return;
    }
    const angle = (w > h * (0.8 + random() * 0.4) ? 0 : Math.PI / 2) + (random() - 0.5) * (facingStone && level < 5 ? 0.24 : 0.95);
    const a = Math.cos(angle),
      b = Math.sin(angle),
      offset = a * (x0 + w * (0.29 + random() * 0.42)) + b * (y0 + h * (0.29 + random() * 0.42));
    const left: Face[] = [],
      right: Face[] = [];
    for (const face of list) {
      const lo: Face = [],
        hi: Face = [],
        edge: Face = [];
      let prev = face[face.length - 1],
        d = prev[0] * a + prev[1] * b - offset;
      for (const v of face) {
        const e = v[0] * a + v[1] * b - offset;
        if (d < 0 !== e < 0) {
          const t = d / (d - e),
            cross = prev.map((n, i) => n + (v[i] - n) * t);
          lo.push(cross);
          hi.push(cross);
          edge.push(cross);
        }
        (e < 0 ? lo : hi).push(v);
        prev = v;
        d = e;
      }
      if (lo.length >= 3) left.push(lo);
      if (hi.length >= 3) right.push(hi);
      // Only extrude the front skin at wall depth, never the overlaid trim or an earlier cap.
      // This follows the *drawn* opening, even where the collision opening is rectangular.
      if (edge.length !== 2 || !face.every((v) => Math.abs(v[2] - front) < 0.005)) continue;
      const [u, v] = edge,
        sign = (v[1] - u[1]) * a - (v[0] - u[0]) * b;
      const cap = (q: Vertex, z: number, k: number) => [
        q[0],
        q[1],
        z,
        127 * k * c * a,
        127 * k * b,
        -127 * k * s * a,
        (64 + 2 * (q[1] * a - q[0] * b)) * UV_SCALE,
        (64 + 2 * z) * UV_SCALE,
        ...[8, 9, 10].map((i) => Math.min(246, q[i] * 0.72 + 78)),
        raw,
        235,
        22,
        0,
        0,
      ];
      for (const k of [1, -1]) {
        const f = [cap(u, front, k), cap(v, front, k), cap(v, back, k), cap(u, back, k)];
        (k > 0 ? left : right).push(sign * k > 0 ? f : f.reverse());
      }
    }
    split(left, level + 1);
    split(right, level + 1);
  }
  // Keep the original outside surface and returns. Slice the returns at
  // the mortar bed and use the front triangles again, with opposite winding,
  // to close both skins. This keeps the arch open all the way through.
  if (facing && depth >= 0.24) {
    const skin: Face[] = [], core: Face[] = [], brick = layerOf('brickOld');
    for (const face of faces) {
      const outer: Face = [], inner: Face = [];
      let prev = face[face.length - 1];
      for (const v of face) {
        if ((v[2] < bed) !== (prev[2] < bed)) {
          const t = (bed - prev[2]) / (v[2] - prev[2]);
          const cross = prev.map((n, i) => n + t * (v[i] - n));
          outer.push(cross);
          inner.push(cross);
        }
        (v[2] < bed ? outer : inner).push(v);
        prev = v;
      }
      if (outer.length >= 3) skin.push(outer);
      if (inner.length >= 3) core.push(inner);
      if (!face.every(v => Math.abs(v[2] + depth) < 0.005)) continue;
      const lining = (v: Vertex, out: boolean) => {
        const k = out ? -127 : 127;
        return [v[0], v[1], bed, k * s, 0, k * c,
          (64 + 1.65 * v[0]) * UV_SCALE, (64 + 1.65 * v[1]) * UV_SCALE,
          ...(out ? [172, 117, 86, brick] : [202, 188, 160, raw]), 230, 18, 0, 0];
      };
      skin.push(face.map(v => lining(v, false)).reverse());
      core.push(face.map(v => lining(v, true)));
    }
    back = bed;
    split(skin, 0);
    front = bed;
    back = depth;
    backing = true;
    split(core, 0);
  } else split(faces, 0);
  if (!stones.length || position.length > 150000) return null;
  return {
    panel,
    stones,
    position: Float32Array.from(position),
    normal: Int8Array.from(normal),
    uv: Uint16Array.from(uv),
    tint: Uint8Array.from(tint),
    info: Uint8Array.from(info),
    index: Uint32Array.from(index),
    ranges: new Uint32Array(),
  };
}
