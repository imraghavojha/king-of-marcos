import type { Course, Pose } from '../../../shared/course.ts';
import { toWorld } from '../../../shared/course.ts';
import type { Vec3 } from '../../../shared/types.ts';
import type { ClientContext } from '../../core/context.ts';

// What loose pieces of houses have to know about the big moving pieces they lie on. All of it at the moment that is being drawn.

/** The upper side of one block, as a loose piece on it needs it. */
export interface Face { block: number; axis: 0 | 1 | 2; sign: 1 | -1 }
export interface Bed {
  /** How many there are. */
  readonly count: number;
  /** The piece whose upper side is the floor there, or -1, and how high it is. */
  under(x: number, z: number, maxY: number): { piece: number; top: number };
  /** Moves right now, or did in the picture before. Not: has begun and lies still. */
  moving(i: number): boolean;
  there(i: number): boolean;
  pose(i: number): Pose;
  /** x, z, X, Z. */
  bounds(i: number): [number, number, number, number];
  /** The highest upper side of this piece under a point, optionally down to a minimum height. */
  face(i: number, at: Vec3, above?: number): { face: Face; top: number } | null;
  /** Which way that side looks now. */
  normal(i: number, face: Face): Vec3;
  /** Whether a point is still over it. */
  over(i: number, face: Face, at: Vec3, pose?: Pose): boolean;
}

/** How far this picture is from the last step but one of whoever moves the clock below to the last. Online his own steps and the snapshots come at different moments. */
export const phaseOf = (ctx: Pick<ClientContext, 'local' | 'alpha'>) => ctx.local?.phase ?? ctx.alpha;
/** The simulation's clock between two of its ticks, for this picture. In solo and for this player it runs with the prediction. */
export const drawnAt = (ctx: Pick<ClientContext, 'local' | 'alpha' | 'snapshot'>, course: Pick<Course, 'now'>) => (ctx.local?.state.clock ?? ctx.snapshot?.players[0]?.clock ?? course.now) - 1 + phaseOf(ctx);

interface Projection { low: number; high: number; pose: Pose; boxes: Float64Array; cells?: number[][]; x: number; z: number; dx: number; dz: number }
const cell = (value: number, base: number, scale: number) => Math.max(0, Math.min(7, Math.floor((value - base) * scale)));

