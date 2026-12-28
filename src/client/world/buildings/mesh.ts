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

/** Near drywall and plaster use the seed byte for height above the wall's base in 4 cm steps.
 * Texture V includes an arbitrary offset, often 64 or 128 m, and runs through multiple storeys. */
export const PAINTED = [layerOf('drywall'), layerOf('plaster')];
export const WALL_HEIGHT = 255 * 0.04;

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
  /** Optional second index stream for detailed interiors. Shares vertices and panel ids. */
  lowIndex?: Uint32Array;
  lowRanges?: Uint32Array;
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
    this.tint[i * 4 + 3] = drawnLayer(look.layer);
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

/**
 * Wood has a grain, and it runs along the piece. In all these pictures it runs along u, and boards lie side by side along v, so a beam laid on
 * like a brick is striped like a cake. `lumber` is a stack of thin strips, good for nothing that is one piece of wood: it is drawn with the
 * boards of `planks` instead. The colour stays the same, every layer has the same mean.
 */
const LUMBER = layerOf('lumber'), PLANKS = layerOf('planks'), CHARRED = layerOf('charred');
/** Layers of wood: the grain runs along u. */
export const GRAINED = new Set([LUMBER, PLANKS, CHARRED]);
/** The layer that is really drawn. */
export const drawnLayer = (layer: number) => (layer === LUMBER ? PLANKS : layer);
/** Two boards in the picture of `planks` without a joint in them: where they begin and how wide they are, in metres. */
const BOARDS = [0.95, 1.215], BOARD = 0.235;
/** Up to this width something is one piece. What is wider was glued or nailed together from boards. */
const ONE_PIECE = 0.5;
/** Every piece out of another stretch of the board, by where it lies. */
function cut(p: Vec3): [along: number, board: number] {
  const n = Math.abs(Math.sin(p[0] * 12.9898 + p[1] * 78.233 + p[2] * 37.719) * 43758.5453), k = n - Math.floor(n);
  return [Math.floor(k * 16) / 10, BOARDS[Math.floor(k * 97) & 1]];
}
const darker = (look: Look, k: number): Look => ({ ...look, tint: [look.tint[0] * k, look.tint[1] * k, look.tint[2] * k] });
/** The sawn end of a beam or a trunk: darker, because it drinks the rain, with rings. `rim`: the corners of the end, one way round. Without `rings` it is only dark. */
const RINGS: [size: number, tone: number][] = [[1, 0.5], [0.72, 0.74], [0.45, 0.46], [0.2, 0.68]];
function sawn(sink: MeshSink, frame: Frame, rim: Vec3[], normal: Vec3, look: Look, options: BoxOptions = {}) {
  const n = frame.direction(...normal), [along, board] = cut(frame.point(...rim[0])), m: Vec3 = [0, 1, 2].map((c) => rim.reduce((t, p) => t + p[c], 0) / rim.length) as Vec3, count = rim.length;
  // The heart of the tree is never quite in the middle.
  const heart: Vec3 = [0, 1, 2].map((c) => m[c] + (rim[0][c] - m[c]) * 0.16) as Vec3, first: number[] = [];
  for (const [size, tone] of RINGS) {
    const shade = darker(look, tone), middle = [0, 1, 2].map((c) => heart[c] + (m[c] - heart[c]) * size);
    first.push(rim.map((p, i) => sink.vertex(frame.point(middle[0] + (p[0] - m[0]) * size, middle[1] + (p[1] - m[1]) * size, middle[2] + (p[2] - m[2]) * size), n, UV_BASE + along + (i / count) * 0.03, UV_BASE + board + size * 0.05, shade, options.ao ?? 1))[0]);
  }
  const [a, b, c] = rim, e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], g = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const front = (e[1] * g[2] - e[2] * g[1]) * normal[0] + (e[2] * g[0] - e[0] * g[2]) * normal[1] + (e[0] * g[1] - e[1] * g[0]) * normal[2] >= 0;
  const face = (i: number, j: number, k: number) => (front ? sink.triangle(i, j, k) : sink.triangle(i, k, j));
  for (let k = 0; k + 1 < first.length; k++) for (let i = 0; i < count; i++) {
    const j = (i + 1) % count;
    face(first[k] + i, first[k] + j, first[k + 1] + j); face(first[k] + i, first[k + 1] + j, first[k + 1] + i);
  }
  const last = first[first.length - 1];
  for (let i = 2; i < count; i++) face(last, last + i - 1, last + i);
}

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
  // Timber finds its own way round, and so does any other wooden thing that is clearly longer than wide, unless the caller turned it.
  const size = [...half].sort((p, q) => q - p), beam = size[0] > size[1] * 3;
  if (look.layer === LUMBER || (GRAINED.has(look.layer) && options.turn === undefined && beam)) return timber(sink, frame, mid, half, look, options);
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

