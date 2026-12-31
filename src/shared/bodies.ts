import { TICK_DT as dt } from './constants.ts';
import type { Course, Hurl } from './course.ts';
import { REEL, reeling } from './gait.ts';
import { freePosition, support, type MovementWorld } from './movement.ts';
import type { Flow } from './stream.ts';
import { grab, slips } from './stunts.ts';
import { goesUnder } from './under.ts';
import { Button as B, type InputFrame, type PlayerState, type SurfaceId, type Vec3 } from './types.ts';

// A body that nobody leads: thrown, sliding, tumbling down a flight of stairs, taken by water. Nothing here knows where he is to end. There is only what he
// weighs, how fast he is, what he meets and what he lies on. Part of stepMovement, so the host and his own machine work out the same.
//
// `velocity` of somebody who lies on a piece is his speed over that piece, and [1] is 0 as long as something carries him. In the air it is his speed in the world.

export const G = 9.81,
  /** Kilograms. */
  MASS = 80,
  /** Ticks until he stands, from the moment he lies still: after a light fall, after a hard one, and at least, when his player wants to go on. `moves`: so many before the end he begins to; until then he lies. */
  RISE = { least: 24, most: 45, hurry: 24, moves: 36 },
  /** Faster than this a blow makes nobody. */
  MOST = 14,
  /** How far his middle comes down when he goes from his feet to the ground, metres, and how fast it is then without a push upwards. */
  TALL = 0.8, SLAMS = 4;
const R = 0.31, LOW = 0.89, STEP = 0.39,
  /** Slower than this over the ground he lies still. */
  STILL = 0.5,
  /** Share of the speed into a wall that comes back, and how a wall rubs. */
  BOUNCE = 0.12, WALL = 0.3,
  /** Feet below the surface of somebody whose head is out. */
  FLOAT = 1.24,
  SWIMS = 1.5;
/** How much of that friction his feet have which drag while the rest of him is still on its way down. */
const DRAGS = 0.7;
/** Metres a second at which his hands still get hold of a rim he slides over. */
const HOLDS = 5;
/** Cloth and skin on what lies under him: sliding friction. */
const GRIP: Partial<Record<SurfaceId, number>> = { asphalt: 0.65, concrete: 0.6, limestone: 0.55, brick: 0.6, wood: 0.45, metal: 0.4, glass: 0.3, tile: 0.38, carpet: 0.6, grass: 0.5, dirt: 0.55, mud: 0.4, snow: 0.18, water: 0.35 };
const grip = (s: SurfaceId | undefined) => (s && GRIP[s]) ?? 0.55;

/** Ticks he needs to get up after he has struck something with so many metres per second. */
export const rises = (impact: number) => Math.round(Math.max(RISE.least, Math.min(RISE.most, RISE.least + (impact - SLAMS) * 3.5)));

/** One tick of a stream on somebody `share` of whom is in it. What moves him is the difference of the speeds. */
export function pull(v: Vec3, f: Flow, share: number, x = 0, z = 0) {
  const a = f.v[0] + x - v[0], b = f.v[1] - v[1], c = f.v[2] + z - v[2], far = Math.sqrt(a * a + b * b + c * c);
  const k = Math.min(0.5, f.force * share * (f.kind === 'water' ? 0.4 + 0.15 * far : f.kind === 'wind' ? 0.005 * far : 2.5) * dt);
  v[0] += a * k;
  v[2] += c * k;
  return b * k;
}

