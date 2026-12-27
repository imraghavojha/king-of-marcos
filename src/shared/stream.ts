import type { Vec3 } from './types.ts';

// Something that flows: water, wind, a crowd that runs. It has a speed at each place and never a place for anybody. What it does to a body
// follows from the difference of the speeds, see bodies.ts. Which of them run, and since when, is in the state of the course.

export interface Stream {
  id: string;
  /** water: he floats, swims against it and is tossed about. wind, crowd: it pushes whoever stands, and he leans against it. */
  kind: 'water' | 'wind' | 'crowd';
  /** Everything below is in the metres of this piece, and what the piece itself does is added to the speed. */
  on?: string;
  /** It runs along these points, `width` metres to either side of them (2.5), fastest in the middle. */
  points?: Vec3[];
  width?: number;
  /** Or it fills a box and runs `way`. */
  box?: { at: Vec3; half: Vec3; yaw?: number };
  way?: Vec3;
  /** Metres per second. A list: one for each of the points, and in between what lies in between. */
  speed: number | number[];
  /** Metres it reaches above and below its points. Default 2.5 and 4 for water, 3 and 1 for the others. */
  high?: number;
  deep?: number;
  /** water that is in no lake or river of the town: its surface, so many metres above the points or the middle of the box. Without it the water of the world counts. */
  level?: number;
  /** Its head runs down the points with so many metres per second, from its start on. Ahead of it nothing flows yet. */
  front?: number;
  /** Seconds until it has its full speed. Default 0.7. */
  rises?: number;
  /** How uneven it is, 0 to 1. Default 0.2. */
  rough?: number;
  /** How hard it takes hold. Default 1: water has a man at half its speed after about half a second. */
  force?: number;
  /**
   * Any other shape: the speed at a place, `t` seconds after the start, written into `out`; false where nothing flows. It has to give the same on every machine and
   * in every replay: nothing but its arguments, no random numbers, nothing of the state of a mission.
   */
  field?: (x: number, y: number, z: number, t: number, out: Vec3) => boolean;
}
/** What is sent: which, since which tick, until which (0: until further notice), and hundredths of its speed. */
export type Running = [on: number, from: number, until: number, share: number];

export interface Flow {
  on: number;
  kind: Stream['kind'];
  /** Metres per second, in the world. */
  v: Vec3;
  /** Surface of the water it brings with it, or -Infinity. */
  level: number;
  force: number;
}
const smooth = (k: number) => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };

/** The speed of one stream at a place in its own metres. False: it does not flow there. `out.level` is in its own metres too. */
export function flows(s: Stream, along: readonly number[] | null, x: number, y: number, z: number, t: number, out: { v: Vec3; level: number }): boolean {
  if (t < 0) return false;
  const { v } = out, water = s.kind === 'water', high = s.high ?? (water ? 2.5 : 3), deep = s.deep ?? (water ? 4 : 1);
  let k = smooth(t / (s.rises ?? 0.7) + 0.15);
  out.level = -Infinity;
  if (s.field) {
    if (!s.field(x, y, z, t, v)) return false;
    if (s.level !== undefined) out.level = s.level;
  } else if (s.box) {
    const { at, half, yaw = 0 } = s.box, c = Math.cos(yaw), n = Math.sin(yaw), X = x - at[0], Z = z - at[2], way = s.way ?? [0, 0, -1], l = Math.sqrt(way[0] ** 2 + way[1] ** 2 + way[2] ** 2) || 1, speed = typeof s.speed === 'number' ? s.speed : s.speed[0];
    if (Math.abs(X * c - Z * n) > half[0] || Math.abs(y - at[1]) > half[1] || Math.abs(X * n + Z * c) > half[2]) return false;
    for (let i = 0; i < 3; i++) v[i] = (way[i] / l) * speed;
    if (s.level !== undefined) out.level = at[1] + s.level;
  } else if (s.points && along) {
    const p = s.points, width = s.width ?? 2.5;
    let best = Infinity, on = 0, part = 0;
    for (let i = 0; i + 1 < p.length; i++) {
      const a = p[i], b = p[i + 1], ex = b[0] - a[0], ez = b[2] - a[2], q = ex * ex + ez * ez, u = q > 1e-9 ? Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[2]) * ez) / q)) : 0;
      const dx = x - a[0] - ex * u, dz = z - a[2] - ez * u, dy = y - a[1] - (b[1] - a[1]) * u;
      // Of two reaches above each other the one he is in.
      const d = dx * dx + dz * dz + (dy > high || dy < -deep ? 1e4 + dy * dy : 0);
      if (d < best) [best, on, part] = [d, i, u];
    }
    if (best > width * width) return false;
    const a = p[on], b = p[on + 1], l = along[on + 1] - along[on] || 1, u = along[on] + l * part, ends = u <= 0 || u >= along[along.length - 1];
    if (ends) { const ex = b[0] - a[0], ez = b[2] - a[2], over = ((x - a[0]) * ex + (z - a[2]) * ez) / (ex * ex + ez * ez || 1); if (over < -0.02 || over > 1.02) return false; }
    if (s.front) { const head = s.front * t - u; if (head < 0) return false; k = Math.min(k, smooth(head / 3 + 0.2)); }
    const speed = typeof s.speed === 'number' ? s.speed : (s.speed[on] ?? 0) + ((s.speed[on + 1] ?? s.speed[on] ?? 0) - (s.speed[on] ?? 0)) * part;
    const X = a[0] + (b[0] - a[0]) * part - x, Z = a[2] + (b[2] - a[2]) * part - z, off = Math.sqrt(best) / width, go = speed * (1 - 0.55 * off * off);
    for (let i = 0; i < 3; i++) v[i] = ((b[i] - a[i]) / l) * go;
    // In a bend the bank throws it back towards the middle.
    if (off > 0.55) { const in_ = (speed * 0.35 * (off - 0.55)) / (off * width); v[0] += X * in_; v[2] += Z * in_; }
    if (s.level !== undefined) out.level = a[1] + (b[1] - a[1]) * part + s.level;
  } else return false;
  // Eddies: from the place and the time, so everybody has the same.
  const rough = s.rough ?? 0.2, go = Math.sqrt(v[0] ** 2 + v[1] ** 2 + v[2] ** 2) * rough;
  v[0] = (v[0] + go * Math.sin(t * 2.3 + z * 0.9 + y * 0.7)) * k;
  v[1] = (v[1] + go * 0.7 * Math.sin(t * 3.1 + x * 0.8 + z * 0.5)) * k;
  v[2] = (v[2] + go * Math.sin(t * 2.7 + x * 0.9 + 1.7)) * k;
  return true;
}
