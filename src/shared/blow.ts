import { TICK_DT as dt, TICK_RATE } from './constants.ts';
import { Course, toLocal, toWorld, type Call, type Cue, type Piece } from './course.ts';
import { arrives, lasts, starts, type Front } from './gust.ts';
import type { Vec3 } from './types.ts';

// "This falls there in two seconds." One list for everybody who has to know: people who run or look up, a player's body that ducks, a lens
// that keeps the thing in the picture, dust and sound. All of it follows from the keys and cues of the pieces and the tick they started, so
// no mission writes anything, nothing is sent, and every machine and every replay has the same list.

export interface Blow {
  /** The same from the first warning until it lies still. */
  id: number;
  /** Which piece of the course, or -1 for what a mission has announced. */
  piece: number;
  /**
   * above: it comes down or over on somebody. floor: what one stands on gives, tips or stops dead, and nothing falls on anybody.
   * wave: a wall of dust that runs out from where it struck.
   */
  kind: 'above' | 'floor' | 'wave';
  /** Ticks: it can be seen coming, it strikes, it lies still. */
  warn: number;
  hit: number;
  rest: number;
  /** Where it strikes, in the world: the middle of what comes down, at the height of its lowest point. */
  at: Vec3;
  /** The middle of what moves, in the metres of its piece. See `middle`. */
  own: Vec3;
  /** Metres from `at` to the edge of what comes down, at the widest. */
  radius: number;
  /** Outline on the ground of what comes down, convex, for `beside`. */
  outline: readonly (readonly [x: number, z: number])[];
  /** 0 to 1, as the energy of a cue: 0.2 a window, 0.5 a truck, 1 a storey of a building. */
  force: number;
  /** Metres from the outline as far as anybody feels it, 10 to 44. */
  reach: number;
  /** Metres per second with which it strikes, over the ground and down. */
  v: Vec3;
  /** Only `wave`. */
  front?: Front;
  /** Only for what is no piece: where it was when it was told. */
  out?: Vec3;
}

/** Seconds ahead that anybody is told, and seconds it stays in the list once it lies. */
export const AHEAD = 2, AFTER = 2;
const LEAST = 0.3,
  /** Metres per second below which nothing strikes anybody, and metres that it has come down or swept over in the last seconds. */
  STRIKES = 2.5,
  FALLEN = 1.2,
  LOOKS = Math.round(AHEAD * TICK_RATE),
  /** Ticks between two blows of one piece that are one landing. */
  TOGETHER = 18;
const DIRS: Vec3[] = [];
for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) DIRS.push([x, y, z]);

/** The corners of a piece that stick out furthest, in its own metres. */
function corners(course: Course, i: number): Vec3[] {
  const all: Vec3[] = [];
  for (const b of course.def.pieces![i].blocks) {
    const c = Math.cos(b.yaw ?? 0), s = Math.sin(b.yaw ?? 0), p = Math.cos(b.pitch ?? 0), q = Math.sin(b.pitch ?? 0), h = b.half;
    if (!(h[0] + h[1] + h[2] > 0)) continue;
    for (const u of [-h[0], h[0]]) for (const v of [-h[1], h[1]]) for (const w of [-h[2], h[2]]) {
      const y = v * p - w * q, z = v * q + w * p;
      all.push([b.at[0] + u * c + z * s, b.at[1] + y, b.at[2] - u * s + z * c]);
    }
  }
  const out = new Set<Vec3>();
  for (const d of DIRS) {
    let best: Vec3 | null = null, far = -Infinity;
    for (const v of all) { const k = v[0] * d[0] + v[1] * d[1] + v[2] * d[2]; if (k > far + 1e-9) [best, far] = [v, k]; }
    if (best) out.add(best);
  }
  return [...out];
}
/** Convex outline from above. */
function hull(points: Vec3[]): [number, number][] {
  const p = points.map((v): [number, number] => [v[0], v[2]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const half = (list: [number, number][]) => {
    const out: [number, number][] = [];
    for (const q of list) {
      while (out.length > 1) { const a = out[out.length - 2], b = out[out.length - 1]; if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) > 1e-9) break; out.pop(); }
      out.push(q);
    }
    out.pop();
    return out;
  };
  return [...half(p), ...half([...p].reverse())];
}

