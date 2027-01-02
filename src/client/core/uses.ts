// What a player's hands do at a thing, and what the thing does in them. One way for every use: he turns to it, his hands go there, it moves when they are there and with
// them, and then they come back. The stage says of a thing how it moves and where one takes it (`handled` in stage/score.ts), the snapshot says who has hold of it: `on`,
// `done` and the key, the same as the sign (sim/offers.ts). Here both meet, once in every picture and before the bodies are drawn, so that thing and hand are in the same
// place. The arms are characters/motion/player.ts. Only pictures: the simulation decides when a door is open, and never waits for a hand.
import { Button, type PlayerState, type Snapshot, type Vec3 } from '../../shared/types.ts';

/** Where a thing is, as on a note of the stage. */
export interface Pose { position: Vec3; yaw?: number; pitch?: number; roll?: number }
export interface Handled {
  /** The prop it is about. */
  use: string;
  /** The simulation is through with it: it goes all the way. */
  done: boolean;
  /** From 0, untouched, to 1, where it stays. */
  pose(k: number): Pose;
  /** Where hands take it, in its own space. Two places: one for each hand. One: the hand that has no gun. A rail: from and to, both hands side by side where he stands. */
  hold: readonly Vec3[]; rail?: boolean;
  /** What the fingers close round, in its own space. */
  round: Vec3;
  /** He takes it from underneath. */
  under?: boolean;
  /** How far it is when the key has done its work, and how many seconds it takes from there. */
  part?: number; seconds?: number;
  /** One press, and it is his: whose. If he stands near enough his hand goes there first, and from then on the thing goes wherever the hand goes, `pose` only says how it
   *  lies in it; otherwise he has it at once. */
  by?: number;
}
/** Somebody has just used this, his hand went to `at`, and has it `there` seconds after the key. */
export interface Taking { use?: string; at: Vec3; t: number; there: number }
/** What the body is told, in the world. `mouth`: it is at his own mouth, lies on his open hand, and he turns to nothing. */
export interface Using { at: readonly Vec3[]; round: Vec3; under: boolean; mouth?: true }
/** Something that hangs on somebody and goes to his mouth while the key is held: a horn. In its own space it points to -x: where his hand has it, and what comes to his lips. */
export interface Blown { by: number; grip: Vec3; tip: Vec3 }
/** How far it is on its way from his back to his mouth, 0 to 1, and where it is when it is in his hand. */
export interface Raised { k: number; hand?: Pose }
/** Radians by which it points up. */ const RAISED = -0.9;
/** Seconds for which he keeps it there when the key has done its work: it still sounds. */ const SOUNDS = 1.6;

/** Seconds a hand takes to get there at most; before that nothing moves. */ export const ARRIVES = 0.32;
/** To what lies at his feet he kneels first, and that takes longer: metres over them, and seconds. */ const LOW = 0.4, KNEELS = 0.46;
/** Metres from his middle to the place at which an arm and his back reach it, and how many seconds the thing waits at most for him to walk up to it (shared/nears.ts). */ const REACHES = 0.75, WAITS = 1.1;
/** And from which he lets go of what falls or swings away from him: nobody's arm gets longer. */ const ARM = 1.08;
/** Metres between two hands on a rail. */ const APART = 0.5;
/** Metres he may go while the thing still moves: then he has let go of it. */ const LEAVES = 0.7;
/** Seconds a hand needs to touch something and to let go of it, standing and on his knee; and metres he may go meanwhile. */ const TOUCHES = ARRIVES + 0.14, STOOPS = KNEELS + 0.14, GOES = 0.3;
/** Seconds for which whatever vanishes beside it has gone with his hand, and how far he had to be with it. */ const TAKES = 0.9, NEARLY = 0.6;
/** Seconds the word that something is done may come after the key has done it. */ const LATE = 0.3;
/** Seconds after which a thing nobody draws any more is forgotten. */ const FORGOTTEN = 1;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (t: number) => t * t * (3 - 2 * t);

