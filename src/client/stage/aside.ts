import * as T from 'three/webgpu';
import type { ClientContext } from '../core/context.ts';
import { boxed, Gone, LARGE } from '../core/near.ts';
import { Layer } from '../render/shadows.ts';
import { tsl, type Node } from '../render/tsl.ts';
import type { Vec3 } from '../../shared/types.ts';

const { interleavedGradientNoise, screenCoordinate, uniform } = tsl;
/** One share for all that are on their way at the same moment: more than one of them hardly ever is. */
const share: { value: number } = uniform(0), thinned = new Map<T.Material, T.Material>();
/** The same material, going away. Only what is on its way wears it, so nothing else pays for it. */
export function thin(m: T.Material): T.Material {
  let t = thinned.get(m); if (!t) { t = m.clone(); for (const k of Object.keys(m) as (keyof T.Material)[]) if (typeof m[k] === 'function' && !Object.hasOwn(t, k)) (t as unknown as Record<string, unknown>)[k] = m[k]; (t as Node).maskNode = (share as Node).lessThan(interleavedGradientNoise(screenCoordinate.xy)); thinned.set(m, t); } return t;
}
const eye: Vec3 = [0, 0, 0], box = new T.Box3(), low: Vec3 = [0, 0, 0], high: Vec3 = [0, 0, 0];

/** What a mission puts down goes away before the lens, wholly and within 0.15 s: a handlebar, a bench, a crate. Its shadow stays. What somebody carries stays, and so does whatever is large. */
export class Aside {
  private readonly gone = new Gone<T.Mesh>(); private readonly own = new Map<T.Mesh, { material: T.Material; layers: number }>(); private on = false; private readonly me: Vec3 = [0, 0, 0]; private tall = 1;
  begin(ctx: ClientContext) { const me = ctx.local; share.value = 0; this.on = !!me && !ctx.film?.active && me.state.vehicle === null; if (!me) return; ctx.camera.position.toArray(eye); for (let i = 0; i < 3; i++) this.me[i] = me.seen[i]; this.tall = me.state.stance === 'crouch' ? 0.65 : 1; }
  ask(mesh: T.Mesh, dt: number) {
    if (!this.on || Math.hypot(mesh.position.x - eye[0], mesh.position.z - eye[2]) > 5 + LARGE || !(mesh.material instanceof T.Material)) { if (this.own.size) this.back(mesh); return; }
    const g = mesh.geometry; if (!g.boundingBox) g.computeBoundingBox(); box.copy(g.boundingBox!); box.min.toArray(low); box.max.toArray(high); const long = Math.max(high[0] - low[0], high[1] - low[1], high[2] - low[2]) * mesh.scale.x; if (long < 0.12 || long > LARGE) return;
    mesh.updateMatrix(); const { far, hides } = boxed(mesh.matrix.elements, low, high, eye, this.me, this.tall), now = this.gone.ask(mesh, far, dt, hides); if (!now) { if (this.own.size) this.back(mesh); return; }
    let own = this.own.get(mesh); if (!own) this.own.set(mesh, (own = { material: mesh.material, layers: mesh.layers.mask }));
    if (now < 1) { mesh.layers.mask = own.layers; mesh.material = thin(own.material); share.value = Math.max(share.value, now); } else { mesh.material = own.material; mesh.layers.set(Layer.shadowOnly); }
  }
  private back(mesh: T.Mesh) { const own = this.own.get(mesh); if (own) { mesh.material = own.material; mesh.layers.mask = own.layers; this.own.delete(mesh); } this.gone.forget(mesh); }
  /** It is taken away altogether. */
  drop(mesh: T.Object3D) { this.own.delete(mesh as T.Mesh); this.gone.forget(mesh as T.Mesh); }
}
