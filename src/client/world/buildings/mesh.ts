import type { Panel } from '../../../shared/city.ts';
import type { Vec3 } from '../../../shared/types.ts';
import palette from './palette.json' with { type: 'json' };

// Geometry for buildings, ordinary and hero. Runs in workers and in Node, so no three.js here.

export const LAYERS = palette.layers;
export type LayerId = string;
const layerIndex = new Map(LAYERS.map((l, i) => [l.name, i]));
export function layerOf(name: LayerId): number {
  const i = layerIndex.get(name);
  if (i === undefined) throw new Error(`Unknown material "${name}". See palette.json`);
  return i;
}

/** Linear 0..1 colour. */
export type Tint = readonly [number, number, number];
const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export function hex(value: string): Tint {
  const n = parseInt(value.slice(1), 16);
  return [toLinear((n >> 16) / 255), toLinear((n >> 8 & 255) / 255), toLinear((n & 255) / 255)];
}

/** uv is stored in 1/256 m, which covers 256 m before it wraps. */
export const UV_SCALE = 256;

/**
 * Vertices, 28 bytes each:
 *   position  f32 x3   metres, relative to the mesh origin
 *   normal    i8  x4   w is spare
 *   uv        u16 x2   metres * UV_SCALE, so every texture has its true size
 *   tint      u8  x4   square root of linear colour, and the material layer
 *   info      u8  x4   occlusion, dirt, glow, seed
 */
export interface MeshData {
  position: Float32Array;
  normal: Int8Array;
  uv: Uint16Array;
  tint: Uint8Array;
  info: Uint8Array;
  index: Uint32Array;
  /** For each panel id in order: first index and index count. */
  ranges: Uint32Array;
  /** Heroes only. For each panel: how many of its indices, from the first, still matter at a distance. */
  coarse?: Uint32Array;
}

export interface Look {
  layer: number;
  tint: Tint;
  /** 0 clean to 1 filthy. */
  dirt?: number;
  /** Light the surface gives off, 0 to 1. */
  glow?: number;
  seed?: number;
}

export class MeshSink {
  private vertices = 0;
  private indices = 0;
  private position = new Float32Array(3 * 4096);
  private normal = new Int8Array(4 * 4096);
  private uv = new Uint16Array(2 * 4096);
  private tint = new Uint8Array(4 * 4096);
  private info = new Uint8Array(4 * 4096);
  private index = new Uint32Array(3 * 8192);
  private ranges: number[] = [];
  private open = -1;

  get triangles() { return this.indices / 3; }

  /** Everything added until the next call belongs to this panel. Panels must arrive in order; gaps are fine. */
  panel(id: number) {
    this.close();
    if (id * 2 < this.ranges.length) throw new Error(`Panel ${id} added out of order`);
    while (this.ranges.length < id * 2) this.ranges.push(this.indices, 0);
    this.ranges.push(this.indices, 0);
    this.open = id;
  }
  private close() {
    if (this.open >= 0) this.ranges[this.open * 2 + 1] = this.indices - this.ranges[this.open * 2];
    this.open = -1;
  }

  vertex(p: Vec3, n: Vec3, u: number, v: number, look: Look, ao = 1): number {
    const i = this.vertices++;
    if (i * 3 >= this.position.length) {
      const grow = <T extends Float32Array | Int8Array | Uint16Array | Uint8Array>(a: T): T => {
        const b = new (a.constructor as new (n: number) => T)(a.length * 2);
        b.set(a);
        return b;
      };
      this.position = grow(this.position); this.normal = grow(this.normal); this.uv = grow(this.uv);
      this.tint = grow(this.tint); this.info = grow(this.info);
    }
    this.position.set(p, i * 3);
    this.normal[i * 4] = Math.round(n[0] * 127); this.normal[i * 4 + 1] = Math.round(n[1] * 127); this.normal[i * 4 + 2] = Math.round(n[2] * 127);
    this.uv[i * 2] = Math.round(u * UV_SCALE); this.uv[i * 2 + 1] = Math.round(v * UV_SCALE);
    for (let c = 0; c < 3; c++) this.tint[i * 4 + c] = Math.round(Math.sqrt(Math.min(Math.max(look.tint[c], 0), 1)) * 255);
    this.tint[i * 4 + 3] = look.layer;
    this.info[i * 4] = Math.round(ao * 255); this.info[i * 4 + 1] = Math.round((look.dirt ?? 0.3) * 255);
    this.info[i * 4 + 2] = Math.round((look.glow ?? 0) * 255); this.info[i * 4 + 3] = (look.seed ?? 0) & 255;
    return i;
  }

