// Cleans a surveyed outline and cuts it into pieces that walls, floors and roofs can use.
// Plan space: u along the building's main axis, v across it. World = origin + Ry(yaw) * (u, 0, v).
// Rings run clockwise seen from above, so outdoors is on the left of every edge, for holes too.

export type Point = [number, number];
export interface Rect { u0: number; v0: number; u1: number; v1: number }

export interface Plan {
  origin: Point;
  yaw: number;
  rings: Point[][];
  /** Every wall runs along u or v. */
  square: boolean;
  /** Rectangles that share no area and fill the plan. Empty when it is not square. */
  tiles: Rect[];
  /** Largest rectangles inside the plan, overlapping, widest first. Each gets its own roof. */
  wings: Rect[];
}

export const area = (ring: Point[]) => {
  let a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) a += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
  return a / 2;
};
const width = (r: Rect) => r.u1 - r.u0;
const depth = (r: Rect) => r.v1 - r.v0;
export const rectArea = (r: Rect) => width(r) * depth(r);

/** Drops repeated points, spikes and points on a straight line. */
function tidy(ring: Point[], least: number): Point[] {
  let points = ring.slice();
  for (let changed = true; changed && points.length > 3;) {
    changed = false;
    for (let i = 0; i < points.length && points.length > 3; i++) {
      const a = points[(i + points.length - 1) % points.length], b = points[i], c = points[(i + 1) % points.length];
      const ab = Math.hypot(b[0] - a[0], b[1] - a[1]), ac = Math.hypot(c[0] - a[0], c[1] - a[1]);
      const cross = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
      if (ab < least || ac < 1e-6 || cross / ac < 0.02) { points = points.filter((_, k) => k !== i); changed = true; i--; }
    }
  }
  return points;
}

/** Groups values closer than `gap` and maps each to its group's weighted mean. */
function cluster(values: { at: number; weight: number }[], gap: number): (v: number) => number {
  const sorted = values.slice().sort((a, b) => a.at - b.at), groups: { from: number; to: number; mean: number; weight: number }[] = [];
  for (const { at, weight } of sorted) {
    const last = groups[groups.length - 1];
    if (last && at - last.mean < gap) {
      last.mean = (last.mean * last.weight + at * weight) / (last.weight + weight);
      last.weight += weight; last.to = at;
    } else groups.push({ from: at, to: at, mean: at, weight });
  }
  return (v) => groups.find((g) => v >= g.from - 1e-9 && v <= g.to + 1e-9)!.mean;
}

function snap(rings: Point[][]): Point[][] | null {
  const us: { at: number; weight: number }[] = [], vs: { at: number; weight: number }[] = [];
  // 'u' marks an edge of constant u. A slanted edge longer than a chamfer means the plan is not square.
  const kinds = rings.map((ring) => ring.map((a, i) => {
    const b = ring[(i + 1) % ring.length], du = Math.abs(b[0] - a[0]), dv = Math.abs(b[1] - a[1]), length = Math.hypot(du, dv);
    if (Math.min(du, dv) > Math.max(0.12 * length, 0.1) && length > 0.9) return null;
    const kind = du < dv ? 'u' : 'v';
    (kind === 'u' ? us : vs).push({ at: kind === 'u' ? (a[0] + b[0]) / 2 : (a[1] + b[1]) / 2, weight: length });
    return kind;
  }));
  if (kinds.some((k) => k.includes(null)) || us.length < 2 || vs.length < 2) return null;
  const toU = cluster(us, 0.35), toV = cluster(vs, 0.35);
  const out: Point[][] = [];
  rings.forEach((ring, r) => {
    const points: Point[] = [], n = ring.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, k = (i + 2) % n, mine = kinds[r][i], next = kinds[r][j];
      const line = (a: Point, b: Point, kind: string | null) => (kind === 'u' ? toU((a[0] + b[0]) / 2) : toV((a[1] + b[1]) / 2));
      const here = line(ring[i], ring[j], mine), there = line(ring[j], ring[k], next);
      if (mine !== next) points.push(mine === 'u' ? [here, there] : [there, here]);
      else if (Math.abs(here - there) > 1e-6) {
        // Two parallel runs in a row: join them with a square step at the shared corner.
        const at = mine === 'u' ? ring[j][1] : ring[j][0];
        points.push(mine === 'u' ? [here, at] : [at, here], mine === 'u' ? [there, at] : [at, there]);
      }
    }
    const clean = tidy(points, 0.02);
    if (clean.length >= 4) out.push(clean);
  });
  return out.length ? out : null;
}

