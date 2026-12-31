import { TICK_DT as dt } from './constants.ts';
import { RISE as LIES, topple } from './bodies.ts';
import { along, type Course } from './course.ts';
import { gait } from './gait.ts';
import { Button as B, type InputFrame, type PlayerState, type Vec3 } from './types.ts';

// Hanging, climbing, squeezing through, being swept away and held by a hand. Part of stepMovement, so the host and
// the player's own machine move him alike. While one of these holds him he follows the course and not the walls.

export type StuntKind = 'hang' | 'pull' | 'leap' | 'climb' | 'squeeze' | 'skid' | 'swept' | 'rise' | 'held' | 'lift' | 'grip' | 'carried' | 'borne';
/** Order is part of the wire format. Append only. */
export const STUNTS: readonly StuntKind[] = ['hang', 'pull', 'leap', 'climb', 'squeeze', 'skid', 'swept', 'rise', 'held', 'lift', 'grip', 'carried', 'borne'];
export interface Stunt {
  kind: StuntKind;
  /** Position of the edge or line in the course, of the piece for skid. */
  on: number;
  /** Ticks in this state, and how many it takes. 0: as long as he likes. */
  t: number;
  n: number;
  /** Metres along the edge or line. */
  u: number;
  /** Yaw of his body. He looks and aims where he likes. */
  face: number;
  /** held, lift, grip: the player at the other end. A person is named by the edge. */
  with?: number;
}
/** Feet below the lip, and body away from the wall, while he hangs. */
export const HANG = 2,
  OFF = 0.34;
const PULL = 30,
  /** Two metres and more at two metres a second, and a moment in between: 1.5 s. */
  LIFT = 45,
  RISE = 20,
  /** Hanging from a hand he is a little lower. */
  ARM = 0.3,
  SETTLE = 8,
  /** Metres in one tick that somebody takes to the lip where another one hangs: a quick step. */
  HASTE = 0.13,
  /** Metres in one tick at which a stream draws somebody in who is not in it yet. */
  DRAWN = 0.45,
  /** With somebody coming to help him, he gives them so long. */
  WAIT = 50,
  /** Ticks until somebody who needs a hand finds his own way up. */
  STUBBORN = 240;

/** Weapons in these states: one hand is free, or none. Anything else is up to the player. */
export const oneHand = (p: PlayerState) => !!p.stunt && (p.stunt.kind === 'hang' || p.stunt.kind === 'climb' || p.stunt.kind === 'held' || p.stunt.kind === 'grip');
export const noHand = (p: PlayerState) => !!p.stunt && p.stunt.kind !== 'skid' && !oneHand(p);
/** How far his aim swings while he hangs, in radians. The host bends the shot by it and the camera the picture. */
export function sway(p: PlayerState): [yaw: number, pitch: number] {
  if (!oneHand(p) || p.stunt!.kind === 'grip') return [0, 0];
  const t = p.stunt!.t, k = (p.aiming ? 0.6 : 1) * Math.min(1, t / 20);
  return [k * (0.026 * Math.sin(t * 0.093) + 0.011 * Math.sin(t * 0.231 + 1)), k * (0.017 * Math.sin(t * 0.127 + 2) + 0.008 * Math.sin(t * 0.29))];
}

interface Wish {
  /** Direction he pushes towards, in the world. */
  x: number;
  z: number;
  strength: number;
}
const soft = (k: number) => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };

/** At one speed nearly all the way, with a soft beginning and end. */
const even = (k: number) => { const c = Math.max(0, Math.min(1, k)), a = 0.15, top = 1 / (1 - a); return c < a ? (top * c * c) / (2 * a) : c > 1 - a ? 1 - (top * (1 - c) * (1 - c)) / (2 * a) : top * (c - a / 2); };
/** So far is the lip above his feet when his chest lies on it and a knee comes over, m. */
const KNEE = 0.95;
/** Whoever catches a lip: metres a second at which his arms draw him to it, how much they change his speed in one tick, and how far they give. */
/** Hand over hand away from under something, metres a second. */
const ALONG = 1.3;
const DRAWS = 5, TAKES = 2.5, GIVES = 0.12;

/** Metres he has gone back `t` ticks after his friend began to come up. He waits until there is a knee over the lip. */
export const stepBack = (room: number, t: number) => (room / 10) * soft((t / LIFT - 0.3) / 0.6);
function place(course: Course, on: number, u: number, off: number, depth: number, tick = course.now): Vec3 {
  const e = course.edge(on, tick), a = e.a;
  return [a[0] + e.tx * u + e.ox * off, a[1] + e.ty * u - depth, a[2] + e.tz * u + e.oz * off];
}
/** Moves him there and tells everybody how fast that was. */
function to(p: PlayerState, at: Vec3, k = 1) {
  for (let i = 0; i < 3; i++) {
    const d = (at[i] - p.position[i]) * k;
    p.position[i] += d;
    p.velocity[i] = d / dt;
  }
}
/** Pulls him there, as far as what stands in between lets him: metres that are missing. */
export type Pulls = (at: Vec3, height: number) => number;
/** Ticks for which something may hold on to him that is dragged, before he is through it. Then the line runs through something solid, and that is counted: no line may. */
const HELD = 45;
export const forced = { ticks: 0 };
/** The line draws him on. Caught on something he hangs there, and the line waits for him: `went` are the metres it has gone on in this tick. */
function hauled(p: PlayerState, s: Stunt, at: Vec3, k: number, went: number, height: number, pulls?: Pulls) {
  if (!pulls || s.n >= HELD) { to(p, at, k); if (s.n && ++s.n > HELD * 1.5) s.n = 0; forced.ticks++; return; }
  const short = pulls([0, 1, 2].map((i) => p.position[i] + (at[i] - p.position[i]) * k) as Vec3, height);
  if (short > 0.04) { s.u = Math.max(0, s.u - Math.min(went, short)); s.n++; } else s.n = 0;
}
/** Lets go of whatever it is. He keeps his place and falls, unless there is ground. */
export function drop(p: PlayerState) {
  delete p.stunt;
  p.stance = 'air';
}

