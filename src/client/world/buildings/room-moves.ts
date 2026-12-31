import { moves, type Move } from '../../../shared/room-moves.ts';
import type { MeshData } from './mesh.ts';
import type { Vec3 } from '../../../shared/types.ts';

/** Apply the same doorway adjustment to a packed panel as to its collision box.
 * An ordinary floor owns only its slab and one generated group. For batched hero
 * meshes the old oriented bounds select the individual seat, legs and back. */
function moveRange(
  position: Float32Array | Int16Array,
  index: Uint32Array,
  first: number,
  count: number,
  origin: Vec3,
  row: Move,
  moved: Set<number>,
) {
  const ordinary = row.length <= 4,
    stride = position instanceof Int16Array ? 10 : 3,
    scale = stride === 10 ? 128 : 1;
  const [, , x, y, z, a, h, d, yaw, top] = row,
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  const bottom = ordinary ? row[1] / 128 : y - h,
    dx = row[ordinary ? 2 : 10],
    dz = row[ordinary ? 3 : 11];
  const selected = new Set<number>();
  for (let i = first; i < first + count; i += 3) {
    const u = index[i] * stride,
      v = index[i + 1] * stride,
      w = index[i + 2] * stride;
    const Y = origin[1] + (position[u + 1] + position[v + 1] + position[w + 1]) / (3 * scale);
    if (Y <= bottom + 0.008) continue;
    if (!ordinary) {
      if (Y > top + 0.04) continue;
      const X = origin[0] + (position[u] + position[v] + position[w]) / (3 * scale) - x;
      const Z = origin[2] + (position[u + 2] + position[v + 2] + position[w + 2]) / (3 * scale) - z;
      if (Math.abs(X * c - Z * s) > a + 0.07 || Math.abs(X * s + Z * c) > d + 0.07) continue;
    }
    if (dx === undefined) {
      index[i + 1] = index[i + 2] = index[i];
      continue;
    }
    selected.add(u);
    selected.add(v);
    selected.add(w);
  }
  for (const offset of selected)
    if (!moved.has(offset)) {
      position[offset] += dx * scale;
      position[offset + 2] += dz * scale;
      moved.add(offset);
    }
}

export function moveInterior(id: number, build: string | undefined, mesh: MeshData, origin: Vec3) {
  const plan = moves[id];
  if (!plan || plan.seed !== build) return;
  for (const row of plan.changes) {
    const at = row[0] * 2;
    moveRange(mesh.position, mesh.index, mesh.ranges[at], mesh.ranges[at + 1], origin, row, new Set());
  }
}

interface Square {
  i: number;
  j: number;
  sections: [number, number][];
}
export function moveBaked(squares: Square[], vertices: Uint8Array, index: Uint32Array, runs: Uint32Array, clusters: Float32Array) {
  const position = new Int16Array(vertices.buffer, vertices.byteOffset, vertices.byteLength / 2);
  const moved = new Set<number>();
  for (let i = 0; i < runs.length; i += 3) {
    const plan = moves[runs[i] >>> 16];
    if (!plan) continue;
    const panel = runs[i] & 65535,
      first = runs[i + 1];
    for (const row of plan.changes)
      if (row[0] === panel) {
        for (const square of squares) {
          const [start, n] = square.sections[2];
          for (let j = start * 8; j < (start + n) * 8; j += 8) {
            if (first < clusters[j] || first >= clusters[j] + clusters[j + 1]) continue;
            moveRange(position, index, first, runs[i + 2], [square.i * 64, 0, square.j * 64], row, moved);
            const dx = row[row.length <= 4 ? 2 : 10] ?? 0,
              dz = row[row.length <= 4 ? 3 : 11] ?? 0;
            clusters[j + 2] += Math.min(0, dx);
            clusters[j + 4] += Math.min(0, dz);
            clusters[j + 5] += Math.max(0, dx);
            clusters[j + 7] += Math.max(0, dz);
          }
        }
      }
  }
}
