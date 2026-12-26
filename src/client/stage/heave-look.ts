import type { Block, Loose, Piece } from '../../shared/course.ts';
import type { Vec3 } from '../../shared/types.ts';
import { BALLROOM } from './heave-ballroom.ts';
import { through, type Cracks } from './landing.ts';
import { box, Frame, hex, layerOf, MeshSink, polygon, tube, type Look, type MeshData } from '../world/buildings/mesh.ts';
import { boardwalk, boardwalkNorth, breachHeap, boardStair } from './heave-breach.ts';

// What the blocks of a moving piece look like, made of the same materials as the town's buildings.

const look = (layer: string, color: string, dirt = 0.4, glow = 0): Look => ({ layer: layerOf(layer), tint: hex(color), dirt, glow });
const CONCRETE = look('concrete', '#8d8a82', 0.6), RAW = look('concreteBroken', '#9b958a', 0.5), CARPET = look('carpet', '#5b4a3c', 0.9), CEILING = look('ceilingTile', '#c9c6bc', 0.5),
  STEEL = look('steel', '#7d7f7f', 0.5), RUST = look('steel', '#4a3428', 0.9), DARK = look('paint', '#15191c', 0.2), FRAME = look('paint', '#3a3d3e', 0.5), SPANDREL = look('concrete', '#a39c8c', 0.8),
  DRYWALL = look('drywall', '#b9b3a4', 0.5), BRICK = look('brickTan', '#9c7f62', 0.7), ASPHALT = look('membrane', '#3b3b3c', 0.7), WHITE = look('paint', '#c9c7bd', 0.7), YELLOW = look('paint', '#b08a26', 0.7),
  LAMP = look('paint', '#e8efe9', 0.1, 0.35), BLACK = look('paint', '#1b1b1c', 0.3), OAK = look('lumber', '#8a6340', 0.4), PAPER = look('paint', '#e4e1d6', 0.1), CLOTH = look('canvas', '#46525e', 0.5);

// Steel somebody painted: dark, and bare only along edges and where hands and boots go.
const PAINTED = look('paint', '#3d4443', 0.55), TREAD = look('paint', '#2f3535', 0.7), WORN = look('steel', '#8f908b', 0.35), CLAMP = look('steel', '#4d504f', 0.75), RUBBED = look('steel', '#5b5e5c', 0.7);

type Random = () => number;
export function dice(text: string): Random {
  let n = 2166136261;
  for (const c of text) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return () => ((n = Math.imul(n ^ (n >>> 15), 2246822507) ^ Math.imul(n ^ (n >>> 13), 3266489909)) >>> 0) / 4294967296;
}
const spans = (from: number, to: number, step: number) => { const n = Math.max(1, Math.round((to - from) / step)), w = (to - from) / n; return Array.from({ length: n }, (_, i) => [from + i * w, from + (i + 1) * w] as const); };

