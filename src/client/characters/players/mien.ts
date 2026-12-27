import { PACE } from '../../../shared/gait.ts';
import { B, FACE, FACES } from './data.ts';
import { clamp, ease, mix, qeuler, rotate, smooth, type Flat } from './maths.ts';
import type { Pose, Rig } from './skeleton.ts';

// What a face does by itself in play: where the eyes go, and what effort and pain leave behind for a while. It lies over what the animator does with the face
// (blinking, small glances, brows, aiming, shouting) and over speech, changes neither, and takes the head as it is. Only for faces near the lens.

/** Something worth a look, in the world. `danger` counts most, then somebody who speaks, then what he could pick up or whom he could help, then a friend. */
export interface Sight { kind: 'danger' | 'speaks' | 'reach' | 'friend'; id: number; x: number; y: number; z: number }
/** What the body is doing, as far as it shows in a face. */
export interface Toil { /** Metres per second. */ speed: number; /** He lifts, pulls, climbs, pushes or carries: 0 to 1. */ heavy: number; /** Crawls wounded. */ down: boolean; aims: boolean; speaks: boolean; dead: boolean; /** Asleep, dazzled or in a net: his eyes are his own affair. */ blind: boolean }

/** Metres: beyond this nobody can tell where eyes look. */
export const NEAR = 15;
/** How often each is chosen, how long the eyes stay, seconds, and how long he then leaves it alone. */
const WORTH = { danger: [5, 0.7, 1.7, 0.2], speaks: [4, 1.2, 3.2, 0.3], reach: [2.2, 0.35, 0.9, 2.5], friend: [0.7, 0.5, 1.2, 4] } as const, KINDS = Object.keys(WORTH) as Sight['kind'][];
/** Radians the eyes turn at most: to the side, up, down. What lies further is the business of the head. */
const SIDE = 0.60, UP = 0.38, DOWN = 0.52;
const v = new Float32Array(3), w = new Float32Array(3), conj = new Float32Array(4);

export class Mien {
  /** The body has expressions in which effort and pain do not look like a laugh (mood 2 in its file). */
  stern = false;
  /** Everything the face shows, for the shader. */
  readonly face: number[] = Array(FACES).fill(0);
  /** -1 breathed in, 1 breathed out. Slow at rest, fast when he is out of breath, and never with a jump. */
  breath = 0; /** 0 rested, 1 spent. Comes within seconds and goes within half a minute. */ spent = 0;
  /** What he looks at now, null: at nothing in particular. */
  at: Sight | null = null;
  private turn = Math.random() * 6; private strain = 0; private pain = 0; private left = 0.3 + Math.random(); private mine = 0; private yaw = 0; private pitch = 0; private lid = 1; private shake = 0; private shakeX = 0; private shakeY = 0; private toX = 0; private toY = 0;
  /** Looks over his left (1) or right (-1) shoulder. */ private over = 0; private readonly tired = { danger: 0, speaks: 0, reach: 0, friend: 0 };

  /** Before the animator: breath goes on for everybody, near or far, because the chest shows it too. */
  breathe(dt: number, t: Toil) {
    const load = t.dead ? 0 : Math.max(smooth(2.4, PACE.sprint, t.speed) * 0.9, t.heavy, t.down ? 0.55 : 0); this.spent = clamp(load > this.spent ? this.spent + (load - this.spent) * dt / 5 : this.spent + (load - this.spent) * dt / 9);
    // A quarter of a breath in a second at rest, nearly one after a sprint. Out takes longer than in.
    this.turn = (this.turn + dt * mix(0.25, 0.85, this.spent)) % 1; const u = this.turn; this.breath = t.dead ? -1 : u < 0.4 ? Math.cos(Math.PI * u / 0.4) : -Math.cos(Math.PI * (u - 0.4) / 0.6);
  }
  /** Just breathing out, for what one sees of it in the cold: 0 to 1. */
  get out() { return this.turn > 0.4 ? Math.sin(Math.PI * (this.turn - 0.4) / 0.6) : 0; }

  reset() { this.spent = this.strain = this.pain = this.mine = 0; this.at = null; }

