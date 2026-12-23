import type { Vector3 } from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import { isFlat } from '../../../shared/city.ts';
import { panelCovers } from '../../../shared/city-load.ts';
export type FallSound = 'helmet' | 'shield' | 'weapon' | 'splash' | 'body';
type Listener = (sound: FallSound, x: number, y: number, z: number, speed: number) => void;
const listeners = new WeakMap<ClientContext, Set<Listener>>();
export function onFallContact(ctx: ClientContext, fn: Listener) {
  let set = listeners.get(ctx);
  if (!set) listeners.set(ctx, (set = new Set()));
  set.add(fn);
  return () => set.delete(fn);
}
export function contactSound(ctx: ClientContext, kind: FallSound, x: number, y: number, z: number, speed: number) {
  const set = listeners.get(ctx);
  if (set) for (const fn of set) fn(kind, x, y, z, speed);
}

// Resolve contacts in the panel's own frame, including pitched rails. Ignore
// the empty part of a door, broken panels and the far face of a thick wall.
export function panelContact(ctx: ClientContext, p: Vector3, prev: Vector3, r: number) {
  const w = ctx.level?.world;
  if (!w?.boxes?.length) return;
  const list = w.underfoot(p.x, p.z);
  for (let n = 0; n < list.length; n++) {
    const i = list[n],
      box = w.boxes[i];
    if (box.minY > p.y + r || box.maxY < p.y - r || !w.active(i)) continue;
    const { panel: b, c, s, cp, sp } = box;
    if (isFlat(b.kind)) continue;
    const x = p.x - b.center[0],
      y = p.y - b.center[1],
      z = p.z - b.center[2];
    const u = x * c - z * s,
      t = x * s + z * c,
      v = y * cp + t * sp,
      h = t * cp - y * sp;
    const a = b.half[0] + r - Math.abs(u),
      d = b.half[1] + r - Math.abs(v),
      f = b.half[2] + r - Math.abs(h);
    if (a <= 0 || d <= 0 || f <= 0 || ((b.opening || b.outline) && !panelCovers(b, u, v))) continue;
    let nx = 0,
      ny = 0,
      nz = 0,
      push = 0;
    if (d <= a && d <= f) {
      const sign = v < 0 ? -1 : 1;
      nx = sign * s * sp;
      ny = sign * cp;
      nz = sign * c * sp;
      push = d;
    } else if (a <= f) {
      const sign = u < 0 ? -1 : 1;
      nx = c * sign;
      nz = -s * sign;
      push = a;
    } else {
      const sign = h < 0 ? -1 : 1;
      nx = s * cp * sign;
      ny = -sp * sign;
      nz = c * cp * sign;
      push = f;
    }
    const vn = (p.x - prev.x) * nx + (p.y - prev.y) * ny + (p.z - prev.z) * nz;
    p.x += nx * push;
    p.y += ny * push;
    p.z += nz * push;
    const stop = push + Math.min(0, vn) * 1.14;
    prev.x += nx * stop;
    prev.y += ny * stop;
    prev.z += nz * stop;
  }
}
let combat: typeof import('../../combat/index.ts').combatFor | undefined;
export function prepareWater(ctx: ClientContext) {
  if (!ctx.params.has('only') || ctx.params.get('only')!.split(',').includes('combat'))
    void import('../../combat/index.ts').then((m) => {
      combat = m.combatFor;
    });
}
export function splash(ctx: ClientContext, x: number, y: number, z: number, speed: number, id: number) {
  contactSound(ctx, 'splash', x, y, z, speed);
  const fx = combat?.(ctx)?.fx;
  if (!fx) return;
  fx.impact({ type: 'impact', surface: 'water', position: [x, y, z], normal: [0, 1, 0], energy: Math.max(86, speed * 45), seed: id });
}
