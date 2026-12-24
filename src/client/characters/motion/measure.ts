// What is wrong with a movement, in numbers. Nothing here asks the animation what it meant to do: a foot carries weight when
// its sole is on the ground and not when a flag says so. Positions are world metres, frames follow each other by `dt`.

/** Height of the floor below a point. */
export type Floor = (x: number, z: number, y: number) => number;

/** One film of a two-legged body. Everything is written by whoever moves him, and only read here. */
export interface Film {
  dt: number;
  /** Joints per frame, x y z each, in the order of the skeleton. The first 28 bones are the same for players and soldiers. */
  joints: Float32Array[];
  /** Rotations per frame relative to the parent, four numbers for each of the same joints. May be empty. */
  turns: Float32Array[];
  /** Heel and ball of the left shoe, then of the right one, at the level of the sole: twelve numbers per frame. */
  soles: Float32Array[];
  /** Where the simulation has him: x y z and yaw. */
  body: Float32Array[];
}
export const JOINTS = 28;
export const newFilm = (dt: number): Film => ({ dt, joints: [], turns: [], soles: [], body: [] });

/** Closer to the floor than this a sole is taken to be on it. A sock is 5 mm, a worn heel 10. */
export const ON = 0.02;
/** Slower than this over the floor, a foot is meant to stand. */
const STILL = 0.18;

export interface Step { foot: 0 | 1; from: number; to: number; /** Metres the shoe was dragged while it was down, from the first touch to the last. */ slide: number; /** The same for the middle half of that time only: no skimming in, no rolling off. What is left here is a planted foot that moves. */ core: number }
export interface Verdict {
  steps: Step[];
  /** Metres. Largest and mean slide of a step. */
  slide: number; slideMean: number; slideAt: number;
  /** Metres. How far a standing sole hangs above the floor, how far any part of a shoe is inside it. */
  float: number; floatAt: number; sink: number; sinkAt: number;
  /** Metres. The largest way of a joint relative to the hips from one frame to the next, and how suddenly that begins: the difference between two such ways. */
  jump: number; snap: number; snapAt: number; snapJoint: number;
  /** Radians per second. The fastest joint. Fingers do not count. */
  spin: number; spinAt: number; spinJoint: number;
  /** Metres. How far the centre of mass is outside the soles while he stands, at worst and as a share of the frames in which he stands. */
  off: number; offShare: number;
  /** Metres. How suddenly the hips go up or down. */
  knock: number;
}

const joint = (f: Float32Array, j: number, k: number) => f[j * 3 + k];

/** Shares of the weight of a body, after Dempster and Winter: [upper joint, lower joint, share, how far down the segment its middle is]. */
const MASS: readonly (readonly [number, number, number, number])[] = [
  [0, 3, 0.355, 0.45], [3, 4, 0.142, 0.35], [5, 5, 0.081, 0], [7, 8, 0.028, 0.44], [14, 15, 0.028, 0.44], [8, 9, 0.022, 0.6], [15, 16, 0.022, 0.6],
  [20, 21, 0.1, 0.43], [24, 25, 0.1, 0.43], [21, 22, 0.0465, 0.43], [25, 26, 0.0465, 0.43], [22, 23, 0.0145, 0.5], [26, 27, 0.0145, 0.5],
];
/** Middle of all weight. */
export function weight(f: Float32Array, out: Float32Array): Float32Array {
  let x = 0, y = 0, z = 0, all = 0;
  for (const [a, b, m, t] of MASS) { x += m * (joint(f, a, 0) * (1 - t) + joint(f, b, 0) * t); y += m * (joint(f, a, 1) * (1 - t) + joint(f, b, 1) * t); z += m * (joint(f, a, 2) * (1 - t) + joint(f, b, 2) * t); all += m; }
  out[0] = x / all; out[1] = y / all; out[2] = z / all; return out;
}

