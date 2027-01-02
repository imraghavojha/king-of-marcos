import * as T from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { ANIMS } from '../../../shared/constants.ts';
import { onStage } from '../people.ts';

// A lens may slide from one place to the next only where somebody could carry it: not through a wall, a trunk, a lamp or a person, and not across half a
// town in a second. Where it cannot, the picture cuts.

/** Metres a second a camera on a crane or on the run can do and still be watched. */
const PACE = 12;
/** How near to the middle of somebody it may pass. */
const ROOM = 0.42, TALL = 1.85;
const DEAD = ANIMS.indexOf('death'), ray = new T.Raycaster(), from = new T.Vector3(), way = new T.Vector3(), ball = new T.Sphere();

/** Does the segment pass this body, standing at these feet? */
export function passes(a: Readonly<Vec3>, b: Readonly<Vec3>, feet: Readonly<Vec3>, room = ROOM, tall = TALL): boolean {
  const dx = b[0] - a[0], dz = b[2] - a[2], flat = dx * dx + dz * dz, k = flat < 1e-6 ? 0 : Math.min(1, Math.max(0, ((feet[0] - a[0]) * dx + (feet[2] - a[2]) * dz) / flat));
  const x = a[0] + dx * k - feet[0], y = a[1] + (b[1] - a[1]) * k - feet[1], z = a[2] + dz * k - feet[2];
  return x * x + z * z < room * room && y > -0.1 && y < tall;
}
function bodies(ctx: ClientContext, a: Vec3, b: Vec3): boolean {
  const s = ctx.snapshot; if (!s) return false;
  for (const p of s.players) if (p.vehicle == null && passes(a, b, p.id === ctx.local?.state.id ? ctx.local.position : p.position, 0.3)) return true;
  const army = s.soldiers;
  for (let i = 0; i < (army?.count ?? 0); i++) if (army.anim[i] !== DEAD && passes(a, b, [army.x[i], army.y[i], army.z[i]])) return true;
  for (const one of onStage()) { const e = one.world.elements; if (passes(a, b, [e[12], e[13], e[14]], ROOM, TALL * (one.body.tall ?? 1))) return true; }
  return false;
}
/** How far from a trunk the lens has to stay: one a hand's breadth beside it fills the picture with bark. */
const BARK = 0.55;
function trunk(ctx: ClientContext, a: Vec3, d: Vec3, far: number): boolean {
  const flat = Math.hypot(d[0], d[2]), x = flat > 1e-3 ? -d[2] / flat : 1, z = flat > 1e-3 ? d[0] / flat : 0;
  return [0, BARK / 2, -BARK / 2, BARK, -BARK].some((u) => (ctx.world.bark?.([a[0] + x * u, a[1], a[2] + z * u], d, far) ?? far) < far - 0.05);
}
/** What the stage has put up and the simulation knows only as a rough box, or not at all. */
function things(ctx: ClientContext, far: number): boolean {
  ray.set(from, way); ray.near = 0; ray.far = far; ray.camera = ctx.camera;
  for (const name of ['Stage', 'Film']) for (const one of ctx.scene.getObjectByName(name)?.children ?? []) {
    if (!one.visible || one.name === 'People') continue;
    let hit = false;
    one.traverseVisible((o) => {
      const m = o as T.Mesh, mat = m.material as T.Material | undefined;
      if (hit || !m.isMesh || !mat || Array.isArray(mat) || (mat.transparent && !mat.depthWrite) || !m.geometry.attributes.position || (m as unknown as T.InstancedMesh).isInstancedMesh || (m as unknown as T.SkinnedMesh).isSkinnedMesh) return;
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      ball.copy(m.geometry.boundingSphere!).applyMatrix4(m.matrixWorld);
      if (!(ball.radius > 0.01) || ball.distanceToPoint(from) > far || !ray.ray.intersectsSphere(ball)) return;
      hit = ray.intersectObject(m, false).length > 0;
    });
    if (hit) return true;
  }
  return false;
}
/** May the lens go from `a` to `b` in one movement of `seconds`? `quick`: only what can change from one picture to the next, for while it is on its way. */
export function clear(ctx: ClientContext, a: Vec3, b: Vec3, seconds: number, quick = false): boolean {
  from.fromArray(a); way.fromArray(b).sub(from); const far = way.length();
  if (far < 0.05) return true;
  if (!quick && far > PACE * seconds) return false;
  way.divideScalar(far); const d = way.toArray() as Vec3;
  if (ctx.world.raycast(a, d, Math.max(0, far - 0.08)) || trunk(ctx, a, d, far)) return false;
  if (bodies(ctx, a, b)) return false;
  return quick || !things(ctx, far);
}