/** The edge his hands reach now. He may be falling, jumping, or stepping off. */
function reach(p: PlayerState, course: Course, wish: Wish) {
  const [x, y, z] = p.position, v = p.velocity;
  let best = -1, score = Infinity, at = 0;
  course.def.edges?.forEach((def, i) => {
    if (!course.open(def)) return;
    const e = course.edge(i), flat = Math.hypot(e.tx, e.tz) || 1, tx = e.tx / flat, tz = e.tz / flat;
    const u = ((x - e.a[0]) * tx + (z - e.a[2]) * tz) / flat, out = (x - e.a[0]) * e.ox + (z - e.a[2]) * e.oz;
    if (u < -0.3 || u > e.length + 0.3 || out < -0.35 || out > (def.reach ?? (def.hand ? 2.2 : 0.85)) * (1 + 0.45 * Math.min(3, course.state.mercy ?? 0))) return;
    const s = Math.max(Math.min(0.25, e.length / 2), Math.min(e.length - Math.min(0.25, e.length / 2), u)), hand = e.a[1] + e.ty * s - y;
    // Feet first off a tipping floor, his hands trail him. At four metres a second the
    // rim is already out of reach by the time he would be upright underneath it.
    const trailing = def.holds && def.on !== undefined && p.motion?.rode !== undefined && !p.motion.leap &&
      out > OFF && out < 1.4 && v[1] < 0 && v[0] * e.ox + v[2] * e.oz > 2;
    // Falling fast he passes more than a hand's breadth in a tick.
    if (hand < (trailing ? 0.2 : 1.1) || hand > HANG + 0.12 + Math.max(0, -v[1] * dt)) return;
    // Somebody who pushes off is let go.
    if (!def.holds && v[0] * e.ox + v[2] * e.oz > 2 && (v[1] > 0 || wish.x * e.ox + wish.z * e.oz > 0.5) && !def.hand) return;
    const mark = Math.abs(out) + Math.abs(HANG - hand);
    if (mark >= score) return;
    score = mark;
    best = i;
    at = s;
  });
  return best < 0 ? null : { on: best, u: at };
}
/** The next lip in the direction he pushes, or above him. */
function next(p: PlayerState, course: Course, from: number, wish: Wish, up: boolean) {
  const [x, y, z] = p.position, len = Math.hypot(wish.x, wish.z) || 1, dx = wish.x / len, dz = wish.z / len, lip = y + HANG;
  let best = -1, score = Infinity, at = 0;
  course.def.edges?.forEach((def, i) => {
    if (i === from || !course.open(def)) return;
    const e = course.edge(i), flat = Math.hypot(e.tx, e.tz) || 1;
    // Aim for the spot straight ahead, or the nearest there is.
    const want = ((x + (up ? 0 : dx * 1.5) - e.a[0]) * e.tx + (z + (up ? 0 : dz * 1.5) - e.a[2]) * e.tz) / flat / flat;
    const u = Math.max(Math.min(0.25, e.length / 2), Math.min(e.length - Math.min(0.25, e.length / 2), want));
    const X = e.a[0] + e.tx * u + e.ox * OFF - x, Y = e.a[1] + e.ty * u - lip, Z = e.a[2] + e.tz * u + e.oz * OFF - z, d = Math.hypot(X, Z);
    if (up ? d > 0.7 || Y < 0.5 || Y > 1.8 : d > 4.4 || d < 0.5 || Y > 1.3 || Y < -4 || (X * dx + Z * dz) / d < 0.55) return;
    const mark = d + Math.abs(Y) * 0.7 - (up ? 0 : (X * dx + Z * dz) / d);
    if (mark >= score) return;
    score = mark;
    best = i;
    at = u;
  });
  return best < 0 ? null : { on: best, u: at };
}
function leap(p: PlayerState, course: Course, goal: { on: number; u: number }) {
  const at = place(course, goal.on, goal.u, OFF, HANG), e = course.edge(goal.on);
  p.stunt = { kind: 'leap', on: goal.on, u: goal.u, t: 0, n: Math.max(12, Math.min(26, Math.round(9 + 3.6 * Math.hypot(at[0] - p.position[0], at[1] - p.position[1], at[2] - p.position[2])))), face: Math.atan2(e.ox, e.oz) };
}
export function start(p: PlayerState, course: Course, kind: 'climb' | 'squeeze' | 'carried', on: number, u: number, out: number[]) {
  p.stunt = { kind, on, u, t: 0, n: 0, face: Math.atan2(out[0], out[1]) };
}

