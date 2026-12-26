import type { Blow } from '../../shared/blow.ts';
import { toWorld, type Block, type Piece, type Pose } from '../../shared/course.ts';
import type { Vec3 } from '../../shared/types.ts';
import { Frame, type MeshData } from '../world/buildings/mesh.ts';

// A house that falls does not lie down in one piece. Where it strikes it breaks across its length at two or three places, the end that struck first gives
// first, and the parts come to lie each at its own angle with a gap between them. Here is where it breaks and how its parts lie, as numbers.
// heave.ts draws it. What one stands on and runs into is still the whole piece, so the parts move no further than a foot forgives.

/** Across which axis of the piece, and where along it. */
export interface Cracks { axis: 0 | 1 | 2; cuts: number[]; low: number; high: number; seed: number }
/** How one part lies in the piece: turned about `pivot`, then moved. */
export interface Lie { axis: Vec3; angle: number; pivot: Vec3; move: Vec3 }

/** Smaller or softer than this it stays in one piece. */
const LONG = 4, HARD = 0.5, WIDE = 2.2,
  /** Metres its ends drop at most. */
  DROP = 0.34,
  /** Ticks a part takes, and ticks from one to the next. */
  GIVES = 6, NEXT = 3;

function hash(a: number, b: number) {
  let h = Math.imul((a | 0) + 1, 0x9e3779b1) ^ Math.imul(b + 17, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}
const seedOf = (id: string) => [...id].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) | 0;

/** Blows that are hard enough to break it. */
export const breaks = (blows: readonly Blow[]) => blows.filter((b) => b.kind !== 'wave' && b.force >= HARD && b.radius >= WIDE);
/** Where a piece of this size breaks, in its own metres. Null: it is too short. */
export function cracks(id: string, min: Vec3, max: Vec3): Cracks | null {
  const size = max.map((v, n) => v - min[n]), axis = size.indexOf(Math.max(...size)) as 0 | 1 | 2, long = size[axis];
  if (!(long >= LONG)) return null;
  const seed = seedOf(id), n = long < 6 ? 1 : long < 13 ? 2 : 3;
  // Never in equal parts.
  return { axis, low: min[axis], high: max[axis], seed, cuts: Array.from({ length: n }, (_, k) => min[axis] + (long * (k + 1 + (hash(seed, k) - 0.5) * 0.5)) / (n + 1)) };
}
/** In which part a place lies. The break runs in teeth, not along a line. */
export function partOf(c: Cracks, p: ArrayLike<number>) {
  const a = p[(c.axis + 1) % 3], b = p[(c.axis + 2) % 3], tooth = (x: number) => Math.abs(((x % 2) + 2) % 2 - 1) - 0.5;
  let k = 0;
  while (k < c.cuts.length && p[c.axis] > c.cuts[k] + 0.34 * tooth(a * 1.3 + b * 0.9 + k) + 0.2 * tooth(a * 3.1 - b * 2.3 + k * 0.7)) k++;
  return k;
}

/** The same mesh once more in parts. The parts share its vertices; along the breaks there are new ones, `from` which old one each. Its own index still fits. */
export function split(data: MeshData, n: number, part: (p: Vec3) => number): { data: MeshData; from: number[]; parts: Uint32Array[] } {
  const old = data.position.length / 3, position = [] as number[], normal = [] as number[], uv = [] as number[], tint = [] as number[], info = [] as number[], from: number[] = [], parts: number[][] = Array.from({ length: n }, () => []);
  const read = (a: ArrayLike<number>, more: number[], size: number, i: number, k: number) => (i < old ? a[i * size + k] : more[(i - old) * size + k]), at = (i: number): Vec3 => [0, 1, 2].map((k) => read(data.position, position, 3, i, k)) as Vec3;
  const middles = new Map<number, number>();
  const middle = (a: number, b: number) => {
    if (a > b) [a, b] = [b, a];
    const key = a * 67108864 + b, known = middles.get(key);
    if (known !== undefined) return known;
    const mix = (list: ArrayLike<number>, more: number[], size: number, whole: boolean) => { for (let k = 0; k < size; k++) { const v = (read(list, more, size, a, k) + read(list, more, size, b, k)) / 2; more.push(whole ? Math.round(v) : v); } }, i = old + from.length;
    mix(data.position, position, 3, false); mix(data.normal, normal, 4, true); mix(data.uv, uv, 2, true); mix(data.tint, tint, 4, true); mix(data.info, info, 4, true);
    from.push(a < old ? a : from[a - old]);
    middles.set(key, i);
    return i;
  };
  const put = (a: number, b: number, c: number, deep: number) => {
    const p = [at(a), at(b), at(c)], in_ = p.map(part), far = (u: number, v: number) => Math.hypot(p[u][0] - p[v][0], p[u][1] - p[v][1], p[u][2] - p[v][2]), sides = [far(0, 1), far(1, 2), far(2, 0)], long = Math.max(...sides);
    // A long triangle may cross a tooth between its corners.
    if ((in_[0] === in_[1] && in_[1] === in_[2] && (long < 3 || part(mid(p)) === in_[0])) || long < 0.36 || deep > 12) { parts[in_[0] === in_[1] && in_[1] === in_[2] ? in_[0] : part(mid(p))].push(a, b, c); return; }
    const k = sides.indexOf(long), [x, y, z] = [[a, b, c], [b, c, a], [c, a, b]][k], m = middle(x, y);
    put(x, m, z, deep + 1); put(m, y, z, deep + 1);
  };
  const { index } = data;
  // Three times the same corner is a panel that was shot away.
  for (let i = 0; i < index.length; i += 3) if (index[i] !== index[i + 1]) put(index[i], index[i + 1], index[i + 2], 0);
  const join = <T extends Float32Array | Int8Array | Uint16Array | Uint8Array>(a: T, more: number[]): T => { const out = new (a.constructor as new (n: number) => T)(a.length + more.length); out.set(a); out.set(more, a.length); return out; };
  return {
    data: { ...data, position: join(data.position, position), normal: join(data.normal, normal), uv: join(data.uv, uv), tint: join(data.tint, tint), info: join(data.info, info) },
    from, parts: parts.map((p) => Uint32Array.from(p)),
  };
}
const mid = (p: Vec3[]): Vec3 => [0, 1, 2].map((k) => (p[0][k] + p[1][k] + p[2][k]) / 3) as Vec3;