/** Metres from a point to the area between the points that carry, 0 inside it. `points` holds x z pairs. */
export function outside(points: readonly number[], x: number, z: number): number {
  const n = points.length / 2; if (!n) return Infinity;
  // The hull of at most four points: outside of it, some edge has all points on one side and this one on the other.
  let far = 0, best = Infinity, inside = n > 2;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const ax = points[i * 2], az = points[i * 2 + 1], bx = points[j * 2] - ax, bz = points[j * 2 + 1] - az, l = bx * bx + bz * bz, t = l < 1e-9 ? 0 : Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / l));
    best = Math.min(best, Math.hypot(x - ax - bx * t, z - az - bz * t)); if (l < 1e-9) continue;
    let lo = 0, hi = 0; for (let k = 0; k < n; k++) { const s = (points[k * 2] - ax) * bz - (points[k * 2 + 1] - az) * bx; lo = Math.min(lo, s); hi = Math.max(hi, s); }
    const s = (x - ax) * bz - (z - az) * bx; if ((lo > -1e-9 && s < -1e-9) || (hi < 1e-9 && s > 1e-9)) { inside = false; far = 1; }
  }
  return inside && !far ? 0 : best;
}

/** Width of a shoe to either side of its middle. */
const HALF = 0.045;

export function judge(film: Film, floor: Floor, skip = 14): Verdict {
  const { dt, joints, turns, soles, body } = film, n = joints.length, steps: Step[] = [], com = new Float32Array(3);
  const v: Verdict = { steps, slide: 0, slideMean: 0, slideAt: 0, float: 0, floatAt: 0, sink: 0, sinkAt: 0, jump: 0, snap: 0, snapAt: 0, snapJoint: 0, spin: 0, spinAt: 0, spinJoint: 0, off: 0, offShare: 0, knock: 0 };
  const high = (f: number, p: number) => { const s = soles[f]; return s[p * 3 + 1] - floor(s[p * 3], s[p * 3 + 2], body[f][1]); };
  const moved = (f: number, p: number) => Math.hypot(soles[f][p * 3] - soles[f - 1][p * 3], soles[f][p * 3 + 2] - soles[f - 1][p * 3 + 2]);
  let standing = 0, off = 0;
  for (let foot = 0; foot < 2; foot++) {
    const heel = foot * 2, ball = heel + 1; let open: Step | null = null, path: number[] = [];
    const close = () => { if (open) { const a = Math.floor(path.length / 4), b = path.length - a; for (let i = a; i < b; i++) open.core += path[i]; } open = null; path = []; };
    for (let f = skip; f < n; f++) {
      // Rolling over the heel or the ball is no sliding: as long as one point stands still, the shoe does.
      const a = high(f, heel), b = high(f, ball), h = high(f - 1, heel), c = high(f - 1, ball), down: number[] = []; if (a < ON && h < ON) down.push(moved(f, heel)); if (b < ON && c < ON) down.push(moved(f, ball));
      const low = Math.min(a, b); if (-low > v.sink) { v.sink = -low; v.sinkAt = f * dt; }
      if (down.length) { if (!open) steps.push(open = { foot: foot as 0 | 1, from: f, to: f, slide: 0, core: 0 }); open.to = f; open.slide += Math.min(...down); path.push(Math.min(...down)); } else close();
      if (f + 2 < n && Math.max(moved(f, ball), moved(f - 1, ball), moved(f + 1, ball), moved(f + 2, ball)) < STILL * dt && low > v.float && low < 0.3) { v.float = low; v.floatAt = f * dt; }
    }
    close();
  }
  for (const s of steps) if (s.slide > v.slide) { v.slide = s.slide; v.slideAt = s.from * dt; } v.slideMean = steps.length ? steps.reduce((q, s) => q + s.slide, 0) / steps.length : 0;
  for (let f = skip; f < n; f++) {
    const now = joints[f], old = joints[f - 1], older = joints[f - 2], count = Math.min(JOINTS, now.length / 3);
    for (let j = 1; j < count; j++) {
      if ((j > 9 && j < 13) || (j > 16 && j < 20)) continue;
      let way = 0, change = 0; for (let k = 0; k < 3; k++) { const d = joint(now, j, k) - joint(now, 0, k) - joint(old, j, k) + joint(old, 0, k), e = joint(old, j, k) - joint(old, 0, k) - joint(older, j, k) + joint(older, 0, k); way += d * d; change += (d - e) ** 2; }
      way = Math.sqrt(way); change = Math.sqrt(change); if (way > v.jump) v.jump = way; if (change > v.snap) { v.snap = change; v.snapAt = f * dt; v.snapJoint = j; }
      if (turns.length) { const q = turns[f], p = turns[f - 1], o = j * 4, d = Math.min(1, Math.abs(q[o] * p[o] + q[o + 1] * p[o + 1] + q[o + 2] * p[o + 2] + q[o + 3] * p[o + 3])), w = 2 * Math.acos(d) / dt; if (w > v.spin) { v.spin = w; v.spinAt = f * dt; v.spinJoint = j; } }
    }
    v.knock = Math.max(v.knock, Math.abs(now[1] - 2 * old[1] + older[1]));
    // Who walks may be outside his soles all the time, that is what walking is. Who stands may not.
    let still = true; for (let k = Math.max(1, f - 15); k <= f; k++) if (Math.hypot(body[k][0] - body[k - 1][0], body[k][2] - body[k - 1][2]) > 0.1 * dt) { still = false; break; }
    if (!still) continue; standing++;
    const points: number[] = []; for (let p = 0; p < 4; p++) if (high(f, p) < ON * 1.5) { const s = soles[f], q = p ^ 1, dx = s[p * 3] - s[q * 3], dz = s[p * 3 + 2] - s[q * 3 + 2], l = Math.hypot(dx, dz) || 1; points.push(s[p * 3] + dz / l * HALF, s[p * 3 + 2] - dx / l * HALF, s[p * 3] - dz / l * HALF, s[p * 3 + 2] + dx / l * HALF); }
    weight(now, com); const d = Math.min(1, outside(points, com[0], com[2])); if (d > 0.01) off++; v.off = Math.max(v.off, d);
  }
  v.offShare = standing ? off / standing : 0; return v;
}