/** Fresh breaks: deeper in the material, and darker than any face. No two next to each other are the same. */
const BROKE = ['#6a645a', '#5b564d', '#777064', '#4d4942'].map((c) => look('concreteBroken', c, 0.35));
/** Corners of something broken, anywhere within `a` by `b`, always convex and never twice the same. */
function outline(r: Random, a: number, b: number, n = 7): [number, number][] {
  return hull(Array.from({ length: n }, (_, i): [number, number] => { const t = ((i + r() * 0.8) / n) * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t), k = (0.72 + r() * 0.28) / Math.max(Math.abs(c), Math.abs(s)); return [a * c * k, b * s * k]; }));
}
function hull(points: [number, number][]): [number, number][] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (list: [number, number][]) => { const out: [number, number][] = []; for (const q of list) { while (out.length > 1 && (out[out.length - 1][0] - out[out.length - 2][0]) * (q[1] - out[out.length - 2][1]) - (out[out.length - 1][1] - out[out.length - 2][1]) * (q[0] - out[out.length - 2][0]) <= 1e-6) out.pop(); out.push(q); } return out.slice(0, -1); };
  return [...half(p), ...half(p.reverse())];
}
/** A flat piece with an outline. `put`: from the two axes of the outline and the height to the frame. `lean`: where the lower edge runs, from where the upper one does. The rim is a break. */
function chip(sink: MeshSink, f: Frame, put: (a: number, b: number, y: number) => Vec3, rim: [number, number][], lean: (b: number) => number, low: number, high: number, face: Look, r: Random, broke: readonly Look[] = BROKE) {
  const line = hull(rim), top = line.map(([a, b]) => put(a, b, high)), foot = line.map(([a, b]) => put(a, lean(b), low)), uv = line.map(([a, b]): [number, number] => [a, b]);
  const middle = [0, 1, 2].map((k) => [...top, ...foot].reduce((t, p) => t + p[k], 0) / (2 * line.length)) as Vec3;
  const turned = (points: Vec3[], l: Look, uvs: [number, number][]) => {
    const [a, b, c] = points, u = [0, 1, 2].map((k) => b[k] - a[k]), v = [0, 1, 2].map((k) => c[k] - a[k]);
    let n: Vec3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const long = Math.hypot(...n); if (long < 1e-9) return;
    const out = (a[0] - middle[0]) * n[0] + (a[1] - middle[1]) * n[1] + (a[2] - middle[2]) * n[2] < 0 ? -1 : 1;
    n = n.map((k) => (k / long) * out) as Vec3; polygon(sink, f, points, n, l, uvs);
  };
  turned(top, face, uv); turned(foot, broke[0], uv);
  line.forEach((p, i) => {
    const n = (i + 1) % line.length, l = broke[Math.floor(r() * broke.length)], long = Math.hypot(line[n][0] - p[0], line[n][1] - p[1]), tall = high - low;
    turned([top[i], top[n], foot[n]], l, [[0, tall], [long, tall], [long, 0]]); turned([top[i], foot[n], foot[i]], l, [[0, tall], [long, 0], [0, 0]]);
  });
}
/** The same for something that lies there: its foot at y 0, `tall` high. */
export const lies = (sink: MeshSink, f: Frame, a: number, b: number, tall: number, face: Look, r: Random, broke?: readonly Look[], n = 7, wider = 1.12) => chip(sink, f, (x, z, y) => [x, y, z], outline(r, a, b, n), (k) => k * wider, 0, tall, face, r, broke);
/** Where it broke: teeth of concrete and bent bars. Without it a slab reads as a box. */
function tear(sink: MeshSink, f: Frame, [w, h, d]: Vec3, side: 'x0' | 'x1' | 'z0' | 'z1', r: Random) {
  const along = side[0] === 'x' ? d : w, out = side[0] === 'x' ? w : d, sign = side[1] === '0' ? -1 : 1;
  const at = (u: number, y: number, o: number): Vec3 => (side[0] === 'x' ? [sign * (out + o), y, u] : [u, y, sign * (out + o)]);
  for (let u = -along; u < along; ) {
    // Bites and tongues of every width, never longer than they are wide: narrow and long they looked like a row of flames. It breaks deeper below than above, or the other way round, never straight down.
    const wide = 0.12 + r() ** 1.6 * 1.2, next = Math.min(along, u + wide), reach = Math.min(0.05 + r() ** 2 * 0.8, (next - u) * 0.5 + 0.03), half = (next - u) / 2 + 0.05, mid = (u + next) / 2, sag = (r() - 0.5) * 0.1;
    const rim: [number, number][] = [[-half, -0.3], [half, -0.3], [-half * (0.45 + r() * 0.5), reach * (0.3 + r() * 0.6)], [half * (0.45 + r() * 0.5), reach * (0.3 + r() * 0.6)], ...Array.from({ length: 2 + Math.floor(r() * 3) }, (): [number, number] => [(r() * 1.7 - 0.85) * half, reach * (0.5 + r() * 0.5)])];
    const under = 0.35 + r() * 0.9, low = -h * (0.55 + r() * 0.43), high = h * (0.72 + r() * 0.26);
    chip(sink, f, (a, o, y) => at(mid + a, y + (o > 0 ? o * sag : 0), o), rim, (o) => (o > 0 ? o * under : o), low, high, CONCRETE, r);
    // The larger grains that stay in the break.
    if (r() < 0.6) { const c = 0.05 + r() * 0.07, y = low + (high - low) * r(), o = reach * 0.3 * Math.min(1, under); chip(sink, f, (a, b, z) => at(mid + a, y + z, o + b), outline(r, c, c * 0.8, 5), (k) => k * 0.7, -c * 0.5, c * 0.5, RAW, r); }
    u = next;
  }
  for (let u = -along + 0.15; u < along; u += 0.24 + r() * 0.35) {
    if (r() < 0.3) continue;
    const y = (r() - 0.5) * h, one = 0.35 + r() * 0.5, two = one + 0.15 + r() * 0.5, bend = (r() - 0.65) * 0.55, slip = (r() - 0.5) * 0.25;
    tube(sink, f, at(u, y, -0.1), at(u, y + bend * 0.15, one), 0.011, RUST, 5);
    tube(sink, f, at(u, y + bend * 0.15, one), at(u + slip, y + bend, two), 0.011, RUST, 5);
  }
}
const DRAW: Record<NonNullable<Block['look']>, (sink: MeshSink, f: Frame, half: Vec3, r: Random, litter: boolean) => void> = {
  none() {},
  wreck,
  concrete: (s, f, [w, h, d]) => box(s, f, [-w, -h, -d], [w, h, d], CONCRETE),
  brick: (s, f, [w, h, d]) => box(s, f, [-w, -h, -d], [w, h, d], BRICK),
  steel: (s, f, [w, h, d]) => box(s, f, [-w, -h, -d], [w, h, d], STEEL),
  wood: (s, f, [w, h, d]) => box(s, f, [-w, -h, -d], [w, h, d], OAK),
  /** A painted tube along its longest side, with clamps where it meets the next, bare where hands and boots go. */
  pipe(s, f, half, r) {
    const k = half.indexOf(Math.max(...half)), long = half[k], thick = Math.min(...half.filter((_, i) => i !== k)) * 1.05, at = (u: number): Vec3 => [0, 1, 2].map((i) => (i === k ? u : 0)) as Vec3;
    tube(s, f, at(-long), at(long), thick, PAINTED, 8);
    for (const e of [-1, 1]) tube(s, f, at(e * (long - 0.02)), at(e * Math.max(0, long - 0.09)), thick * 1.45, CLAMP, 8);
    for (let u = -long + 0.4 + r(); u < long - 0.3; u += 1.6 + r() * 3.4) tube(s, f, at(u), at(Math.min(long, u + 0.03 + r() * 0.12)), thick * 1.02, RUBBED, 8);
  },
  /** A walkway: painted plate in a frame of angle iron, bars across it to stand on. Bare and dull only where boots go: in places, one step beside the other, never the same on every bar. */
  plate(s, f, [w, h, d], r) {
    const long = w >= d, L = long ? w : d, D = long ? d : w, put = (a: number, b: number, y0: number, y1: number, c: number, e: number, l: Look) => box(s, f, long ? [a, y0, c] : [c, y0, a], long ? [b, y1, e] : [e, y1, b], l);
    put(-L, L, -h, h - 0.006, -D, D, PAINTED);
    for (const e of [-1, 1]) put(-L, L, h - 0.03, h + 0.002, e > 0 ? D - 0.04 : -D, e > 0 ? D : -D + 0.04, CLAMP);
    for (const [a, b] of spans(-L, L, 2.5)) { put(a, a + 0.03, h - 0.03, h + 0.002, -D, D, CLAMP); put(b - 0.03, b, h - 0.03, h + 0.002, -D, D, CLAMP); }
    const own = dice(`${L} ${D}`), turn = own() * 6.28;
    for (const [a, b] of spans(-L + 0.05, L - 0.05, 0.13)) {
      const u = (a + b) / 2, much = Math.sin(u * 2.1 + turn) * 0.6 + Math.sin(u * 5.3 + turn * 2) * 0.4, way = D * 0.3 * Math.sin(u * 0.8 + turn * 3); r();
      put(u - 0.012, u + 0.012, h - 0.01, h, -D + 0.05, D - 0.05, TREAD);
      for (const foot of [-1, 1]) if (own() < much * 0.75 - 0.05) { const c = way + foot * 0.13 + (own() - 0.5) * 0.16, l = 0.03 + own() * 0.08; if (Math.abs(c) + l < D - 0.06) put(u - 0.0125, u + 0.0125, h - 0.009, h + 0.0008, c - l, c + l, RUBBED); }
    }
  },
  /** A frame of tube with wire in it, crosswise. Thin along one side. */
  guard(s, f, half, r) {
    const n = half.indexOf(Math.min(...half)), [a, b] = [0, 1, 2].filter((i) => i !== n), A = half[a], B = half[b], at = (u: number, v: number): Vec3 => { const p: Vec3 = [0, 0, 0]; p[a] = u; p[b] = v; return p; };
    for (const e of [-1, 1]) { tube(s, f, at(-A, e * B), at(A, e * B), 0.022, PAINTED, 7); tube(s, f, at(e * A, -B), at(e * A, B), 0.022, PAINTED, 7); }
    for (const [u] of spans(-A, A, 1.2)) tube(s, f, at(u, -B), at(u, B), 0.018, CLAMP, 6);
    for (let c = -A - B; c < A + B; c += 0.11) for (const e of [-1, 1]) {
      if (r() < 0.04) continue;
      const v0 = Math.max(-B, e > 0 ? -A - c : c - A), v1 = Math.min(B, e > 0 ? A - c : c + A);
      if (v1 - v0 > 0.03) tube(s, f, at(e * v0 + c, v0), at(e * v1 + c, v1), 0.0035, WORN, 3);
    }
  },
  wall(s, f, [w, h, d]) {
    box(s, f, [-w, -h, -d], [w, h, d], DRYWALL);
    for (const z of [-1, 1]) box(s, f, [-w, -h, z * d - 0.012], [w, -h + 0.1, z * d + 0.012], FRAME);
  },
  /** An office floor: carpet on concrete, and the ceiling of the storey below hanging under it, some tiles missing. */
  floor(s, f, [w, h, d], r, litter) {
    box(s, f, [-w, -h, -d], [w, h - 0.012, d], CONCRETE, { skip: ['y1'] });
    box(s, f, [-w + 0.05, h - 0.012, -d + 0.05], [w - 0.05, h, d - 0.05], CARPET, { skip: ['y0'] });
    for (const [a, b] of spans(-w + 0.1, w - 0.1, 1.22)) for (const [c, e] of spans(-d + 0.1, d - 0.1, 1.22)) {
      const pick = r(), y = -h - 0.34;
      if (pick < 0.16) { box(s, f, [a, -h - 0.02, c], [b, -h, e], RAW, { skip: ['y1'] }); if (pick < 0.05) tube(s, f, [a + 0.4, -h, c + 0.5], [a + 0.5, -h - 0.7 - r() * 0.6, c + 0.6], 0.01, BLACK, 4); continue; }
      box(s, f, [a + 0.012, y, c + 0.012], [b - 0.012, y + 0.02, e - 0.012], pick > 0.9 ? LAMP : CEILING, { skip: ['y1'] });
    }
    // What came down before: tiles, plaster, paper. A bare floor looks like a model of one.
    if (!litter) for (let i = 0; i < w * d * 1.6; i++) {
      const pick = r(), size = pick < 0.25 ? 0.18 + r() * 0.4 : pick < 0.6 ? 0.03 + r() * 0.1 : 0.1, at = new Frame(f.point((r() * 2 - 1) * (w - 0.6), h, (r() * 2 - 1) * (d - 0.6)), r() * 6.28, (r() - 0.5) * 0.14);
      if (pick < 0.25) lies(s, at, size * (0.6 + r() * 0.4), size * 0.8, 0.022, CEILING, r, PULP, 6, 1);
      else if (pick < 0.6) lies(s, at, size, size * 0.7, size * (0.6 + r()), RAW, r);
      else box(s, at, [-0.105, 0.002, -0.148], [0.105, 0.006, 0.148], PAPER);
    }
    for (const [a] of spans(-w + 0.1, w - 0.1, 1.22)) box(s, f, [a - 0.012, -h - 0.35, -d + 0.1], [a + 0.012, -h - 0.31, d - 0.1], WHITE);
  },
  road(s, f, [w, h, d]) {
    box(s, f, [-w, -h, -d], [w, h - 0.06, d], CONCRETE, { skip: ['y1'] });
    box(s, f, [-w + 0.3, h - 0.06, -d], [w - 0.3, h, d], ASPHALT, { skip: ['y0'] });
    for (const x of [-1, 1]) {
      box(s, f, [x * w - 0.3, h - 0.06, -d], [x * w + 0.3, h + 0.2, d], CONCRETE);
      box(s, f, [x * (w - 0.75) - 0.06, h, -d], [x * (w - 0.75) + 0.06, h + 0.004, d], WHITE, { skip: ['y0'] });
      box(s, f, [x * w * 0.6 - 0.22, -h - 0.9, -d], [x * w * 0.6 + 0.22, -h, d], CONCRETE);
      box(s, f, [x * w - 0.05, h + 0.62, -d], [x * w + 0.05, h + 0.92, d], STEEL);
      for (const [z] of spans(-d + 0.4, d, 2)) box(s, f, [x * w - 0.06, h + 0.2, z - 0.06], [x * w + 0.06, h + 0.7, z + 0.06], STEEL);
    }
    for (const [a, b] of spans(-d, d, 3.2)) box(s, f, [-0.06, h, a + 0.5], [0.06, h + 0.004, b - 0.7], YELLOW, { skip: ['y0'] });
  },
  /** One storey's window front along x, most panes gone. */
  window(s, f, [w, h, d], r) {
    box(s, f, [-w, -h, -d], [w, -h + 0.75, d], SPANDREL);
    box(s, f, [-w, h - 0.3, -d], [w, h, d], SPANDREL);
    for (const [a, b] of spans(-w, w, 1.6)) {
      box(s, f, [a - 0.04, -h + 0.75, -0.05], [a + 0.04, h - 0.3, 0.05], FRAME);
      if (r() < 0.8) for (const [y, k] of [[-h + 0.75, 1], [h - 0.3, -1]] as const) for (const [c, e] of spans(a + 0.05, b - 0.05, 0.22)) {
        if (r() < 0.45) continue;
        const tip: Vec3 = [c + (e - c) * r(), y + k * (0.05 + r() ** 2 * 0.6), 0], sides: Vec3[] = [[c, y, 0], [e, y, 0], tip], uv: [number, number][] = [[0, 0], [0.2, 0], [0.1, 0.3]];
        polygon(s, f, sides, [0, 0, 1], DARK, uv);
        polygon(s, f, sides, [0, 0, -1], DARK, uv);
      }
      else box(s, f, [a + 0.04, -h + 0.75, -0.01], [b - 0.04, h - 0.3, 0.01], DARK);
    }
    box(s, f, [w - 0.08, -h + 0.75, -0.05], [w, h - 0.3, 0.05], FRAME);
  },
  /** The mass of a building: storeys of 3.6 m, bands of windows, piers. */
  facade(s, f, [w, h, d], r) {
    const storeys = spans(-h, h, 3.6);
    box(s, f, [-w + 0.35, -h, -d + 0.35], [w - 0.35, h, d - 0.35], DARK, { skip: ['y0', 'y1'] });
    box(s, f, [-w, h - 0.25, -d], [w, h, d], CONCRETE);
    box(s, f, [-w, -h, -d], [w, -h + 0.05, d], CONCRETE);
    for (const [low, high] of storeys) {
      const a = low + 0.95, b = high - 0.55;
      for (const [y, Y] of [[low, a], [b, high]]) for (const sign of [-1, 1]) {
        box(s, f, [-w, y, sign * d - (sign > 0 ? 0.36 : 0)], [w, Y, sign * d + (sign < 0 ? 0.36 : 0)], SPANDREL);
        box(s, f, [sign * w - (sign > 0 ? 0.36 : 0), y, -d + 0.36], [sign * w + (sign < 0 ? 0.36 : 0), Y, d - 0.36], SPANDREL);
      }
      for (const [x] of spans(-w, w, 1.7)) for (const sign of [-1, 1]) {
        box(s, f, [x, a, sign * (d - 0.2) - 0.05], [x + 0.09, b, sign * (d - 0.2) + 0.05], FRAME);
        if (r() < 0.22) box(s, f, [x + 0.09, a + (b - a) * r() * 0.7, sign * (d - 0.24) - 0.02], [x + 1.7, b, sign * (d - 0.24) + 0.02], r() < 0.4 ? PAPER : CEILING);
      }
      for (const [z] of spans(-d, d, 1.7)) for (const sign of [-1, 1]) box(s, f, [sign * (w - 0.2) - 0.05, a, z], [sign * (w - 0.2) + 0.05, b, z + 0.09], FRAME);
    }
    for (const [x] of spans(-w, w + 5, 5)) for (const sign of [-1, 1]) if (x <= w) box(s, f, [Math.min(x, w - 0.5), -h, sign * d - 0.12], [Math.min(x, w - 0.5) + 0.5, h, sign * d + 0.12], CONCRETE);
  },
};
/** Grey and brown of timber that stood outside, burned at one end or was hewn yesterday. */
const HEWN = ['#7a6248', '#5f4d3a', '#8a755a', '#453a2e'].map((c) => look('lumber', c, 0.6)), SOOT = look('charred', '#3a332d', 0.5), HIDE = ['#5a2f28', '#6b5a3a', '#3f4a50'].map((c) => look('canvas', c, 0.7));
/** What a tower and a wall leave: beams, boards and split logs across each other, as high as the block and to stand on, with their ends out of its sides. Between them it is dark. */
function wreck(s: MeshSink, f: Frame, [w, h, d]: Vec3, r: Random) {
  // A step of the heap shows its top and a hand's breadth of its front, the rest stands behind the next one.
  const step = Math.min(w, d) < 0.5, own = Math.atan2(f.direction(0, 0, 1)[0], f.direction(0, 0, 1)[2]), wood = () => (r() < 0.14 ? SOOT : HEWN[Math.floor(r() * HEWN.length)]);
  box(s, f, [-w + 0.3, -h, -d + 0.3], [w - 0.3, h - 0.1, d - 0.3], look('paint', '#1f1812', 0.6));
  /** `ends`: torn at that end. What disappears in the heap needs none. */
  const beam = (x: number, y: number, z: number, long: number, a: number, b: number, yaw: number, pitch: number, ends: readonly number[] = [0, 1]) => {
    const at = new Frame(f.point(x, y, z), own + yaw, pitch), l = wood();
    box(s, at, [-a, -b, -long], [a, b, long], l, ends.length > 1 ? { skip: ['z0', 'z1'] } : ends.length ? { skip: ['z1'] } : {});
    for (const e of ends) { const back = ends.length > 1 && !e; splinters(s, new Frame(at.point(0, 0, back ? -long : long), Math.atan2(at.direction(0, 0, 1)[0], at.direction(0, 0, 1)[2]) + (back ? Math.PI : 0), back ? -pitch : pitch), [0, 0, 0], 2 * a, 2 * b, r, l); }
  };
  // On top, where one walks, boards lie nearly flat and close together, in patches that point different ways.
  for (const [x0, x1] of spans(-w, w, 1.3)) for (const [z0, z1] of spans(-d, d, 1.5)) {
    const turn = r() * 3.14, side = Math.hypot(x1 - x0, z1 - z0) / 2;
    for (let u = -side; u < side; ) { const a = 0.06 + r() * 0.09, long = side * (0.6 + r() * 0.5), slip = (r() - 0.5) * 0.4, c = Math.cos(turn), n = Math.sin(turn), clamped = (v: number, m: number) => Math.max(-m, Math.min(m, v)); beam(clamped((x0 + x1) / 2 + (u + a) * c + slip * n, w - 0.12), h - 0.03 - r() * 0.07, clamped((z0 + z1) / 2 - (u + a) * n + slip * c, d - 0.12), Math.min(long, Math.max(0.5, Math.min(w, d) * 0.95)), a, 0.018 + r() * 0.012, turn + (r() - 0.5) * 0.24, (r() - 0.5) * 0.07, r() < 0.2 ? [1] : []); u += a * 1.75; }
  }
  for (let i = 0, n = Math.ceil(w * d * 1.2); i < n; i++) beam((r() * 2 - 1) * (w - 0.1), h - 0.01 - r() * 0.05, (r() * 2 - 1) * (d - 0.2), 0.3 + r() * 0.6, 0.04 + r() * 0.05, 0.03 + r() * 0.03, r() * 3.14, (r() - 0.5) * 0.12);
  for (const [half, deep, turn] of [[d, w, 0], [w, d, Math.PI / 2]] as const) for (const e of [-1, 1]) {
    // Behind, close together: what fills it. In front, fewer: beams along the side and ends that stick out, a hand to an arm long.
    for (let y = step && half > 0.5 ? h - 0.42 : -h + 0.06; y < h - 0.05; ) { const b = 0.05 + r() * 0.07; for (let u = -half; u < half; ) { const long = 0.35 + r() * 0.75, o = e * (deep - 0.2 - r() * 0.1), m = Math.min(half - 0.1, u + long); beam(turn ? m : o, y + b, turn ? o : m, long, 0.05 + r() * 0.07, b, turn + (r() - 0.5) * 0.3, (r() - 0.5) * 0.42, r() < 0.12 ? [1] : []); u += long * 1.75; } y += b * 1.75; }
    for (let i = 0, n = Math.ceil(half * (step ? 0.5 : h * 2.6)); i < n; i++) {
      const stick = r() < 0.45, u = (r() * 2 - 1) * half, y = step ? h - 0.35 + r() * 0.2 : -h + 0.15 + r() * (2 * h - 0.35), o = e * (deep - 0.08), thick = 0.05 + r() * 0.07, out = turn + (stick ? (e > 0 ? 0 : Math.PI) + (turn ? -Math.PI / 2 : Math.PI / 2) + (r() - 0.5) * 0.9 : (r() - 0.5) * 0.4);
      beam(turn ? u : o, y, turn ? o : u, stick ? 0.28 + r() * 0.25 : 0.4 + r() * 0.9, thick, r() < 0.45 ? 0.022 : thick * 0.8, out, stick ? (r() - 0.6) * 0.6 : (r() - 0.5) * 0.8, stick ? [1] : [0, 1]);
    }
  }
  // Shields and rags of awning.
  for (let i = 0, n = Math.round(w * d * 0.35); i < n; i++) lies(s, new Frame(f.point((r() * 2 - 1) * w * 0.8, h + 0.01, (r() * 2 - 1) * d * 0.9), r() * 6.28, (r() - 0.5) * 0.12), 0.2 + r() * 0.3, 0.16 + r() * 0.25, 0.012, HIDE[i % HIDE.length], r, HIDE, 8, 1);
}
export function drawPiece(def: Piece): MeshData {
  const sink = new MeshSink(), r = dice(def.id);
  for (const b of def.blocks) {
    const f = new Frame(b.at, b.yaw ?? 0, b.pitch ?? 0);
    DRAW[b.look ?? 'concrete'](sink, f, b.half, r, !!b.litter);
    for (const side of b.torn ?? []) tear(sink, f, b.half, side, r);
  }
  for (const d of def.dress ?? []) thing(sink, new Frame(d.at, d.yaw ?? 0, d.pitch ?? 0), d.model, dice(def.id + d.at));
  return sink.finish();
}

