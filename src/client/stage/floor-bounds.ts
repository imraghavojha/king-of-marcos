import * as T from 'three/webgpu';

/** Falling sections share positions with a whole building. Three's usual
 * sphere includes every vertex, even if no triangle of this part uses it.
 * The initial index contains every face that can return on a checkpoint. */
export function floorBounds(g: T.BufferGeometry) {
  const index = g.index, p = g.attributes.position;
  if (!index || index.count <= 3) { g.computeBoundingSphere(); return; }
  const box = new T.Box3(), point = new T.Vector3();
  for (let i = 0; i < index.count; i++) box.expandByPoint(point.fromBufferAttribute(p, index.getX(i)));
  const sphere = new T.Sphere();
  box.getCenter(sphere.center);
  let far = 0;
  for (let i = 0; i < index.count; i++) {
    point.fromBufferAttribute(p, index.getX(i));
    far = Math.max(far, point.distanceToSquared(sphere.center));
  }
  sphere.radius = Math.sqrt(far) + 0.025;
  g.boundingSphere = sphere;
}