  /** After everything that moves the head, before the bones are written. `local` turns a place in the world into the body's frame. */
  look(dt: number, t: Toil, sights: readonly Sight[], rig: Rig, pose: Pose, local: (x: number, y: number, z: number, out: Flat) => void) {
    for (const k of KINDS) this.tired[k] = Math.max(0, this.tired[k] - dt); const free = !t.dead && !t.blind && !t.aims;
    // The head looks over the shoulder: then he wants to see who is behind him and nothing else. If the man is further round than eyes reach, they go into the corner.
    rotate(v, 0, pose.q, B.head * 4, 0, 0, -1); const round = Math.atan2(-v[0], -v[2]); this.over = free && Math.abs(round) > 0.85 ? Math.sign(round) : 0;
    if (this.over) { const d = sights.find((s) => s.kind === 'danger'); if (d && this.seen(d, pose, local)) { if (this.at !== d) { this.at = d; this.left = 0.4; } } else { this.at = null; this.left = 0.1; } }
    // The thing he looks at moves on. The one in his list is always up to date.
    if (this.at) { const now = sights.find((s) => s.kind === this.at!.kind && s.id === this.at!.id); if (!now || !free || !this.seen(now, pose, local)) { this.at = null; this.left = Math.min(this.left, 0.15); } else this.at = now; }
    if (!this.over && (this.left -= dt) <= 0) {
      const old = this.at; if (old) this.tired[old.kind] = WORTH[old.kind][3]; let best: Sight | null = null, sum = free ? 1.6 : 1; // 1.6: into the distance, or wherever the animator lets them wander
      if (free) for (const s of sights) { if (this.tired[s.kind] > 0 || !this.seen(s, pose, local)) continue; const much = WORTH[s.kind][0]; sum += much; if (Math.random() * sum < much) best = s; }
      this.at = best; this.left = best ? mix(WORTH[best.kind][1], WORTH[best.kind][2], Math.random()) : 0.35 + Math.random() * 0.7; if (best !== old) this.goes(best, pose, local);
    }
    let target = this.at && this.seen(this.at, pose, local) ? 1 : 0; if (!target && this.over) { const d = sights.find((s) => s.kind === 'danger'); if (d) { this.seen(d, pose, local); if (v[0] * this.over > 0 || Math.abs(v[0]) > 2.4) { v[0] = this.over * SIDE * 0.92; v[1] = clamp(v[1], -0.2, 0.1); target = 1; } } } if (target) { this.toX = v[0]; this.toY = v[1]; }
    // Eyes jump, they do not glide: there within a twentieth of a second. Then they hold, with the tremble that every eye has.
    this.mine = ease(this.mine, target, target ? 45 : 22, dt); this.yaw = ease(this.yaw, this.toX, 60, dt); this.pitch = ease(this.pitch, this.toY, 60, dt); if ((this.shake -= dt) <= 0) { this.shake = 0.15 + Math.random() * 0.4; this.shakeX = (Math.random() - 0.5) * 0.016; this.shakeY = (Math.random() - 0.5) * 0.010; }
    const f = this.face; this.lid = Math.min(1, this.lid + dt / 0.17);
    if (this.mine > 0.01) {
      for (const eye of [B.eyeL, B.eyeR]) { const o = eye * 4, l = pose.local, x0 = Math.atan2(2 * (l[o + 1] * l[o + 3] + l[o] * l[o + 2]), 1 - 2 * (l[o] * l[o] + l[o + 1] * l[o + 1])), y0 = Math.asin(clamp(2 * (l[o] * l[o + 3] - l[o + 1] * l[o + 2]), -1, 1)); qeuler(l, o, mix(x0, this.yaw + this.shakeX, this.mine), mix(y0, this.pitch + this.shakeY, this.mine), 0); rig.joint(pose, eye); }
      // Lids go with the eyes: down with them, and a little wider when they look up.
      const y = this.pitch * this.mine; f[FACE.blink] = Math.max(f[FACE.blink], clamp(-y * 1.15 - 0.03, 0, 0.5)); f[FACE.browsUp] = clamp(f[FACE.browsUp] + clamp(y * 1.2, 0, 0.3)); if (this.at?.kind === 'danger') { f[FACE.wide] = clamp(Math.max(f[FACE.wide], 0.28 * this.mine)); f[FACE.browsDown] = clamp(f[FACE.browsDown] + 0.12 * this.mine); }
    }
    if (this.lid < 1) f[FACE.blink] = Math.max(f[FACE.blink], Math.sin(Math.PI * this.lid));
  }
  /** Is it within reach of the eyes, as the head stands? Leaves yaw and pitch for it in v. */
  private seen(s: Sight, pose: Pose, local: (x: number, y: number, z: number, out: Flat) => void): boolean {
    const { p, q } = pose, h = B.head * 4, a = B.eyeL * 3, b = B.eyeR * 3; local(s.x, s.y, s.z, w); for (let k = 0; k < 3; k++) w[k] -= (p[a + k] + p[b + k]) / 2; conj[0] = -q[h]; conj[1] = -q[h + 1]; conj[2] = -q[h + 2]; conj[3] = q[h + 3]; rotate(w, 0, conj, 0, w[0], w[1], w[2]);
    v[0] = Math.atan2(-w[0], -w[2]); v[1] = Math.atan2(w[1], Math.hypot(w[0], w[2])); return Math.abs(v[0]) < SIDE && v[1] < UP && v[1] > -DOWN;
  }
  /** A long jump of the eyes often takes a blink along. */
  private goes(to: Sight | null, pose: Pose, local: (x: number, y: number, z: number, out: Flat) => void) { const far = to && this.seen(to, pose, local) ? Math.hypot(v[0] - this.yaw, v[1] - this.pitch) : 0.1; if (far > 0.22 && Math.random() < 0.55) this.lid = 0; if (to && this.mine < 0.1) { this.yaw = v[0]; this.pitch = v[1]; } }

