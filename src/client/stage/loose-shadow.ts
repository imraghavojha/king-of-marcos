import * as T from 'three/webgpu';
import { Layer } from '../render/shadows.ts';

/** Sliding furniture has a separate pose and a separate lens mask per item.
 * The shadows need only the triangles. Move them once for all lamps and sun
 * views. Positions are relative to the same parent as the individual meshes. */
export function looseShadow(items: T.Mesh[], parent: T.Group): () => void {
  const g = new T.BufferGeometry(), indices: number[] = [];
  let count = 0;
  for (const item of items) {
    const index = item.geometry.index!;
    if (!item.geometry.boundingSphere) item.geometry.computeBoundingSphere();
    for (let i = 0; i < index.count; i++) indices.push(count + index.getX(i));
    count += item.geometry.attributes.position.count;
    item.castShadow = false;
  }
  const xyz = new Float32Array(count * 3), position = new T.BufferAttribute(xyz, 3);
  g.setAttribute('position', position);
  g.setIndex(indices);
  const shade = new T.Mesh(g, new T.MeshBasicNodeMaterial());
  shade.name = 'Loose furniture shadows';
  shade.matrixAutoUpdate = false;
  shade.layers.set(Layer.shadowOnly);
  shade.castShadow = true;
  parent.add(shade);

  const box = new T.Box3(), bounds = new T.Box3(), sphere = new T.Sphere();
  g.boundingSphere = new T.Sphere();
  return () => {
    box.makeEmpty();
    let at = 0;
    for (const item of items) {
      const source = item.geometry.attributes.position.array, m = item.matrix.elements;
      if (!item.visible) {
        // Degenerate triangles keep the offsets of all the other items.
        xyz.fill(0, at, at + source.length);
        at += source.length;
        continue;
      }
      sphere.copy(item.geometry.boundingSphere!).applyMatrix4(item.matrix);
      box.union(sphere.getBoundingBox(bounds));
      for (let i = 0; i < source.length; i += 3) {
        const x = source[i], y = source[i + 1], z = source[i + 2];
        xyz[at++] = m[0]*x + m[4]*y + m[8]*z + m[12];
        xyz[at++] = m[1]*x + m[5]*y + m[9]*z + m[13];
        xyz[at++] = m[2]*x + m[6]*y + m[10]*z + m[14];
      }
    }
    shade.visible = !box.isEmpty();
    if (shade.visible) {
      box.getBoundingSphere(g.boundingSphere!);
      position.needsUpdate = true;
    }
  };
}