interface Said { what: string; tick: number; force: number }
const said = (cues: readonly Cue[] | undefined, start: number): Said[] => (cues ?? []).map((c) => ({ what: c.what, tick: start + Math.round(c.t * TICK_RATE), force: c.energy ?? 0.5 }));
/** Everything that strikes between two ticks. Before `from` it is only looked at, for how far it has come. */
function search(course: Course, i: number, from: number, to: number, cues: Said[]): Omit<Blow, 'id'>[] {
  const own = corners(course, i), n = own.length, out: Omit<Blow, 'id'>[] = [], first = from - LOOKS - 1, ticks = to + 6 - first;
  if (!n) return out;
  // Place of corner m at tick first + k, and its speed there.
  const at = new Float64Array((ticks + 1) * n * 3), speed = new Float64Array((ticks + 1) * n), fastest = new Float64Array(ticks + 1);
  for (let k = 0; k <= ticks; k++) {
    const { r, p } = course.path(i, first + k);
    for (let m = 0; m < n; m++) {
      const [x, y, z] = own[m], o = (k * n + m) * 3;
      at[o] = r[0] * x + r[3] * y + r[6] * z + p[0];
      at[o + 1] = r[1] * x + r[4] * y + r[7] * z + p[1];
      at[o + 2] = r[2] * x + r[5] * y + r[8] * z + p[2];
      if (!k) continue;
      const q = o - n * 3, v = Math.hypot(at[o] - at[q], at[o + 1] - at[q + 1], at[o + 2] - at[q + 2]) / dt;
      speed[k * n + m] = v;
      if (v > fastest[k]) fastest[k] = v;
    }
  }
  const corner = (k: number, m: number): Vec3 => { const o = (k * n + m) * 3; return [at[o], at[o + 1], at[o + 2]]; };
  const told = cues.filter((c) => (c.what === 'hit' || c.what === 'break') && c.force >= LEAST && c.tick >= from).map((c) => ({ k: c.tick - first, force: c.force })), all = [...told];
  // Where it stops dead, cue or not.
  for (let k = Math.max(1, from - first); k <= ticks - 4; k++)
    if (fastest[k] > STRIKES + 0.5 && fastest[k + 1] < fastest[k] * 0.75 && Math.min(fastest[k + 2], fastest[k + 3], fastest[k + 4]) < fastest[k] * 0.4) {
      if (!told.some((o) => Math.abs(o.k - k) < 14)) all.push({ k: k + 1, force: 0 });
      k += 8;
    }
  for (const { k, force } of all.sort((a, b) => a.k - b.k)) {
    const now = Math.max(1, Math.min(ticks, k)), since = Math.max(0, now - LOOKS);
    // How fast each corner was in the last moment before, and what it has come down or over in the time in which one could have seen it.
    let peak = now;
    for (let q = Math.max(1, now - 7); q <= Math.min(ticks, now + 3); q++) if (fastest[q] > fastest[peak]) peak = q;
    const moved: Vec3[] = [], end: Vec3[] = [];
    let fell = 0, v: Vec3 = [0, 0, 0], most = -1;
    for (let m = 0; m < n; m++) {
      const e = corner(now, m), b = corner(since, m), fast = speed[peak * n + m];
      let top = -Infinity;
      for (let q = since; q <= now; q++) top = Math.max(top, at[(q * n + m) * 3 + 1]);
      const down = top - e[1];
      end.push(e);
      fell = Math.max(fell, down);
      if (fast >= STRIKES && (down > FALLEN || Math.hypot(e[0] - b[0], e[2] - b[2]) > FALLEN * 1.5)) moved.push(e);
      if (fast > most) { const c = corner(peak, m), d = corner(peak - 1, m); most = fast; v = [(c[0] - d[0]) / dt, (c[1] - d[1]) / dt, (c[2] - d[2]) / dt]; }
    }
    const comes = moved.length > 1 && fell > FALLEN * 0.6;
    if (!comes && !(force >= LEAST && most > 0.3)) continue;
    const part = comes ? moved : end, xs = part.map((p) => p[0]), ys = part.map((p) => p[1]), zs = part.map((p) => p[2]), low = Math.min(...ys), high = Math.max(...ys) - low;
    const place: Vec3 = [(Math.min(...xs) + Math.max(...xs)) / 2, low, (Math.min(...zs) + Math.max(...zs)) / 2], radius = Math.max(...part.map((p) => Math.hypot(p[0] - place[0], p[2] - place[2])));
    // Without a word from the author: by its size and its speed.
    const strong = force || Math.max(0.2, Math.min(1, 0.12 * Math.log2(1 + (radius * 2 * Math.max(0.3, high) * most) / 6)));
    // It can be seen from when it begins to come: not while it still stands there and groans.
    let warn = now;
    while (warn > since + 1 && (fastest[warn - 1] > 0.25 || now - warn < 8)) warn--;
    let still = now;
    while (still < ticks && fastest[still + 1] > 0.4) still++;
    out.push({ piece: i, kind: comes ? 'above' : 'floor', warn: first + warn, hit: first + now, rest: first + still, at: place, own: toLocal(course.path(i, first + now), [place[0], low + high / 2, place[2]]), radius, outline: hull(part), force: strong, reach: 10 + 34 * strong, v });
  }
  // Its near end and then its far end are one landing.
  return out.filter((b, k) => {
    const a = out[k - 1];
    if (!a || a.kind !== b.kind || b.hit - a.hit > TOGETHER) return true;
    const wide = hull([...a.outline, ...b.outline].map(([x, z]) => [x, 0, z])), x = wide.map((p) => p[0]), z = wide.map((p) => p[1]), at: Vec3 = [(Math.min(...x) + Math.max(...x)) / 2, Math.min(a.at[1], b.at[1]), (Math.min(...z) + Math.max(...z)) / 2];
    out[k] = Object.assign(a, { rest: Math.max(a.rest, b.rest), at, outline: wide, radius: Math.max(...wide.map((p) => Math.hypot(p[0] - at[0], p[1] - at[2]))), force: Math.max(a.force, b.force), reach: Math.max(a.reach, b.reach), own: a.radius >= b.radius ? a.own : b.own });
    return false;
  });
}
const long = (keys?: readonly { t: number }[]) => Math.ceil((keys?.length ? keys[keys.length - 1].t : 0) * TICK_RATE);
function fronts(course: Course, i: number, start: number): Omit<Blow, 'id'>[] {
  return (course.def.pieces![i].fronts ?? []).map((f) => {
    const hit = start + Math.round(f.t * TICK_RATE), at = starts(course, i, f);
    return { piece: i, kind: 'wave', warn: hit, hit, rest: hit + Math.ceil(lasts(f) * TICK_RATE), at, own: f.at, radius: 1, outline: [[at[0], at[2]]], force: Math.min(1, 0.3 + (f.push ?? 1.5) / 4), reach: f.far, v: [0, 0, 0], front: f };
  });
}
/** What a piece that rides on nothing does until somebody says `then`, counted from tick 1. Worked out once for each course, at load: see `foresee`. */
const plans = new WeakMap<object, Omit<Blow, 'id'>[][]>();
const free = (p: Piece) => p.on === undefined && p.vehicle === undefined;
function plan(course: Course, i: number) {
  let mine = plans.get(course.def);
  if (!mine) plans.set(course.def, (mine = []));
  if (mine[i]) return mine[i];
  // On a course of its own, so that nobody sees the piece begin.
  const alone = new Course(course.def), p = course.def.pieces![i];
  alone.state.starts[i] = 1;
  return (mine[i] = [...search(alone, i, 1, 1 + long(p.keys), said(p.cues, 1)), ...fronts(alone, i, 1)]);
}
/** At load, so that nothing has to be worked out in the moment something falls. */
export function foresee(course: Course) {
  course.def.pieces?.forEach((p, i) => { if (free(p)) plan(course, i); });
}
function work(course: Course, i: number): Blow[] {
  const def = course.def.pieces![i], { state } = course, start = state.starts[i], second = state.thens[i];
  let all: Omit<Blow, 'id'>[];
  if (free(def)) all = plan(course, i).map((b) => ({ ...b, warn: b.warn + start - 1, hit: b.hit + start - 1, rest: b.rest + start - 1 }));
  else {
    // Whatever it rides on moves it too.
    let last = start;
    for (let k: number | undefined = i; k !== undefined; ) {
      const p: Piece = course.def.pieces![k];
      if (state.starts[k]) last = Math.max(last, state.starts[k] + long(p.keys), state.thens[k] ? state.thens[k] + long(p.then?.keys) : 0);
      k = p.on === undefined ? undefined : course.piece(p.on);
    }
    all = [...search(course, i, start, last, second ? [...said(def.cues, start).filter((c) => c.tick < second), ...said(def.then?.cues, second)] : said(def.cues, start)), ...fronts(course, i, start)];
  }
  // Whatever the first part had still in store is off once the second begins.
  if (second) all = [...all.filter((b) => b.hit < second || (!free(def) && b.kind !== 'wave')), ...(free(def) ? search(course, i, second, second + long(def.then?.keys), said(def.then?.cues, second)) : [])];
  return all.map((b, n) => ({ ...b, id: i * 100 + n }));
}