/** Where each of the four belongs on something they share, in places from its middle. */
const LANES = [0.5, -0.5, 1.5, -1.5];
const lane = (p: PlayerState, wide: number) => LANES[p.id % 4] * wide;
/** From `u` towards his own place on a lip or line of this length, hand over hand. The further he has to go the faster, so that two who go the same way part as well. */
const ownPlace = (p: PlayerState, u: number, length: number) => { const far = length / 2 + lane(p, Math.min(1.05, length / 4)) - u, step = Math.min(5, 0.3 + 3.8 * Math.abs(far)) * dt; return u + Math.max(-step, Math.min(step, far)); };
/** From the end of a sweep straight to a line or a lip, where he is nearest to it. */
function over(p: PlayerState, course: Course, id: string) {
  const on = course.def.lines!.findIndex((o) => o.id === id), edge = course.def.edges?.findIndex((o) => o.id === id) ?? -1, [x, y, z] = p.position;
  if (!course.open(on >= 0 ? course.def.lines![on] : course.def.edges![edge])) return false;
  if (on >= 0) {
    const l = course.line(on), [a, b] = l.points, d = Math.hypot(...b.map((v, i) => v - a[i])) || 1, u = ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1]) + (z - a[2]) * (b[2] - a[2])) / d;
    start(p, course, course.def.lines![on].kind as 'climb' | 'squeeze', on, Math.max(0.05, Math.min(d - 0.05, u)), l.out);
  } else {
    const e = course.edge(edge), u = (x - e.a[0]) * e.tx + (y - e.a[1]) * e.ty + (z - e.a[2]) * e.tz;
    p.stunt = { kind: 'hang', on: edge, u: Math.max(0.25, Math.min(e.length - 0.25, u)), t: 0, n: 0, face: Math.atan2(e.ox, e.oz) };
  }
  return true;
}

/** Is there something to hold on to? Called when he is in the air, and for lines also on the ground. */
type Crew = readonly Pick<PlayerState, 'id' | 'health' | 'stunt'>[] | undefined;
/** Metres along a ladder between the feet of two who climb it: hands under the other one's shoes. */
export const CLEAR = 1.9;
/** How far it is from `u` to whoever else is on this climbing line: ahead along it, or behind. */
function others(p: PlayerState, on: number, u: number, crew: Crew, ahead: boolean) {
  let far = Infinity;
  for (const q of crew ?? []) {
    if (q.id === p.id || q.stunt?.kind !== 'climb' || q.stunt.on !== on || !(q.health > 0)) continue;
    const d = q.stunt.u - u;
    // Two at the same height: the one with the smaller number goes first.
    if (Math.abs(d) < 0.01 ? q.id < p.id === ahead : d > 0 === ahead) far = Math.min(far, Math.abs(d));
  }
  return far;
}
/** So far apart two hang at the same lip, shoulder beside shoulder; and so far to the side he reaches for a free place when he catches it. */
const BESIDE = 0.62, ASIDE = 1.3;
/** Where the others hang at this lip. Whoever pulls himself up still has his hands on it. */
const hanging = (p: PlayerState, on: number, crew: Crew) => (crew ?? []).filter((q) => q.id !== p.id && q.health > 0 && q.stunt?.on === on && (q.stunt.kind === 'hang' || q.stunt.kind === 'pull')).map((q) => ({ id: q.id, u: q.stunt!.u }));
/** The free place at the lip nearest to `u`; without one, the place with the most room. */
function beside(p: PlayerState, on: number, u: number, length: number, crew: Crew) {
  const taken = hanging(p, on, crew), rim = Math.min(0.25, length / 2), room = (at: number) => Math.min(...taken.map((q) => Math.abs(q.u - at)));
  if (!taken.length || room(u) >= BESIDE) return u;
  const places = taken.flatMap((q) => [q.u - BESIDE - 0.01, q.u + BESIDE + 0.01]).filter((at) => at >= rim && at <= length - rim && Math.abs(at - u) <= ASIDE).sort((a, b) => Math.abs(a - u) - Math.abs(b - u));
  return places.find((at) => room(at) >= BESIDE) ?? [u, ...places].reduce((x, y) => (room(y) > room(x) + 0.01 ? y : x));
}
export function grab(p: PlayerState, buttons: number, wish: Wish, course: Course, grounded: boolean, crew?: Crew) {
  const [x, y, z] = p.position;
  let line = -1, u = 0;
  course.def.lines?.forEach((def, i) => {
    if (def.kind === 'sweep' || line >= 0 || !course.open(def)) return;
    // A rail to brace oneself at is no ladder: only the mission gives it to somebody, who stands there already.
    if (def.rail) return;
    const l = course.line(i), [first, second] = l.points, last = l.points[l.points.length - 1], before = l.points[l.points.length - 2];
    for (const [end, inner, at] of [[first, second, 0], [last, before, l.length]] as const) {
      const radius = at === 0 && def.mount ? def.mount.reach : 0.55;
      if (Math.abs(end[1] - y) > 0.6 || Math.hypot(end[0] - x, end[2] - z) > radius) continue;
      // Straight up a wall means into the wall, and back down over the lip means towards it.
      let dx = inner[0] - end[0], dz = inner[2] - end[2], d = Math.hypot(dx, dz);
      if (d < 0.25) [dx, dz, d] = [-l.out[0], -l.out[1], Math.hypot(...l.out) || 1];
      if (wish.strength < 0.3 || (wish.x * dx + wish.z * dz) / d < 0.5) continue;
      line = i;
      u = at ? l.length - 0.05 : 0.05;
    }
    // In the air a climbing line can be caught anywhere, but not by somebody who goes away from it: he has just come off its foot.
    if (def.kind === 'climb' && line < 0 && !grounded && wish.x * l.out[0] + wish.z * l.out[1] < 0.3)
      for (let k = 0.6; k < l.length - 0.6; k += 0.3) {
        const at = along(l.points, l.along, k).at;
        if (Math.hypot(at[0] - x, at[2] - z) < 0.6 && Math.abs(at[1] - y) < 0.3) [line, u] = [i, k];
      }
  });
  // Somebody is still where he would take hold: he waits.
  if (line >= 0 && !course.def.lines![line].apart && Math.min(others(p, line, u, crew, true), others(p, line, u, crew, false)) < CLEAR) return false;
  if (line >= 0) {
    start(p, course, course.def.lines![line].kind as 'climb' | 'squeeze', line, u, course.line(line).out);
    return true;
  }
  if (grounded || p.velocity[1] > 3) return false;
  const edge = reach(p, course, wish);
  // Crouched he does not want to hang. Where nobody can let go (`holds`) that key says nothing, and he grabs it all the same.
  if (!edge || (buttons & B.crouch && !course.def.edges![edge.on].holds)) return false;
  // Nothing to hold on to where something lies over it and no free part is near.
  if (course.freeNear(edge.on, edge.u) === null) return false;
  const e = course.edge(edge.on);
  p.stunt = { kind: 'hang', on: edge.on, u: beside(p, edge.on, edge.u, e.length, crew), t: 0, n: 0, face: Math.atan2(e.ox, e.oz) };
  return true;
}