/** A box of wood: the grain along its longest side, one board if it is narrow enough, dark ends. */
function timber(sink: MeshSink, frame: Frame, mid: Vec3, half: Vec3, look: Look, options: BoxOptions) {
  const long = half[0] >= half[1] && half[0] >= half[2] ? 0 : half[1] >= half[2] ? 1 : 2, [along, board] = cut(frame.point(...mid)), solid = look.layer !== CHARRED;
  const [p, q] = [0, 1, 2].filter((i) => i !== long), thick = Math.min(half[p], half[q]) >= 0.05, slim = Math.max(half[p], half[q]) <= ONE_PIECE / 2 && half[long] > Math.max(half[p], half[q]) * 2;
  for (const [k, side] of ALL.entries()) {
    if (options.skip?.includes(side)) continue;
    const { n, u, v } = SIDES[side], begin = along + k * 0.37, of = (axis: Vec3) => axis.findIndex((k) => k !== 0), un = of(u), vn = of(v), hu = half[un], hv = half[vn], end = of(n) === long;
    const c = [0, 1, 2].map((i) => mid[i] + n[i] * half[of(n)]);
    const corners = [[-hu, -hv], [hu, -hv], [hu, hv], [-hu, hv]], points = corners.map(([s, t]): Vec3 => [c[0] + u[0] * s + v[0] * t, c[1] + u[1] * s + v[1] * t, c[2] + u[2] * s + v[2] * t]);
    if (end && slim && thick) { sawn(sink, frame, points, n, look, options); continue; }
    // On an end nobody sees a grain: a hand's breadth of the board, dark.
    const turned = !end && vn === long, across = turned ? hu : hv, wide = 2 * across, one = solid && wide <= ONE_PIECE;
    const at = one ? board + (BOARD - Math.min(BOARD, wide)) * 0.5 : 0, scale = one ? Math.min(1, BOARD / wide) : 1;
    polygon(sink, frame, points, n, end && slim ? darker(look, 0.6) : look, corners.map(([s, t]) => (turned ? [begin + hv + t, at + (hu + s) * scale] : [begin + hu + s, at + (hv + t) * scale]) as [number, number]), { ...options, uv: undefined });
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
  // A trunk, a pole, a splinter: the grain runs along it. Round it goes up to the middle of the board and back, so that there is no seam.
  const wood = GRAINED.has(look.layer), [along, board] = wood ? cut(frame.point(...a)) : [0, 0], round = Math.min(BOARD, Math.PI * radius);
  for (let i = 0; i <= sides; i++) {
    const t = i / sides * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
    const n: Vec3 = [u[0] * c + v[0] * s, u[1] * c + v[1] * s, u[2] * c + v[2] * s], world = frame.direction(...n);
    const at = (p: Vec3) => frame.point(p[0] + n[0] * radius, p[1] + n[1] * radius, p[2] + n[2] * radius);
    if (wood) { const s = UV_BASE + board + round * (1 - Math.abs(1 - (2 * i) / sides)); rings.push(sink.vertex(at(a), world, UV_BASE + along, s, look), sink.vertex(at(b), world, UV_BASE + along + length, s, look)); continue; }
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
    const out: Vec3 = [w[0] * sign, w[1] * sign, w[2] * sign];
    if (wood && radius >= 0.06) sawn(sink, frame, ring.map((r) => r.p), out, look);
    else polygon(sink, frame, ring.map((r) => r.p), out, wood ? darker(look, 0.6) : look, ring.map((r) => r.uv));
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
