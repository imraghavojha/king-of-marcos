import { TICK_DT as dt } from './constants.ts';
import type { SurfaceId, Vec3 } from './types.ts';

// The ground of a big moment: large pieces that move, lips to hang from, and lines to climb, squeeze or be
// swept along. Where a piece is depends on nothing but its definition, the tick it started and the tick asked
// about, so host, prediction and renderer always agree and nothing about the motion is ever sent.

/** A solid block of a piece, in metres from the piece's pivot, before the piece itself turns. */
export interface Block {
  at: Vec3;
  half: Vec3;
  yaw?: number;
  pitch?: number;
  surface?: SurfaceId;
  /**
   * What it is drawn as. Default concrete. floor: carpet above, ceiling tiles below. facade: storeys with windows
   * all round, for the mass of a building. window: a row of broken windows. none: only there to stand on.
   */
  look?: 'concrete' | 'floor' | 'road' | 'wall' | 'window' | 'facade' | 'brick' | 'steel' | 'wood' | 'none';
  /** Sides that have been torn off: rubble edge and reinforcing bars. */
  torn?: ('x0' | 'x1' | 'z0' | 'z1')[];
}
/** What a piece does to the eye and the ear, so many seconds after its start. */
export interface Cue {
  t: number;
  /** creak: under strain. crack: something gives. hit: it strikes something. break: it falls apart and is gone. */
  what: 'creak' | 'crack' | 'hit' | 'break';
  /** In the piece's own metres. Default its pivot. */
  at?: Vec3;
  /** 0 to 1: 0.2 a window, 0.5 a truck, 1 a storey of a building. Default 0.5. */
  energy?: number;
}
/** Where a piece is `t` seconds after its start, measured from where it was built. */
export interface Key {
  t: number;
  move?: Vec3;
  /** Radians: yaw, then pitch (positive lifts the -z end), then roll (positive lifts the +x end). */
  turn?: Vec3;
  /** How it gets here from the key before. fall: ever faster. stop: ever slower. Default smooth. */
  ease?: 'smooth' | 'linear' | 'fall' | 'stop';
}
/** Something that lies about on a piece and slides once it tips. */
export interface Loose {
  model: string;
  /** Middle of its foot, in the piece's own metres, on top of a block. */
  at: Vec3;
  half: Vec3;
  yaw?: number;
  /** Radians of tilt it withstands. Default 0.3. */
  grip?: number;
}
export interface Piece {
  id: string;
  /** The pivot. Everything turns around it. */
  at: Vec3;
  yaw?: number;
  /**
   * Takes these panels of a real building along: every one whose centre lies in a box, worked out once at load. The boxes
   * are in the world, where the building stands. At its start the panels leave the building without a sound and the piece
   * carries their real meshes. Until then the piece is not there. `blocks` are what it is made of for feet and bullets.
   */
  from?: { building: number; boxes: { at: Vec3; half: Vec3; yaw?: number }[] };
  blocks: Block[];
  keys: Key[];
  cues?: Cue[];
  loose?: Loose[];
}
/** A lip somebody can hang from. */
export interface Edge {
  id: string;
  a: Vec3;
  b: Vec3;
  /** Horizontal, away from the wall, to the side the body hangs on. */
  out: [x: number, z: number];
  /** The piece it belongs to. a, b and out are then in that piece's own metres. */
  on?: string;
  /** How far from the lip a falling player is still caught. Default 0.85 m, 2.2 m with `hand`. */
  reach?: number;
  /** The person who grabs his wrist here. A friend who holds use comes first. */
  hand?: string;
  /** False: he needs a hand to get up. After eight seconds he manages alone. */
  alone?: false;
  /** Not usable until { course: id, open: true }. */
  shut?: true;
}
/** A line to be on. The first and last points are places to stand. */
export interface Line {
  id: string;
  kind: 'climb' | 'squeeze' | 'sweep';
  points: Vec3[];
  on?: string;
  /** climb: horizontal, away from the wall. */
  out?: [x: number, z: number];
  /** Metres per second. Default 1.6 climb, 0.9 squeeze, 7 sweep. */
  speed?: number;
  /** sweep: how far to either side one can steer. Default 1.5. */
  width?: number;
  /** Not usable until { course: id, open: true }. */
  shut?: true;
}
export interface CourseDef {
  /** Whoever falls below this height is dead. */
  pit?: number;
  pieces?: Piece[];
  edges?: Edge[];
  lines?: Line[];
}
/** A gentle pull of the view while somebody neither aims nor moves the mouse. */
export interface Gaze {
  /** In the world, or in the metres of the piece `on`. */
  at: Vec3;
  on?: string;
  /** The step of a big moment this belongs to, and half the size of what matters. For the test lab. */
  step?: string;
  half?: Vec3;
  /** 0 to 1. Default 0.5. */
  pull?: number;
  /** Degrees the lens is wider, and metres the camera is further back. */
  wider?: number;
  back?: number;
}
/** All that is ever sent. Indices are positions in the definition. */
export interface CourseState {
  /** Tick each piece starts, 0 while it rests. May lie ahead, so that every machine knows in time. */
  starts: number[];
  /** Pieces that are not there. */
  gone: number[];
  /** Edges and lines that cannot be used, by id. */
  shut: string[];
  /** What carries people off along which line, at which tick, and whom. Without `near` everybody. */
  /** Where the big moment is, for the camera. */
  gaze?: Gaze;
  sweeps: { on: number; at: number; near?: Vec3; radius: number }[];
}
/** Column-major rotation and place. */
export interface Pose {
  r: number[];
  p: Vec3;
}
interface Solid {
  /** Rotation of the block and its middle, in the world. */
  r: number[];
  c: Vec3;
  h: Vec3;
  surface: SurfaceId;
}
interface Placed {
  /** Ticks since the start. */
  tick: number;
  pose: Pose;
  solids: Solid[];
  min: Vec3;
  max: Vec3;
}

