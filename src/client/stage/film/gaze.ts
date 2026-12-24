import type { ClientContext } from '../../core/context.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { render } from '../../render/api.ts';
import { clamp, ease, smooth } from '../../characters/players/maths.ts';

/** Something worth a long look. `size` is how much of the world belongs in the picture with it, in metres of height. */
export interface Subject { id: string; at: Vec3; size: number }
/** How far beside the subject the eye may rest, in radians, and for how long before the lens answers. */
const NEAR = 0.16, AWAY = 0.26, SETTLE = 0.55;
const calm = typeof matchMedia === 'undefined' ? { matches: false } : matchMedia('(prefers-reduced-motion: reduce)');

/** The subject closest to the middle of the view, or null. Whoever has been looking at one keeps it a little longer. */
export function regard(subjects: readonly Subject[], eye: Vec3, yaw: number, pitch: number, held: string | null, clear: (at: Vec3) => boolean): Subject | null {
  const f: Vec3 = [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)]; let best: Subject | null = null, least = Infinity;
  for (const s of subjects) {
    const d: Vec3 = [s.at[0] - eye[0], s.at[1] - eye[1], s.at[2] - eye[2]], far = Math.hypot(...d); if (far < 4) continue;
    const off = Math.acos(clamp((d[0] * f[0] + d[1] * f[1] + d[2] * f[2]) / far, -1, 1)), room = (s.id === held ? AWAY : NEAR) + Math.min(0.12, s.size / far / 2);
    if (off < room && off < least && clear(s.at)) { best = s; least = off; }
  }
  return best;
}
/** His own back stands in front of it. Closer would only show more jacket. */
export function hidden(eye: Vec3, at: Vec3, body: Vec3): boolean {
  const d: Vec3 = [at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]], b: Vec3 = [body[0] - eye[0], body[1] - eye[1], body[2] - eye[2]], n = Math.hypot(...d), along = (d[0] * b[0] + d[1] * b[1] + d[2] * b[2]) / n;
  return along > 0.2 && along < n && Math.hypot(b[0] - (d[0] / n) * along, (b[1] - (d[1] / n) * along) * 0.4, b[2] - (d[2] / n) * along) < 0.3;
}
/** The height of the picture in degrees in which the subject takes its share. */
export const framing = (size: number, far: number) => clamp((2 * Math.atan(size / 2 / far) * 180) / Math.PI, 19, 60);

/**
 * Quiet scenes only. Somebody stands still and looks at a thing that matters: the lens goes closer, slowly, and the railing in
 * front of him goes soft. Only the lens moves, never the view, so it is no fight with the mouse. A step ends it.
 */
export class Gaze {
  private k = 0; private rest = 0; private held: Subject | null = null; private want = 40; private far = 20; private mine = false; private on = false; private next = 0;
  subjects: Subject[] = [];
  get at() { return this.k > 0.3 ? this.held?.id ?? null : null; }
  update(dt: number, ctx: ClientContext, quiet: boolean, clear: (at: Vec3) => boolean) {
    const l = ctx.local; if (!l) return;
    const v = l.state.velocity, still = quiet && !calm.matches && !ctx.film?.active && l.state.stance === 'stand' && l.state.vehicle === null && l.zoom < 0.1 && Math.hypot(v[0], v[2]) < 0.35;
    if ((this.next -= dt) <= 0) {
      this.next = 0.1; const c = ctx.camera.position, own = l.position, seen = still ? regard(this.subjects, [c.x, c.y, c.z], l.yaw, l.pitch, this.held?.id ?? null, (at) => clear(at) && !hidden([c.x, c.y, c.z], at, [own[0], own[1] + 1.35, own[2]])) : null;
      this.rest = seen && (!this.held || seen.id === this.held.id || this.k < 0.05) ? this.rest + 0.1 : 0; this.on = !!seen && this.rest > SETTLE;
      if (seen && (this.k < 0.05 || seen.id === this.held?.id)) { this.held = seen; this.far = Math.hypot(seen.at[0] - c.x, seen.at[1] - c.y, seen.at[2] - c.z); this.want = framing(seen.size, this.far); }
    }
    // In like somebody who leans forward, out as soon as he moves.
    this.k = ease(this.k, this.on ? 1 : 0, this.on ? 0.9 : 2.3, dt); if (this.k < 0.004) this.k = 0;
  }
  /** After the player's camera has been placed. */
  apply(ctx: ClientContext) {
    const k = smooth(0, 1, this.k), cam = ctx.camera;
    if (k <= 0 || !this.held || this.want >= cam.fov) { if (this.mine) { render.lens = null; this.mine = false; } return; }
    cam.fov += (this.want - cam.fov) * k; cam.updateProjectionMatrix(); render.lens = { distance: this.far, range: this.far * (0.35 + (1 - k) * 6), spread: 3.2 * k }; this.mine = true;
  }
  reset() { this.k = this.rest = 0; this.held = null; this.on = false; if (this.mine) { render.lens = null; this.mine = false; } }
}