interface Known { key: string; list: Blow[] }
const known = new WeakMap<object, Known[]>();
/** Everything piece i does, whenever. Empty until it is known when it starts. */
export function blowsOf(course: Course, i: number): readonly Blow[] {
  const { state } = course;
  if (!state.starts[i]) return [];
  let key = '';
  for (let k: number | undefined = i; k !== undefined; ) {
    key += state.starts[k] + ',' + state.thens[k] + ',' + (state.held.some((h) => h[0] === k) ? 1 : 0) + ';';
    const { on }: { on?: string } = course.def.pieces![k];
    k = on === undefined ? undefined : course.piece(on);
  }
  let mine = known.get(course);
  if (!mine) known.set(course, (mine = []));
  if (mine[i]?.key !== key) mine[i] = { key, list: work(course, i) };
  return mine[i].list;
}
const called = (c: Call): Blow => {
  const { id, at, hit, radius, force, kind, out } = c, secs = Math.max(dt, (hit - c.from) * dt), lies = kind === 'wave' ? { t: 0, at, far: c.far ?? 20, speed: c.speed ?? 10, push: 0 } : undefined;
  return {
    id, piece: -1, kind, warn: Math.max(c.from, hit - LOOKS), hit, rest: hit + (lies ? Math.ceil(lasts(lies) * TICK_RATE) : 0), at, own: at, radius, force, reach: lies ? lies.far : 10 + 34 * force, out, ...(lies && { front: lies }),
    outline: Array.from({ length: 8 }, (_, k) => [at[0] + radius * Math.sin((k * Math.PI) / 4), at[2] - radius * Math.cos((k * Math.PI) / 4)] as const), v: [0, 1, 2].map((n) => (at[n] - out[n]) / secs) as Vec3,
  };
};
/** What is on its way or has just struck, the soonest first: from the first moment one can see it come, two seconds ahead at the most, until two seconds after it lies. What has been called off is not in it. */
export function blows(course: Course | null | undefined, tick: number): Blow[] {
  const out: Blow[] = [], { state } = course ?? {};
  if (!state) return out;
  for (let i = 0; i < state.starts.length; i++) {
    if (!state.starts[i]) continue;
    const end = state.ends?.find((e) => e[0] === i)?.[1];
    for (const b of blowsOf(course!, i)) if (tick >= b.warn && tick <= b.rest + AFTER * TICK_RATE && !(end !== undefined && end < b.hit)) out.push(b);
  }
  for (const c of state.calls ?? []) { const b = called(c); if (tick >= b.warn && tick <= b.rest + AFTER * TICK_RATE) out.push(b); }
  return out.sort((a, b) => a.hit - b.hit || a.id - b.id);
}
/** Where the middle of it is at a tick, which may lie between two for drawing. */
export function middle(course: Course, b: Blow, tick: number): Vec3 {
  if (b.piece >= 0) return b.kind === 'wave' ? b.at : toWorld(course.poseAt(b.piece, tick), b.own);
  // Ever faster, as whatever falls.
  const { out = b.at, at, warn, hit } = b, k = Math.max(0, Math.min(1, (tick - warn) / Math.max(1, hit - warn)));
  return [0, 1, 2].map((n) => out[n] + (at[n] - out[n]) * (n === 1 ? k * k : k)) as Vec3;
}