/** Ticks until somebody who stood lies on the ground, when he leaves it with `up` metres per second. */
export const comes = (up: number) => Math.round((up + Math.sqrt(up * up + 2 * G * TALL)) / G / dt);
/** Off his feet, with the speed he has now. Until his trunk is down nothing rubs: `motion.grace` counts that. */
export function topple(p: PlayerState, ticks: number, stood = p.stance !== 'downed') {
  const m = p.motion!;
  if (!p.floored) m.grace = !stood ? 0 : comes(Math.max(0, p.velocity[1]));
  p.floored = Math.max(p.floored ?? 0, ticks);
  m.ticks = m.buffered = 0;
  m.action = '';
  delete m.thrown; delete m.leap; delete m.rode;
  delete p.stunt;
  delete p.under;
}
/** A blow takes him off his feet. `dv` is what it adds to the speed he has. */
export function hurl(p: PlayerState, dv: Readonly<Vec3>, still = 0) {
  const v = p.velocity;
  for (let i = 0; i < 3; i++) v[i] += dv[i];
  const fast = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
  if (fast > MOST) for (let i = 0; i < 3; i++) v[i] *= MOST / fast;
  topple(p, Math.max(rises(Math.sqrt(dv[0] * dv[0] + dv[1] * dv[1] + dv[2] * dv[2]) * 0.6), still && RISE.moves) + still);
}
const near = (h: Hurl, at: Vec3) => (h.near ? Math.hypot(at[0] - h.near[0], at[1] - h.near[1], at[2] - h.near[2]) : 0);
/** Metres he reaches up: whoever ducks, rolls or dives lets a blade pass over him. As in movement.ts. */
const tall = (p: PlayerState) => (p.stance === 'downed' || p.stance === 'dive' || (p.motion?.ticks && p.motion.action !== 'gap') ? 0.89 : p.stance === 'crouch' || p.stance === 'slide' ? 1.29 : 1.75);
/** Does something strike him in this tick? Told ahead by the mission, so his own machine knows it as well. */
export function struck(p: PlayerState, c: Course): boolean {
  const pos = p.position, v = p.velocity;
  let hit = false;
  for (const h of c.state.throws ?? []) {
    if (c.now < h.at || c.now > (h.until ?? h.at)) continue;
    const d = near(h, pos);
    if (d > h.radius || (h.player !== undefined && h.player !== p.id)) continue;
    // From the piece he stands on he has its speed as well.
    const on = v[1] <= 0 ? c.under(pos, c.now - 1) : -1, own = on >= 0 ? c.speedAt(on, pos, c.now - 1) : ([0, 0, 0] as Vec3);
    if (h.push) {
      const k = h.fades && h.near ? 1 - d / h.radius : 1, dv = h.push.map((n) => n * k) as Vec3;
      if (h.stands && !p.floored) {
        const m = p.motion!, hard = Math.min(OFF_FEET, Math.sqrt(dv[0] * dv[0] + dv[2] * dv[2])), steps = Math.max(h.reelTicks ?? 0, Math.min(REEL.steps, Math.round(3 + 5 * hard)));
        v[0] += dv[0];
        v[2] += dv[2];
        if (reeling(m.thrown) < steps) m.thrown = REEL.mark + steps;
        continue;
      }
      if (dv[1] > 0) for (let i = 0; i < 3; i++) dv[i] += own[i];
      hurl(p, dv, h.still);
      hit = true;
    } else if (h.piece !== undefined && !p.floored) {
      if (c.overlap(pos[0], pos[1], pos[2], R + 0.06, tall(p)) <= 0) continue;
      let i: number | undefined = c.found;
      const by = i, n = [...c.normal];
      while (i !== undefined && i !== h.piece) { const { on: under }: { on?: string } = c.def.pieces![i]; i = under === undefined ? undefined : c.piece(under); }
      if (i === undefined || by === on) continue;
      const s = c.speedAt(by, [pos[0], pos[1] + 0.9, pos[2]]), rel = s.map((q, k) => q - v[k] - own[k]), closing = rel[0] * n[0] + rel[1] * n[1] + rel[2] * n[2];
      if (closing < 1.5) continue;
      const m = c.mass(h.piece), gain = (closing * 1.2 * m) / (m + MASS), dv = rel.map((q, k) => n[k] * gain + (q - n[k] * closing) * 0.3) as Vec3;
      // It meets him below his middle: his legs go first and the rest comes over it. Nothing lifts him that comes from above.
      if (Math.abs(n[1]) < 0.5) dv[1] = Math.max(dv[1], closing * 0.2);
      if (dv[1] > 0) for (let k = 0; k < 3; k++) dv[k] += own[k];
      hurl(p, dv, h.still);
      hit = true;
    }
  }
  return hit;
}

