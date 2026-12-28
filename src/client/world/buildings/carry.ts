import type { Course, Pose } from '../../../shared/course.ts';
import { toLocal, toWorld } from '../../../shared/course.ts';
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
  /** The highest upper side of this piece under a point, however steep. */
  face(i: number, at: Vec3): { face: Face; top: number } | null;
  /** Which way that side looks now. */
  normal(i: number, face: Face): Vec3;
  /** Whether a point is still over it. */
  over(i: number, face: Face, at: Vec3, pose?: Pose): boolean;
}

/** How far this picture is from the last step but one of whoever moves the clock below to the last. Online his own steps and the snapshots come at different moments. */
export const phaseOf = (ctx: Pick<ClientContext, 'local' | 'alpha'>) => ctx.local?.phase ?? ctx.alpha;
/** The simulation's clock between two of its ticks, for this picture. In solo and for this player it runs with the prediction. */
export const drawnAt = (ctx: Pick<ClientContext, 'local' | 'alpha' | 'snapshot'>, course: Pick<Course, 'now'>) => (ctx.local?.state.clock ?? ctx.snapshot?.players[0]?.clock ?? course.now) - 1 + phaseOf(ctx);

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
  private readonly covers = new Map<number, { pose: Pose; boxes: Float64Array }>();
  /** What each block covers from above, x, z, X, Z: most of them do not lie under a given point. */
  private boxes(i: number, pose: Pose) {
    const old = this.covers.get(i);
    if (old?.pose === pose) return old.boxes;
    const { blocks } = this.course.def.pieces![i], { r: m } = pose, out = new Float64Array(blocks.length * 4);
    blocks.forEach((b, n) => {
      const r = this.axes(i, n), [x, , z] = toWorld(pose, b.at);
      let ex = 0.01, ez = 0.01;
      for (let k = 0; k < 3; k++) { const [a, e, c] = [r[k * 3], r[k * 3 + 1], r[k * 3 + 2]]; ex += b.half[k] * Math.abs(m[0] * a + m[3] * e + m[6] * c); ez += b.half[k] * Math.abs(m[2] * a + m[5] * e + m[8] * c); }
      out.set([x - ex, z - ez, x + ex, z + ez], n * 4);
    });
    this.covers.set(i, { pose, boxes: out });
    return out;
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
  /** A point in the metres of a block. */
  private within(i: number, b: number, [x, y, z]: Vec3): Vec3 {
    const r = this.axes(i, b), { at } = this.course.def.pieces![i].blocks[b], a = x - at[0], e = y - at[1], c = z - at[2];
    return [r[0] * a + r[1] * e + r[2] * c, r[3] * a + r[4] * e + r[5] * c, r[6] * a + r[7] * e + r[8] * c];
  }
  face(i: number, at: Vec3) {
    const pose = this.pose(i), o = toLocal(pose, at), { blocks } = this.course.def.pieces![i], down: Vec3 = [-pose.r[1], -pose.r[4], -pose.r[7]], box = this.boxes(i, pose);
    let best: { face: Face; top: number } | null = null;
    for (let b = 0; b < blocks.length; b++) {
      if (at[0] < box[b * 4] || at[2] < box[b * 4 + 1] || at[0] > box[b * 4 + 2] || at[2] > box[b * 4 + 3]) continue;
      // Straight down through the block, from far above.
      const p = this.within(i, b, o), r = this.axes(i, b), h = blocks[b].half;
      let near = -Infinity, far = Infinity, axis = 0, sign = 1;
      for (let k = 0; k < 3 && far >= near; k++) {
        const d = r[k * 3] * down[0] + r[k * 3 + 1] * down[1] + r[k * 3 + 2] * down[2];
        if (Math.abs(d) < 1e-6) { if (Math.abs(p[k]) > h[k]) far = -Infinity; continue; }
        const q = -p[k] / d, e = h[k] / Math.abs(d);
        if (q - e > near) { near = q - e; axis = k; sign = d < 0 ? 1 : -1; }
        far = Math.min(far, q + e);
      }
      if (far < near || near < -0.02) continue;
      const top = at[1] - near;
      if (!best || top > best.top) best = { face: { block: b, axis: axis as 0, sign: sign as 1 }, top };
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