/** Ry(yaw) * Rx(pitch) * Rz(roll), like panels. */
function rotation(yaw: number, pitch: number, roll: number) {
  const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), d = Math.sin(pitch), e = Math.cos(roll), f = Math.sin(roll);
  return [a * e + b * d * f, c * f, a * d * f - b * e, b * d * e - a * f, c * e, b * f + a * d * e, b * c, -d, a * c];
}
function multiply(a: number[], b: number[]) {
  const o: number[] = [];
  for (let j = 0; j < 9; j += 3) for (let i = 0; i < 3; i++) o.push(a[i] * b[j] + a[i + 3] * b[j + 1] + a[i + 6] * b[j + 2]);
  return o;
}
export const toWorld = ({ r, p }: Pose, [x, y, z]: Vec3): Vec3 => [
  r[0] * x + r[3] * y + r[6] * z + p[0],
  r[1] * x + r[4] * y + r[7] * z + p[1],
  r[2] * x + r[5] * y + r[8] * z + p[2],
];
export const toLocal = ({ r, p }: Pose, [X, Y, Z]: Vec3): Vec3 => {
  const x = X - p[0], y = Y - p[1], z = Z - p[2];
  return [r[0] * x + r[1] * y + r[2] * z, r[3] * x + r[4] * y + r[5] * z, r[6] * x + r[7] * y + r[8] * z];
};
const EASE = {
  smooth: (k: number) => k * k * (3 - 2 * k),
  linear: (k: number) => k,
  fall: (k: number) => k * k,
  stop: (k: number) => k * (2 - k),
};
const REST: Key = { t: 0 };
/** Steepest surface anybody can have under his feet: 60 degrees. */
const STEEP = 0.5;

export class Course {
  readonly def: CourseDef;
  state: CourseState;
  /** The tick all questions are about. */
  now = 0;
  private index = new Map<string, number>();
  private memo: Placed[][];
  private slides = new Map<number, { start: number; steps: Slide[][] }>();
  /** Of the last hit. */
  distance = 0;
  normal: Vec3 = [0, 1, 0];
  surface: SurfaceId = 'concrete';

