import type { ClientContext } from '../../core/context.ts';
import type { Vec3 } from '../../../shared/types.ts';
import type { Animator } from '../../characters/players/animator.ts';
import type { Rig } from '../../characters/players/skeleton.ts';
import { clamp, ease, smooth } from '../../characters/players/maths.ts';
import type { Actor } from './actor.ts';

/** Something a hand goes to by itself when its owner stands or walks close by. */
export interface Handhold { at: Vec3; normal: Vec3; along: Vec3; reach?: number }
type Side = 'L' | 'R';
interface Arm { S: Side; k: number; at: Vec3; normal: Vec3; along: Vec3; held: boolean; rest: number; reach: number; /** Where the hand was when it let go, seen from him: to his right, up, ahead. It goes home from there, and does not stay behind at the wall. */ off: Vec3 }
const arm = (S: Side): Arm => ({ S, k: 0, at: [0, 0, 0], normal: [0, 0, 1], along: [0, 1, 0], held: false, rest: 0, reach: 0, off: [0, 0, 0] });
/** Only authored handholds at rest or a deliberate action in a scene. */
export class Touch {
  /** Lets go of what lies behind the shoulder or on the other side of the body: an arm does not reach there. `fx`, `fz`: where he faces. */
  private carry(a: Arm, at: Vec3, fx: number, fz: number) {
    const rx = -fz, rz = fx;
    if (a.held) { const x = a.at[0] - at[0], z = a.at[2] - at[2]; a.off = [x * rx + z * rz, a.at[1] - at[1], x * fx + z * fz]; return; }
    if (a.k < 0.001) return;
    a.off[2] = Math.max(a.off[2], -0.12);
    a.at = [at[0] + rx * a.off[0] + fx * a.off[2], at[1] + a.off[1], at[2] + rz * a.off[0] + fz * a.off[2]];
  }
  private calm = 0; private t = 0; private arms = [arm('L'), arm('R')]; private next = 0;
  /** Set by the mission's staging: fridge, curtain, railing. */
  holds: readonly Handhold[] = [];
  /** A film's own, for as long as it goes on. Then hands rest although people with other things to do stand about. */
  asked: readonly Handhold[] | null = null;
  update(dt: number, ctx: ClientContext, quiet: boolean) {
    this.t += dt; const l = ctx.local; if (!l) return;
    const p = l.state, speed = Math.hypot(p.velocity[0], p.velocity[2]), still = (quiet || !!this.asked) && p.stance === 'stand' && p.vehicle === null && !p.aiming;
    this.calm = ease(this.calm, still ? 1 : 0, still ? 2 : 9, dt);
    const relaxed = still && (speed < 0.15 || !!this.asked) && !ctx.film?.active, looking = (this.next -= dt) <= 0; if (looking) this.next = 0.12;
    const fx = -Math.sin(l.yaw), fz = -Math.cos(l.yaw);
    for (const a of this.arms) {
      const sgn = a.S === 'R' ? 1 : -1, rx = -fz * sgn, rz = fx * sgn, shoulder: Vec3 = [l.position[0] + rx * 0.19, l.position[1] + 1.36, l.position[2] + rz * 0.19]; a.rest = Math.max(0, a.rest - dt);
      const far = Math.hypot(a.at[0] - shoulder[0], a.at[1] - shoulder[1], a.at[2] - shoulder[2]), ahead = (a.at[0] - l.position[0]) * fx + (a.at[2] - l.position[2]) * fz, out = (a.at[0] - l.position[0]) * rx + (a.at[2] - l.position[2]) * rz;
      if (a.held && (!relaxed || far > Math.max(0.66, a.reach + 0.1) || ahead < -0.45 * Math.max(0, out) || out < -0.05)) { a.held = false; a.rest = 0.5 + Math.random() * 0.9; }
      if (!a.held && relaxed && looking && a.rest <= 0 && a.k < 0.05) this.find(a, shoulder, [fx, 0, fz], [rx, 0, rz]);
      this.carry(a, l.position, fx, fz); a.k = ease(a.k, a.held ? 1 : 0, a.held ? 5.5 : 7, dt);
    }
  }
  private find(a: Arm, from: Vec3, f: Vec3, r: Vec3) {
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
  }
  private take(a: Arm, at: Vec3, normal: Vec3, along: Vec3) { a.at = [...at]; a.normal = [...normal]; a.along = [...along]; a.held = true; a.reach = 0; }
  apply(actor: Actor, animator: Animator, rig: Rig, stand: Vec3) {
    for (const a of this.arms) { const k = smooth(0, 1, clamp(a.k)) * this.calm; if (k > 0.01) actor.touch(animator, rig, stand, a.S, a.at, a.normal, a.along, k, this.t); }
  }
  reset() { this.calm = 0; for (const a of this.arms) { a.k = 0; a.held = false; } }
}
