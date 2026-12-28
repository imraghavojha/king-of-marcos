import type { MeshData } from './mesh.ts';

/** A moving section of a landmark gets a private copy of the building.
 * The worker marks panels that stay behind with triples of zero indices.
 * Keep the original vertex IDs for glass, cracks and checkpoint restores,
 * but submit only the surviving triangles, in their original order. */
export function trimPart(mesh: Pick<MeshData, 'index' | 'ranges'>): void {
  const { index, ranges } = mesh;
  const start = new Uint32Array(index.length / 3 + 1);
  let used = 0;
  for (let i = 0; i < index.length; i += 3) {
    start[i / 3] = used;
    const a = index[i], b = index[i + 1], c = index[i + 2];
    if (a === 0 && b === 0 && c === 0) continue;
    index[used++] = a; index[used++] = b; index[used++] = c;
  }
  if (used === index.length) return;
  start[index.length / 3] = used;
  for (let i = 0; i < ranges.length; i += 2) {
    const first = ranges[i], end = first + ranges[i + 1];
    ranges[i] = start[first / 3];
    ranges[i + 1] = start[end / 3] - ranges[i];
  }
  // The first opaque layer signals the handover after an actual draw.
  // An entirely blank layer still needs that signal and its original bounds.
  mesh.index = index.subarray(0, Math.max(used, 3));
}