export class CourseBed implements Bed {
  clock = 0;
  gone: readonly number[] = [];
  readonly course: Course;
  constructor(course: Course) { this.course = course; }
  get count() { return this.course.def.pieces?.length ?? 0; }
  under(x: number, z: number, maxY: number) { const top = this.course.top(x, z, maxY); return { piece: top > -Infinity ? this.course.found : -1, top }; }
  moving(i: number) { return this.course.moving(i, this.clock); }
  there(i: number) { const { from, late } = this.course.def.pieces![i], start = this.course.state.starts[i]; return !this.gone.includes(i) && ((!from && !late) || (start > 0 && this.clock >= start)); }
  pose(i: number) { return this.course.poseAt(i, this.clock); }
  private readonly covers = new Map<number, Projection>();
  /** What each block covers from above, x, z, X, Z, low, high: most of them do not lie under a given point. */
  private boxes(i: number, pose: Pose) {
    const old = this.covers.get(i);
    if (old?.pose === pose) return old;
    const { blocks } = this.course.def.pieces![i], { r: m } = pose, out = new Float64Array(blocks.length * 6);
    let low = Infinity, high = -Infinity;
    blocks.forEach((b, n) => {
      const r = this.axes(i, n), [x, y, z] = toWorld(pose, b.at);
      let ex = 0.01, ey = 0.01, ez = 0.01;
      for (let k = 0; k < 3; k++) {
        const a = r[k * 3], e = r[k * 3 + 1], c = r[k * 3 + 2];
        ex += b.half[k] * Math.abs(m[0] * a + m[3] * e + m[6] * c);
        ey += b.half[k] * Math.abs(m[1] * a + m[4] * e + m[7] * c);
        ez += b.half[k] * Math.abs(m[2] * a + m[5] * e + m[8] * c);
      }
      low = Math.min(low, y - ey); high = Math.max(high, y + ey);
      out.set([x - ex, z - ez, x + ex, z + ez, y - ey, y + ey], n * 6);
    });
    // A collapse can ask for the same floor thousands of times in one
    // frame. Bin the projected bounds in original order so ties at a seam
    // still select the same block. The exact face test remains below.
    const grid: Projection = { low, high, pose, boxes: out, x: Infinity, z: Infinity, dx: 0, dz: 0 };
    if (blocks.length >= 16) {
      let right = -Infinity, back = -Infinity;
      for (let j = 0; j < out.length; j += 6) {
        grid.x = Math.min(grid.x, out[j]); grid.z = Math.min(grid.z, out[j + 1]);
        right = Math.max(right, out[j + 2]); back = Math.max(back, out[j + 3]);
      }
      grid.dx = 8 / (right - grid.x); grid.dz = 8 / (back - grid.z);
      const cells = grid.cells = old?.cells ?? Array.from({ length: 64 }, (): number[] => []);
      if (old?.cells) for (const list of cells) list.length = 0;
      for (let j = 0; j < out.length; j += 6) {
        const x0 = cell(out[j], grid.x, grid.dx), x1 = cell(out[j + 2], grid.x, grid.dx);
        const z0 = cell(out[j + 1], grid.z, grid.dz), z1 = cell(out[j + 3], grid.z, grid.dz);
        for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) cells[z * 8 + x].push(j / 6);
      }
    }
    this.covers.set(i, grid);
    return grid;
  }
  bounds(i: number) { return this.course.bounds(i, Math.ceil(this.clock)); }
  /** Rotation of a block in its piece, by rows of its own axes. */
  private readonly turned = new Map<number, number[]>();
  private axes(i: number, b: number) {
    let r = this.turned.get(i * 4096 + b);
    if (!r) {
      const { yaw = 0, pitch = 0 } = this.course.def.pieces![i].blocks[b], c = Math.cos(yaw), s = Math.sin(yaw), d = Math.cos(pitch), e = Math.sin(pitch);
      this.turned.set(i * 4096 + b, (r = [c, 0, -s, s * e, d, c * e, s * d, -e, c * d]));
    }
    return r;
  }
  face(i: number, at: Vec3, above = -Infinity) {
    const pose = this.pose(i), { blocks } = this.course.def.pieces![i], m = pose.r, grid = this.boxes(i, pose), box = grid.boxes;
    // A moving floor and its contents can cover the same cells on
    // several storeys. Skip the entire piece outside this ray's height
    // interval using the same padded bounds as the block tests below.
    if (grid.low > at[1] + 0.02 || grid.high < above) return null;
    const candidates = grid.cells?.[cell(at[2], grid.z, grid.dz) * 8 + cell(at[0], grid.x, grid.dx)];
    let ready = false, u = 0, v = 0, w = 0, best: { face: Face; top: number } | null = null;
    for (let j = 0, n = candidates?.length ?? blocks.length; j < n; j++) {
      const b = candidates ? candidates[j] : j;
      // The exact test admits up to 2 cm above the probe. The box also
      // includes its original 1 cm margin on every axis.
      if (box[b * 6 + 4] > at[1] + 0.02 || box[b * 6 + 5] < above) continue;
      if (at[0] < box[b * 6] || at[2] < box[b * 6 + 1] || at[0] > box[b * 6 + 2] || at[2] > box[b * 6 + 3]) continue;
      if (!ready) {
        // Same order as toLocal. A collapse tests thousands of fragments,
        // so keep coordinates in scalars and reuse them across blocks.
        const { p, r } = pose, x = at[0] - p[0], y = at[1] - p[1], z = at[2] - p[2];
        u = r[0] * x + r[1] * y + r[2] * z;
        v = r[3] * x + r[4] * y + r[5] * z;
        w = r[6] * x + r[7] * y + r[8] * z;
        ready = true;
      }
      const r = this.axes(i, b), { at: centre, half: h } = blocks[b];
      const x = u - centre[0], y = v - centre[1], z = w - centre[2];
      let near = -Infinity, far = Infinity, axis = 0, sign = 1;
      for (let k = 0; k < 3 && far >= near; k++) {
        const delta = r[k * 3] * x + r[k * 3 + 1] * y + r[k * 3 + 2] * z;
        const d = r[k * 3] * -m[1] + r[k * 3 + 1] * -m[4] + r[k * 3 + 2] * -m[7];
        if (Math.abs(d) < 1e-6) { if (Math.abs(delta) > h[k]) far = -Infinity; continue; }
        const q = -delta / d, e = h[k] / Math.abs(d);
        if (q - e > near) { near = q - e; axis = k; sign = d < 0 ? 1 : -1; }
        far = Math.min(far, q + e);
      }
      if (far < near || near < -0.02) continue;
      const top = at[1] - near;
      if (top >= above && (!best || top > best.top)) best = { face: { block: b, axis: axis as 0, sign: sign as 1 }, top };
    }
    return best;
  }
  normal(i: number, { block, axis, sign }: Face): Vec3 {
    const r = this.axes(i, block), pose = this.pose(i), n: Vec3 = [r[axis * 3] * sign, r[axis * 3 + 1] * sign, r[axis * 3 + 2] * sign];
    return toWorld({ r: pose.r, p: [0, 0, 0] }, n);
  }
  over(i: number, { block, axis }: Face, at: Vec3, pose = this.pose(i)) {
    // The same floor carries thousands of fragments. Project onto the two
    // axes of the face directly, without making local vectors for each one.
    const { at: centre, half } = this.course.def.pieces![i].blocks[block], r = this.axes(i, block);
    const x = at[0] - pose.p[0], y = at[1] - pose.p[1], z = at[2] - pose.p[2], m = pose.r;
    const u = m[0] * x + m[1] * y + m[2] * z - centre[0];
    const v = m[3] * x + m[4] * y + m[5] * z - centre[1];
    const w = m[6] * x + m[7] * y + m[8] * z - centre[2];
    for (let k = 0; k < 3; k++) {
      if (k === axis) continue;
      const j = k * 3;
      if (Math.abs(r[j] * u + r[j + 1] * v + r[j + 2] * w) > half[k] + 0.05) return false;
    }
    return true;
  }
}