  triangle(a: number, b: number, c: number) {
    if (this.indices + 3 > this.index.length) { const next = new Uint32Array(this.index.length * 2); next.set(this.index); this.index = next; }
    this.index[this.indices++] = a; this.index[this.indices++] = b; this.index[this.indices++] = c;
  }

  finish(panels = 0): MeshData {
    this.close();
    while (this.ranges.length < panels * 2) this.ranges.push(this.indices, 0);
    const v = this.vertices;
    return {
      position: this.position.slice(0, v * 3), normal: this.normal.slice(0, v * 4), uv: this.uv.slice(0, v * 2),
      tint: this.tint.slice(0, v * 4), info: this.info.slice(0, v * 4), index: this.index.slice(0, this.indices),
      ranges: Uint32Array.from(this.ranges),
    };
  }
}

/** Places local geometry in the world. Same convention as a Panel: Ry(yaw) * Rx(pitch), then the centre. */
export class Frame {
  readonly origin: Vec3;
  private readonly cy: number;
  private readonly sy: number;
  private readonly cp: number;
  private readonly sp: number;
  constructor(origin: Vec3, yaw = 0, pitch = 0) {
    this.origin = origin;
    this.cy = Math.cos(yaw); this.sy = Math.sin(yaw); this.cp = Math.cos(pitch); this.sp = Math.sin(pitch);
  }
  static of(p: Pick<Panel, 'center' | 'yaw' | 'pitch'>) { return new Frame(p.center, p.yaw, p.pitch); }
  direction(x: number, y: number, z: number): Vec3 {
    const h = y * this.cp - z * this.sp, v = y * this.sp + z * this.cp;
    return [x * this.cy + v * this.sy, h, v * this.cy - x * this.sy];
  }
  point(x: number, y: number, z: number): Vec3 {
    const d = this.direction(x, y, z);
    return [d[0] + this.origin[0], d[1] + this.origin[1], d[2] + this.origin[2]];
  }
}