/** A point of the thing in the world: rotation order YXZ, as the stage draws it. */
export function placed(p: Pose, [x, y, z]: Vec3, turnOnly = false): Vec3 {
  const { yaw = 0, pitch = 0, roll = 0 } = p, cz = Math.cos(roll), sz = Math.sin(roll), cx = Math.cos(pitch), sx = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw);
  const X = x * cz - y * sz, Y0 = x * sz + y * cz, Y = Y0 * cx - z * sx, Z = Y0 * sx + z * cx, o = turnOnly ? [0, 0, 0] : p.position;
  return [o[0] + X * cy + Z * sy, o[1] + Y, o[2] + Z * cy - X * sy];
}

class Thing {
  spec: Handled; k: number; pose: Pose; unseen = 0;
  /** Who has his hands on it, for how long, and where he stood when it was done. */
  by: number | null = null; since = 0; private late = 0; private lost = 0; private from = 0; private begun = 0; private goes: number; private stood: Vec3 = [0, 0, 0]; private places: readonly Vec3[] = [];
  constructor(spec: Handled) { this.spec = spec; this.goes = spec.done ? 1 : -1; this.k = spec.done ? 1 : 0; this.pose = spec.pose(this.k); }
  private takes(p: PlayerState) {
    this.by = p.id; this.since = this.late = 0; this.begun = p.done ?? 0; this.finds(p);
  }
  private finds(p: PlayerState) {
    const { hold, rail } = this.spec; this.places = hold; if (!rail) return;
    // On a rail he takes it where he stands, and not at its end.
    const [a, b] = hold, A = placed(this.pose, a), B = placed(this.pose, b), d = [0, 1, 2].map((i) => B[i] - A[i]), l = Math.hypot(d[0], d[1], d[2]) || 1, half = APART / 2 / l;
    const u = clamp(((p.position[0] - A[0]) * d[0] + (p.position[2] - A[2]) * d[2]) / (d[0] ** 2 + d[2] ** 2 || 1), Math.min(0.5, half), Math.max(0.5, 1 - half)), on = (t: number): Vec3 => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * clamp(t)) as Vec3;
    this.places = [on(u - half), on(u + half)];
  }
  private reaches(p: PlayerState, far = REACHES) { return this.places.some((q) => { const at = placed(this.pose, q); return Math.hypot(at[0] - p.position[0], at[2] - p.position[2]) < far; }); }
  /** `gone`: the prop cannot be used any more, and for a moment the word that it is done may still be on its way. */
  step(dt: number, user: PlayerState | undefined, was: PlayerState | undefined, pressed?: PlayerState, gone = false) {
    const { spec } = this, part = spec.part ?? 0;
    if (pressed && spec.done && this.goes < 0 && this.by === null) { if (free(pressed)) this.takes(pressed); if (this.by !== null && this.reaches(pressed)) was = pressed; else { this.by = null; if (spec.by !== undefined) this.goes = 1; } }
    if (user && this.by !== user.id && !spec.done) this.takes(user);
    // Before he is there his hands have nothing to do, and on a rail he takes hold where he comes to stand.
    const he = this.by === null ? undefined : user ?? was;
    if (he && !this.since && (this.late += dt) < WAITS) { this.finds(he); if (this.reaches(he)) this.since = dt; } else this.since += dt;
    if (spec.done) {
      if (this.goes < 0) { this.goes = 0; this.from = this.k; if (was) this.stood = [...was.position]; }
      if (this.goes < 1) { const waits = this.by !== null && this.since < (was && this.places.every((q) => placed(this.pose, q)[1] - was!.position[1] < LOW) ? KNEELS : ARRIVES); if (!waits) this.goes = Math.min(1, this.goes + dt / (spec.seconds ?? 0.6)); this.k = this.from + (1 - this.from) * ease(this.goes); }
      // He has gone, aims, or was knocked down, or it is out of his reach: the thing goes on alone.
      if (this.goes >= 1 || !was || (this.goes > 0 && !this.reaches(was, ARM)) || !free(was) || Math.hypot(was.position[0] - this.stood[0], was.position[2] - this.stood[2]) > LEAVES) { this.by = null; if (spec.by !== undefined) this.goes = 1; }
      if (this.goes >= 1) this.k = 1;
    } else {
      this.goes = -1; if (user) this.lost = 0; else if (!gone || (this.lost += dt) > LATE) this.by = null;
      if (user && this.since <= ARRIVES) this.begun = user.done ?? 0;
      // What has been done already stays done when he takes hold again, and the thing comes up to there.
      const begun = Math.min(this.begun, 0.5), far = user && this.since > ARRIVES ? ease(clamp(((user.done ?? 0) - begun) / (1 - begun))) : 0, to = part * far;
      this.k += (to - this.k) * (1 - Math.exp(-(user ? 16 : 9) * dt));
    }
    this.pose = spec.pose(this.k);
  }
  /** It is in his hand and nowhere else. */
  get carried() { return this.spec.by !== undefined && this.by !== null && this.goes > 0; }
  /** Where it is, with the palm where it was drawn last. */
  where(palms: ReadonlyMap<number, Vec3>): Pose {
    const palm = this.carried ? palms.get(this.by!) : undefined; if (!palm) return this.pose;
    const grip = placed(this.pose, this.spec.hold[0], true); return { ...this.pose, position: [palm[0] - grip[0], palm[1] - grip[1], palm[2] - grip[2]] };
  }
  hold(): Using { return { at: this.places.map((p) => placed(this.pose, p)), round: placed(this.pose, this.spec.round, true), under: !!this.spec.under }; }
}
const free = (p: PlayerState) => p.health > 0 && !p.aiming && !((p.motion?.buttons ?? 0) & Button.fire) && !p.floored && !p.stunt && p.vehicle === null && (p.stance === 'stand' || p.stance === 'crouch');