const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Ticks after the blow at which each part gives: the one that struck first, then its neighbours. `own` is where it struck, in the piece's own metres. */
export function order(c: Cracks, own: Vec3): number[] {
  const ends = [c.low, ...c.cuts, c.high], at = own[c.axis], far = ends.slice(1).map((e, k) => Math.max(ends[k] - at, at - e, 0)), rank = [...far.keys()].sort((a, b) => far[a] - far[b] || a - b);
  return far.map((_, k) => rank.indexOf(k) * NEXT);
}
/** `room`: for each part the share of its way down for which there is room under it, see `roomUnder`. */
export interface Struck { blow: Blow; own: Vec3; down: Vec3; room?: number[] }
/**
 * How the parts lie at a tick, null before the first blow. `struck` are the blows of this piece that break it.
 * `down` says at the tick of a blow which way down is in the piece's own metres: ends sink, wherever they are.
 */
export function lies(c: Cracks, struck: readonly Struck[], tick: number): Lie[] | null {
  if (!struck.length || tick < struck[0].blow.hit) return null;
  const n = c.cuts.length + 1, ends = [c.low, ...c.cuts, c.high], out = Array.from({ length: n }, (): Lie => ({ axis: [0, 0, 0], angle: 0, pivot: [0, 0, 0], move: [0, 0, 0] }));
  let last: Vec3 = [0, -1, 0];
  const share = new Array<number>(n).fill(0);
  for (const { blow, own, down, room } of struck) {
    if (tick < blow.hit) break;
    const late = order(c, own);
    for (let k = 0; k < n; k++) {
      const t = Math.max(0, Math.min(1, (tick - blow.hit - late[k]) / GIVES)), most = DROP * blow.force * (room?.[k] ?? 1);
      // Ever faster, and it does not swing back.
      share[k] = Math.max(share[k], share[k] + (Math.max(share[k], most) - share[k]) * t * t);
    }
    last = down;
  }
  const L: Vec3 = [0, 0, 0]; L[c.axis] = 1;
  let side = cross(L, last), l = Math.hypot(...side);
  // Standing on its end nothing hangs over: it leans to one side.
  if (l < 0.3) { side = cross(L, [L[1], L[2], L[0]]); l = Math.hypot(...side); }
  side = side.map((v) => v / l) as Vec3;
  for (let k = 0; k < n; k++) {
    // Outward from the middle one. In two parts both are ends.
    const way = n === 2 ? (k ? 1 : -1) : k === 0 ? -1 : k === n - 1 ? 1 : 0, long = ends[k + 1] - ends[k], own = 0.65 + 0.35 * hash(c.seed, 20 + k), o = out[k];
    o.pivot[c.axis] = way < 0 ? ends[k + 1] : way > 0 ? ends[k] : (ends[k] + ends[k + 1]) / 2;
    if (way) { o.axis = side.map((v) => v * way) as Vec3; o.angle = Math.atan2(share[k] * own, long); }
    // Those in the middle roll a little, each its own way.
    else { o.axis = L; o.angle = share[k] * (hash(c.seed, 30 + k) < 0.5 ? -0.12 : 0.12) * own; }
    o.move = [0, 1, 2].map((v) => L[v] * (k - (n - 1) / 2) * (2 / (n - 1)) * share[k] * 0.45 + last[v] * share[k] * 0.2 * hash(c.seed, 40 + k)) as Vec3;
  }
  return out;
}
/** A place of the piece, where its part has carried it. */
export function lain({ axis: [x, y, z], angle, pivot, move }: Lie, p: Vec3): Vec3 {
  const c = Math.cos(angle), s = Math.sin(angle), v = p.map((a, n) => a - pivot[n]) as Vec3, w = cross([x, y, z], v), d = (x * v[0] + y * v[1] + z * v[2]) * (1 - c);
  return [0, 1, 2].map((n) => v[n] * c + w[n] * s + [x, y, z][n] * d + pivot[n] + move[n]) as Vec3;
}
/** For each part: how much of its way down it may go, 0 to 1, until it lies on the ground, a third of its thickness deep at most. */
export function roomUnder(c: Cracks, s: Struck, blocks: readonly Block[], pose: Pose, floor: (x: number, z: number, y: number) => number): number[] {
  const all = lies(c, [s], s.blow.hit + 9999)!, ends = [c.low, ...c.cuts, c.high];
  return all.map((lie, k) => {
    const low: { p: Vec3; y: number; third: number }[] = [];
    for (const b of blocks) {
      const f = new Frame(b.at, b.yaw ?? 0, b.pitch ?? 0), [w, h, d] = b.half, corners = [-w, w].flatMap((x) => [-h, h].flatMap((y) => [-d, d].map((z) => [...f.point(x, y, z)] as Vec3)));
      const along = corners.map((p) => p[c.axis]);
      if (Math.max(...along) < ends[k] || Math.min(...along) > ends[k + 1]) continue;
      // A long block belongs to several parts: of each the corners it has there.
      for (const p of corners) { p[c.axis] = Math.max(ends[k], Math.min(ends[k + 1], p[c.axis])); low.push({ p, y: toWorld(pose, p)[1], third: Math.min(w, h, d) * 0.66 }); }
    }
    let share = 1;
    for (const { p, y, third } of low.sort((a, b) => a.y - b.y).slice(0, 8)) {
      const to = toWorld(pose, lain(lie, p)), sinks = y - to[1];
      if (sinks > 0.005) share = Math.min(share, Math.max(0, y - floor(to[0], to[2], y + 0.3) + third) / sinks);
    }
    return share;
  });
}
/** Which way down is for somebody inside the piece. */
export const downIn = ({ r }: Pose): Vec3 => [-r[1], -r[4], -r[7]];