/** Metres per second in one tick that shoes hold against, and from which on nobody keeps his feet. */
const SHOES = 5 * dt;
export const OFF_FEET = 3.5;
/**
 * The floor under somebody who stands goes faster or slower at a jerk: `was` and `now` are its speeds in the last tick and in this one. What his shoes do not hold he
 * keeps of the speed he had. Returns the steps he reels, or -1 when it takes him off his feet.
 */
export function jerked(p: PlayerState, was: Readonly<Vec3>, now: Readonly<Vec3>): number {
  const a = was[0] - now[0], b = was[2] - now[2], hard = Math.sqrt(a * a + b * b);
  if (hard <= SHOES) return 0;
  const k = (hard - SHOES) / hard;
  p.velocity[0] += a * k;
  p.velocity[2] += b * k;
  if (hard < OFF_FEET) return Math.min(REEL.steps, Math.round(3 + 5 * hard));
  hurl(p, [0, 0, 0]);
  p.floored = rises(hard * 0.6);
  return -1;
}
/** How the ground rises at a place, along x and z. A step or an edge is no slope: there he lies on the flat of it. */
const slope: [number, number] = [0, 0];
function sloped(w: MovementWorld, x: number, z: number, y: number) {
  slope[0] = slope[1] = 0;
  const c = w.course;
  if (c && c.top(x, z, y + STEP) > y - 0.03) {
    const [a, b, e] = c.normal;
    slope[0] = -a / b;
    slope[1] = -e / b;
    return;
  }
  const E = 0.1, at = (dx: number, dz: number) => support(w, x + dx, z + dz, y + STEP) - y, a = at(E, 0), b = at(-E, 0), e = at(0, E), f = at(0, -E);
  // The same on both sides, or it is a kerb.
  if (Math.abs(a + b) < 0.03 && Math.abs(a) < 0.15) slope[0] = (a - b) / (2 * E);
  if (Math.abs(e + f) < 0.03 && Math.abs(e) < 0.15) slope[1] = (e - f) / (2 * E);
}
const shut = (w: MovementWorld, x: number, y: number, z: number, rise: number) => {
  const f = support(w, x, z, y + STEP);
  return f > y + rise || !!w.blocked?.(x, Math.max(y, f), z, R, LOW);
};
const AROUND = Array.from({ length: 16 }, (_, k) => [Math.cos((k * Math.PI) / 8), Math.sin((k * Math.PI) / 8)] as const);
/**
 * Along the ground by one part of a tick. What stands in his way stops the part of his speed that goes into it, and rubs. `x`, `z`: what pushes him besides
 * his own speed. Returns the metres per second with which he struck something.
 */