/** One sentence about many steps. */
export const sum = (steps: readonly Step[]) => { const n = Math.max(1, steps.length), over = (k: 'slide' | 'core') => steps.filter((s) => s[k] > 0.01).length, mean = (k: 'slide' | 'core') => (steps.reduce((q, s) => q + s[k], 0) / n * 100).toFixed(2), most = (k: 'slide' | 'core') => (steps.reduce((q, s) => Math.max(q, s[k]), 0) * 100).toFixed(1); return `${steps.length} steps. From touch to lift: ${over('slide')} slide more than 1 cm, mean ${mean('slide')}, worst ${most('slide')} cm. While planted: ${over('core')} more than 1 cm, mean ${mean('core')}, worst ${most('core')} cm.`; };

const cm = (x: number) => +(x * 100).toFixed(1);
/** One line of a table, in centimetres and radians per second. */
export const row = (name: string, v: Verdict, names?: readonly string[]) => ({
  scene: name, steps: v.steps.length, 'slide max': cm(v.slide), 'slide mean': cm(v.slideMean), 'planted': cm(v.steps.length ? v.steps.reduce((q, s) => q + s.core, 0) / v.steps.length : 0), 'floats': cm(v.float), 'sinks': cm(v.sink), 'jump': cm(v.jump), 'snap': cm(v.snap), 'joint': `${names?.[v.snapJoint] ?? v.snapJoint} ${v.snapAt.toFixed(2)}`, 'spin': +v.spin.toFixed(0), 'off feet': cm(v.off), 'off %': Math.round(v.offShare * 100), 'hip knock': cm(v.knock),
});