/** The axis of a block along which a break goes through it, where, and whether it counts the other way round there. Null: the break misses it, or the block lies askew. */
export function through(c: Cracks, b: Block, k: number): { axis: 0 | 1 | 2; u: number; sign: 1 | -1 } | null {
  const f = new Frame([0, 0, 0], b.yaw ?? 0, b.pitch ?? 0);
  for (const axis of [0, 1, 2] as const) {
    const unit: Vec3 = [0, 0, 0]; unit[axis] = 1;
    const d = f.direction(...unit)[c.axis];
    if (Math.abs(d) < 0.98) continue;
    const sign = d > 0 ? 1 : -1, u = (c.cuts[k] - b.at[c.axis]) * sign;
    return Math.abs(u) < b.half[axis] - 0.15 ? { axis, u, sign } : null;
  }
  return null;
}

/** How far the blocks of a piece reach, in its own metres. */
export function reachOf(blocks: readonly Block[]): { min: Vec3; max: Vec3 } | null {
  const min: Vec3 = [Infinity, Infinity, Infinity], max: Vec3 = [-Infinity, -Infinity, -Infinity];
  for (const b of blocks) {
    const f = new Frame(b.at, b.yaw ?? 0, b.pitch ?? 0), [w, h, d] = b.half;
    for (const x of [-w, w]) for (const y of [-h, h]) for (const z of [-d, d]) f.point(x, y, z).forEach((v, n) => { min[n] = Math.min(min[n], v); max[n] = Math.max(max[n], v); });
  }
  return blocks.length ? { min, max } : null;
}
/** Where this piece will break when it strikes. Null: too short, struck too softly, a vehicle, or its author says that it stays whole. */
export function breaksUp(def: Piece): Cracks | null {
  const size = def.vehicle || def.whole ? null : reachOf(def.blocks), hard = [...(def.cues ?? []), ...(def.then?.cues ?? [])].some((c) => (c.what === 'hit' || c.what === 'break') && (c.energy ?? 0.5) >= 0.5);
  return size && hard ? cracks(def.id, size.min, size.max) : null;
}
