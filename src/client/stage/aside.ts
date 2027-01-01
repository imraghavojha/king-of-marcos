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
const eye: Vec3 = [0, 0, 0], box = new T.Box3(), foot = new T.Vector3(), back = new T.Matrix4();

/** Metres round a thing and above it in which something smaller belongs to it: the flame in its basket, the lamp on its table, the horn on its post. */
const BESIDE = 0.15, UPON = 0.45;
interface Asked { mesh: T.Mesh; low: Vec3; high: Vec3; long: number; far: number; hides: boolean; share: number }
/** Does the smaller one stand in, on or at the larger one? Asked of the middle of its foot. */
export function belongs(it: Pick<Asked, 'mesh' | 'low' | 'high' | 'long'>, to: Pick<Asked, 'mesh' | 'low' | 'high' | 'long'>): boolean {
  if (it.long >= to.long) return false; const s = to.mesh.scale.x || 1;
  foot.set((it.low[0] + it.high[0]) / 2, it.low[1], (it.low[2] + it.high[2]) / 2).applyMatrix4(it.mesh.matrix).applyMatrix4(back.copy(to.mesh.matrix).invert());
  return foot.x > to.low[0] - BESIDE / s && foot.x < to.high[0] + BESIDE / s && foot.z > to.low[2] - BESIDE / s && foot.z < to.high[2] + BESIDE / s && foot.y > to.low[1] - 0.05 / s && foot.y < to.high[1] + UPON / s;
}

/** Metres from the middle of a man within which something small is in his hands. */
const HANDS = 0.65;
/** Is it in the hands of somebody who stands at `man`? */
export function holds(man: Readonly<Vec3>, it: Pick<Asked, 'mesh' | 'long'>): boolean {
  const { x, y, z } = it.mesh.position; return it.long < 1 && y > man[1] + 0.5 && y < man[1] + 2.2 && Math.hypot(x - man[0], z - man[2]) < HANDS;
}

/** What a mission puts down clears on contact with the lens using the shared fade: a handlebar, a bench, a crate. What stands on it goes and comes back with it, or a flame hangs in the air where its basket was. What somebody holds goes with him. Its shadow stays. What somebody carries stays, and so does whatever is large. */
export class Aside {
  private readonly gone = new Gone<T.Mesh>(); private readonly own = new Map<T.Mesh, { material: T.Material; layers: number }>(); private readonly asked: Asked[] = []; private men: readonly { position: Readonly<Vec3>; veil: number }[] = []; private on = false; /** The lens of arm.ts makes no way for what is only between it and him: that is seen through. */ private beside = false; private readonly me: Vec3 = [0, 0, 0]; private tall = 1; private blow: Vec3[] = [];
  begin(ctx: ClientContext, men: Aside['men'] = []) { this.asked.length = 0; this.men = men; const me = ctx.local; share.value = 0; this.on = !!me && !ctx.film?.active && me.state.vehicle === null; if (!me) return; this.beside = !!me.atHim; ctx.camera.position.toArray(eye); for (let i = 0; i < 3; i++) this.me[i] = me.seen[i]; this.blow = me.blow ?? []; this.tall = me.state.stance === 'crouch' ? 0.65 : 1; }
  /** Everything that may go is asked first, and `settle` decides for all of them. */
  ask(mesh: T.Mesh, closeOnly = false) {
    if (!this.on || Math.hypot(mesh.position.x - eye[0], mesh.position.z - eye[2]) > 5 + LARGE || !(mesh.material instanceof T.Material)) { if (this.own.size) this.back(mesh); return; }
    const g = mesh.geometry, low: Vec3 = [0, 0, 0], high: Vec3 = [0, 0, 0]; if (!g.boundingBox) g.computeBoundingBox(); box.copy(g.boundingBox!); box.min.toArray(low); box.max.toArray(high); const long = Math.max(high[0] - low[0], high[1] - low[1], high[2] - low[2]) * mesh.scale.x; if (long > LARGE) { if (this.own.size) this.back(mesh); return; }
    mesh.updateMatrix();
    const hit = long < 0.12 ? { far: 9, hides: false } : boxed(mesh.matrix.elements, low, high, eye, this.me, this.tall, this.blow);
    // The cart and the cloth strapped to his pack are inside the usual
    // fade distance for the whole trip. Only fade on contact with the lens.
    if (closeOnly && hit.far >= 0.22) { hit.far = 9; hit.hides = false; }
    this.asked.push({ mesh, low, high, long, share: 0, ...hit });
  }
  settle(dt: number) {
    let any = this.men.length > 0; for (const a of this.asked) { a.share = this.gone.ask(a.mesh, a.far, dt, 1, this.beside && a.hides); any ||= a.share > 0; } if (!any) { if (this.own.size) for (const a of this.asked) this.back(a.mesh); return; }
    // The largest first: the flame goes with the candle, and the candle with the table.
    this.asked.sort((a, b) => b.long - a.long); const going: Asked[] = [];
    for (const a of this.asked) { for (const b of going) if (b.share > a.share && belongs(a, b)) a.share = b.share; for (const m of this.men) if (m.veil > a.share && holds(m.position, a)) a.share = m.veil; if (a.share) { going.push(a); this.wear(a.mesh, a.share); } else if (this.own.size) this.back(a.mesh, false); }
  }
  private wear(mesh: T.Mesh, now: number) {
    let own = this.own.get(mesh); if (!own) this.own.set(mesh, (own = { material: mesh.material as T.Material, layers: mesh.layers.mask }));
    if (now < 1) { mesh.layers.mask = own.layers; mesh.material = thin(own.material); share.value = Math.max(share.value, now); } else { mesh.material = own.material; mesh.layers.set(Layer.shadowOnly); }
  }
  private back(mesh: T.Mesh, forget = true) { const own = this.own.get(mesh); if (own) { mesh.material = own.material; mesh.layers.mask = own.layers; this.own.delete(mesh); } if (forget) this.gone.forget(mesh); }
  /** It is taken away altogether. */
  drop(mesh: T.Object3D) { this.own.delete(mesh as T.Mesh); this.gone.forget(mesh as T.Mesh); }
}

/** Stand-ins for the ordinary and partly obscured versions used by Aside.ask. */
export function withFades(props: T.Object3D[], effects: T.Mesh[], big: boolean): T.Object3D[] {
  const early = [...props];
  // Close spray and fire can cross the lens during a set piece too. Use the cached mask from the live draw.
  for (const m of big ? props.concat(effects) : props) {
    if (!(m instanceof T.Mesh) || !(m.material instanceof T.Material)) continue;
    const faded = m.clone();
    faded.material = thin(m.material);
    early.push(faded);
  }
  return early.concat(effects);
}