function glide(p: PlayerState, w: MovementWorld, h: number, rise: number, x = 0, z = 0): number {
  const pos = p.position, v = p.velocity, go = () => {
    const X = pos[0] + (v[0] + x) * h, Z = pos[2] + (v[2] + z) * h;
    if ((X !== pos[0] || Z !== pos[2]) && shut(w, X, pos[1], Z, rise)) return false;
    pos[0] = X;
    pos[2] = Z;
    return true;
  };
  let a = 0, b = 0, went = false;
  if (w.slide) {
    const s = w.slide(p, (v[0] + x) * h, (v[2] + z) * h, R, LOW), y = support(w, s.x, s.z, pos[1] + STEP);
    if (y <= pos[1] + rise && (y <= pos[1] + 0.02 || !w.blocked!(s.x, y, s.z, R, LOW))) {
      pos[0] = s.x;
      pos[2] = s.z;
      if (!s.walls.length) return 0;
      [a, b] = s.walls[0];
      went = true;
    }
  } else if (go()) return 0;
  const far = Math.max(0.1, Math.sqrt((v[0] + x) ** 2 + (v[2] + z) ** 2) * h);
  if (!went) for (const [c, s] of AROUND) if (!shut(w, pos[0] + c * far, pos[1], pos[2] + s * far, rise)) { a += c; b += s; }
  let l = Math.sqrt(a * a + b * b);
  // A post, or a hole he fits into exactly: straight back.
  if (l < 0.2) { a = -v[0] - x; b = -v[2] - z; l = Math.sqrt(a * a + b * b) || 1; }
  a /= l;
  b /= l;
  const into = -(v[0] * a + v[2] * b), hit = Math.max(0, into);
  if (into > 0) {
    v[0] += a * into;
    v[2] += b * into;
    const slides = Math.sqrt(v[0] * v[0] + v[2] * v[2]), k = slides > 1e-3 ? Math.max(0, 1 - (WALL * into) / slides) : 0;
    v[0] = v[0] * k + a * into * BOUNCE;
    v[2] = v[2] * k + b * into * BOUNCE;
  }
  x = z = 0;
  if (!went && !go()) v[0] = v[2] = 0;
  return hit;
}

/** Whether the player asks for something: his stick, a jump, his sights. */
const wants = (i: InputFrame) => Math.abs(i.moveX) + Math.abs(i.moveY) > 0.3 || !!(i.buttons & (B.jump | B.aim | B.fire | B.dive));
const water = (w: MovementWorld, f: Flow | null, x: number, y: number, z: number) => Math.max(w.waterHeight?.(x, z, y + 0.95) ?? -Infinity, f?.level ?? -Infinity);
const deep = (w: MovementWorld, level: number, x: number, y: number, z: number) => level - y > 1.05 && level - support(w, x, z, y + STEP) > (w.swimDepth?.(x, z) ?? 1.35);