/** Lying he slides over the rim of the piece `on`: does he get hold of its lip? One that nobody can let go of again is the mission's to give, not his to find. */
export function slips(p: PlayerState, course: Course, on: number, crew?: Crew, oppositeOnly = false) {
  const [x, y, z] = p.position, i = course.def.edges?.findIndex((def, n) => {
    const across = def.acrossFrom !== undefined && course.piece(def.acrossFrom) === on;
    if (def.holds || (!across && (oppositeOnly || def.on === undefined || course.piece(def.on) !== on)) || !course.open(def)) return false;
    const e = course.edge(n), flat = Math.hypot(e.tx, e.tz) || 1, u = ((x - e.a[0]) * e.tx + (z - e.a[2]) * e.tz) / flat / flat, out = (x - e.a[0]) * e.ox + (z - e.a[2]) * e.oz;
    // He already lies at the lip. Catch the far side only when sliding toward it,
    // within an arm's length in both axes together, with space for his hands.
    if (across) return u >= 0 && u <= e.length && out > 0 && p.velocity[0] * e.ox + p.velocity[2] * e.oz < 0 &&
      Math.hypot(out, e.a[1] + e.ty * u - y) <= 0.85 && course.freeNear(n, u) !== null;
    return u > -0.3 && u < e.length + 0.3 && out > -0.3 && out < 0.6 && Math.abs(e.a[1] + e.ty * u - y) < 0.6;
  }) ?? -1;
  if (i < 0) return false;
  const e = course.edge(i), flat = Math.hypot(e.tx, e.tz) || 1, rim = Math.min(0.25, e.length / 2), u = Math.max(rim, Math.min(e.length - rim, ((x - e.a[0]) * e.tx + (z - e.a[2]) * e.tz) / flat / flat));
  p.stunt = { kind: 'hang', on: i, u: beside(p, i, u, e.length, crew), t: 0, n: 0, face: Math.atan2(e.ox, e.oz) };
  return true;
}

/** Does something carry him off at this very tick? Announced ahead, so his own machine knows it as well. */
export function swept(p: PlayerState, course: Course) {
  const due = course.state.sweeps.find((s) => s.at === course.now && (!s.near || Math.hypot(...s.near.map((v, i) => v - p.position[i])) <= s.radius));
  if (!due) return false;
  const { on } = due, l = course.line(on), now = p.stunt, holds = now && (now.kind === 'hang' || now.kind === 'pull' ? course.def.edges?.[now.on] : now.kind === 'climb' ? course.def.lines?.[now.on] : undefined);
  // Hands that do not let go. And whoever is on his way there already is not begun again.
  if ((holds?.holds && course.open(holds)) || (now?.kind === 'swept' && now.on === on && course.def.lines![on].apart)) return false;
  let best = Infinity, u = 0;
  for (let k = 0; k <= l.length; k += 0.5) {
    const at = along(l.points, l.along, k).at, d = Math.hypot(...at.map((v, i) => v - p.position[i]));
    if (d < best) [best, u] = [d, k];
  }
  const { dir } = along(l.points, l.along, u);
  p.stunt = { kind: 'swept', on, u, t: 0, n: 0, face: Math.hypot(dir[0], dir[2]) > 0.2 || !course.def.lines![on].out ? Math.atan2(-dir[0], -dir[2]) : Math.atan2(l.out[0], l.out[1]) };
  return true;
}