const inside = (rings: Point[][], u: number, v: number) => {
  let odd = false;
  for (const ring of rings) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j];
    if (b > v !== d > v && u < ((c - a) * (v - b)) / (d - b) + a) odd = !odd;
  }
  return odd;
};

function rectangles(rings: Point[][]): { tiles: Rect[]; wings: Rect[] } {
  const lines = (axis: 0 | 1) => [...new Set(rings.flat().map((p) => Math.round(p[axis] * 1e4) / 1e4))].sort((a, b) => a - b);
  const us = lines(0), vs = lines(1), nu = us.length - 1, nv = vs.length - 1;
  const full = Array.from({ length: nv }, (_, j) => Array.from({ length: nu }, (_, i) => inside(rings, (us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2)));
  const rect = (i0: number, j0: number, i1: number, j1: number): Rect => ({ u0: us[i0], v0: vs[j0], u1: us[i1 + 1], v1: vs[j1 + 1] });

  /** The rectangle inside the plan that covers most of the cells still marked in `want`. */
  const best = (want: boolean[][], only: boolean) => {
    let score = 0, found: [number, number, number, number] | null = null;
    for (let j0 = 0; j0 < nv; j0++) {
      const open = Array<boolean>(nu).fill(true), gain = Array<number>(nu).fill(0);
      for (let j1 = j0; j1 < nv; j1++) {
        const h = vs[j1 + 1] - vs[j1];
        for (let i = 0; i < nu; i++) {
          open[i] &&= only ? want[j1][i] : full[j1][i];
          if (want[j1][i]) gain[i] += h * (us[i + 1] - us[i]);
        }
        for (let i0 = 0; i0 < nu; i0++) {
          let sum = 0;
          for (let i1 = i0; i1 < nu && open[i1]; i1++) {
            sum += gain[i1];
            // Prefer the larger rectangle when two gain the same.
            const value = sum + 1e-4 * (us[i1 + 1] - us[i0]) * (vs[j1 + 1] - vs[j0]);
            if (value > score) { score = value; found = [i0, j0, i1, j1]; }
          }
        }
      }
    }
    return found && { cells: found, score };
  };
  const take = (only: boolean, least: number) => {
    const want = full.map((row) => row.slice()), out: Rect[] = [];
    for (let guard = 0; guard < 400; guard++) {
      const next = best(want, only);
      if (!next || (out.length && next.score < least)) break;
      const [i0, j0, i1, j1] = next.cells;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) want[j][i] = false;
      out.push(rect(i0, j0, i1, j1));
    }
    return out;
  };
  return { tiles: take(true, 0), wings: take(false, 0.5).sort((a, b) => Math.min(width(b), depth(b)) - Math.min(width(a), depth(a))) };
}

/** Distance from a point to an outline. */
export function toRing(ring: Point[], p: Point): number {
  return ring.reduce((least, a, i) => {
    const b = ring[(i + 1) % ring.length], du = b[0] - a[0], dv = b[1] - a[1];
    const t = Math.min(Math.max(((p[0] - a[0]) * du + (p[1] - a[1]) * dv) / (du * du + dv * dv || 1), 0), 1);
    return Math.min(least, Math.hypot(a[0] + du * t - p[0], a[1] + dv * t - p[1]));
  }, Infinity);
}