/** One tick of somebody who has been taken off his feet, until he stands again. `rode`: in this tick his floor has already carried him, at this speed. False: he is in deep water and swims. */
export function fall(p: PlayerState, input: InputFrame, w: MovementWorld, rode?: Readonly<Vec3>): boolean {
  const c = w.course, pos = p.position, v = p.velocity, m = p.motion!;
  let on = -1, floor: Vec3 = [0, 0, 0], impact = 0;
  // His trunk is still on its way down: only his feet drag, and nothing else of him touches the ground yet.
  const comes = m.grace > 0;
  if (comes && !--m.grace && v[1] === 0) {
    const speed = Math.sqrt(v[0] * v[0] + v[2] * v[2]), k = speed > 1e-6 ? Math.max(0, 1 - (grip(w.surfaceBelow?.(pos[0], pos[1], pos[2])) * SLAMS) / speed) : 0;
    v[0] *= k;
    v[2] *= k;
    impact = SLAMS;
  }
  delete p.stunt;
  p.swimming = false;
  p.stance = p.health > 0 ? 'dive' : 'downed';
  // What he lies on takes him along as far as it rubs. If it goes away faster than he falls, it leaves him with the speed it had.
  if (rode && v[1] === 0) floor = [...rode] as Vec3;
  else if (c && v[1] === 0 && (on = c.under(pos, c.now - 1)) >= 0) {
    const was = c.speedAt(on, pos, c.now - 1), from: Vec3 = [...pos];
    if (c.carry(on, pos)) floor = [0, 1, 2].map((i) => (pos[i] - from[i]) / dt) as Vec3;
    if (floor[1] < was[1] - G * dt - 0.05) {
      for (let i = 0; i < 3; i++) { pos[i] = from[i]; v[i] += was[i]; }
      // A tipping floor can drop away between ticks, before the sliding step
      // below sees its edge. He can still catch the opposite lip of a narrow gap.
      if (p.health > 0 && !(input.buttons & B.crouch) && Math.hypot(v[0], v[2]) < HOLDS && slips(p, c, on, w.crew, true)) {
        delete p.floored;
        m.grace = 0;
        p.stance = 'air';
        return true;
      }
      v[1] ||= -0.001;
      floor = [0, 0, 0];
      on = -1;
    } else {
      v[0] -= floor[0] - was[0];
      v[2] -= floor[2] - was[2];
    }
  }
  // A floor that comes up under him in the air lifts him. It is no wall, however fast it rises.
  if (c && v[1] !== 0) {
    const top = c.top(pos[0], pos[2], pos[1] + 0.6), up = top > pos[1] ? c.speedAt(c.found, pos)[1] : 0;
    if (up > 0.3) { pos[1] = top; v[1] = Math.max(v[1], up); }
  }
  // A piece that comes at him takes him along, at its own speed and no faster.
  for (let k = 0; c && k < 3; k++) {
    const far = c.overlap(pos[0], pos[1], pos[2], R, LOW), by = c.found;
    if (far <= 0.005) break;
    const [a, b, e] = c.normal, s = c.speedAt(by, [pos[0], pos[1] + 0.5, pos[2]]), into = (s[0] - v[0] - floor[0]) * a + (s[1] - v[1] - floor[1]) * b + (s[2] - v[2] - floor[2]) * e;
    pos[0] += a * far;
    pos[2] += e * far;
    if (b > 0) pos[1] += b * far;
    else if (b < 0) pos[1] = Math.max(pos[1] + b * far, Math.min(pos[1], support(w, pos[0], pos[2], pos[1] + STEP)));
    if (into > 0) {
      v[0] += a * into;
      v[2] += e * into;
      if (b > 0.5 ? v[1] + b * into > 0.3 : v[1] !== 0) v[1] += b * into;
      impact = Math.max(impact, into);
    }
  }
  const [x0, y0, z0] = pos;
  if (freePosition(w, pos, R, LOW)) {
    // Something stands over him. He works his way out from under it and is not put beside it.
    const a = pos[0] - x0, b = pos[2] - z0, far = Math.sqrt(a * a + b * b), k = far > 0.04 ? 0.04 / far : 1;
    pos[0] = x0 + a * k;
    pos[2] = z0 + b * k;
    if (k < 1) pos[1] = y0;
    const into = far > 1e-6 ? -(v[0] * a + v[2] * b) / far : 0;
    if (into > 0) { v[0] += (a / far) * into; v[2] += (b / far) * into; }
  }
  const flow = c?.flow([pos[0], pos[1] + 0.3, pos[2]]) ?? null, level = water(w, flow, ...pos), wet = Math.max(0, Math.min(1, (level - pos[1]) / 0.6));
  if (deep(w, level, ...pos)) { delete p.floored; return false; }
  if (flow) { const up = pull(v, flow, flow.kind === 'water' ? wet : 1); if (v[1] !== 0) v[1] += up; }
  // Where the course has a stream of its own, the old push of the wave is left out, or the water would count twice.
  const [sx, sz] = p.swept ?? [0, 0], drift = flow?.kind === 'water' ? 0 : w.wavePush?.(pos[0], pos[1], pos[2]) ?? 0;
  const parts = Math.max(1, Math.min(8, Math.ceil((Math.sqrt((v[0] + sx) ** 2 + (v[2] + sz) ** 2) * dt) / 0.12))), h = dt / parts;
  for (let part = 0; part < parts; part++) {
    let y = pos[1];
    const under = support(w, pos[0], pos[2], y + STEP);
    if (v[1] === 0 && y > under + 0.055) v[1] = -0.001;
    if (v[1] === 0) {
      pos[1] = y = Math.max(y - 0.055, under);
      sloped(w, pos[0], pos[2], y);
      const [a, b] = slope, q = 1 + a * a + b * b, mu = grip(w.surfaceBelow?.(pos[0], y, pos[2])) * (comes ? DRAGS : 1 - 0.4 * wet);
      v[0] -= ((G * a) / q) * h;
      v[2] -= ((G * b) / q) * h;
      const speed = Math.sqrt(v[0] * v[0] + v[2] * v[2]), left = speed > 1e-6 ? Math.max(0, speed - (mu * G * h) / Math.sqrt(q)) / speed : 0;
      v[0] *= left;
      v[2] *= left;
      const x = pos[0], z = pos[2], dist = Math.sqrt((v[0] + sx) ** 2 + (v[2] + sz + drift) ** 2) * h;
      if (dist < 1e-6) continue;
      impact = Math.max(impact, glide(p, w, h, 0.05 + 1.1 * dist, sx, sz + drift));
      const next = support(w, pos[0], pos[2], y + STEP), line = y + a * (pos[0] - x) + b * (pos[2] - z);
      if (next > line - 0.05) pos[1] = next;
      // His hands go to a lip that can be held as he slides over it, if he is not too fast for them. Whoever is thrown over it in the air is not asked.
      else if (c && on >= 0 && p.health > 0 && !(input.buttons & B.crouch) && Math.sqrt(v[0] * v[0] + v[2] * v[2]) < HOLDS && slips(p, c, on, w.crew)) {
        for (let i = 0; i < 3; i++) v[i] += floor[i];
        delete p.floored;
        m.grace = 0;
        p.stance = 'air';
        return true;
      }
      // Over an edge, or a step: from here on he falls, with the speed that what he lay on has.
      else { v[1] = Math.min(0, a * v[0] + b * v[2]) + floor[1] - 0.001; v[0] += floor[0]; v[2] += floor[2]; floor = [0, 0, 0]; }
      continue;
    }
    v[1] -= G * h * (1 - 0.7 * wet);
    impact = Math.max(impact, glide(p, w, h, 0.12, sx, sz + drift));
    const ground = support(w, pos[0], pos[2], y + STEP), ny = y + v[1] * h;
    if (ny > ground) {
      if (v[1] > 0 && w.blocked?.(pos[0], ny, pos[2], R, LOW)) v[1] = -0.001;
      else pos[1] = ny;
      continue;
    }
    // He comes down. The ground takes what goes into it, and rubs away the more of the rest the harder that was.
    const mu = comes ? 0 : grip(w.surfaceBelow?.(pos[0], ground, pos[2]));
    sloped(w, pos[0], pos[2], ground);
    if (c && c.top(pos[0], pos[2], ground + 0.05) > ground - 0.03) floor = c.speedAt(c.found, pos);
    const l = Math.sqrt(1 + slope[0] ** 2 + slope[1] ** 2), n = [-slope[0] / l, 1 / l, -slope[1] / l], rel = v.map((s, i) => s - floor[i]), into = Math.max(0, -(rel[0] * n[0] + rel[1] * n[1] + rel[2] * n[2]));
    for (let i = 0; i < 3; i++) rel[i] += n[i] * into;
    const slides = Math.sqrt(rel[0] ** 2 + rel[1] ** 2 + rel[2] ** 2), k = slides > 1e-6 ? Math.max(0, 1 - (mu * into) / slides) : 0;
    v[0] = rel[0] * k;
    v[1] = 0;
    v[2] = rel[2] * k;
    pos[1] = ground;
    impact = Math.max(impact, into);
  }
  if (impact > 3) p.floored = Math.max(p.floored!, rises(impact));
  // Only where he lies still does he get up, not while he is still on his way down, and sooner when his player wants to go on.
  const speed = Math.sqrt(v[0] * v[0] + v[2] * v[2]), asks = wants(input);
  if (v[1] === 0 && !comes && speed < (asks ? 1.5 : STILL)) {
    // Nothing of getting up is left out: he only lies there no longer, and is on his knee a little sooner.
    if (asks && p.floored! > RISE.moves) p.floored = RISE.moves;
    else if (asks && p.floored! > RISE.hurry) p.floored!--;
    if (!--p.floored!) { delete p.floored; if (p.health > 0) p.stance = 'crouch'; }
  }
  return true;
}