  constructor(def: CourseDef) {
    this.def = def;
    this.state = { starts: (def.pieces ?? []).map(() => 0), gone: [], shut: [...(def.edges ?? []), ...(def.lines ?? [])].filter((e) => e.shut).map((e) => e.id), sweeps: [] };
    this.memo = (def.pieces ?? []).map(() => []);
    def.pieces?.forEach((p, i) => this.index.set(p.id, i));
    for (const e of [...(def.edges ?? []), ...(def.lines ?? [])])
      if (e.on !== undefined && !this.index.has(e.on)) throw new Error(`${e.id} is on no such piece: ${e.on}`);
  }
  piece(id: string) {
    const i = this.index.get(id);
    if (i === undefined) throw new Error('No such piece: ' + id);
    return i;
  }
  /** Seconds since piece i began to move, never negative. */
  age(i: number, tick = this.now) {
    const start = this.state.starts[i];
    return start && tick > start ? (tick - start) * dt : 0;
  }
  /** The ground it covers at this tick: least x and z, greatest x and z. */
  bounds(i: number, tick = this.now): [number, number, number, number] {
    const { min, max } = this.placed(i, tick);
    return [min[0], min[2], max[0], max[2]];
  }
  moving(i: number, tick = this.now) {
    const keys = this.def.pieces![i].keys, t = this.age(i, tick);
    return t > 0 && keys.length > 0 && t <= keys[keys.length - 1].t;
  }
  pose(i: number, tick = this.now): Pose {
    return this.placed(i, tick).pose;
  }
  /** For drawing between two ticks. */
  poseAt(i: number, tick: number): Pose {
    return Number.isInteger(tick) ? this.pose(i, tick) : this.work(i, this.age(i, tick));
  }
  private work(i: number, t: number): Pose {
    const { keys, at, yaw = 0 } = this.def.pieces![i];
    let from = REST, to = REST;
    for (const key of keys) {
      from = to;
      to = key;
      if (key.t >= t) break;
    }
    const k = to.t > from.t ? EASE[to.ease ?? 'smooth'](Math.max(0, Math.min(1, (t - from.t) / (to.t - from.t)))) : 1;
    const mix = (a: Vec3 | undefined, b: Vec3 | undefined, n: number) => (a?.[n] ?? 0) + ((b?.[n] ?? 0) - (a?.[n] ?? 0)) * k;
    const turn = rotation(mix(from.turn, to.turn, 0), mix(from.turn, to.turn, 1), mix(from.turn, to.turn, 2));
    return {
      r: yaw ? multiply(rotation(yaw, 0, 0), turn) : turn,
      p: [at[0] + mix(from.move, to.move, 0), at[1] + mix(from.move, to.move, 1), at[2] + mix(from.move, to.move, 2)],
    };
  }
  /** A replay of a few steps goes back and forth over the same ticks, so the last ones are kept. */
  private placed(i: number, tick: number): Placed {
    const { keys, blocks } = this.def.pieces![i], start = this.state.starts[i], memo = this.memo[i],
      last = keys.length ? Math.ceil(keys[keys.length - 1].t / dt) : 0,
      at = start ? Math.max(0, Math.min(last, tick - start)) : 0;
    let slot = memo.find((m) => m.tick === at);
    if (slot) return slot;
    const pose = this.work(i, at * dt), min: Vec3 = [Infinity, Infinity, Infinity], max: Vec3 = [-Infinity, -Infinity, -Infinity];
    const solids = blocks.map((b): Solid => {
      const r = b.yaw || b.pitch ? multiply(pose.r, rotation(b.yaw ?? 0, b.pitch ?? 0, 0)) : pose.r, c = toWorld(pose, b.at), h = b.half;
      for (let n = 0; n < 3; n++) {
        const reach = Math.abs(r[n]) * h[0] + Math.abs(r[n + 3]) * h[1] + Math.abs(r[n + 6]) * h[2];
        min[n] = Math.min(min[n], c[n] - reach);
        max[n] = Math.max(max[n], c[n] + reach);
      }
      return { r, c, h, surface: b.surface ?? 'concrete' };
    });
    slot = { tick: at, pose, solids, min, max };
    if (memo.length > 40) memo.splice(0, 20);
    memo.push(slot);
    return slot;
  }
  private get count() {
    return this.def.pieces?.length ?? 0;
  }
  /** It has started, or starts at this very tick. */
  begun(i: number, tick = this.now) {
    const start = this.state.starts[i];
    return start > 0 && tick >= start;
  }
  private here(i: number) {
    return !this.state.gone.includes(i) && (!this.def.pieces![i].from || this.begun(i));
  }
  /** By piece, the panels of its building that it takes along. Filled in by World.install. */
  taken: number[][] = [];

