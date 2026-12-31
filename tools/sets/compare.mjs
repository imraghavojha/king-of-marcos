// Each triangle and solid is measured in world metres. Use local bounds only for
// the broad phase. A doorway and the centre of an empty tent must stay empty.
import { Box3, Matrix4, Vector3, Triangle, Euler, Quaternion } from 'three';
import { STEP } from '../../src/shared/over.ts';

export const pose = (at, yaw = 0, pitch = 0, roll = 0, size = 1) =>
  new Matrix4().compose(
    new Vector3(...at),
    new Quaternion().setFromEuler(new Euler(pitch, yaw, roll, 'YXZ')),
    new Vector3().setScalar(size),
  );
export function body(key, half, matrix, more = {}) {
  const box = new Box3(new Vector3(...half).negate(), new Vector3(...half));
  return { key, half, matrix, bounds: box.clone().applyMatrix4(matrix), box, inverse: matrix.clone().invert(), ...more };
}
export function item(key, model, g, matrix, more = {}) {
  const vertices = g.position ?? g.attributes.position.array,
    indices = g.index?.array ?? g.index;
  const box = new Box3().setFromArray(vertices),
    bounds = box.clone().applyMatrix4(matrix);
  return { key, model, vertices, indices, matrix, box, bounds, ...more };
}
export function obstruction(o) {
  const s = o.bounds.getSize(new Vector3());
  return s.y > STEP && Math.max(s.x, s.z) > 0.25 && Math.min(s.x, s.z) > 0.04;
}
const tri = new Triangle(),
  transform = new Matrix4(),
  box = new Box3(),
  point = new Vector3();
export function intersects(o, b, pad = 0.075) {
  if (!box.copy(b.bounds).expandByScalar(pad).intersectsBox(o.bounds)) return false;
  transform.multiplyMatrices(b.inverse, o.matrix);
  box.copy(b.box).expandByScalar(pad);
  const { vertices: v, indices: ix } = o;
  for (let i = 0; i + 2 < (ix?.length ?? v.length / 3); i += 3) {
    const a = ix ? ix[i] : i,
      d = ix ? ix[i + 1] : i + 1,
      e = ix ? ix[i + 2] : i + 2;
    if (a === d || d === e || e === a) continue;
    tri.a.fromArray(v, a * 3).applyMatrix4(transform);
    tri.b.fromArray(v, d * 3).applyMatrix4(transform);
    tri.c.fromArray(v, e * 3).applyMatrix4(transform);
    if (box.intersectsTriangle(tri)) return true;
  }
  return false;
}
// A few shared vertices with the floor or a post do not make the rest of the
// piece solid. Report the exposed part separately from wholly missing bodies.
export function difference(o, bodies, pad = 0.075) {
  const near = bodies.filter((b) => box.copy(b.bounds).expandByScalar(pad).intersectsBox(o.bounds));
  const { vertices: v, indices: ix } = o,
    n = ix?.length ?? v.length / 3;
  let tested = 0,
    hits = 0,
    at = null;
  const unsupported = new Box3();
  for (let i = 0; i + 2 < n; i += 3 * Math.max(1, Math.floor(n / 288))) {
    const a = ix ? ix[i] : i,
      d = ix ? ix[i + 1] : i + 1,
      e = ix ? ix[i + 2] : i + 2;
    if (a === d || d === e || a === e) continue;
    tri.a.fromArray(v, 3 * a);
    tri.b.fromArray(v, 3 * d);
    tri.c.fromArray(v, 3 * e);
    tri.getMidpoint(point).applyMatrix4(o.matrix);
    if (point.y < o.bounds.min.y + 0.15) continue;
    tested++;
    if (near.some((b) => b.box.distanceToPoint(tri.a.copy(point).applyMatrix4(b.inverse)) <= pad)) hits++;
    else {
      unsupported.expandByPoint(point);
      at ??= point.toArray();
    }
  }
  const size = unsupported.getSize(point);
  if (!tested || !at) return null;
  if (hits && (size.y < 0.22 || Math.max(size.x, size.z) < 0.25)) return null;
  const partial = hits > 0 || near.some((b) => intersects(o, b, pad));
  if (partial && hits * 2 >= tested) return null;
  return { kind: partial ? 'partial' : 'missing', key: o.key, model: o.model, at, size: size.toArray(), hits, tested };
}
export function compare(items, bodies) {
  const gaps = [];
  for (const o of items)
    if (obstruction(o)) {
      const gap = difference(o, bodies);
      if (gap) gaps.push(gap);
    }
  for (const b of bodies)
    if (!b.support && !items.some((o) => intersects(o, b)))
      gaps.push({ kind: 'bare', key: b.key, at: b.bounds.getCenter(point).toArray(), size: b.bounds.getSize(point).toArray() });
  return gaps;
}