/** Does deep water that flows have him now? */
export function taken(p: PlayerState, b: number, w: MovementWorld, f: Flow | null): boolean {
  if (!f || f.kind !== 'water' || p.under || p.deck !== undefined || (p.stunt && p.stunt.kind !== 'skid')) return false;
  const [x, y, z] = p.position;
  // Who dives swims it himself, and the stream comes on top of that: under.ts.
  if (goesUnder(p, w, !!(b & B.crouch))) return false;
  if (f.v[0] ** 2 + f.v[1] ** 2 + f.v[2] ** 2 < 0.25 || !deep(w, water(w, f, x, y, z), x, y, z)) return false;
  p.stunt = { kind: 'borne', on: f.on, t: 0, n: 0, u: 0, face: p.yaw };
  return true;
}
/** One tick in the stream. He swims against it as well as he can, is lifted and drawn under, bumps, and holds on to what he can reach. False: it has let him go. */
export function borne(p: PlayerState, b: number, wish: { x: number; z: number; strength: number }, w: MovementWorld): boolean {
  const s = p.stunt!, c = w.course!, pos = p.position, v = p.velocity, f = c.flow([pos[0], pos[1] + 0.9, pos[2]]), level = water(w, f, ...pos), bed = support(w, pos[0], pos[2], pos[1] + STEP);
  s.t++;
  const speed = f ? Math.sqrt(f.v[0] ** 2 + f.v[1] ** 2 + f.v[2] ** 2) : 0;
  if (level - bed < 1.1) {
    // It is shallow here. Slowly he finds his feet, and otherwise it rolls him on over the ground.
    delete p.stunt;
    p.swimming = false;
    if (Math.sqrt(v[0] ** 2 + v[2] ** 2) > 2) { p.floored = RISE.least; if (pos[1] <= bed + 0.055) v[1] = 0; else v[1] ||= -0.001; return fall(p, { seq: 0, moveX: 0, moveY: 0, yaw: p.yaw, pitch: 0, buttons: 0, weaponSlot: 0 }, w); }
    v[1] = 0;
    return false;
  }
  if ((speed < 0.5 && s.t > 10) || goesUnder(p, w, !!(b & B.crouch))) { delete p.stunt; return false; }
  if (f) pull(v, f, 1, wish.x * SWIMS, wish.z * SWIMS);
  else { v[0] += (wish.x * SWIMS - v[0]) * 0.03; v[2] += (wish.z * SWIMS - v[2]) * 0.03; }
  // As much of him as is in the water carries him, and the water around him goes up and down.
  const sunk = Math.max(0, Math.min(1.3, (level - pos[1]) / FLOAT));
  v[1] += (G * (sunk - 1) * 1.4 + (sunk > 0.3 ? ((f?.v[1] ?? 0) - v[1]) * 2 : 0)) * dt;
  for (let i = 0, n = Math.max(1, Math.min(8, Math.ceil((Math.sqrt(v[0] ** 2 + v[2] ** 2) * dt) / 0.12))); i < n; i++) glide(p, w, dt / n, 0.3);
  const ny = pos[1] + v[1] * dt, floor = support(w, pos[0], pos[2], pos[1] + STEP);
  if (ny <= floor) { pos[1] = floor; v[1] = Math.max(0, v[1]); }
  else if (v[1] > 0 && w.blocked?.(pos[0], ny, pos[2], R, LOW)) v[1] = 0;
  else pos[1] = ny;
  // The water turns him, and he turns himself back to where it goes.
  if (v[0] ** 2 + v[2] ** 2 > 0.5) { const to = Math.atan2(-v[0], -v[2]) + 0.5 * Math.sin(s.t * 0.11), by = Math.atan2(Math.sin(to - s.face), Math.cos(to - s.face)); s.face += by * 0.08; }
  p.swimming = true;
  p.stance = 'dive';
  p.aiming = false;
  if (s.t > 8) grab(p, b, wish, c, false);
  return true;
}