  /** Top of the pieces under a point, below `limit`. Sets `normal` and returns the piece in `found`. */
  found = -1;
  top(x: number, z: number, limit: number, tick = this.now) {
    let best = -Infinity;
    this.found = -1;
    for (let i = 0; i < this.count; i++) {
      if (!this.here(i)) continue;
      const { min, max, solids } = this.placed(i, tick);
      if (x < min[0] || x > max[0] || z < min[2] || z > max[2] || min[1] > limit || max[1] <= best) continue;
      for (const s of solids) {
        // Straight down through the block, from far above.
        const X = x - s.c[0], Z = z - s.c[2];
        let near = -Infinity, far = Infinity, axis = 0, sign = 1;
        for (let k = 0; k < 3; k++) {
          const o = s.r[k * 3] * X + s.r[k * 3 + 2] * Z, d = -s.r[k * 3 + 1];
          if (Math.abs(d) < 1e-6) {
            if (Math.abs(o) > s.h[k]) far = -Infinity;
            continue;
          }
          const q = -o / d, e = s.h[k] / Math.abs(d);
          if (q - e > near) {
            near = q - e;
            axis = k;
            sign = d < 0 ? 1 : -1;
          }
          far = Math.min(far, q + e);
        }
        if (far < near) continue;
        const y = s.c[1] - near, ny = sign * s.r[axis * 3 + 1];
        if (ny < STEEP || y > limit || y <= best) continue;
        best = y;
        this.found = i;
        this.surface = s.surface;
        this.normal[0] = sign * s.r[axis * 3];
        this.normal[1] = ny;
        this.normal[2] = sign * s.r[axis * 3 + 2];
      }
    }
    return best;
  }
  /** Deepest overlap of a body with any piece. `normal` then points the way out. */
  overlap(x: number, y: number, z: number, r: number, h: number) {
    let deep = 0;
    // From just above a step to the crown of the head.
    const low = Math.min(y + 0.39 + r, y + h - r), high = Math.max(low, y + h - r), n = high - low > r ? 3 : 1;
    for (let i = 0; i < this.count; i++) {
      if (!this.here(i)) continue;
      const { min, max, solids } = this.placed(i, this.now);
      if (x + r < min[0] || x - r > max[0] || z + r < min[2] || z - r > max[2] || y + h < min[1] || y > max[1]) continue;
      for (const s of solids)
        for (let j = 0; j < n; j++) {
          const Y = (n > 1 ? low + ((high - low) * j) / 2 : low) - s.c[1], X = x - s.c[0], Z = z - s.c[2];
          const o = [0, 1, 2].map((k) => s.r[k * 3] * X + s.r[k * 3 + 1] * Y + s.r[k * 3 + 2] * Z);
          const q = o.map((v, k) => Math.max(-s.h[k], Math.min(s.h[k], v)));
          let d = Math.hypot(o[0] - q[0], o[1] - q[1], o[2] - q[2]), n0: number[];
          if (d >= r) continue;
          if (d > 1e-6) n0 = o.map((v, k) => (v - q[k]) / d);
          else {
            // The middle is inside: out through the nearest side.
            let k = 0;
            for (let m = 1; m < 3; m++) if (s.h[m] - Math.abs(o[m]) < s.h[k] - Math.abs(o[k])) k = m;
            n0 = [0, 0, 0];
            n0[k] = o[k] < 0 ? -1 : 1;
            d = Math.abs(o[k]) - s.h[k];
          }
          if (r - d <= deep) continue;
          deep = r - d;
          this.found = i;
          for (let m = 0; m < 3; m++) this.normal[m] = s.r[m] * n0[0] + s.r[m + 3] * n0[1] + s.r[m + 6] * n0[2];
        }
    }
    return deep;
  }
  /** Nearest piece on a line, or -1. The direction must have length 1. Sets distance, normal and surface. */
  ray(x: number, y: number, z: number, dx: number, dy: number, dz: number, limit: number) {
    let hit = -1;
    this.distance = limit;
    for (let i = 0; i < this.count; i++) {
      if (!this.here(i)) continue;
      const { min, max, solids } = this.placed(i, this.now), X = x + dx * this.distance, Y = y + dy * this.distance, Z = z + dz * this.distance;
      if (Math.max(x, X) < min[0] || Math.min(x, X) > max[0] || Math.max(y, Y) < min[1] || Math.min(y, Y) > max[1] || Math.max(z, Z) < min[2] || Math.min(z, Z) > max[2]) continue;
      for (const s of solids) {
        const a = x - s.c[0], b = y - s.c[1], c = z - s.c[2];
        let near = 0, far = this.distance, axis = -1, sign = 1;
        for (let k = 0; k < 3 && far >= near; k++) {
          const o = s.r[k * 3] * a + s.r[k * 3 + 1] * b + s.r[k * 3 + 2] * c, d = s.r[k * 3] * dx + s.r[k * 3 + 1] * dy + s.r[k * 3 + 2] * dz;
          if (Math.abs(d) < 1e-8) {
            if (Math.abs(o) > s.h[k]) far = -1;
            continue;
          }
          const q = -o / d, e = s.h[k] / Math.abs(d);
          if (q - e > near) {
            near = q - e;
            axis = k;
            sign = d < 0 ? 1 : -1;
          }
          far = Math.min(far, q + e);
        }
        if (axis < 0 || far < near || near >= this.distance) continue;
        hit = i;
        this.distance = near;
        this.surface = s.surface;
        for (let m = 0; m < 3; m++) this.normal[m] = sign * s.r[axis * 3 + m];
      }
    }
    return hit;
  }
  /** The piece somebody stands on at a tick, or -1. */
  under(at: Vec3, tick: number) {
    const y = this.top(at[0], at[2], at[1] + 0.12, tick);
    return y > at[1] - 0.12 ? this.found : -1;
  }
  /** Moves a point with piece i from the tick before to this one. */
  carry(i: number, at: Vec3, tick = this.now) {
    const from = this.placed(i, tick - 1), to = this.placed(i, tick);
    if (from === to) return false;
    const [x, y, z] = toWorld(to.pose, toLocal(from.pose, at));
    at[0] = x;
    at[1] = y;
    at[2] = z;
    return true;
  }
  open(e: { id: string; on?: string }) {
    return !this.state.shut.includes(e.id) && (e.on === undefined || this.here(this.piece(e.on)));
  }
  /** An edge as it is at this tick. */
  edge(i: number, tick = this.now) {
    const e = this.def.edges![i];
    let { a, b } = e, ox = e.out[0], oz = e.out[1];
    if (e.on !== undefined) {
      const pose = this.pose(this.piece(e.on), tick), r = pose.r;
      a = toWorld(pose, a);
      b = toWorld(pose, b);
      [ox, oz] = [r[0] * ox + r[6] * oz, r[2] * ox + r[8] * oz];
    }
    const l = Math.hypot(ox, oz) || 1, length = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    return { a, b, ox: ox / l, oz: oz / l, length, tx: (b[0] - a[0]) / length, ty: (b[1] - a[1]) / length, tz: (b[2] - a[2]) / length };
  }
  /** Points of a line at this tick, with the distance along it at each. */
  line(i: number, tick = this.now) {
    const l = this.def.lines![i], pose = l.on === undefined ? null : this.pose(this.piece(l.on), tick);
    const points = pose ? l.points.map((p) => toWorld(pose, p)) : l.points, along = [0];
    for (let k = 1; k < points.length; k++) along.push(along[k - 1] + Math.hypot(...points[k].map((v, n) => v - points[k - 1][n])));
    let out = l.out ?? [0, 0];
    if (pose) out = [pose.r[0] * out[0] + pose.r[6] * out[1], pose.r[2] * out[0] + pose.r[8] * out[1]];
    return { points, along, length: along[along.length - 1], out };
  }

