// A climb line runs through the player, not through his palms. Work in the piece until the last
// rotation: a path weaving across a tipping deck doesn't mean that the deck itself twists.
import { toLocal, type Course } from '../../../shared/course.ts';
import { OFF } from '../../../shared/stunts.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { clamp, mix, qturn } from './maths.ts';

const UP = [0, 1, 0], OUT = [0, 0, 1];

export class ClimbPlane {
  readonly rotation = new Float32Array(4);
  private readonly up: Vec3 = [0, 0, 0];
  private readonly normal: Vec3 = [0, 0, 0];
  private points: Vec3[] = [];
  private ox = 0; private oz = 0;
  private rise = 0; private run = 0;
  private across = 0;
  distance = 0;
  gap = 0;
  yaw = 0;

  private height(p: Vec3) { return p[1] * this.rise - (p[0] * this.ox + p[2] * this.oz) * this.run; }
  private side(p: Vec3) { return p[0] * this.oz - p[2] * this.ox; }

  /** The centre of the path where a grip was planted, even as the player moves sideways. */
  lateral(offset: number) {
    const points = this.points, at = this.distance + offset;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], begin = this.height(a), end = this.height(b);
      if (end > begin && (at <= end || i === points.length - 1))
        return mix(this.side(a), this.side(b), clamp((at - begin) / (end - begin))) - this.across;
    }
    return 0;
  }

  read(course: Course, on: number, position: Vec3, tick = course.now) {
    const line = course.def.lines?.[on];
    if (!line?.out || line.rail || line.speed === 0) return false;
    const { points, out } = line, length = Math.hypot(...out);
    if (!length) return false;
    this.points = points;
    this.ox = out[0] / length; this.oz = out[1] / length;
    // Use the main run, excluding short mounts and steps over the lip. Remove travel across the face.
    let longest = 0;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], rise = b[1] - a[1], run = (a[0] - b[0]) * this.ox + (a[2] - b[2]) * this.oz;
      const d = Math.hypot(rise, run);
      if (d > longest) { this.rise = rise / d; this.run = run / d; longest = d; }
    }
    if (!longest) return false;
    if (this.run < 0 && Math.abs(this.run) > this.rise) { this.ox *= -1; this.oz *= -1; this.run *= -1; }
    const piece = line.on === undefined ? -1 : course.piece(line.on), frame = piece < 0 ? null : course.poseAt(piece, tick);
    const turn = (v: Vec3, y: number, z: number) => {
      const x = this.ox * z, f = this.oz * z;
      if (frame) {
        const r = frame.r;
        for (let j = 0; j < 3; j++) v[j] = x * r[j] + y * r[j + 3] + f * r[j + 6];
      } else { v[0] = x; v[1] = y; v[2] = f; }
    };
    const { up, normal } = this;
    turn(up, this.rise, -this.run); turn(normal, this.run, this.rise);
    if (up[1] > 1 - 1e-8) return false;
    const local = frame ? toLocal(frame, position) : position;
    this.distance = this.height(local); this.across = this.side(local);
    this.yaw = Math.hypot(up[0], up[2]) > 0.4 ? Math.atan2(-up[0], -up[2]) : Math.atan2(normal[0], normal[2]);
    this.gap = OFF;
    // An authored deck has a real top, often closer than the usual ladder offset.
    if (piece >= 0 && this.run > 0.999) {
      for (const b of course.def.pieces![piece].blocks) {
        if (b.yaw || b.pitch || Math.abs(local[0] - b.at[0]) > b.half[0] || Math.abs(local[2] - b.at[2]) > b.half[2]) continue;
        const gap = local[1] - b.at[1] - b.half[1];
        if (gap >= 0 && gap < 0.6) { this.gap = gap; break; }
      }
    }
    return true;
  }

  /** Convert the piece axes to the animator's frame, including any turn still in progress. */
  orient(yaw: number) {
    const c = Math.cos(yaw), s = Math.sin(yaw), u = this.up, n = this.normal;
    qturn(this.rotation, 0, UP, OUT, u[0] * c - u[2] * s, u[1], u[0] * s + u[2] * c,
      n[0] * c - n[2] * s, n[1], n[0] * s + n[2] * c);
  }
}
