// What is drawn on the stage, as triangles that can be asked, and what the simulation knows as solid: houses, furniture, the ground.
import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import type { World } from '../../src/sim/world.ts';
import { SET_ID } from '../../src/shared/stage-set.ts';

/** Air, light and water: nobody sits on them and nothing hangs on them. */
const AIR = /(^|[/ ])(light|dust|blaze|sparks?|fume|silt|smoke|flames?|fire|torchFire|spume|steam|glare|flash|led(Red|White)?|gush|dayShaft|poolWake|foamRing|rain[A-Z]\w*|wetWalls|spray|bore|crest|roofMap|lidMap|surge|washEdge-?|jet|lakeSeam|beam|glow|halo|shade|mist)\d*($|[/ ])/i;
const trees = new WeakMap<T.BufferGeometry, MeshBVH | null>();
function tree(g: T.BufferGeometry) {
  let t = trees.get(g);
  if (t === undefined) {
    const p = g.attributes.position; t = null;
    if (p?.itemSize === 3 && p.array?.length && (g.index?.count ?? p.count) >= 3) {
      // A copy, because the tree sorts the index.
      const own = new T.BufferGeometry(), from = g.drawRange.start, n = Math.min(g.drawRange.count, (g.index?.count ?? p.count) - from);
      const pos = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { pos[i * 3] = p.getX(i); pos[i * 3 + 1] = p.getY(i); pos[i * 3 + 2] = p.getZ(i); }
      own.setAttribute('position', new T.BufferAttribute(pos, 3)); own.setIndex(Array.from({ length: n - (n % 3) }, (_, i) => (g.index ? g.index.getX(from + i) : from + i)));
      if (own.index!.count >= 3) t = new MeshBVH(own, { maxLeafTris: 6 });
    }
    trees.set(g, t);
  }
  return t;
}
/** One drawn mesh in this picture. */
export interface Thing { mesh: T.Mesh; name: string; /** All meshes of one prop or one set have the same. */ owner: T.Object3D; tree: MeshBVH; matrix: T.Matrix4; inverse: T.Matrix4; ball: T.Sphere; box: T.Box3; see: boolean }
const geoBox = (m: T.Mesh) => { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); return m.geometry.boundingBox!; };