  /** Where the loose things of a piece are at this tick, in its own metres. Null once one is over the edge. */
  loose(i: number, tick = this.now): Slide[] {
    const { loose = [], blocks } = this.def.pieces![i], start = this.state.starts[i], n = start ? Math.max(0, tick - start) : 0;
    let run = this.slides.get(i);
    if (!run || run.start !== start) this.slides.set(i, (run = { start, steps: [loose.map((l) => ({ at: [...l.at], vx: 0, vz: 0, off: 0 }))] }));
    while (run.steps.length <= Math.min(n, 1800)) {
      const r = this.pose(i, start + run.steps.length).r, last = run.steps[run.steps.length - 1];
      // Gravity in the piece's own directions.
      const gx = -r[1], gz = -r[7], tilt = Math.hypot(gx, gz);
      run.steps.push(last.map((s, k): Slide => {
        if (s.off) return s;
        const grip = Math.sin(loose[k].grip ?? 0.3), speed = Math.hypot(s.vx, s.vz);
        if (speed < 0.05 && tilt < grip) return { ...s, vx: 0, vz: 0 };
        const rub = speed > 0.05 ? (9.8 * grip * 0.7 * dt) / speed : 0, keep = Math.max(0, 1 - rub);
        const vx = s.vx * keep + gx * 9.8 * dt, vz = s.vz * keep + gz * 9.8 * dt, x = s.at[0] + vx * dt, z = s.at[2] + vz * dt;
        const { half } = loose[k];
        // It stops at a block that stands in its way, and leaves where no block is under it.
        const solid = (low: boolean) => blocks.some((b) => {
          if (b.pitch) return false;
          const c = Math.cos(b.yaw ?? 0), q = Math.sin(b.yaw ?? 0), u = x - b.at[0], w = z - b.at[2], top = b.at[1] + b.half[1], foot = b.at[1] - b.half[1];
          const grow = low ? 0 : Math.min(half[0], half[2]);
          return Math.abs(u * c - w * q) < b.half[0] + grow && Math.abs(u * q + w * c) < b.half[2] + grow && (low ? Math.abs(top - s.at[1]) < 0.1 : top > s.at[1] + 0.15 && foot < s.at[1] + half[1]);
        });
        if (solid(false)) return { ...s, vx: 0, vz: 0 };
        return { at: [x, s.at[1], z], vx, vz, off: solid(true) ? 0 : start + run!.steps.length };
      }));
    }
    return run.steps[Math.min(n, run.steps.length - 1)];
  }
}
export interface Slide {
  at: Vec3;
  vx: number;
  vz: number;
  /** Tick at which it went over the edge, 0 while it has not. */
  off: number;
}
/** The point `u` metres along a line. */
export function along(points: Vec3[], marks: number[], u: number) {
  let k = 1;
  while (k < points.length - 1 && marks[k] < u) k++;
  const a = points[k - 1], b = points[k], l = Math.max(1e-6, marks[k] - marks[k - 1]), t = Math.max(0, Math.min(1, (u - marks[k - 1]) / l));
  return { at: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] as Vec3, dir: [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l] as Vec3 };
}