/** Who is carried `aloft` beside whom: metres to the side of the line, and metres behind the first. The fourth is behind the lens of the first. */
const ABREAST: readonly (readonly [lane: number, lag: number])[] = [[0, 0], [0.95, 0.9], [-0.95, 0.5], [0, 4.6]];
/**
 * One tick of whatever holds him. False: nothing does any more, and he moves on his own feet.
 * `pressed` are the buttons that went down with this frame.
 */
export function stepStunt(p: PlayerState, input: InputFrame, pressed: number, wish: Wish, course: Course, clear: (at: Vec3, height: number) => boolean, crew?: Crew, floor?: (x: number, z: number, max: number) => number, pulls?: Pulls): boolean {
  const s = (p.stunt = { ...p.stunt! }), { kind } = s;
  s.t++;
  p.swimming = false;
  if (kind === 'swept' || kind === 'carried' || kind === 'climb' || kind === 'squeeze') {
    const def = course.def.lines?.[s.on];
    if (!def || !course.open(def)) { drop(p); return false; }
    const l = course.line(s.on);
    if (kind === 'carried') {
      // On their shoulders, face up. They set the pace, and he only looks around.
      s.u = Math.min(l.length, s.u + (def.speed ?? 1.7) * Math.min(1, s.t / 20) * dt);
      const { at, dir } = along(l.points, l.along, s.u);
      s.face = Math.atan2(-dir[0], -dir[2]);
      to(p, [at[0], at[1] + 0.9 + Math.sin(s.t * 0.33) * 0.05, at[2]], s.t < SETTLE ? 0.35 : 1);
      p.stance = 'dive';
      return true;
    }
    if (kind === 'swept') {
      // Down a slope a lane stays as wide as it is: `flat` is what is left of the way when one looks at it from above.
      const from = along(l.points, l.along, s.u), aloft = def.as === 'aloft', flat = (d: Vec3) => (aloft || def.apart ? 1 / (Math.hypot(d[0], d[2]) || 1) : 1), wide = flat(from.dir), side: Vec3 = [-from.dir[2] * wide, 0, from.dir[0] * wide];
      let off = (p.position[0] - from.at[0]) * side[0] + (p.position[2] - from.at[2]) * side[2];
      const width = def.width ?? 1.5;
      // Whoever was further off is drawn in. He can steer inside the stream.
      if (def.apart) {
        // Each of the four is drawn to his own place across it, and the stream waits for whoever is still some way off.
        off = Math.abs(off) > width ? off * 0.92 : Math.max(-width, Math.min(width, off + (lane(p, Math.min(0.66, width / 2)) * (def.apart === -1 ? -1 : 1) - off) * Math.min(1, 6 * dt)));
        const was = s.u, behind = Math.hypot(from.at[0] + side[0] * off - p.position[0], from.at[2] + side[2] * off - p.position[2]);
        s.u = Math.min(l.length, s.u + (def.speed ?? 7) * Math.min(1, 0.35 + s.t / 18) * (behind > 0.8 ? 0.25 : 1) * dt);
        // The next segment may be steeper. Measure the same lateral metres
        // against its horizontal normal as we used to find the current lane.
        const at = along(l.points, l.along, s.u), span = off * flat(at.dir);
        const X = at.at[0] - at.dir[2] * span - p.position[0], Z = at.at[2] + at.dir[0] * span - p.position[2];
        const k = Math.min(1, 0.36 / Math.max(0.36, Math.hypot(X, Z)));
        s.face = Math.atan2(-at.dir[0], -at.dir[2]);
        hauled(p, s, [p.position[0] + X * k, p.position[1] + (at.at[1] - p.position[1]) * 0.3 * k, p.position[2] + Z * k], 1, s.u - was, def.foot ? 1.29 : 0.89, pulls);
      } else {
        // On the hands of a crowd nobody lies on top of a friend: each has his own lane, and drops back a little in the first two seconds.
        const [own, lag] = aloft ? ABREAST[p.id & 3] : def.as === 'rungs' ? [0, (p.id & 3) * 1.9] : ABREAST[0];
        off -= own;
        off = own + (Math.abs(off) > width ? off * 0.92 : Math.max(-width, Math.min(width, off + (wish.x * side[0] + wish.z * side[2]) * 2.4 * dt)));
        const was = s.u;
        s.u = Math.min(l.length, s.u + (def.speed ?? 7) * Math.min(1, 0.35 + s.t / 18) * dt - (s.t <= 60 ? lag / 60 : 0));
        const at = along(l.points, l.along, s.u);
        // Straight up a wall he keeps his face to it.
        if (Math.hypot(at.dir[0], at.dir[2]) > 0.2 || !def.out) s.face = Math.atan2(-at.dir[0], -at.dir[2]);
        off *= flat(at.dir);
        const goal: Vec3 = [at.at[0] - at.dir[2] * off, p.position[1] + (at.at[1] - p.position[1]) * 0.3, at.at[2] + at.dir[0] * off], gap = Math.hypot(goal[0] - p.position[0], goal[1] - p.position[1], goal[2] - p.position[2]);
        // Whoever is still short of where the stream begins is drawn to it first, and it waits for him. He used to be there at once, nine metres on.
        if (gap > DRAWN + (def.speed ?? 7) * dt) s.u = was;
        hauled(p, s, goal, gap > DRAWN + (def.speed ?? 7) * dt ? DRAWN / gap : 1, Math.max(0, s.u - was), def.foot ? 1.29 : 0.89, pulls);
      }
      p.stance = def.foot ? 'crouch' : 'dive';
      if (s.u < l.length || (def.next && over(p, course, def.next))) return true;
      // On his feet, on rungs or in water it is over with the line. Whoever was dragged along the ground lies there now, with a little of the way still in him, and gets up like anybody who has fallen.
      if (!gait.on || def.foot || def.as === 'rungs' || def.afloat) Object.assign(s, { kind: 'rise', t: 0, n: RISE });
      else {
        const { dir } = along(l.points, l.along, l.length), on = Math.min(2, def.speed ?? 7);
        p.velocity = [dir[0] * on, 0, dir[2] * on];
        topple(p, LIES.most, false);
      }
      return true;
    }
    // Still in the seat he has no room to turn round and aim.
    if (s.u < 1.2 && course.def.pieces?.some((o) => o.aboard === def.id)) p.aiming = false;
    const at = along(l.points, l.along, s.u), into = Math.hypot(l.out[0], l.out[1]) > 0 ? -(wish.x * l.out[0] + wish.z * l.out[1]) : 0;
    const drive = wish.x * at.dir[0] + wish.z * at.dir[2] + into * Math.abs(at.dir[1]) * (at.dir[1] < 0 ? -1 : 1);
    if (kind === 'climb' && s.t > 6 && !def.holds) {
      if (pressed & B.crouch) { drop(p); return true; }
      if (pressed & B.jump) {
        const goal = next(p, course, -1, wish.strength > 0.3 ? wish : { x: -Math.sin(input.yaw), z: -Math.cos(input.yaw), strength: 1 }, false);
        if (goal) leap(p, course, goal);
        else push(p, l.out[0], l.out[1], wish);
        return true;
      }
    }
    // The hands take hold before the boots leave the ground. The line
    // can move under him, so only pause here at a stationary foot.
    const mount = kind === 'climb' ? def.mount : undefined;
    // onGrid rounds the 50 mm grab up to 205/4096 m before the first step.
    if (mount && s.t <= mount.ticks && s.u <= 0.051 && drive >= 0) {
      p.velocity[0] = p.velocity[1] = p.velocity[2] = 0;
      return true;
    }
    // Nobody climbs through the one before him. He slows down below his shoes, and goes on when that one does.
    const room = kind === 'climb' && drive && !def.apart ? Math.max(0, Math.min(1, (others(p, s.on, s.u, crew, drive > 0) - CLEAR) / 0.4)) : 1;
    s.u += room * Math.max(-1, Math.min(1, drive)) * (def.speed ?? (kind === 'climb' ? 1.6 : 0.9)) * (p.aiming ? 0 : 1) * dt;
    // Along the first stretch of it. The rest of such a line only says how high it is.
    if (def.apart) s.u = ownPlace(p, s.u, Math.hypot(...l.points[1].map((v, i) => v - l.points[0][i])));
    // In a seat, or where another line led here, there is no ground to step back on to. Whoever still pushes forward stays.
    if (s.u < 0 && course.hangs(def.id)) s.u = 0;
    const end = (s.u <= 0 && !course.hangs(def.id)) || s.u >= l.length;
    const target = along(l.points, l.along, s.u).at;
    let gain = s.t < SETTLE && !end ? 0.4 : 1;
    // Into a gap he steps, he is not thrown: it can begin half a metre beside him.
    if (kind === 'squeeze' && gain < 1) gain = Math.min(gain, HASTE / Math.max(HASTE, Math.hypot(target[0] - p.position[0], target[1] - p.position[1], target[2] - p.position[2])));
    if (mount) {
      const gap = Math.hypot(target[0] - p.position[0], target[1] - p.position[1], target[2] - p.position[2]);
      if (gap > 0) gain = Math.min(gain, mount.speed * dt / gap);
    }
    // His feet already travel with the deck as his hand closes on the bar.
    // Ease only the reach across it, or he slips behind then snaps ahead.
    if (def.rail && def.on !== undefined && gain < 1) {
      const carried: Vec3 = [...p.position];
      course.carry(course.piece(def.on), carried);
      for (let i = 0; i < 3; i++) carried[i] += (target[i] - carried[i]) * gain;
      to(p, carried);
    } else to(p, target, gain);
    p.stance = kind === 'climb' ? 'mantle' : 'crouch';
    if (s.u >= l.length && s.t > 1 && def.next) {
      const on = course.def.lines!.findIndex((o) => o.id === def.next), edge = course.def.edges?.findIndex((o) => o.id === def.next) ?? -1;
      if (on >= 0) {
        start(p, course, course.def.lines![on].kind as 'climb' | 'squeeze', on, 0.02, course.line(on).out);
        return true;
      }
      const e = course.edge(edge), [x, y, z] = p.position, u = (x - e.a[0]) * e.tx + (y - e.a[1]) * e.ty + (z - e.a[2]) * e.tz;
      p.stunt = { kind: 'hang', on: edge, u: Math.max(0.2, Math.min(e.length - 0.2, u)), t: 0, n: 0, face: Math.atan2(e.ox, e.oz) };
      return true;
    }
    if (end && s.t > 1) {
      delete p.stunt;
      p.velocity[1] = 0;
      p.stance = 'stand';
    }
    return true;
  }
  if (kind === 'rise') {
    p.velocity[0] *= 0.8;
    p.velocity[2] *= 0.8;
    p.stance = 'crouch';
    if (s.t >= s.n) delete p.stunt;
    return false;
  }
  if (kind === 'grip') {
    p.stance = 'crouch';
    // `n`: his friend is on the way up, and there is so much room behind him, in tenths of a metre. He steps back into it and does not let go.
    if ((!(input.buttons & B.use) && s.t > 6 && !(s.n && s.t < LIFT)) || !course.open(course.def.edges![s.on])) { delete p.stunt; return false; }
    const back = stepBack(s.n, s.t), at = place(course, s.on, s.u, -0.35 - back, 0);
    if (back) {
      const y = course.top(at[0], at[2], at[1] + 0.45);
      if (y > at[1] - 0.45) at[1] = y;
    }
    // He goes there on his feet, however far it is, on a floor that may itself be going somewhere.
    const was = place(course, s.on, s.u, -0.35 - back, 0, course.now - 1), own = at.map((v, i) => v - p.position[i]), lip = place(course, s.on, s.u, -0.35 - back, 0).map((v, i) => v - was[i]);
    const left = own.map((v, i) => v - lip[i]), far = Math.hypot(...left), k = Math.min(0.4, HASTE / (far || 1));
    to(p, p.position.map((v, i) => v + lip[i] + left[i] * k) as Vec3);
    return true;
  }
  // The rest is about edges.
  const def = course.def.edges?.[s.on];
  if (!def || !course.open(def)) { drop(p); return false; }
  const e = course.edge(s.on);
  s.face = Math.atan2(e.ox, e.oz);
  p.stance = 'mantle';
  if (kind === 'leap') {
    const left = s.n - s.t + 1, at = place(course, s.on, s.u, OFF, HANG), T = left * dt;
    // The rest of an arc that ends exactly at the lip, wherever the lip has gone meanwhile.
    const vy = (at[1] - p.position[1]) / T + 9 * T;
    to(p, [p.position[0] + (at[0] - p.position[0]) / left, p.position[1] + vy * dt - 9 * dt * dt, p.position[2] + (at[2] - p.position[2]) / left]);
    p.stance = 'air';
    if (s.t >= s.n) Object.assign(s, { kind: 'hang', t: 0, n: 0 });
    return true;
  }
  /** Held from above he may already stand on something: his feet stay on it, they do not go into it. */
  const lip = e.a[1] + e.ty * s.u, stands = (at: Vec3): Vec3 => { const y = floor ? floor(at[0], at[2], p.position[1] + 0.45) : -Infinity; if (y > at[1] && y < lip - KNEE) at[1] = y; return at; };
  if (kind === 'pull' || kind === 'lift') {
    // Two heaves with a moment between them: until his chest lies on the lip, then a knee comes over, then the rest of him. Not faster than arms are.
    const k = s.t / s.n, rest = kind === 'lift' ? 0.1 : 0.05, first = even(k / 0.5), then = even((k - 0.5 - rest) / (0.5 - rest)), low = HANG + (kind === 'lift' ? ARM : 0), at = place(course, s.on, s.u, OFF - (OFF + 0.5) * soft((k - 0.45) / 0.55), low - (low - KNEE) * first - KNEE * then);
    to(p, kind === 'lift' ? stands(at) : at);
    if (s.t >= s.n) { delete p.stunt; p.velocity[0] = p.velocity[1] = p.velocity[2] = 0; p.stance = 'stand'; }
    return true;
  }
  // Hanging, by his own hands or somebody else's.
  const toward = -(wish.x * e.ox + wish.z * e.oz), side = wish.x * e.tx + wish.z * e.tz;
  // Also while a friend has him by the arm: they go there hand in hand, or he would hang for good where somebody else belongs. After that heave.ts looks for room above him.
  if (kind === 'held' && def.apart && s.t < 26) s.u = ownPlace(p, s.u, e.length);
  // Something lies over the lip here: along it to where it is free, before anything else.
  const aside = kind === 'hang' && def.clear ? course.freeNear(s.on, s.u) : null, shut = aside !== null && Math.abs(aside - s.u) > 0.01;
  if (shut) s.u += Math.max(-ALONG * dt, Math.min(ALONG * dt, aside - s.u));
  if (kind === 'hang' && !shut) {
    const at = s.u;
    // Alone there is nobody to make room for. Stay where his hands caught the rim.
    if (def.apart && crew && crew.length > 1) s.u = ownPlace(p, s.u, e.length);
    // Too close to somebody: hand over hand away from him, as long as there is lip. The one with the smaller number goes to the beginning.
    else for (const q of hanging(p, s.on, crew)) {
      const d = s.u - q.u, rim = Math.min(0.25, e.length / 2);
      if (Math.abs(d) < BESIDE - 0.02) s.u = Math.max(rim, Math.min(e.length - rim, s.u + (Math.abs(d) > 0.01 ? Math.sign(d) : p.id < q.id ? -1 : 1) * 0.8 * dt));
    }
    if (!p.aiming && Math.abs(side) > 0.25) {
      s.u += side * 1.1 * (input.buttons & B.sprint ? 1.5 : 1) * dt;
      const rim = Math.min(0.2, e.length / 2);
      if (s.u < rim || s.u > e.length - rim) {
        // Round the corner, or on to the next piece of the same lip.
        const end = s.u < rim ? e.a : e.b, sign = s.u < rim ? -1 : 1;
        let moved = false;
        course.def.edges!.forEach((other, i) => {
          if (moved || i === s.on || !course.open(other)) return;
          const f = course.edge(i), head = Math.hypot(...f.a.map((v, n) => v - end[n])) < 0.6;
          if (!head && Math.hypot(...f.b.map((v, n) => v - end[n])) > 0.6) return;
          // Not back the way he came.
          if (((head ? 1 : -1) * (f.tx * e.tx + f.tz * e.tz)) * sign < -0.5) return;
          moved = true;
          Object.assign(s, { on: i, u: head ? Math.min(0.25, f.length / 2) : f.length - Math.min(0.25, f.length / 2), t: 0 });
        });
        if (moved) return true;
        s.u = Math.max(rim, Math.min(e.length - rim, s.u));
      }
    }
    if (def.clear && s.u !== at && !course.free(s.on, s.u)) s.u = at;
    if (s.t > 4 && pressed & B.crouch && !def.holds) {
      // Below the reach of his own hands, so that he does not catch it again at once.
      p.position[1] -= 0.3;
      p.velocity[0] = e.ox * 0.8;
      p.velocity[1] = -1.5;
      p.velocity[2] = e.oz * 0.8;
      drop(p);
      return true;
    }
    const jumps = s.t > 4 && pressed & B.jump && !def.holds, look = -Math.sin(input.yaw) * e.ox - Math.cos(input.yaw) * e.oz;
    // Not all four in the same tick.
    const due = def.up !== undefined && def.on !== undefined ? course.age(course.piece(def.on)) >= def.up + (p.id % 4) * 0.13 : def.climbs !== undefined && s.t > def.climbs * 30;
    const there = Math.hypot(...place(course, s.on, s.u, OFF, HANG).map((v, i) => v - p.position[i])) < 0.12, ready = there && def.up === undefined && s.t > SETTLE && (def.alone !== false || s.t > STUBBORN) && (!def.hand || s.t > WAIT);
    if (jumps) {
      const away = toward < -0.35 || (wish.strength < 0.3 && look > 0.5) || Math.abs(side) > 0.6;
      const goal = away ? next(p, course, s.on, wish.strength > 0.3 ? wish : { x: -Math.sin(input.yaw), z: -Math.cos(input.yaw), strength: 1 }, false) : next(p, course, s.on, wish, true);
      if (goal) { leap(p, course, goal); return true; }
      if (away) { push(p, e.ox, e.oz, wish); return true; }
    }
    if ((ready && !p.aiming && (jumps || (toward > 0.5 && s.t > 14))) || (due && there && s.t > SETTLE)) {
      const top = place(course, s.on, s.u, -0.5, -0.02);
      if (clear(top, 1.29)) {
        Object.assign(s, { kind: 'pull', t: 0, n: PULL });
        return true;
      }
      // Something stands up there: on hand over hand to the nearest place with room, where nobody has to ask for it.
      if (due && Math.abs(side) <= 0.25) for (let d = 0.25; d < 4; d += 0.25) {
        const way = [d, -d].find((o) => s.u + o > 0.2 && s.u + o < e.length - 0.2 && clear(place(course, s.on, s.u + o, -0.5, -0.02), 1.29));
        if (way === undefined) continue;
        s.u += Math.sign(way) * 1.1 * dt;
        break;
      }
    }
  }
  // However far it is, nobody is there at once. His arms take the speed he comes with, then they draw him to the lip as fast as arms can; deeper than they are long he does not go.
  const depth = kind === 'held' ? HANG + ARM : HANG, eases = def.eases ?? SETTLE, hold = place(course, s.on, s.u, OFF, depth); if (kind === 'held') stands(hold);
  const was = place(course, s.on, s.u, OFF, depth, course.now - 1), lipV = hold.map((v, i) => (kind === 'held' && i === 1 ? place(course, s.on, s.u, OFF, depth)[1] - was[1] : v - was[i]) / dt);
  const own = p.velocity.map((v, i) => v - lipV[i]), want = hold.map((v, i) => (v - p.position[i]) * 11), fast = Math.hypot(...want), most = eases > SETTLE ? DRAWS * 0.7 : DRAWS;
  if (fast > most) for (let i = 0; i < 3; i++) want[i] *= most / fast;
  const change = want.map((v, i) => v - own[i]), hard = Math.hypot(...change), k = Math.min(1, TAKES / (hard || 1));
  // There: from now on he goes where the lip goes.
  if (s.t >= eases && fast < 0.6 && hard < TAKES) { to(p, hold); return true; }
  const at = p.position.map((v, i) => v + (own[i] + change[i] * k + lipV[i]) * dt) as Vec3;
  if (at[1] < hold[1] - GIVES) at[1] = Math.min(hold[1], Math.max(at[1], hold[1] - GIVES));
  to(p, at);
  return true;
}
/** Off the wall and into the open, with nothing in reach. */
function push(p: PlayerState, ox: number, oz: number, wish: Wish) {
  const len = Math.hypot(wish.x, wish.z), out = wish.x * ox + wish.z * oz > 0.2 ? len : 0;
  p.velocity[0] = (out ? wish.x / len : ox) * 4.8;
  p.velocity[2] = (out ? wish.z / len : oz) * 4.8;
  p.velocity[1] = 5.4;
  p.motion!.leap = 21;
  drop(p);
}
export const hands = { LIFT, ARM };