export type Side = 'x0' | 'x1' | 'y0' | 'y1' | 'z0' | 'z1';
const SIDES: Record<Side, { n: Vec3; u: Vec3; v: Vec3 }> = {
  // u and v point right and up as seen from outside, so u x v = n and triangles wind counter-clockwise.
  z0: { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
  z1: { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
  x0: { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  x1: { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] },
  y0: { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  y1: { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] },
};
const ALL: Side[] = ['x0', 'x1', 'y0', 'y1', 'z0', 'z1'];
/** Keeps uv positive, and shifts each building so neighbours do not share a pattern. */
export const UV_BASE = 64;

export interface BoxOptions {
  /** Faces to leave out because nothing can see them. */
  skip?: readonly Side[];
  uv?: readonly [number, number];
  ao?: number;
  /** Turns the texture a quarter, for boards that run the other way. */
  turn?: boolean;
}

/** An axis-aligned box in the frame, from corner `a` to corner `b`. */
export function box(sink: MeshSink, frame: Frame, a: Vec3, b: Vec3, look: Look, options: BoxOptions = {}) {
  const mid: Vec3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const half: Vec3 = [Math.abs(b[0] - a[0]) / 2, Math.abs(b[1] - a[1]) / 2, Math.abs(b[2] - a[2]) / 2];
  for (const side of ALL) {
    if (options.skip?.includes(side)) continue;
    const { n, u, v } = SIDES[side];
    const along = (axis: Vec3) => Math.abs(axis[0]) * half[0] + Math.abs(axis[1]) * half[1] + Math.abs(axis[2]) * half[2];
    const hu = along(u), hv = along(v), hn = along(n);
    const c = [0, 1, 2].map((i) => mid[i] + n[i] * hn);
    const cu = c[0] * u[0] + c[1] * u[1] + c[2] * u[2], cv = c[0] * v[0] + c[1] * v[1] + c[2] * v[2];
    polygon(sink, frame, [[-hu, -hv], [hu, -hv], [hu, hv], [-hu, hv]].map(([s, t]): Vec3 =>
      [c[0] + u[0] * s + v[0] * t, c[1] + u[1] * s + v[1] * t, c[2] + u[2] * s + v[2] * t]), n, look,
    [[-hu, -hv], [hu, -hv], [hu, hv], [-hu, hv]].map(([s, t]) => (options.turn ? [cv + t, cu + s] : [cu + s, cv + t]) as [number, number]), options);
  }
}

/** A flat convex polygon. Points may run either way round: `normal` decides which side is the front. */
export function polygon(sink: MeshSink, frame: Frame, points: Vec3[], normal: Vec3, look: Look, uvs: [number, number][], options: BoxOptions = {}) {
  const n = frame.direction(...normal), [du, dv] = options.uv ?? [0, 0];
  const first = points.map((p, i) => sink.vertex(frame.point(...p), n, UV_BASE + du + uvs[i][0], UV_BASE + dv + uvs[i][1], look, options.ao ?? 1))[0];
  let facing = 0;
  for (let i = 2; i < points.length; i++) {
    const [a, b, c] = [points[0], points[i - 1], points[i]], e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], g = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    facing += (e[1] * g[2] - e[2] * g[1]) * normal[0] + (e[2] * g[0] - e[0] * g[2]) * normal[1] + (e[0] * g[1] - e[1] * g[0]) * normal[2];
  }
  for (let i = 2; i < points.length; i++) if (facing >= 0) sink.triangle(first, first + i - 1, first + i); else sink.triangle(first, first + i, first + i - 1);
}

/** A round bar between two points of the frame: pipes, posts, rails, rebar. */
export function tube(sink: MeshSink, frame: Frame, a: Vec3, b: Vec3, radius: number, look: Look, sides = 8, caps = true) {
  const d: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], length = Math.hypot(...d);
  if (length < 1e-6) return;
  const w: Vec3 = [d[0] / length, d[1] / length, d[2] / length];
  const helper: Vec3 = Math.abs(w[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const cross = (p: Vec3, q: Vec3): Vec3 => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  let u = cross(helper, w);
  const l = Math.hypot(...u);
  u = [u[0] / l, u[1] / l, u[2] / l];
  const v = cross(w, u), rings: number[] = [];
  for (let i = 0; i <= sides; i++) {
    const t = i / sides * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
    const n: Vec3 = [u[0] * c + v[0] * s, u[1] * c + v[1] * s, u[2] * c + v[2] * s], world = frame.direction(...n);
    const at = (p: Vec3) => frame.point(p[0] + n[0] * radius, p[1] + n[1] * radius, p[2] + n[2] * radius);
    rings.push(sink.vertex(at(a), world, UV_BASE + t * radius, UV_BASE, look), sink.vertex(at(b), world, UV_BASE + t * radius, UV_BASE + length, look));
  }
  for (let i = 0; i < sides; i++) {
    const [p, q, r, s] = rings.slice(i * 2, i * 2 + 4);
    sink.triangle(p, r, s); sink.triangle(p, s, q);
  }
  if (!caps) return;
  for (const [end, sign] of [[a, -1], [b, 1]] as const) {
    const ring = Array.from({ length: sides }, (_, i) => {
      const t = sign * i / sides * Math.PI * 2, c = Math.cos(t) * radius, s = Math.sin(t) * radius;
      return { p: [end[0] + u[0] * c + v[0] * s, end[1] + u[1] * c + v[1] * s, end[2] + u[2] * c + v[2] * s] as Vec3, uv: [c, s] as [number, number] };
    });
    polygon(sink, frame, ring.map((r) => r.p), [w[0] * sign, w[1] * sign, w[2] * sign], look, ring.map((r) => r.uv));
  }
}

/** Joins meshes into one, moving each by its offset. Panel ranges are kept per mesh, in order. */
export function merge(meshes: MeshData[], offsets: Vec3[]): { data: MeshData; starts: { index: number; vertex: number }[] } {
  const vertices = meshes.reduce((n, m) => n + m.position.length / 3, 0), indices = meshes.reduce((n, m) => n + m.index.length, 0);
  const data: MeshData = {
    position: new Float32Array(vertices * 3), normal: new Int8Array(vertices * 4), uv: new Uint16Array(vertices * 2),
    tint: new Uint8Array(vertices * 4), info: new Uint8Array(vertices * 4), index: new Uint32Array(indices), ranges: new Uint32Array(0),
  };
  const starts: { index: number; vertex: number }[] = [];
  let v = 0, i = 0;
  meshes.forEach((m, k) => {
    starts.push({ index: i, vertex: v });
    const count = m.position.length / 3, [x, y, z] = offsets[k];
    for (let j = 0; j < count; j++) {
      data.position[(v + j) * 3] = m.position[j * 3] + x;
      data.position[(v + j) * 3 + 1] = m.position[j * 3 + 1] + y;
      data.position[(v + j) * 3 + 2] = m.position[j * 3 + 2] + z;
    }
    data.normal.set(m.normal, v * 4); data.uv.set(m.uv, v * 2); data.tint.set(m.tint, v * 4); data.info.set(m.info, v * 4);
    for (let j = 0; j < m.index.length; j++) data.index[i + j] = m.index[j] + v;
    v += count; i += m.index.length;
  });
  return { data, starts };
}