export class Uses {
  private things = new Map<string, Thing>(); private held = new Map<number, Using>();
  /** The palm of the hand that has no gun, in the world, as it was drawn last: motion/player.ts. */ readonly palms = new Map<number, Vec3>();
  private touches = new Map<number, { at: Vec3; t: number; use?: string; stood?: Vec3 }>();
  /** Who holds the key at a thing that has no handle of its own, how far he is, and since when his hand is on its way there. */ private works = new Map<number, { use: string; at: Vec3; done: number; t: number; /** Seconds it takes. */ low: number }>();
  /** Who has just used what, where his hand went or is, and how many seconds ago: whatever he takes away with him goes in that hand (stage/takes.ts). `there`: seconds until the hand has it. */
  private last = new Map<number, Taking>();
  /** All of them, and whoever is as good as through with it: the stage knows that it is gone before the hands are asked. */
  *taking(): Iterable<[number, Taking]> { yield* this.last; for (const [id, w] of this.works) if (w.done > NEARLY && !this.last.has(id)) yield [id, { use: w.use, at: w.at, t: 0, there: Math.max(0, w.low - w.t) }]; }
  /** Who has something in his hand that he has just taken: stage/takes.ts. */ readonly holding = new Set<number>();
  /** His mouth and where he looks, as he was drawn last: motion/player.ts. */ readonly mouths = new Map<number, { at: Vec3; yaw: number }>();
  private blown = new Map<string, Blown & { k: number; done: number; sounds: number; unseen: number }>();
  /** The stage, in every picture in which he has it on him. `use`: the prop that is used with it. */
  raised(use: string, spec: Blown): Raised {
    const b = this.blown.get(use); if (b) Object.assign(b, spec, { unseen: 0 }); else this.blown.set(use, { ...spec, k: 0, done: 0, sounds: 0, unseen: 0 });
    const k = b?.k ?? 0, palm = this.palms.get(spec.by), m = this.mouths.get(spec.by); if (!k || !palm || !m) return { k: 0 };
    const turn = { yaw: m.yaw - Math.PI / 2, roll: RAISED }, grip = placed({ position: palm, ...turn }, spec.grip, true); return { k, hand: { position: [palm[0] - grip[0], palm[1] - grip[1], palm[2] - grip[2]], ...turn } };
  }
  /** Whether he has one of these at his mouth, or brings it there. */
  private blows(q: PlayerState, p: PlayerState, s: Snapshot, dt: number): Using | null {
    let now: Using | null = null;
    for (const [use, b] of this.blown) {
      if (b.by !== q.id) continue; if ((b.unseen += dt) > FORGOTTEN) { this.blown.delete(use); continue; }
      const prop = s.props?.find((o) => o.id === use), m = this.mouths.get(q.id), held = !!prop?.active && q.on?.[0] === 'prop' && s.props?.[q.on[1]] === prop && !!((p.motion?.buttons ?? 0) & Button.use);
      if (held) b.done = q.done ?? 0; else { if (b.done > NEARLY && !prop?.active) b.sounds = SOUNDS; b.done = 0; b.sounds = Math.max(0, b.sounds - dt); }
      const up = (held || b.sounds > 0) && !!m && free(p); if (!up) b.sounds = 0; b.k = clamp(b.k + (up ? dt : -dt) / ARRIVES); if (!up) continue;
      const turn: Pose = { position: m!.at, yaw: m!.yaw - Math.PI / 2, roll: RAISED }; now = { at: [placed(turn, b.grip.map((v, i) => v - b.tip[i]) as Vec3)], round: placed(turn, [-1, 0, 0], true), under: true, mouth: true };
    }
    return now;
  }
  reset() { this.holding.clear(); this.blown.clear(); this.mouths.clear(); this.things.clear(); this.held.clear(); this.palms.clear(); this.touches.clear(); this.works.clear(); this.last.clear(); }
  /** One press was enough, and it is done (the event of the simulation): his free hand goes there and comes back. If the thing has a handle, `use`, it goes to that, and the thing moves with it. */
  touch(id: number, at: Vec3, use?: string) { this.touches.set(id, { at, t: 0, use }); this.last.set(id, { use, at, t: 0, there: ARRIVES }); }
  /** The stage, in every picture in which the thing is there. Where it is now. */
  tell(key: string, spec: Handled): Pose {
    const t = this.things.get(key); if (!t) { const n = new Thing(spec); this.things.set(key, n); return n.pose; }
    t.spec = spec; t.unseen = 0; return t.where(this.palms);
  }
  /** It has come to where it stays. */
  over(key: string) { const t = this.things.get(key); return !!t && t.k >= 1; }
  /** Once in every picture, before the bodies. `state`: what this machine knows of somebody, which for its own player is ahead of the snapshot. `solid`: metres to the first solid thing between two places. */
  step(dt: number, s: Snapshot, state: (p: PlayerState) => PlayerState = (p) => p, solid?: (from: Vec3, to: Vec3) => number, drags?: (prop: number) => boolean) {
    this.held.clear(); for (const [id, l] of this.last) { const p = l.t ? undefined : s.players.find((q) => q.id === id); if (p && l.there === ARRIVES && l.at[1] - p.position[1] < LOW) l.there = Math.max(l.there, KNEELS); if ((l.t += dt) > TAKES) this.last.delete(id); }
    for (const [key, t] of this.things) {
      if ((t.unseen += dt) > FORGOTTEN) { this.things.delete(key); continue; }
      const user = s.players.find((p) => p.on?.[0] === 'prop' && s.props?.[p.on[1]]?.id === t.spec.use && free(p) && !!((state(p).motion?.buttons ?? 0) & Button.use));
      let one = t.spec.by; if (one === undefined) for (const [id, h] of this.touches) if (h.use === t.spec.use) one = id;
      t.step(dt, user, t.by === null ? undefined : s.players.find((p) => p.id === t.by), one === undefined ? undefined : s.players.find((p) => p.id === one), !s.props?.some((q) => q.active && q.id === t.spec.use));
      if (t.by !== null && !t.carried) this.held.set(t.by, t.hold());
    }
    for (const q of s.players) {
      const p = state(q), blows = this.blows(q, p, s, dt); if (blows) { this.works.delete(q.id); this.touches.delete(q.id); this.held.set(q.id, blows); continue; }
      // The key held at anything else: his free hand lies on it until it is done.
      const on = q.on?.[0] === 'prop' && q.done !== undefined && q.done > 0 && !drags?.(q.on[1]) ? s.props?.[q.on[1]] : undefined, w = this.works.get(q.id);
      if (on?.active && free(p) && (p.motion?.buttons ?? 0) & Button.use) {
        if (!w || w.at !== on.position && Math.hypot(...w.at.map((v, i) => v - on.position[i])) > 0.3) this.works.set(q.id, { use: on.id, at: on.position, done: q.done!, t: 0, low: on.position[1] - p.position[1] < LOW ? KNEELS : ARRIVES }); else { w.at = on.position; w.done = q.done!; }
        if (Math.hypot(on.position[0] - p.position[0], on.position[2] - p.position[2]) < REACHES && !this.held.has(q.id)) { this.works.get(q.id)!.t += dt; this.held.set(q.id, this.outside(p, on.position, solid)); }
      } else if (w) { this.works.delete(q.id); if (w.done > NEARLY && !this.last.has(q.id)) { this.last.set(q.id, { use: w.use, at: w.at, t: 0, there: Math.max(0, w.low - w.t) }); if (!this.held.has(q.id)) this.touches.set(q.id, { at: w.at, t: Math.min(w.t, w.low) }); } }
      const to = p.nears?.[2] && q.on?.[0] === 'prop' ? s.props?.[q.on[1]]?.position : undefined;
      // He walks up to it: with the last step his hand sets out, and is there when he is.
      if (to && Math.hypot(to[0] - p.nears![0], to[2] - p.nears![1]) < 0.05 && Math.hypot(to[0] - p.position[0], to[2] - p.position[2]) < REACHES + 0.25) this.touches.set(q.id, { at: to, t: 0 });
      const t = this.touches.get(q.id); if (!t) continue;
      t.stood ??= [...p.position];
      if ((t.t += dt) > (t.at[1] - p.position[1] < LOW ? STOOPS : TOUCHES) || !free(p) || Math.hypot(p.position[0] - t.stood[0], p.position[2] - t.stood[2]) > GOES) { this.touches.delete(q.id); continue; }
      if (this.held.has(q.id)) continue;
      this.held.set(q.id, this.outside(p, t.at, solid));
    }
  }
  /** To its outside, and not to its middle. */
  private outside(p: PlayerState, at: Vec3, solid?: (from: Vec3, to: Vec3) => number): Using {
    const from: Vec3 = [p.position[0], p.position[1] + (p.stance === 'crouch' ? 0.95 : 1.35), p.position[2]], way = at.map((v, i) => v - from[i]), far = Math.hypot(way[0], way[1], way[2]) || 1, k = Math.max(0.2, Math.min(far - 0.08, (solid?.(from, at) ?? far) - 0.05)) / far;
    return { at: [from.map((v, i) => v + way[i] * k) as Vec3], round: [0, 1, 0], under: false };
  }
  /** What he has his hands on. */
  of(id: number): Using | null { return this.held.get(id) ?? null; }
}
/** It is the palm that is led, and the fingers hang down from it. */ const FINGERS = 0.1;
/** Metres from his shoulder towards a place until something solid is in the way: a wall, a table, or the ground. What a mission puts on a lawn often lies a hand's breadth under it, and only its picture stands on top. */
export function reachable(world: { ray(x: number, y: number, z: number, dx: number, dy: number, dz: number, limit: number): number; distance: number; groundHeight(x: number, z: number, maxY?: number): number } | undefined, a: Vec3, b: Vec3): number {
  const d = b.map((v, i) => v - a[i]), far = Math.hypot(d[0], d[1], d[2]) || 1; if (!world) return far;
  const hit = world.ray(a[0], a[1], a[2], d[0] / far, d[1] / far, d[2] / far, far) >= 0 ? world.distance : far, floor = world.groundHeight(b[0], b[2], a[1]) + FINGERS;
  return floor > b[1] ? Math.min(hit, (far * (a[1] - floor)) / (a[1] - b[1])) : hit;
}
/** One game on a page, one of these. */
export const uses = new Uses();