  /** Effort, pain and breath over what the animator and the spoken line left in the face. Before `look`. */
  toil(dt: number, t: Toil, given: ArrayLike<number>) {
    const f = this.face; for (let i = 0; i < FACES; i++) f[i] = given[i]; if (t.dead) { this.strain = this.pain = 0; return; }
    // Muscles tighten at once and let go slowly; a sprint has to last before it shows.
    const pull = t.heavy * (0.75 + 0.25 * Math.max(0, -this.breath)), run = smooth(4.2, PACE.sprint, t.speed) * (0.30 + 0.35 * this.spent), crawl = t.down ? 0.35 + 0.35 * Math.max(0, this.breath) * smooth(0.1, 0.5, t.speed) : 0, want = Math.max(pull * 0.85, run, crawl);
    this.strain = ease(this.strain, want, want > this.strain ? 5 : 0.75, dt); this.pain = Math.max(this.pain - dt * (this.pain > 0.4 ? 0.45 : 0.16), t.down ? 0 : given[FACE.pain]); if (t.down) this.pain = Math.max(this.pain, 0.42 + 0.14 * this.breath);
    const { spent, strain, pain } = this, blow = Math.max(0, this.breath), draw = Math.max(0, -this.breath), quiet = t.speaks ? 0.25 : 1, up = (k: number, x: number) => { f[k] = Math.max(f[k], clamp(x)); }; if (t.down && this.stern) f[FACE.pain] = 0;
    if (this.stern) { up(FACE.pain, pain * 0.9); up(FACE.effort, strain * (1 - pain * 0.6)); } up(FACE.worry, spent * 0.42 + pain * 0.45); up(FACE.squint, strain * 0.35 + pain * 0.3); up(FACE.browsDown, strain * 0.42 * (1 - pain));
    // Out of breath the mouth stands open, more with every breath out; under a load the lips press and let go with a puff.
    const held = t.heavy * strain * (1 - spent * 0.5); up(FACE.jaw, (spent * (0.20 + 0.28 * blow) + 0.06 * pain) * (1 - held * 0.7) * quiet); up(FACE.part, (spent * (0.25 + 0.30 * Math.max(blow, draw))) * quiet); if (this.stern) up(FACE.press, held * 0.75 * draw * quiet); up(FACE.round, spent * 0.22 * blow * quiet * (1 - held));
  }
  /** Too far away for anybody to see: only what the animator says. */
  plain(given: ArrayLike<number>) { for (let i = 0; i < FACES; i++) this.face[i] = given[i]; this.at = null; this.mine = 0; }
}