export function makePlan(footprint: Point[][]): Plan {
  const outer = footprint[0];
  // The main axis is the direction, modulo a quarter turn, that most wall length follows.
  let c = 0, s = 0;
  outer.forEach((a, i) => {
    const b = outer[(i + 1) % outer.length], length = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.atan2(b[1] - a[1], b[0] - a[0]) * 4;
    c += length * Math.cos(t); s += length * Math.sin(t);
  });
  let turn = Math.atan2(s, c) / 4;
  const spin = (p: Point, o: Point): Point => {
    const x = p[0] - o[0], z = p[1] - o[1];
    return [x * Math.cos(turn) + z * Math.sin(turn), z * Math.cos(turn) - x * Math.sin(turn)];
  };
  const bounds = (ps: Point[]) => [0, 1].map((k) => [Math.min(...ps.map((p) => p[k])), Math.max(...ps.map((p) => p[k]))]);
  let [bu, bv] = bounds(outer.map((p) => spin(p, [0, 0])));
  if (bv[1] - bv[0] > bu[1] - bu[0]) { turn += Math.PI / 2; [bu, bv] = bounds(outer.map((p) => spin(p, [0, 0]))); }
  const mu = (bu[0] + bu[1]) / 2, mv = (bv[0] + bv[1]) / 2;
  const origin: Point = [mu * Math.cos(turn) - mv * Math.sin(turn), mu * Math.sin(turn) + mv * Math.cos(turn)];
  const local = footprint.map((ring) => tidy(ring.map((p) => spin(p, origin)), 0.05)).filter((ring, i) => i === 0 || Math.abs(area(ring)) > 1);
  const target = local.reduce((sum, ring, i) => sum + Math.abs(area(ring)) * (i ? -1 : 1), 0);
  const snapped = snap(local);
  const orient = (rings: Point[][]) => rings.map((ring, i) => (area(ring) > 0 === (i === 0) ? ring : ring.slice().reverse()));
  if (snapped && snapped.length === local.length) {
    const rings = orient(snapped), got = rectangles(rings), covered = got.tiles.reduce((sum, r) => sum + rectArea(r), 0);
    const total = rings.reduce((sum, ring) => sum + area(ring), 0);
    // Squaring must not move a corner far, which it would on a rounded one.
    const kept = rings.every((ring) => ring.every((p) => local.some((r) => toRing(r, p) < 0.9)));
    // A bad snap folds the outline over itself. Then the rectangles stop agreeing with the survey.
    if (kept && Math.abs(covered - total) < 0.02 * total + 0.05 && Math.abs(covered - target) < 0.06 * target + 1.5) return { origin, yaw: -turn, rings, square: true, ...got };
  }
  return { origin, yaw: -turn, rings: orient(local.map((ring) => tidy(ring, 0.3))), square: false, tiles: [], wings: [] };
}

