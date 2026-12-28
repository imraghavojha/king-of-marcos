import type * as THREE from 'three/webgpu';

// Only the flat faces have enough identical corners to justify an index.
// Keep the original order and all breaks in the normals or the paint.
export function indexFaces(g: THREE.BufferGeometry) {
  const { position: p, normal: n, own: c } = g.attributes;
  const first = new Map<string, number>(), indices: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const key = [p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), c.getX(i), c.getY(i), c.getZ(i), c.getW(i)].join();
    let index = first.get(key);
    if (index === undefined) { first.set(key, i); index = i; }
    indices.push(index);
  }
  if (first.size < 0.75 * p.count) g.setIndex(indices);
}