/** The torn edges of a piece that has broken at these places, one mesh for each part: teeth of concrete and bent bars on both sides of the gap. */
export function drawBreaks(def: Piece, c: Cracks): MeshData[] {
  const sinks = Array.from({ length: c.cuts.length + 1 }, () => new MeshSink()), r = dice(def.id + '/breaks'), flat = (b: Block) => Math.min(...b.half) < 0.45;
  const torn = def.blocks.flatMap((b) => {
    if (b.look === 'none') return def.from && flat(b) && b.half[1] < 0.45 ? [b] : [];
    // Between two floors of a house there are rooms, and no concrete.
    if (b.look === 'facade' && c.axis !== 1) return Array.from({ length: Math.max(1, Math.round(b.half[1] / 1.8)) }, (_, n): Block => ({ ...b, at: new Frame(b.at, b.yaw ?? 0).point(0, -b.half[1] + 0.15 + n * 3.6, 0), half: [b.half[0], 0.15, b.half[2]] }));
    return ['concrete', 'floor', 'brick', 'facade', 'wreck'].includes(b.look ?? 'concrete') ? [b] : [];
  }).sort((p, q) => q.half[0] * q.half[1] * q.half[2] - p.half[0] * p.half[1] * p.half[2]).slice(0, 6);
  for (const b of torn) for (let k = 0; k < c.cuts.length; k++) {
    const t = through(c, b, k);
    if (!t) continue;
    for (const more of [0, 1] as const) {
      // `up`: this part goes on from the break towards the larger numbers of the block.
      const up = more === 1 === (t.sign > 0), half = b.half[t.axis], long = up ? (half - t.u) / 2 : (t.u + half) / 2, mid: Vec3 = [0, 0, 0];
      mid[t.axis] = up ? (t.u + half) / 2 : (t.u - half) / 2;
      const at = new Frame(b.at, b.yaw ?? 0, b.pitch ?? 0).point(...mid), sink = sinks[k + more];
      if (t.axis === 1) tear(sink, new Frame(at, b.yaw ?? 0, (b.pitch ?? 0) + Math.PI / 2), [b.half[0], b.half[2], long], up ? 'z1' : 'z0', r);
      else tear(sink, new Frame(at, b.yaw ?? 0, b.pitch ?? 0), t.axis === 0 ? [long, b.half[1], b.half[2]] : [b.half[0], b.half[1], long], `${t.axis === 0 ? 'x' : 'z'}${up ? 0 : 1}`, r);
    }
  }
  return sinks.map((s) => s.finish());
}

