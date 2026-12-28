import * as T from 'three/webgpu';
import { Layer } from '../../render/shadows.ts';

export interface OutfitPart { mesh: T.SkinnedMesh; shape: T.BufferGeometry; hair?: boolean; soles?: T.BufferAttribute | null }

/** The dressed outline at a fixed detail, on the same bones as the colour
 * meshes. Collect only referenced corners. Facial expressions and cloth
 * creases do not need their own vertex streams in each depth pass. */
export function dressedShadow(parts: OutfitPart[], skeleton: T.Skeleton) {
  const indices: number[] = [], position: number[] = [], joints: number[] = [], weights: number[] = [];
  const v = new T.Vector3(), normal = new T.Vector3();
  for (const { mesh, shape, hair, soles } of parts) {
    const index = shape.index;
    if (!index?.count || !mesh.castShadow) continue;
    const { position: p, normal: n, skinIndex, skinWeight } = shape.attributes;
    const remap = new Uint32Array(p.count);
    const add = (a: number) => {
      if (!remap[a]) {
        remap[a] = position.length / 3 + 1;
        v.fromBufferAttribute(p, a);
        // The normal on a hair card follows the skull. Keep the same
        // centimetre of relief as the strand material. Leave soles alone.
        if (v.y > 0.1) v.addScaledVector(normal.fromBufferAttribute(n, a).normalize(), hair ? -0.01 : -0.002);
        position.push(v.x, v.y, v.z);
        for (let k = 0; k < 4; k++) {
          joints.push(skinIndex.getComponent(a, k));
          weights.push(Math.round(255 * skinWeight.getComponent(a, k)));
        }
      }
      indices.push(remap[a] - 1);
    };
    for (let i = 0; i < index.count; i++) add(index.getX(i));
    // Without shoes the coarse body rounds off the heel and toes. Keep
    // the contact faces from the fitted body, using the same bone weights.
    if (soles) for (let i = 0; i < soles.count; i += 3) {
      const a = soles.getX(i), b = soles.getX(i + 1), c = soles.getX(i + 2);
      if (Math.min(p.getY(a), p.getY(b), p.getY(c)) >= 0.006) continue;
      add(a); add(b); add(c);
    }
    mesh.castShadow = false;
  }
  if (!indices.length) return;
  const g = new T.BufferGeometry();
  g.setIndex(indices);
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  g.setAttribute('skinIndex', new T.Uint32BufferAttribute(joints, 4));
  g.setAttribute('skinWeight', new T.Uint8BufferAttribute(weights, 4, true));
  g.boundingSphere = new T.Sphere(new T.Vector3(0, 0.9, 0), 1.7);
  const depth = new T.SkinnedMesh(g, new T.MeshBasicNodeMaterial());
  depth.name = 'player shadow';
  depth.bindMode = T.DetachedBindMode;
  depth.bind(skeleton, new T.Matrix4());
  depth.boundingSphere = g.boundingSphere.clone();
  depth.layers.set(Layer.shadowOnly);
  depth.castShadow = true;
  return depth;
}

export function releaseShadow(mesh: ReturnType<typeof dressedShadow>): void {
  if (!mesh) return;
  mesh.removeFromParent();
  mesh.geometry.dispose();
  mesh.material.dispose();
}