const cache = new WeakMap<T.Mesh, Thing>();
/** Everything solid below `root`. `owner`: the child of `root` it hangs on, or for a film's set every group and mesh of it by itself. */
export function things(root: T.Object3D | undefined, deep = false): Thing[] {
  const out: Thing[] = [];
  const walk = (o: T.Object3D, owner: T.Object3D | null, path: string) => {
    if (!o.visible || o.name === 'People') return;
    const m = o as T.Mesh, mat = (Array.isArray(m.material) ? m.material[0] : m.material) as (T.Material & { depthWrite: boolean }) | undefined, name = o.name ? (path ? path + ' > ' : '') + o.name : path, own = owner ?? o;
    if (m.isMesh && !(m as unknown as T.SkinnedMesh).isSkinnedMesh && !(m as unknown as T.InstancedMesh).isInstancedMesh && m.geometry?.attributes.position && !AIR.test(name) && !(mat?.transparent && !mat.depthWrite) && mat?.colorWrite !== false && o.layers.mask !== 0) {
      let t = cache.get(m);
      const has = tree(m.geometry);
      if (has) {
        if (!t || t.tree !== has) { t = { mesh: m, name, owner: own, tree: has, matrix: new T.Matrix4().makeScale(0, 0, 0), inverse: new T.Matrix4(), ball: new T.Sphere(), box: new T.Box3(), see: true }; cache.set(m, t); }
        t.owner = own; t.name = name;
        if (!t.matrix.equals(m.matrixWorld)) { t.matrix.copy(m.matrixWorld); t.inverse.copy(t.matrix).invert(); t.box.copy(geoBox(m)).applyMatrix4(t.matrix); t.box.getBoundingSphere(t.ball); }
        if (Number.isFinite(t.ball.radius) && t.ball.radius > 0.002 && Math.abs(t.matrix.determinant()) > 1e-12) out.push(t);
      }
    }
    for (const c of o.children) walk(c, deep ? (o === root || (c as T.Group).isGroup ? null : own) : owner ?? (o === root ? null : o), name);
  };
  if (root) walk(root, null, '');
  return out;
}
const ray = new T.Ray(), local = new T.Ray(), v = new T.Vector3(), n = new T.Vector3(), target = { point: new T.Vector3(), distance: 0, faceIndex: 0 };
/** All heights at which a surface faces up (or a sheet lies flat) on this plumb line, within [y - down, y + up]. */
export function floors(all: readonly Thing[], x: number, y: number, z: number, up: number, down: number, out: { y: number; what: string }[] = []) {
  for (const t of all) {
    const b = t.box; if (x < b.min.x || x > b.max.x || z < b.min.z || z > b.max.z || b.min.y > y + up || b.max.y < y - down) continue;
    ray.origin.set(x, y + up, z); ray.direction.set(0, -1, 0); local.copy(ray).applyMatrix4(t.inverse);
    for (const h of t.tree.raycast(local, T.DoubleSide)) {
      v.copy(h.point).applyMatrix4(t.matrix); if (v.y < y - down || v.y > y + up) continue;
      n.copy(h.face!.normal).transformDirection(t.matrix); if (n.y > 0.35) out.push({ y: v.y, what: t.name });
    }
  }
  return out;
}
/** The same for houses, furniture and the ground, from above down through at most four layers. */
export function ground(w: World, x: number, y: number, z: number, up: number, down: number, out: { y: number; what: string }[] = []) {
  let from = y + up;
  for (let k = 0; k < 6 && from > y - down; k++) {
    const hit = w.ray(x, from, z, 0, -1, 0, from - y + down); if (hit < 0) break;
    const far = w.distance;
    // The bodies of what the stage draws are rough boxes: there the drawing itself is asked.
    if (far > 1e-4 && w.boxes[hit].b !== SET_ID) out.push({ y: from - far, what: 'the house' });
    from -= Math.max(far, 0) + 0.03;
  }
  const g = w.groundHeight(x, z, y + up); if (g > y - down) out.push({ y: g, what: 'the ground' });
  return out;
}
/** How far a point is from the skin of a thing, at most `limit`. Negative inside it, if it is closed. */
export function gap(t: Thing, p: T.Vector3, limit: number): number {
  if (t.ball.distanceToPoint(p) > limit) return Infinity;
  v.copy(p).applyMatrix4(t.inverse); const scale = t.matrix.getMaxScaleOnAxis() || 1, hit = t.tree.closestPointToPoint(v, target, 0, limit / scale);
  return hit ? target.distance * scale : Infinity;
}
/** Is the point within a closed thing? An odd number of walls in two directions. */
export function within(t: Thing, p: T.Vector3): boolean {
  if (!t.box.containsPoint(p)) return false;
  for (const d of [[0.13, 0.97, 0.2], [0.91, 0.11, 0.4]] as const) { ray.origin.copy(p); ray.direction.set(...d).normalize(); local.copy(ray).applyMatrix4(t.inverse); if (t.tree.raycast(local, T.DoubleSide).length % 2 === 0) return false; }
  return true;
}
/** First drawn thing on a line, in metres. */
export function first(all: readonly Thing[], o: T.Vector3, d: T.Vector3, limit: number): { far: number; what: string } | null {
  let far = limit, what = '';
  for (const t of all) {
    if (t.ball.distanceToPoint(o) > far) continue;
    ray.origin.copy(o); ray.direction.copy(d); if (!ray.intersectsSphere(t.ball)) continue;
    local.copy(ray).applyMatrix4(t.inverse); const h = t.tree.raycastFirst(local, T.DoubleSide); if (!h) continue;
    const r = v.copy(h.point).applyMatrix4(t.matrix).distanceTo(o); if (r < far) { far = r; what = t.name; }
  }
  return what ? { far, what } : null;
}