/** Things that slide. Their foot is at y 0. */
const THINGS: Record<string, (put: (a: Vec3, b: Vec3, l: Look) => void, r: Random, sink: MeshSink, f: Frame) => void> = {
  /** Mission 16: the fighting walk, its stair, and what the gate and nine metres of wall leave. */
  boardwalk, boardwalkNorth, boardStair, breachHeap,
  desk(put, r) {
    put([-0.8, 0.71, -0.38], [0.8, 0.75, 0.38], r() < 0.5 ? OAK : WHITE);
    put([-0.8, 0, -0.36], [-0.76, 0.71, 0.36], STEEL); put([0.38, 0, -0.36], [0.8, 0.71, 0.36], STEEL); put([-0.76, 0.3, 0.3], [0.38, 0.71, 0.33], STEEL);
    put([-0.28, 0.87, 0.02], [0.28, 1.2, 0.05], BLACK); put([-0.03, 0.75, 0.03], [0.03, 0.9, 0.07], BLACK); put([-0.2, 0.755, -0.24], [0.22, 0.775, -0.1], BLACK);
    for (let i = 0; i < 3; i++) { const x = 0.35 + r() * 0.2, z = -0.25 + r() * 0.3; put([x, 0.75, z], [x + 0.21, 0.76 + r() * 0.05, z + 0.28], PAPER); }
  },
  chair(put) {
    put([-0.23, 0.43, -0.23], [0.23, 0.5, 0.23], CLOTH); put([-0.22, 0.55, 0.2], [0.22, 1, 0.26], CLOTH); put([-0.03, 0.1, -0.03], [0.03, 0.43, 0.03], STEEL);
    put([-0.28, 0.05, -0.03], [0.28, 0.1, 0.03], BLACK); put([-0.03, 0.05, -0.28], [0.03, 0.1, 0.28], BLACK);
  },
  cabinet(put) { put([-0.24, 0, -0.31], [0.24, 1.32, 0.31], STEEL); for (let i = 0; i < 4; i++) { put([-0.22, 0.05 + i * 0.32, -0.325], [0.22, 0.34 + i * 0.32, -0.31], WHITE); put([-0.06, 0.2 + i * 0.32, -0.345], [0.06, 0.22 + i * 0.32, -0.325], BLACK); } },
  copier(put) { put([-0.42, 0, -0.35], [0.42, 0.85, 0.35], WHITE); put([-0.45, 0.85, -0.38], [0.45, 1.02, 0.38], FRAME); put([-0.7, 0.62, -0.2], [-0.42, 0.65, 0.2], FRAME); put([0.1, 1.02, -0.36], [0.4, 1.06, -0.2], DARK); },
  sofa(put) { put([-0.95, 0.08, -0.42], [0.95, 0.42, 0.42], CLOTH); put([-0.95, 0.42, 0.2], [0.95, 0.84, 0.42], CLOTH); for (const x of [-0.95, 0.8]) put([x, 0.08, -0.42], [x + 0.15, 0.6, 0.42], CLOTH); },
  ball(put) { put([-0.07, 0, -0.07], [0.07, 0.14, 0.07], look('paint', '#a8382c', 0.1)); },
  paper(put) { put([-0.105, 0.002, -0.148], [0.105, 0.006, 0.148], PAPER); },
  folder(put) { put([-0.12, 0, -0.16], [0.12, 0.035, 0.16], look('paint', '#2f5a72', 0.3)); put([-0.115, 0.006, -0.155], [0.122, 0.03, 0.155], PAPER); },
  tile(put, r, sink, f) { lies(sink, f, 0.16 + r() * 0.13, 0.14 + r() * 0.14, 0.02, CEILING, r, PULP, 6, 1); },
  chunk(put, r, sink, f) { const k = 0.7 + r() * 0.7; lies(sink, f, 0.08 * k, 0.06 * k, 0.07 * k, RAW, r); if (r() < 0.6) lies(sink, new Frame(f.point(0.09, 0, -0.05), r() * 6), 0.035, 0.03, 0.03, RAW, r, BROKE, 5); },
  /** Hangs from its origin on two cables, 0.9 m long. */
  lamp(put) { for (const x of [-0.45, 0.45]) put([x - 0.006, -0.9, -0.006], [x + 0.006, 0, 0.006], BLACK); put([-0.62, -0.9, -0.09], [0.62, -0.84, 0.09], WHITE); put([-0.58, -0.915, -0.03], [0.58, -0.9, 0.03], look('paint', '#f2fff6', 0, 1)); },
  /** The surface of the water in an open tank, which stays level. The tank itself is `tank`, and stands on the floor. */
  water(put) { put([-0.44, -0.012, -0.19], [0.44, 0.012, 0.19], look('paint', '#5fa3ad', 0)); },
  tank(put) {
    put([-0.5, 0, -0.24], [0.5, 0.8, 0.24], OAK);
    for (const x of [-0.46, 0.46]) for (const z of [-0.21, 0.21]) put([x - 0.012, 0.8, z - 0.012], [x + 0.012, 1.24, z + 0.012], BLACK);
    for (const y of [0.8, 1.22]) { for (const z of [-0.21, 0.21]) put([-0.47, y, z - 0.014], [0.47, y + 0.025, z + 0.014], BLACK); for (const x of [-0.46, 0.46]) put([x - 0.014, y, -0.21], [x + 0.014, y + 0.025, 0.21], BLACK); }
    put([-0.45, 0.82, -0.2], [0.45, 0.88, 0.2], look('paint', '#b89a62', 0.3)); put([0.1, 0.88, -0.08], [0.26, 1.05, 0.06], RAW); put([-0.28, 0.88, 0], [-0.25, 1.06, 0.03], look('paint', '#3c7a3e', 0));
  },
  plant(put, r) { put([-0.09, 0, -0.09], [0.09, 0.17, 0.09], look('paint', '#a5583a', 0.3)); for (let i = 0; i < 9; i++) { const x = (r() - 0.5) * 0.3, z = (r() - 0.5) * 0.3, y = 0.2 + r() * 0.26; put([x - 0.05, y, z - 0.015], [x + 0.05, y + 0.12, z + 0.015], look('paint', i % 2 ? '#3f7a35' : '#2f5f2c', 0.1)); } },
  mug(put) { put([-0.045, 0, -0.045], [0.045, 0.1, 0.045], WHITE); put([0.045, 0.03, -0.01], [0.075, 0.08, 0.01], WHITE); },
  phone(put) { put([-0.036, 0, -0.075], [0.036, 0.008, 0.075], look('paint', '#eaf4ff', 0, 1)); },
  /** Its hinge is the origin, and closed it lies along x. */
  door(put) { put([0, 0.01, -0.022], [0.9, 2.05, 0.022], look('lumber', '#7a5a3c', 0.5)); for (const z of [-1, 1]) put([0.8, 1, z * 0.05 - 0.02], [0.86, 1.04, z * 0.05 + 0.02], STEEL); },
  pipe(put) { put([-2.2, -0.06, -0.06], [2.2, 0.06, 0.06], RUST); },
  barrel(put, r, sink, f) { tube(sink, f, [0, 0, 0], [0, 0.88, 0], 0.28, look('steel', r() < 0.5 ? '#3f5a4a' : '#5a3a2c', 0.8), 14); for (const y of [0.02, 0.29, 0.58, 0.84]) tube(sink, f, [0, y, 0], [0, y + 0.025, 0], 0.295, STEEL, 14); void put; },
  /**
   * Ten metres of an old lattice mast, lying along +z, its middle at the origin: 1.9 m wide and 0.8 m high. The four pipes and the
   * tray are blocks of the piece, this is all that is between them. Both ends show broken bars. Joined to the next length they lie inside its plates.
   */
  lattice(put, r, sink, f) {
    const X = 0.94, Y = 0.39, L = 10, N = 5, d = L / N, bar = (a: Vec3, b: Vec3, w: number, l: Look, bent = 0) => {
      if (!bent) return tube(sink, f, a, b, w, l, 5, false);
      // Buckled: it has given way in the middle.
      const m = a.map((v, n) => (v + b[n]) / 2) as Vec3, side = Math.abs(a[0] - b[0]) < 0.1 ? 0 : 1; m[side] += bent; tube(sink, f, a, m, w, l, 5, false); tube(sink, f, m, b, w, l, 5, false);
    };
    for (let i = 0; i < N; i++) {
      const z = i * d, tired = () => (r() < 0.3 ? (r() - 0.4) * 0.3 : 0), l = r() < 0.35 ? RUST : CLAMP;
      for (const x of [-X, X]) { bar([x, -Y, z], [x, Y, z + d], 0.028, l, tired()); bar([x, Y, z], [x, -Y, z + d], 0.028, RUST, tired()); bar([x, -Y, z + d], [x, Y, z + d], 0.034, CLAMP); }
      bar([-X, -Y, z], [X, -Y, z + d], 0.028, RUST, -Math.abs(tired())); bar([X, -Y, z], [-X, -Y, z + d], 0.028, l); bar([-X, -Y, z + d], [X, -Y, z + d], 0.034, CLAMP);
      // Rungs to walk on, worn in the middle. Diagonals beside the tray.
      for (const u of [0.5, 1]) { box(sink, f, [-0.92, Y + 0.005, z + d * u - 0.045], [0.92, Y + 0.05, z + d * u + 0.045], CLAMP); box(sink, f, [-0.62, Y + 0.05, z + d * u - 0.04], [-0.34, Y + 0.054, z + d * u + 0.04], RUBBED); box(sink, f, [0.34, Y + 0.05, z + d * u - 0.04], [0.62, Y + 0.054, z + d * u + 0.04], RUBBED); }
      for (const x of [-1, 1]) {
        bar([x * 0.3, Y, z], [x * X, Y, z + d / 2], 0.02, RUST); bar([x * X, Y, z + d / 2], [x * 0.3, Y, z + d], 0.02, l);
        // Plates where they meet, with four bolts each.
        for (const y of [-Y, Y]) { const q = x * (X + 0.062); box(sink, f, [q - 0.008, y - 0.13, z + d - 0.17], [q + 0.008, y + 0.13, z + d + 0.17], l); for (const a of [-0.1, 0.1]) for (const b of [-0.07, 0.07]) box(sink, f, [q + x * 0.004 - 0.012, y + b - 0.018, z + d + a - 0.018], [q + x * 0.02 + 0.004, y + b + 0.018, z + d + a + 0.018], RUBBED); }
      }
    }
    // The cables that fed the lamps, slack, and one that hangs out.
    for (const [x, sag] of [[0.42, 0.16], [-0.5, 0.24]] as const) for (let i = 0; i < 8; i++) { const at = (u: number): Vec3 => [x + 0.04 * Math.sin(u * 9), -Y - 0.02 - sag * Math.abs(Math.sin(u * Math.PI * 2)), u * L]; tube(sink, f, at(i / 8), at((i + 1) / 8), 0.014, BLACK, 4, false); }
    // Torn: pipes that opened like a tin, bars that went with the other half.
    for (const [z, out] of [[0, -1], [L, 1]] as const) for (const x of [-X, X]) for (const y of [-Y, Y]) for (let i = 0; i < 3; i++) { const a = r() * 6.28, q = 0.05; bar([x + q * Math.cos(a), y + q * Math.sin(a), z - out * 0.05], [x * (1 - 0.05 * r()) + (q + 0.05 * r()) * Math.cos(a), y + (q + 0.05 * r()) * Math.sin(a), z + out * (0.05 + 0.13 * r())], 0.012, WORN); }
    // Two arms for ropes that nobody has seen for years.
    if (r() < 0.35) for (const x of [-1, 1]) { bar([x * X, 0, 4], [x * 1.45, 0.1 * r(), 4.1], 0.035, CLAMP); bar([x * 1.45, 0, 4.1], [x * 1.4, -1.1 - r(), 3.9 + r() * 0.6], 0.012, BLACK); }
    void put;
  },
  bucket(put, _r, sink, f) { const tin = look('steel', '#8b9196', 0.6); tube(sink, f, [0, 0, 0], [0, 0.29, 0], 0.13, tin, 12); tube(sink, f, [0, 0.275, 0], [0, 0.3, 0], 0.142, tin, 12); for (const x of [-1, 1]) put([x * 0.145 - 0.006, 0.2, -0.012], [x * 0.145 + 0.006, 0.3, 0.012], BLACK); },
  stool(put) { put([-0.18, 0.4, -0.18], [0.18, 0.44, 0.18], OAK); for (const x of [-1, 1]) { for (const z of [-1, 1]) put([x * 0.15 - 0.018, 0, z * 0.15 - 0.018], [x * 0.15 + 0.018, 0.4, z * 0.15 + 0.018], BLACK); put([x * 0.15 - 0.01, 0.14, -0.15], [x * 0.15 + 0.01, 0.165, 0.15], BLACK); } },
  /** A drum of cable, on its side. */
  spool(_put, _r, sink, f) { for (const y of [0, 0.46]) tube(sink, f, [0, y, 0], [0, y + 0.04, 0], 0.25, OAK, 16); tube(sink, f, [0, 0.04, 0], [0, 0.46, 0], 0.18, BLACK, 14); },
  /** Boards nailed to a frame. */
  crate(put, r) {
    put([-0.375, 0.03, -0.375], [0.375, 0.77, 0.375], look('paint', '#1d1812', 0.3));
    for (const k of [-1, 1]) for (let i = 0; i < 5; i++) { const y = 0.012 + i * 0.156, a = -0.392 + r() * 0.012, b = 0.392 - r() * 0.012; put([a, y, k * 0.386 - 0.011], [b, y + 0.148, k * 0.386 + 0.011], OAK); put([k * 0.386 - 0.011, y, a], [k * 0.386 + 0.011, y + 0.148, b], OAK); }
    for (let i = 0; i < 5; i++) put([-0.39 + i * 0.157, 0.775, -0.39], [-0.39 + i * 0.157 + 0.149, 0.795 + r() * 0.004, 0.39], OAK);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { put([x * 0.36 - 0.045, 0, z * 0.405 - 0.01], [x * 0.36 + 0.045, 0.8, z * 0.405 + 0.01], OAK); }
  },
};
// ---- What an apartment house shows where it breaks. Origin at the cut, out towards +z, y up. Every one is another one, by the dice.
const JOIST = look('lumber', '#807060', 0.6), SPLINTER = look('lumber', '#a18a68', 0.2), OSB = look('osb', '#b9935c', 0.4), GYPSUM = look('drywall', '#d8d3c6', 0.25), SIDING = look('lapSiding', '#a9a08c', 0.5),
  WOOL = [look('insulation', '#d8b45a', 0.2), look('insulation', '#d99aa2', 0.2)], CABLES = [look('paint', '#d9d6cc', 0.2), look('paint', '#c9a02c', 0.2), BLACK, look('paint', '#a8b4b8', 0.2)], PANE = look('paint', '#8fa9ad', 0.1), CURTAIN = ['#8d5a4a', '#c9c1a8', '#56697a'].map((c) => look('canvas', c, 0.4));