/** Triangles of a polygon with holes, by ear clipping. */
export function triangulate(rings: Point[][]): Point[][] {
  let ring = rings[0].slice();
  // Bridge each hole to the outline, rightmost hole first.
  for (const hole of rings.slice(1).sort((a, b) => Math.max(...b.map((p) => p[0])) - Math.max(...a.map((p) => p[0])))) {
    const h = hole.reduce((m, p, i) => (p[0] > hole[m][0] ? i : m), 0), from = hole[h];
    const clear = (to: Point) => [ring, hole].every((r) => r.every((a, i) => {
      const b = r[(i + 1) % r.length];
      if ([a, b].some((p) => (p[0] === from[0] && p[1] === from[1]) || (p[0] === to[0] && p[1] === to[1]))) return true;
      const side = (p: Point, q: Point, t: Point) => (q[0] - p[0]) * (t[1] - p[1]) - (q[1] - p[1]) * (t[0] - p[0]);
      return !(side(from, to, a) > 0 !== side(from, to, b) > 0 && side(a, b, from) > 0 !== side(a, b, to) > 0);
    }));
    const near = ring.map((p, i) => ({ i, d: Math.hypot(p[0] - from[0], p[1] - from[1]) })).sort((a, b) => a.d - b.d).find(({ i }) => clear(ring[i]));
    if (!near) continue;
    ring = [...ring.slice(0, near.i + 1), ...hole.slice(h), ...hole.slice(0, h + 1), ...ring.slice(near.i)];
  }
  const out: Point[][] = [], cross = (a: Point, b: Point, c: Point) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  while (ring.length > 3) {
    let cut = -1, least = -Infinity;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[(i + ring.length - 1) % ring.length], b = ring[i], c = ring[(i + 1) % ring.length], size = cross(a, b, c);
      if (size < 1e-9) { if (size > -1e-9) { cut = i; least = Infinity; break; } continue; }
      if (ring.some((p) => p !== a && p !== b && p !== c && cross(a, b, p) > 1e-9 && cross(b, c, p) > 1e-9 && cross(c, a, p) > 1e-9)) continue;
      const quality = size / (Math.hypot(b[0] - a[0], b[1] - a[1]) ** 2 + Math.hypot(c[0] - b[0], c[1] - b[1]) ** 2 + Math.hypot(a[0] - c[0], a[1] - c[1]) ** 2);
      if (quality > least) { least = quality; cut = i; }
    }
    if (cut < 0) break;
    if (least !== Infinity) out.push([ring[(cut + ring.length - 1) % ring.length], ring[cut], ring[(cut + 1) % ring.length]]);
    ring.splice(cut, 1);
  }
  if (ring.length === 3 && cross(ring[0], ring[1], ring[2]) > 1e-9) out.push(ring);
  return out;
}

/** The part of a convex polygon inside a rectangle. */
export function clip(points: Point[], r: Rect): Point[] {
  let out = points;
  for (const [axis, limit, sign] of [[0, r.u0, 1], [0, r.u1, -1], [1, r.v0, 1], [1, r.v1, -1]] as const) {
    const from = out;
    out = [];
    from.forEach((a, i) => {
      const b = from[(i + 1) % from.length], da = (a[axis] - limit) * sign, db = (b[axis] - limit) * sign;
      if (da >= 0) out.push(a);
      if (da >= 0 !== db >= 0) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    });
  }
  return out;
}

export interface Piece { center: Point; half: Point; outline: Point[] | null }
/** Cuts the plan into floor pieces no larger than `size`, whole rectangles wherever possible. */
export function pieces(plan: Plan, size: number): Piece[] {
  const split = (a: number, b: number) => { const n = Math.max(1, Math.ceil((b - a) / size - 0.15)); return Array.from({ length: n }, (_, i): Point => [a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n]); };
  if (plan.square) {
    return plan.tiles.flatMap((r) => split(r.u0, r.u1).flatMap(([u0, u1]) => split(r.v0, r.v1).map(([v0, v1]): Piece =>
      ({ center: [(u0 + u1) / 2, (v0 + v1) / 2], half: [(u1 - u0) / 2, (v1 - v0) / 2], outline: null }))));
  }
  return triangulate(plan.rings).flatMap((t) => {
    const us = t.map((p) => p[0]), vs = t.map((p) => p[1]);
    return split(Math.min(...us), Math.max(...us)).flatMap(([u0, u1]) => split(Math.min(...vs), Math.max(...vs)).flatMap(([v0, v1]): Piece[] => {
      const cut = tidy(clip(t, { u0, v0, u1, v1 }), 0.01);
      if (cut.length < 3 || Math.abs(area(cut)) < 0.02) return [];
      const pu = cut.map((p) => p[0]), pv = cut.map((p) => p[1]);
      const c: Point = [(Math.min(...pu) + Math.max(...pu)) / 2, (Math.min(...pv) + Math.max(...pv)) / 2];
      return [{ center: c, half: [Math.max(...pu) - c[0], Math.max(...pv) - c[1]], outline: cut.map((p) => [p[0] - c[0], p[1] - c[1]]) }];
    }));
  });
}
