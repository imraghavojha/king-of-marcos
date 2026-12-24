import type { ClientContext } from '../../core/context.ts';
import type { Vec3 } from '../../../shared/types.ts';
import type { Animator } from '../../characters/players/animator.ts';
import type { Rig } from '../../characters/players/skeleton.ts';
import { clamp, ease, smooth } from '../../characters/players/maths.ts';
import type { Actor } from './actor.ts';

/** Something a hand goes to by itself when its owner stands or walks close by. */
export interface Handhold { at: Vec3; normal: Vec3; along: Vec3; reach?: number }
type Side = 'L' | 'R';
interface Arm { S: Side; k: number; at: Vec3; normal: Vec3; along: Vec3; held: boolean; rest: number; reach: number }
const arm = (S: Side): Arm => ({ S, k: 0, at: [0, 0, 0], normal: [0, 0, 1], along: [0, 1, 0], held: false, rest: 0, reach: 0 });
/** Of 4.8 m/s, which makes 1.45: somebody who has just got up. */
const WALK = 0.3;

/**
 * Quiet scenes only: nobody armed, nobody near. A hand trails along a wall, takes a door frame on the way through, rests on a
 * railing. It keeps the place it has touched until the body has moved on, and then lets go.
 */
export class Touch {
  pace = 1; private calm = 0; private t = 0; private arms = [arm('L'), arm('R')]; private next = 0;
  /** Set by the mission's staging: fridge, curtain, railing. */
  holds: readonly Handhold[] = [];
  /** A film's own, for as long as it goes on. Then hands rest although people with other things to do stand about. */
  asked: readonly Handhold[] | null = null;
  update(dt: number, ctx: ClientContext, quiet: boolean) {
    this.t += dt; const l = ctx.local; if (!l) return;
    const p = l.state, speed = Math.hypot(p.velocity[0], p.velocity[2]), still = (quiet || !!this.asked) && p.stance === 'stand' && p.vehicle === null && !p.aiming;
    this.calm = ease(this.calm, still ? 1 : 0, still ? 2 : 9, dt); this.pace = quiet ? WALK : 1;
    const relaxed = still && speed < 2.6 && !ctx.film?.active, looking = (this.next -= dt) <= 0; if (looking) this.next = 0.12;
    const fx = -Math.sin(l.yaw), fz = -Math.cos(l.yaw);
    for (const a of this.arms) {
      const sgn = a.S === 'R' ? 1 : -1, rx = -fz * sgn, rz = fx * sgn, shoulder: Vec3 = [l.position[0] + rx * 0.19, l.position[1] + 1.36, l.position[2] + rz * 0.19]; a.rest = Math.max(0, a.rest - dt);
      const far = Math.hypot(a.at[0] - shoulder[0], a.at[1] - shoulder[1], a.at[2] - shoulder[2]), ahead = (a.at[0] - l.position[0]) * fx + (a.at[2] - l.position[2]) * fz;
      if (a.held && (!relaxed || far > Math.max(0.66, a.reach + 0.1) || ahead < -0.24)) { a.held = false; a.rest = 0.5 + Math.random() * 0.9; }
      if (!a.held && relaxed && looking && a.rest <= 0 && a.k < 0.05) this.find(a, ctx, shoulder, [fx, 0, fz], [rx, 0, rz], speed);
      a.k = ease(a.k, a.held ? 1 : 0, a.held ? 5.5 : 7, dt);
    }
  }
  private find(a: Arm, ctx: ClientContext, from: Vec3, f: Vec3, r: Vec3, speed: number) {
    if (this.asked) {
      // The place a little outside his shoulder: the first one within reach put both hands in front of his belly, where nobody sees them.
      let best: Handhold | null = null, least = Infinity;
      for (const h of this.asked) {
        const x = h.at[0] - from[0], y = h.at[1] - from[1], z = h.at[2] - from[2], out = x * r[0] + z * r[2], far = Math.hypot(x, y, z), cost = Math.abs(out - 0.1);
        if (far < (h.reach ?? 0.62) && out > -0.05 && x * f[0] + z * f[2] > 0 && cost < least) { best = h; least = cost; }
      }
      if (best) { this.take(a, best.at, best.normal, best.along); a.reach = best.reach ?? 0; return; }
    } else for (const h of this.holds) {
      const d: Vec3 = [h.at[0] - from[0], h.at[1] - from[1], h.at[2] - from[2]], far = Math.hypot(...d);
      if (far < (h.reach ?? 0.62) && d[0] * r[0] + d[2] * r[2] > -0.05 && d[0] * f[0] + d[2] * f[2] > 0) { this.take(a, h.at, h.normal, h.along); a.reach = h.reach ?? 0; return; }
    }
    // Along a wall only while walking: somebody who stands about has his arms down.
    if (speed < 0.5) return;
    const low: Vec3 = [from[0], from[1] - 0.2, from[2]], d: Vec3 = [r[0] * 0.8 + f[0] * 0.6, 0, r[2] * 0.8 + f[2] * 0.6], hit = ctx.world.raycast(low, d, 0.56);
    if (!hit || Math.abs(hit.normal[1]) > 0.3 || hit.distance < 0.16) return;
    const n = hit.normal, slide = f[0] * n[0] + f[2] * n[2], x = f[0] - n[0] * slide, z = f[2] - n[2] * slide, size = Math.hypot(x, z); if (size < 0.5) return;
    this.take(a, hit.point, n, [(x / size) * 0.72, 0.69, (z / size) * 0.72]);
  }
  private take(a: Arm, at: Vec3, normal: Vec3, along: Vec3) { a.at = [...at]; a.normal = [...normal]; a.along = [...along]; a.held = true; a.reach = 0; }
  apply(actor: Actor, animator: Animator, rig: Rig, stand: Vec3) {
    for (const a of this.arms) { const k = smooth(0, 1, clamp(a.k)) * this.calm; if (k > 0.01) actor.touch(animator, rig, stand, a.S, a.at, a.normal, a.along, k, this.t); }
  }
  reset() { this.calm = 0; this.pace = 1; for (const a of this.arms) { a.k = 0; a.held = false; } }
}