/** Something thin that is seen from both sides. */
function leaf(sink: MeshSink, f: Frame, points: Vec3[], normal: Vec3, l: Look) {
  const flat = Math.abs(normal[1]) > 0.7, uv = points.map(([x, y, z]): [number, number] => [x, flat ? z : y + z * 0.5]);
  polygon(sink, f, points, normal, l, uv);
  polygon(sink, f, points, normal.map((v) => -v) as Vec3, l, uv);
}
/**
 * The torn end of a piece of timber, w by h, that goes on towards +z. Wood does not break off, it tears along its fibres: both faces run on
 * into slivers, steep on one side and long on the other, and between the faces lies fresh wood. The caller leaves the end of the box itself out.
 */
export function splinters(sink: MeshSink, f: Frame, [x, y, z]: Vec3, w: number, h: number, r: Random, skin: Look = JOIST) {
  const tall = h >= w, wide = tall ? h : w, deep = tall ? w : h, n = wide > 0.15 ? 4 : 3, much = Math.min(1.1, 0.35 + wide * 3.2), tongue = Math.floor(r() * n);
  const put = (a: number, b: number, c: number): Vec3 => (tall ? [x + b, y + a, c] : [x + a, y + b, c]), edge: [a: number, front: number, back: number][] = [[-wide / 2, 0, 0]];
  const cuts = Array.from({ length: n }, () => 0.35 + r()), all = cuts.reduce((p, q) => p + q, 0);
  let at = -wide / 2;
  cuts.forEach((c, k) => {
    const far = (c / all) * wide, steep = r() < 0.5 ? 0.12 + r() * 0.15 : 0.73 + r() * 0.15, top = (0.035 + r() ** 1.7 * 0.17 + (k === tongue ? 0.08 : 0)) * much, low = k === n - 1 ? 0 : top * r() * 0.3;
    // The two faces do not tear at the same length, so the sliver is thin at its point.
    const less = 0.45 + r() * 0.5, front = r() < 0.5;
    edge.push([at + far * steep, front ? top : top * less, front ? top * less : top], [at += far, low, low * (0.3 + r())]);
  });
  const side = put(0, 1, 0), away = [side[0] - x, side[1] - y];
  for (let k = 0; k + 1 < edge.length; k++) {
    const [a, p, q] = edge[k], [b, P, Q] = edge[k + 1], v = 0.96 + a * 0.9 + wide * 0.45, V = 0.96 + b * 0.9 + wide * 0.45, face = (d: number, s: number, t: number) => {
      const row: [number, number][] = [[a, 0], [b, 0], [b, t], [a, s]], own = row.filter(([, l], i) => i < 2 || l > 0.001);
      polygon(sink, f, own.map(([c, l]) => put(c, d, z + l)), [away[0] * Math.sign(d), away[1] * Math.sign(d), 0], skin, own.map(([c, l]) => [l, c === a ? v : V]));
    };
    face(deep / 2, p, P); face(-deep / 2, q, Q);
    const up = put(-(P + Q - p - q) / 2, 0, 0), run = b - a, long = Math.hypot(up[0] - x + up[1] - y, run) || 1;
    polygon(sink, f, [put(a, deep / 2, z + p), put(b, deep / 2, z + P), put(b, -deep / 2, z + Q), put(a, -deep / 2, z + q)], [(up[0] - x) / long, (up[1] - y) / long, run / long], SPLINTER, [[p, v], [P, V], [Q, V + deep], [q, v + deep]]);
  }
}
/** The paper of plasterboard and what is between: grey and brown, never white. */
const PULP = ['#8f887a', '#7d7669', '#9c9382'].map((c) => look('drywall', c, 0.35)), HUSK = [look('canvas', '#8a8273', 0.5), look('canvas', '#a39a88', 0.4)];
/** A break along a sheet, from x to X: how far it still reaches at each point. Long calm stretches, then a bite, then a tongue. */
function bites(r: Random, x: number, X: number, far: number): [u: number, out: number][] {
  const list: [number, number][] = []; let u = x, o = far * (0.2 + r() * 0.5);
  list.push([u, o]);
  while (u < X - 0.005) {
    const calm = r() < 0.45, next = calm ? u + 0.12 + r() ** 2 * 0.6 : u + 0.012 + r() * 0.09;
    o = Math.max(far * 0.04, Math.min(far, calm ? o + (r() - 0.5) * far * 0.22 : r() < 0.5 ? o + (r() - 0.5) * far * 0.7 : far * r() ** 1.5));
    list.push([(u = X - next < 0.02 ? X : next), o]);
  }
  return list;
}
/** Board that broke, along the cut from x to X, at depth z0, ragged by up to `far`. `paper`: plasterboard, whose skin tears somewhere else than its core and hangs down here and there in one long rag. */
function tornBoard(sink: MeshSink, f: Frame, x: number, X: number, y: number, z0: number, thick: number, far: number, l: Look, r: Random, paper = false) {
  const line = bites(r, x, X, far), core = paper ? PULP : [darkened(l, 0.62), darkened(l, 0.5)];
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, p] = line[i], [b, q] = line[i + 1], back = z0 - 0.04, less = paper ? 0.012 + r() * 0.03 : 0, n = Math.hypot(b - a, q - p) || 1, low = y - thick;
    const face = (h: number, up: number, k: number, look: Look) => { const points: Vec3[] = [[a, h, back], [b, h, back], [b, h, Math.max(back + 0.01, z0 + q - k)], [a, h, Math.max(back + 0.01, z0 + p - k)]]; polygon(sink, f, points, [0, up, 0], look, points.map(([c, , d]) => [c, d])); };
    // The painted side is below. Its paint has come off further back than the core.
    face(y, 1, 0, paper ? PULP[2] : l); face(low, -1, 0, paper ? PULP[i % 2] : l);
    if (paper) face(low - 0.001, -1, less, l);
    polygon(sink, f, [[a, low, z0 + p], [b, low, z0 + q], [b, y, z0 + q], [a, y, z0 + p]], [(p - q) / n, 0, (b - a) / n], core[Math.floor(r() * core.length)], [[a, 0], [b, 0], [b, thick], [a, thick]]);
  }
  if (!paper) return;
  const reach = (u: number) => { const k = Math.max(1, line.findIndex(([c]) => c >= u)), [a, p] = line[k - 1], [b, q] = line[k]; return z0 + p + ((q - p) * (u - a)) / Math.max(0.001, b - a); };
  // One rag a metre, not one for every tooth: it curls, and its end is torn.
  for (let i = 0, n = Math.max(1, Math.round((X - x) * (0.6 + r()))); i < n; i++) {
    const wide = 0.05 + r() ** 1.5 * 0.4, u = x + 0.05 + r() * Math.max(0.01, X - x - wide - 0.1), steps = 4, long = 0.05 + r() ** 2 * 0.24, h = HUSK[Math.floor(r() * 2)], slip = (r() - 0.5) * 0.1, curl = (r() - 0.3) * 0.1;
    const row = (k: number, t: number): Vec3 => { const c = u + (wide * k) / steps, drop = long * t * (0.55 + 0.45 * Math.sin(k * 1.9 + i * 2.3 + n)); return [c + slip * t, y - thick - 0.002 - drop, reach(c) - 0.01 + curl * t * t + 0.02 * t]; };
    for (let k = 0; k < steps; k++) for (const [t, T] of [[0, 0.5], [0.5, 1]]) leaf(sink, f, [row(k, t), row(k + 1, t), row(k + 1, T), row(k, T)], [0, 0.2, 0.98], h);
  }
}
const darkened = (l: Look, k: number): Look => ({ ...l, tint: l.tint.map((v) => v * k) as unknown as Look['tint'] });
Object.assign(THINGS, {
  /** Two metres of a floor's edge, its top at y 0: subfloor, carpet, joists broken off at different lengths, and the ceiling of the room below, which hangs. */
  joists(put, r, sink, f) {
    tornBoard(sink, f, -1, 1, 0, 0, 0.022, 0.42, OSB, r);
    tornBoard(sink, f, -1, 1, 0.014, 0, 0.014, 0.3, CARPET, r);
    const n = r() < 0.5 ? 5 : 6;
    for (let i = 0; i < n; i++) {
      const x = -0.88 + (1.76 * i) / (n - 1) + (r() - 0.5) * 0.06, long = 0.08 + r() ** 1.3 * 0.52, sag = r() < 0.3 ? 0.12 + r() * 0.2 : r() * 0.05, j = new Frame(f.point(x, -0.145, 0), Math.atan2(f.direction(0, 0, 1)[0], f.direction(0, 0, 1)[2]) + (r() - 0.5) * 0.12, -sag);
      box(sink, j, [-0.021, -0.12, -0.12], [0.021, 0.12, long], JOIST, { skip: ['z1'] });
      splinters(sink, j, [0, 0, long], 0.042, 0.24, r);
    }
    // The ceiling below is not as brave as the joists. A part of it hangs by its paper.
    tornBoard(sink, f, -1, 1, -0.27, 0, 0.016, 0.34, GYPSUM, r, true);
    // The battens it was nailed to, across the joists, and a cable that lay on it.
    for (let i = 0, k = r() < 0.5 ? 2 : 3; i < k; i++) { const x = -0.85 + (1.7 * (i + r())) / k, long = 0.06 + r() ** 1.5 * 0.5, b = new Frame(f.point(x, -0.262, 0), Math.atan2(f.direction(0, 0, 1)[0], f.direction(0, 0, 1)[2]) + (r() - 0.5) * 0.3, -r() * 0.25); box(sink, b, [-0.019, -0.006, -0.1], [0.019, 0.006, long], JOIST, { skip: ['z1'] }); splinters(sink, b, [0, 0, long], 0.038, 0.012, r); }
    if (r() < 0.6) { const x = (r() - 0.5) * 1.6, l = CABLES[Math.floor(r() * 4)], long = 0.2 + r() * 0.5; let a: Vec3 = [x, -0.25, -0.05]; for (let k = 1; k <= 5; k++) { const u = k / 5, b: Vec3 = [x + 0.08 * Math.sin(u * 4 + x * 9), -0.25 + 0.03 * Math.sin(u * 3) - long * u * u, 0.05 + 0.25 * Math.min(1, u * 2)]; tube(sink, f, a, b, 0.005, l, 5, k === 5); a = b; } }
    if (r() < 0.8) { const x = -0.7 + r() * 0.9, w = 0.35 + r() * 0.4, d = 0.3 + r() * 0.4, z = 0.1 + r() * 0.15, tip = 0.12 + r() * 0.2; for (const k of [0, 0.013]) leaf(sink, f, [[x, -0.285, z + k], [x + w, -0.285, z + k], [x + w - 0.08 * r(), -0.285 - d * (0.6 + r() * 0.4), z + tip + k], [x + 0.1 * r(), -0.285 - d, z + tip * 0.7 + k]], [0, 0.4, 0.92], k ? HUSK[1] : GYPSUM); }
  },
  /** A wall one looks at, 2 m wide and 2.6 m high, that has lost most of its skin: siding behind, studs, and in front what is left of the drywall. It stands in the plane of the cut. */
  studs(put, r, sink, f) {
    for (let y = 0; y < 2.6; y += 0.2) { const a = -1 + r() ** 2 * 0.35, b = 1 - r() ** 2 * 0.35; if (r() < 0.9) box(sink, f, [a, y, -0.13], [b, Math.min(2.6, y + 0.205), -0.11], SIDING); }
    box(sink, f, [-1, 0, -0.1], [1, 0.04, 0], JOIST);
    box(sink, f, [-1, 2.56, -0.1], [1 - r() * 0.5, 2.6, 0], JOIST);
    for (let i = 0; i < 5; i++) { const x = -0.95 + 0.475 * i, top = r() < 0.25 ? 1.1 + r() * 1.1 : 2.56; box(sink, f, [x - 0.02, 0.04, -0.1], [x + 0.02, top, -0.005], JOIST); if (top < 2.5) splinters(sink, new Frame(f.point(x, top, -0.0525), Math.atan2(f.direction(0, 0, 1)[0], f.direction(0, 0, 1)[2]), -Math.PI / 2), [0, 0, 0], 0.04, 0.095, r); }
    // Whole at the foot or at the top, never in the middle.
    const up = r() < 0.6;
    for (let x = -1; x < 0.99; ) {
      const X = Math.min(1, x + 0.12 + r() * 0.24), h = 0.25 + r() * (up ? 1.1 : 0.7), k = (r() - 0.5) * 0.25;
      const edge = up ? [h, Math.max(0.1, h + k)] : [2.6 - h, 2.6 - Math.max(0.1, h + k)], foot = up ? 0 : 2.6;
      for (const z of [0, 0.014]) leaf(sink, f, [[x, foot, z], [X, foot, z], [X, edge[1], z], [x, edge[0], z]], [0, 0, 1], z ? DRYWALL : GYPSUM);
      if (r() < 0.3) { const d = 0.05 + r() ** 2 * 0.2, s = up ? 1 : -1; leaf(sink, f, [[x, edge[0], 0.015], [X, edge[1], 0.015], [X - 0.03, edge[1] + s * d * 0.5 - d * 0.6, 0.05 + d * 0.6], [x + 0.04, edge[0] + s * d * 0.3 - d * 0.6, 0.04 + d * 0.4]], [0, 0.3, 0.95], HUSK[0]); }
      x = X;
    }
    if (r() < 0.8) { const x = -0.93 + 0.475 * Math.floor(r() * 4), y = up ? 1.3 + r() * 0.5 : 0.2; wool(sink, new Frame(f.point(x + 0.22, y, -0.06), 0), [0.19, 0.45, 0.06], 6, r); }
  },
  /** The end of a wall that runs on towards +z and was cut there, 2.6 m high and as thick as a hand is long: drywall towards -x, siding towards +x. */
  wallend(put, r, sink, f) {
    for (let y = 0; y < 2.6; y += 0.2) box(sink, f, [0.05, y, -0.05], [0.07, Math.min(2.6, y + 0.205), 0.04 + r() ** 1.5 * 0.5], SIDING);
    for (let y = 0; y < 2.58; ) { const Y = Math.min(2.6, y + 0.12 + r() * 0.3), out = 0.03 + r() ** 1.5 * 0.42; box(sink, f, [-0.07, y, -0.05], [-0.055, Y, out], GYPSUM); if (r() < 0.3) { const d = 0.04 + r() ** 2 * 0.2; leaf(sink, f, [[-0.071, y, out], [-0.071, Y, out], [-0.09 - d * 0.4, Y - 0.04, out + d], [-0.08 - d * 0.6, y + 0.03, out + d * 0.6]], [-0.9, 0, 0.4], HUSK[1]); } y = Y; }
    box(sink, f, [-0.05, 0, -0.05], [0.05, 2.6, -0.01], JOIST);
    for (const y of [0.02, 2.58]) { const out = 0.1 + r() * 0.35; box(sink, f, [-0.05, y - 0.02, -0.01], [0.05, y + 0.02, out], JOIST); splinters(sink, f, [0, y, out], 0.1, 0.04, r); }
    wool(sink, new Frame(f.point(0, 0.5 + r() * 1.4, 0.06), 0), [0.045, 0.3, 0.1], 5, r);
  },
  /** Insulation that has come out of a wall or a ceiling and hangs there, about 0.8 m. */
  wool(put, r, sink, f) { wool(sink, f, [0.21, 0.4, 0.13], 8, r); },
  /** Cables out of a wall. They bend out and hang down, and one still has its socket. */
  wires(put, r, sink, f) {
    const n = r() < 0.5 ? 3 : 4, last = Math.floor(r() * n);
    for (let i = 0; i < n; i++) {
      const l = CABLES[(i + Math.floor(r() * 2)) % 4], long = 0.5 + r() * 0.7, out = 0.08 + r() * 0.2, side = (r() - 0.5) * 0.35, x = (i - (n - 1) / 2) * 0.05;
      let a: Vec3 = [x, 0, -0.05];
      for (let k = 1; k <= 7; k++) { const u = k / 7, b: Vec3 = [x + side * u + Math.sin(u * 5 + i) * 0.03, 0.05 * Math.sin(u * 3) - long * u * u, out * Math.min(1, u * 2.2) + 0.04 * Math.sin(u * 6 + i * 2)]; tube(sink, f, a, b, 0.0055, l, 5, k === 7); a = b; }
      if (i === last) { box(sink, f, [a[0] - 0.036, a[1] - 0.12, a[2] - 0.025], [a[0] + 0.036, a[1], a[2] + 0.02], WHITE); for (const y of [0.035, 0.085]) box(sink, f, [a[0] - 0.012, a[1] - y - 0.012, a[2] + 0.018], [a[0] + 0.012, a[1] - y + 0.012, a[2] + 0.024], DARK); }
      else for (const s of [-1, 0, 1]) tube(sink, f, a, [a[0] + s * 0.012, a[1] - 0.03 - r() * 0.02, a[2] + s * 0.006], 0.0018, [RUST, STEEL, look('steel', '#b06a3a', 0.1)][s + 1], 4);
    }
  },
  /** What is left of a window, in the plane of the cut, its sill at y 0: 1.2 m wide, broken off at half its height, glass in the corners, and the curtain blows out. */
  halfwindow(put, r, sink, f) {
    const h = [0.65 + r() * 0.6, 0.65 + r() * 0.6], s = r() < 0.5 ? -1 : 1, z = 0.035;
    box(sink, f, [-0.62, -0.03, -z - 0.03], [0.62, 0.03, z + 0.05], WHITE);
    for (const [k, x] of [-0.6, 0.6].entries()) { box(sink, f, [x - 0.03, 0.03, -z], [x + 0.03, h[k], z], WHITE); splinters(sink, new Frame(f.point(x, h[k], 0), Math.atan2(f.direction(0, 0, 1)[0], f.direction(0, 0, 1)[2]), -Math.PI / 2), [0, 0, 0], 0.06, 2 * z, r, WHITE); }
    box(sink, f, [-0.02, 0.03, -z * 0.7], [0.02, 0.35 + r() * 0.4, z * 0.7], WHITE);
    for (const [x, X] of [[-0.57, -0.02], [0.02, 0.57]]) for (let i = 0, n = 5; i < n; i++) { const a = x + ((X - x) * i) / n, b = x + ((X - x) * (i + 1)) / n, near = Math.min(a - x, X - b) / (X - x); if (r() < 0.85) leaf(sink, f, [[a, 0.03, 0], [b, 0.03, 0], [a + (b - a) * r(), 0.08 + r() * (near < 0.05 ? 0.55 : 0.2), 0]], [0, 0, 1], PANE); }
    const l = CURTAIN[Math.floor(r() * 3)], x0 = s * 0.55, top = h[s < 0 ? 0 : 1] - 0.03, wide = 0.2 + r() * 0.2, folds = 5;
    tube(sink, f, [x0 + s * 0.08, top + 0.02, z + 0.03], [x0 - s * (wide + 0.12), top - 0.05 - r() * 0.1, z + 0.05], 0.009, FRAME, 5);
    for (let i = 0; i < folds; i++) for (let k = 0; k < 4; k++) {
      const at = (u: number, v: number): Vec3 => [x0 - s * wide * u * (1 + 0.25 * v), top - v * (top + 0.25), z + 0.05 + 0.03 * Math.sin(u * 14) + 0.32 * v * v];
      leaf(sink, f, [at(i / folds, k / 4), at((i + 1) / folds, k / 4), at((i + 1) / folds, (k + 1) / 4), at(i / folds, (k + 1) / 4)], [0, 0, 1], l);
    }
  },
  /** A lamp on one cable, from the ceiling: 0.5 to 0.9 m. The shade is crooked. */
  bulb(put, r, sink, f) {
    const long = 0.5 + r() * 0.4, x = (r() - 0.5) * 0.1, tilt = new Frame(f.point(x, -long, 0), r() * 6, (r() - 0.5) * 0.5), l = CURTAIN[Math.floor(r() * 3)];
    tube(sink, f, [0, 0, 0], [x, -long, 0], 0.005, BLACK, 5); tube(sink, tilt, [0, 0, 0], [0, -0.07, 0], 0.02, BLACK, 8); tube(sink, tilt, [0, -0.07, 0], [0, -0.15, 0], 0.032, LAMP, 8);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * 2 * Math.PI, b = ((i + 1) / 10) * 2 * Math.PI, m = (a + b) / 2; leaf(sink, tilt, [[0.07 * Math.sin(a), -0.01, 0.07 * Math.cos(a)], [0.07 * Math.sin(b), -0.01, 0.07 * Math.cos(b)], [0.17 * Math.sin(b), -0.19, 0.17 * Math.cos(b)], [0.17 * Math.sin(a), -0.19, 0.17 * Math.cos(a)]], [0.87 * Math.sin(m), 0.5, 0.87 * Math.cos(m)], l); }
  },
} satisfies typeof THINGS);
Object.assign(THINGS, BALLROOM);
/** A batt of insulation that has come loose: it bends out, hangs down, gets thinner and frays. `n`: pieces along its length. */
function wool(sink: MeshSink, f: Frame, [w, h, d]: Vec3, n: number, r: Random) {
  const l = WOOL[r() < 0.6 ? 0 : 1], lean = (r() - 0.5) * 0.5, across = 5, rows: Vec3[][][] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, thick = d * 0.5 * (1 - 0.65 * u) * (0.8 + r() * 0.4), z = d * (0.25 + 1.5 * Math.sin(u * 1.9) * (0.6 + 0.4 * u)), y = h - 2 * h * u ** 1.15, wide = w * (1 - 0.35 * u) * (0.85 + r() * 0.3);
    rows.push([1, -1].map((s) => Array.from({ length: across + 1 }, (_, k): Vec3 => { const x = (k / across) * 2 - 1, rim = Math.sqrt(Math.max(0.03, 1 - x * x)); return [lean * u * h + x * wide + (r() - 0.5) * w * 0.12, y + (r() - 0.5) * h * 0.09 - (u > 0.95 ? r() * h * 0.3 : 0), z + s * thick * rim + (r() - 0.5) * d * 0.14]; })));
  }
  for (let i = 0; i < n; i++) for (const [side, normal] of [[0, 1], [1, -1]] as const) for (let k = 0; k < across; k++) {
    const a = rows[i][side], b = rows[i + 1][side], tip = (k + 0.5) / across - 0.5;
    leaf(sink, f, [a[k], a[k + 1], b[k + 1], b[k]], [tip * 1.2, 0.15 + (r() - 0.5) * 0.5, normal * 0.9], l);
  }
  // Fibres stand off everywhere, most of them at the edges and at the lower end.
  for (let i = 0; i < n * 9; i++) {
    const u = 0.1 + 0.9 * Math.sqrt(r()), at = rows[Math.min(n, Math.round(u * n))][r() < 0.7 ? 0 : 1][r() < 0.6 ? (r() < 0.5 ? 0 : across) : Math.floor(r() * across)], a = r() * 6.3, long = w * (0.1 + r() ** 2 * 0.38), t = w * 0.05;
    leaf(sink, f, [[at[0] - t * Math.sin(a), at[1], at[2] - t * Math.cos(a)], [at[0] + t * Math.sin(a), at[1], at[2] + t * Math.cos(a)], [at[0] + long * Math.cos(a), at[1] - long * (0.3 + r()), at[2] + long * 0.5 * Math.abs(Math.sin(a))]], [Math.cos(a) * 0.4, 0.3, 0.86], l);
  }
}
function thing(sink: MeshSink, f: Frame, model: string, r: Random) {
  const make = THINGS[model.split('/')[0]];
  if (!make) throw new Error('Nothing is called ' + model + '. There are ' + Object.keys(THINGS).join(', '));
  make((a, b, l) => box(sink, f, a, b, l), r, sink, f);
}
export function drawLoose(def: Pick<Loose, 'model' | 'at'>): MeshData {
  const sink = new MeshSink();
  thing(sink, new Frame([0, 0, 0]), def.model, dice(def.model + def.at));
  return sink.finish();
}
/** What lies about on a floor. The number at the end is another outline of the same thing. */
export const LITTER = ['paper', 'tile', 'tile/2', 'tile/3', 'chunk', 'chunk/2', 'chunk/3', 'chunk/4', 'folder'] as const;