/** Metres from the outline of what comes down, 0 under it. `way` is the shortest way out, or on away from it. */
export function beside(b: Blow, x: number, z: number, way?: [number, number]): number {
  const o = b.outline, n = o.length;
  let best = Infinity, inside = n > 2, bx = 0, bz = 0;
  for (let k = 0; k < n; k++) {
    const [ax, az] = o[k], [cx, cz] = o[(k + 1) % n], ex = cx - ax, ez = cz - az, l = ex * ex + ez * ez, t = l ? Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / l)) : 0;
    const px = ax + ex * t, pz = az + ez * t, d = Math.hypot(x - px, z - pz);
    if (ex * (z - az) - ez * (x - ax) < 0) inside = false;
    if (d < best) [best, bx, bz] = [d, px, pz];
  }
  if (way) {
    let dx = inside ? bx - x : x - bx, dz = inside ? bz - z : z - bz, l = Math.hypot(dx, dz);
    if (l < 1e-4) { dx = x - b.at[0]; dz = z - b.at[2]; l = Math.hypot(dx, dz) || 1; }
    way[0] = dx / l;
    way[1] = dz / l;
  }
  return inside ? 0 : best;
}
export interface Felt {
  /** Seconds until it is felt at this place, below 0 once it has been. */
  in: number;
  /** 0 to 1, by strength and distance, and a third of it behind a wall that stands. */
  force: number;
  /** Horizontal, away from it, length 1. */
  push: [x: number, z: number];
  /** Metres from what comes down, 0 under it. */
  d: number;
  /** What it is to him. Whoever stands on the piece has it under his feet, whoever stands on another floor has nothing on his head. */
  kind: Blow['kind'];
}
/** What is between two places. World has it, in the simulation and in the picture. */
export interface Walls { covered(x: number, y: number, z: number, X: number, Y: number, Z: number): boolean }
/** How strong it is at a place. The ground carries it at once, a wall of dust takes its time. `on`: the piece he stands on, from `course.under`, or -1. Without `walls` nobody is behind one, and it costs nothing. */
export function feels(b: Blow, at: ArrayLike<number>, tick: number, on = -1, walls?: Walls | null, out: Felt = { in: 0, force: 0, push: [0, 0], d: 0, kind: 'floor' }): Felt {
  const d = (out.d = beside(b, at[0], at[2], out.push)), high = Math.max(0, Math.abs(at[1] - b.at[1]) - 3);
  out.in = (b.hit - tick) * dt + (b.front ? arrives(b.front, Math.min(d, b.front.far)) : 0);
  const far = Math.hypot(d, high * 1.5), k = Math.max(0, 1 - far / b.reach);
  // Whoever rides on it feels all of it, wherever it strikes.
  out.kind = on >= 0 && on === b.piece ? 'floor' : b.kind === 'above' && (at[1] < b.at[1] - 3 || at[1] > b.at[1] + 3) ? 'floor' : b.kind;
  const rides = on >= 0 && on === b.piece;
  out.force = b.force * (rides ? 1 : k * k);
  if (walls && !rides && out.kind !== 'floor' && d > 1 && out.force > 0.02) {
    // From the edge of it that is nearest to him, at the height of his eyes.
    const x = at[0] - out.push[0] * (d - 0.4), z = at[2] - out.push[1] * (d - 0.4);
    if (walls.covered(x, Math.min(b.at[1] + 1.7, at[1] + 2.5), z, at[0], at[1] + 1.6, at[2])) out.force /= 3;
  }
  if (!d && b.kind !== 'wave') { const x = at[0] - b.at[0], z = at[2] - b.at[2], l = Math.hypot(x, z); if (l > 0.05) out.push = [x / l, z / l]; }
  return out;
}
/** A thing that people have to know of, and not a plank or a lamp. */
export const grave = (b: Blow) => b.kind === 'above' && b.force >= 0.3 && b.radius * b.force > 0.35;
