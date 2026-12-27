import type { Vec3 } from '../../shared/types.ts';
import { box, Frame, hex, layerOf, polygon, tube, type Look, type MeshSink } from '../world/buildings/mesh.ts';

// What stands in a hall the morning after a party, and what hangs out of its ceiling when that tears. For `loose`, `dress`, `signs` and
// `swings` of moving pieces, see heave-look.ts. The foot is at y 0 and the front looks towards -z; what hangs has its nail at the origin.

type Random = () => number;
type Put = (a: Vec3, b: Vec3, l: Look) => void;
const look = (layer: string, color: string, dirt = 0.4, glow = 0): Look => ({ layer: layerOf(layer), tint: hex(color), dirt, glow });
const WALNUT = look('lumber', '#4a2d1c', 0.3), OAK = look('lumber', '#7d5836', 0.5), PINE = look('lumber', '#9b7a52', 0.4), BRASS = look('steel', '#a5813f', 0.4), IRON = look('paint', '#1d1c1b', 0.3), LINEN = look('canvas', '#cfc6b2', 0.55),
  PLUSH = look('canvas', '#6d2422', 0.5), GILT = look('paint', '#8d6e35', 0.5), CHINA = look('paint', '#d9d6cb', 0.2), GREEN = look('paint', '#1f3b26', 0.1), AMBER = look('paint', '#7a4715', 0.1), GLASS = look('paint', '#9fb0b0', 0.1), IVORY = look('paint', '#e2dcc6', 0.2),
  LIT = look('paint', '#ffc67c', 0, 1), DEAD = look('paint', '#5d5243', 0.4), PLASTER = look('drywall', '#b9b2a2', 0.5), CORE = look('drywall', '#867e70', 0.4), LATH = look('lumber', '#8f7a5b', 0.5), WIRE = look('paint', '#26221e', 0.3), GRID = look('paint', '#8d8b83', 0.6), TIN = look('paint', '#37332b', 0.75), RIB = look('paint', '#4d473b', 0.7), RUSTY = look('paint', '#43301f', 0.9);
const PARTY = ['#8a3a32', '#a8873e', '#3f5a63', '#7d7665', '#5d6b45'].map((c) => look('canvas', c, 0.6));

function leaf(sink: MeshSink, f: Frame, points: Vec3[], normal: Vec3, l: Look) {
  const flat = Math.abs(normal[1]) > 0.7, uv = points.map(([x, y, z]): [number, number] => [x, flat ? z : y + z * 0.5]);
  polygon(sink, f, points, normal, l, uv);
  polygon(sink, f, points, normal.map((v) => -v) as Vec3, l, uv);
}
function bottle(sink: MeshSink, f: Frame, [x, y, z]: Vec3, l: Look, tall = 0.29) {
  tube(sink, f, [x, y, z], [x, y + tall * 0.62, z], 0.037, l, 7); tube(sink, f, [x, y + tall * 0.62, z], [x, y + tall * 0.74, z], 0.026, l, 6); tube(sink, f, [x, y + tall * 0.74, z], [x, y + tall, z], 0.014, l, 6);
}
const glass = (sink: MeshSink, f: Frame, [x, y, z]: Vec3) => { tube(sink, f, [x, y, z], [x, y + 0.006, z], 0.03, GLASS, 7); tube(sink, f, [x, y, z], [x, y + 0.09, z], 0.004, GLASS, 4); tube(sink, f, [x, y + 0.09, z], [x, y + 0.17, z], 0.028, GLASS, 7); };
/** One chair of a hall: gilt frame, red plush, `up` metres above the floor. Without `legs` it sits in the one below. */
function chair(put: Put, up: number, legs: boolean) {
  put([-0.21, up + 0.43, -0.21], [0.21, up + 0.49, 0.21], PLUSH); put([-0.2, up + 0.415, -0.2], [0.2, up + 0.43, 0.2], GILT);
  put([-0.16, up + 0.62, 0.205], [0.16, up + 0.88, 0.235], PLUSH);
  for (const x of [-0.2, 0.2]) { put([x - 0.013, up + (legs ? 0 : 0.36), 0.2], [x + 0.013, up + 0.91, 0.226], GILT); put([x - 0.013, up + (legs ? 0 : 0.36), -0.2], [x + 0.013, up + 0.43, -0.174], GILT); }
  put([-0.2, up + 0.88, 0.2], [0.2, up + 0.91, 0.228], GILT);
}
const TILE = ['#7d5a4e', '#8c6a5c', '#6a4b42', '#54423c'].map((c) => look('canvas', c, 0.7));
type Things = Record<string, (put: Put, r: Random, sink: MeshSink, f: Frame) => void>;
// Seven bays of roofing. The top follows the collision plane, with a folded joint along each roll.
const felt = (length: number) => (put: Put, r: Random) => {
  const tar = look('gravelRoof', r() < 0.5 ? '#825e50' : '#795a4f', 0.65);
  put([-1.6, -0.055, 0], [1.6, 0.002, length], tar);
  for (const x of [-1.6, 0]) put([x, 0.002, 0], [x + 0.035, 0.012, length], CORE);
};
export const BALLROOM: Things = {
  feltFront: felt(3.4), feltMiddle: felt(3.32), feltBack: felt(3.22), feltBay: felt(2.21),
  seat(put) { chair(put, 0, true); },
  /** Six of them on top of each other, not quite straight. */
  stacked(put, r, sink, f) {
    const n = 5 + Math.floor(r() * 2);
    for (let i = 0; i < n; i++) { const at = new Frame(f.point((r() - 0.5) * 0.02 * i, 0, 0.018 * i), Math.atan2(f.direction(0, 0, 1)[0], f.direction(0, 0, 1)[2]) + (r() - 0.5) * 0.05); chair((a, b, l) => box(sink, at, a, b, l), i * 0.105, !i); }
  },
  chairPile(put) {
    chair(put, 0, true);
    put([-0.21, 0.49, -0.21], [0.21, 0.85, 0.28], PLUSH);
    chair(put, 0.42, false);
  },
  /** Cloth and pedestal, without the place settings on Low. */
  bareTable(put, r, sink, f) {
    tube(sink, f, [0, 0, 0], [0, 0.72, 0], 0.045, IRON, 8); tube(sink, f, [0, 0, 0], [0, 0.03, 0], 0.27, IRON, 12);
    tube(sink, f, [0, 0.715, 0], [0, 0.745, 0], 0.62, LINEN, 18);
    // The cloth hangs in folds, further down on one side than on the other.
    const n = 28, side = r() * 6.28, edge = (i: number, low: boolean): Vec3 => { const a = (i / n) * 2 * Math.PI, fold = 0.62 + (low ? 0.045 * Math.sin(i * 2.9) + 0.03 : 0.004); return [Math.sin(a) * fold, low ? 0.4 - 0.16 * Math.cos(a - side) : 0.745, Math.cos(a) * fold]; };
    for (let i = 0; i < n; i++) { const m = ((i + 0.5) / n) * 2 * Math.PI; leaf(sink, f, [edge(i, false), edge(i + 1, false), edge(i + 1, true), edge(i, true)], [Math.sin(m), 0.05, Math.cos(m)], LINEN); }
  },
  /** A round table as they left it: the cloth pulled to one side, bottles, plates, glasses. */
  party(put, r, sink, f) {
    BALLROOM.bareTable(put, r, sink, f);
    for (let i = 0; i < 3; i++) { const a = r() * 6.28, d = 0.1 + r() * 0.2; bottle(sink, f, [Math.sin(a) * d, 0.745, Math.cos(a) * d], r() < 0.6 ? GREEN : AMBER, 0.25 + r() * 0.06); }
    for (let i = 0; i < 5; i++) { const a = i * 1.26 + r() * 0.6, x = Math.sin(a) * 0.43, z = Math.cos(a) * 0.43; tube(sink, f, [x, 0.745, z], [x, 0.757, z], 0.1, CHINA, 12); if (r() < 0.7) glass(sink, f, [x * 0.68 + 0.05, 0.745, z * 0.68]); }
  },
  /** An upright piano. Its keys look towards -z. */
  piano(put) {
    put([-0.74, 0.08, 0.02], [0.74, 1.2, 0.3], WALNUT); put([-0.76, 1.2, -0.03], [0.76, 1.235, 0.32], WALNUT); put([-0.74, 0, 0.0], [0.74, 0.08, 0.3], IRON);
    put([-0.74, 0.62, -0.28], [0.74, 0.7, 0.02], WALNUT); put([-0.68, 0.7, -0.26], [0.68, 0.72, -0.1], IVORY);
    for (let i = 0; i < 36; i++) if (![2, 6].includes(i % 7)) put([-0.66 + i * 0.0372, 0.72, -0.2], [-0.645 + i * 0.0372, 0.731, -0.1], IRON);
    for (const x of [-0.72, 0.67]) { put([x, 0, -0.27], [x + 0.05, 0.62, -0.2], WALNUT); put([x, 0.6, -0.29], [x + 0.05, 0.78, 0.02], WALNUT); }
    put([-0.62, 0.8, 0.005], [0.62, 1.12, 0.02], look('paint', '#331d12', 0.2)); put([-0.2, 0.86, -0.05], [0.16, 1.09, -0.035], CHINA); put([-0.05, 0.05, -0.1], [0, 0.07, 0.02], BRASS); put([0.06, 0.05, -0.1], [0.11, 0.07, 0.02], BRASS);
    put([0.42, 1.235, 0.08], [0.56, 1.3, 0.2], LINEN);
  },
  /** Three metres of bar with what was not drunk, and a shelf behind it. The guests stand at -z. */
  bar(put, r, sink, f) {
    put([-1.5, 0.05, -0.02], [1.5, 1.02, 0.5], WALNUT); put([-1.56, 1.02, -0.1], [1.56, 1.07, 0.56], OAK); put([-1.5, 0, 0.03], [1.5, 0.05, 0.5], IRON); tube(sink, f, [-1.5, 0.16, -0.12], [1.5, 0.16, -0.12], 0.02, BRASS, 8);
    for (let i = 0; i < 6; i++) { put([-1.46 + i * 0.49, 0.2, -0.035], [-1.03 + i * 0.49, 0.9, -0.02], OAK); put([-1.42 + i * 0.49, 0.25, -0.04], [-1.07 + i * 0.49, 0.85, -0.033], WALNUT); }
    for (let i = 0; i < 9; i++) { const x = -1.35 + r() * 2.7, z = 0.05 + r() * 0.4; if (r() < 0.55) bottle(sink, f, [x, 1.07, z], r() < 0.5 ? GREEN : r() < 0.5 ? AMBER : GLASS, 0.24 + r() * 0.08); else glass(sink, f, [x, 1.07, z]); }
  },
  /** Five photographs of people who danced here, on the wall at the height of the eyes. */
  photographs(put, r) {
    for (let i = 0, x = -1.5; i < 5; i++) {
      const w = 0.13 + r() * 0.12, h = 0.12 + r() * 0.13, y = 1.62 + (r() - 0.5) * 0.24, tip = (r() - 0.5) * 0.02;
      put([x - w - 0.025, y - h - 0.025 + tip, -0.03], [x + w + 0.025, y + h + 0.025 + tip, -0.002], i % 2 ? WALNUT : GILT);
      put([x - w, y - h, -0.034], [x + w, y + h, -0.03], CHINA); put([x - w + 0.025, y - h + 0.025, -0.036], [x + w - 0.025, y + h - 0.025, -0.034], look('paint', ['#7d766a', '#5f5a52', '#8c8371'][i % 3], 0.3));
      // A row of grey people in it, some taller than others.
      for (let k = 0, n = 3 + Math.floor(r() * 4), s = (2 * w - 0.08) / n; k < n; k++) { const a = x - w + 0.04 + (k + 0.15) * s, t = y - h * 0.1 + r() * h * 0.45; put([a, y - h + 0.026, -0.038], [a + s * 0.7, t, -0.036], IRON); put([a + s * 0.18, t, -0.038], [a + s * 0.52, t + s * 0.42, -0.036], CHINA); }
      x += 0.62 + r() * 0.16;
    }
  },
  /** Six metres of cord with bulbs, from one nail to the other, the nails at y 0. */
  bulbs(put, r, sink, f) {
    let was: Vec3 = [-3, 0, 0];
    for (let i = 1; i <= 24; i++) { const u = i / 24, p: Vec3 = [-3 + 6 * u, -1.5 * u * (1 - u), 0]; tube(sink, f, was, p, 0.006, WIRE, 4, false); was = p; if (i % 2 && i < 24) { const lit = r() < 0.75; tube(sink, f, p, [p[0], p[1] - 0.035, 0], 0.013, WIRE, 6); tube(sink, f, [p[0], p[1] - 0.035, 0], [p[0], p[1] - 0.095, 0], 0.024, lit ? LIT : DEAD, 7); } }
  },
  /** Six metres of paper flags. */
  pennants(put, r, sink, f) {
    let was: Vec3 = [-3, 0, 0];
    for (let i = 1; i <= 20; i++) { const u = i / 20, p: Vec3 = [-3 + 6 * u, -1.1 * u * (1 - u), 0]; tube(sink, f, was, p, 0.004, WIRE, 3, false); if (r() < 0.85) { const m = (was[0] + p[0]) / 2, d = 0.17 + r() * 0.06, s = (r() - 0.5) * 0.08; leaf(sink, f, [[was[0] + 0.02, was[1], 0], [p[0] - 0.02, p[1], 0], [m, (was[1] + p[1]) / 2 - d, s]], [0, 0, 1], PARTY[Math.floor(r() * PARTY.length)]); } was = p; }
  },
  /** A bass drum on its side, a small drum and a tom on legs, two cymbals. */
  drums(put, r, sink, f) {
    tube(sink, f, [0, 0.29, -0.21], [0, 0.29, 0.21], 0.28, look('paint', '#6d2422', 0.3), 20); for (const z of [-0.225, 0.2]) tube(sink, f, [0, 0.29, z], [0, 0.29, z + 0.025], 0.29, GILT, 20); tube(sink, f, [0, 0.29, -0.23], [0, 0.29, -0.226], 0.265, IVORY, 20);
    const drum = (x: number, y: number, z: number, R: number, h: number) => { tube(sink, f, [x, y, z], [x, y + h, z], R, look('paint', '#6d2422', 0.3), 16); for (const v of [y, y + h - 0.02]) tube(sink, f, [x, v, z], [x, v + 0.02, z], R + 0.008, GILT, 16); tube(sink, f, [x, y + h, z], [x, y + h + 0.004, z], R - 0.008, IVORY, 16); };
    drum(0.45, 0.52, 0.28, 0.17, 0.13); drum(-0.15, 0.6, 0.05, 0.14, 0.2); drum(-0.55, 0.25, 0.4, 0.2, 0.36);
    for (const [x, z] of [[0.45, 0.28], [-0.55, 0.4]]) for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.3; tube(sink, f, [x + Math.sin(a) * 0.19, 0, z + Math.cos(a) * 0.19], [x + Math.sin(a) * 0.12, 0.54, z + Math.cos(a) * 0.12], 0.009, IRON, 5); }
    for (const [x, y, z, R, tip] of [[0.62, 1.05, -0.08, 0.2, 0.03], [-0.66, 1.15, -0.02, 0.24, -0.05]]) { for (let i = 0; i < 3; i++) { const a = i * 2.09; tube(sink, f, [x + Math.sin(a) * 0.17, 0, z + Math.cos(a) * 0.17], [x, 0.4, z], 0.008, IRON, 5); } tube(sink, f, [x, 0.4, z], [x, y, z], 0.009, IRON, 5); tube(sink, f, [x - tip * 0.05, y, z], [x + tip * 0.2, y + 0.008, z], R, BRASS, 18); }
  },
  /** For notes, with a sheet still on it. */
  notes(put, r, sink, f) {
    for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.5; tube(sink, f, [Math.sin(a) * 0.24, 0, Math.cos(a) * 0.24], [0, 0.3, 0], 0.008, IRON, 5); }
    tube(sink, f, [0, 0.25, 0], [0, 1.02, 0], 0.01, IRON, 5); const t = new Frame(f.point(0, 1.05, 0), Math.atan2(f.direction(0, 0, 1)[0], f.direction(0, 0, 1)[2]), 0.45); box(sink, t, [-0.24, -0.02, -0.006], [0.24, 0.3, 0.006], IRON); box(sink, t, [-0.17, 0, 0.008], [0.02 + r() * 0.1, 0.27, 0.012], IVORY);
  },
  /** Ten metres by six of parquet that has been danced on: squares laid crosswise, pale where the feet were. Lies on the floor. */
  dancefloor(put, r, sink, f) {
    // The parquet lies flush on a solid floor, with a border around all four sides.
    const plank: Put = (a, b, l) => box(sink, f, a, b, l, { skip: ['x0', 'x1', 'y0', 'z0', 'z1'] });
    const S = 0.62, tones = ['#6b4a2e', '#7a5636', '#87643f', '#5c3f28'];
    for (let i = 0; i < 16; i++) for (let k = 0; k < 9; k++) {
      const x = (i - 8) * S, z = (k - 4.5) * S, far = Math.hypot(x / 4.4, (z + 0.3) / 2.4), worn = Math.max(0, 1 - far) * 0.8 + r() * 0.25, two = (i + k) % 2;
      for (let n = 0; n < 4; n++) { const a = (n * S) / 4, b = ((n + 1) * S) / 4 - 0.004, l = look('lumber', worn > 0.6 ? '#a38a68' : worn > 0.4 ? '#957650' : tones[Math.floor(r() * 4)], 0.35 + r() * 0.3); plank(two ? [x + a, 0, z] : [x, 0, z + a], two ? [x + b, 0.007, z + S - 0.004] : [x + S - 0.004, 0.007, z + b], l); }
    }
    for (const z of [-4.5 * S - 0.07, 4.5 * S]) put([-8 * S - 0.07, 0, z], [8 * S + 0.07, 0.008, z + 0.07], WALNUT); for (const x of [-8 * S - 0.07, 8 * S]) put([x, 0, -4.5 * S], [x + 0.07, 0.008, 4.5 * S], WALNUT);
  },
  /** The front of a bandstand, 3.8 m wide and as high as a step: boards, a ledge and a skirt of cloth. In the plane, looking towards -z. */
  skirt(put, r, sink, f) {
    put([-1.9, 0.8, -0.05], [1.9, 0.85, 0.02], WALNUT);
    for (let i = 0; i < 38; i++) { const a = -1.88 + i * 0.099, b = a + 0.099, o = i % 2 ? 0.035 : 0.005, n = i % 2 ? 0.005 : 0.035; leaf(sink, f, [[a, 0.8, -0.02 - o], [b, 0.8, -0.02 - n], [b, 0.05 + r() * 0.02, -0.03 - n], [a, 0.05, -0.03 - o]], [0, 0, -1], PLUSH); }
  },
  /** For `swings`: a lantern on 0.9 m of chain. */
  lantern(put, r, sink, f) {
    tube(sink, f, [0, 0, 0], [0, -0.62, 0], 0.008, IRON, 5); tube(sink, f, [0, -0.62, 0], [0, -0.68, 0], 0.09, IRON, 10); tube(sink, f, [0, -0.7, 0], [0, -0.68, 0], 0.13, IRON, 10); tube(sink, f, [0, -0.99, 0], [0, -0.95, 0], 0.12, IRON, 10); tube(sink, f, [0, -0.94, 0], [0, -0.74, 0], 0.062, LIT, 10);
    for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.4; tube(sink, f, [Math.sin(a) * 0.115, -0.96, Math.cos(a) * 0.115], [Math.sin(a) * 0.115, -0.69, Math.cos(a) * 0.115], 0.006, IRON, 4); }
  },
  /** A square of the ceiling, 0.6 m, face down. */
  square(put) { put([-0.3, -0.004, -0.3], [0.3, 0, 0.3], TIN); put([-0.3, 0, -0.3], [0.3, 0.02, 0.3], PLASTER); put([-0.29, 0.02, -0.29], [0.29, 0.024, 0.29], CORE); },
  /** Pressed tin under the ceiling of a dance hall, painted brown long ago: 3.2 by 1.66 m in squares with a raised middle, some of them rusty. Its nails are at y 0. */
  tin(put, r, sink, f) {
    const w = 3.2 / 6, d = 1.66 / 3;
    put([-1.6, -0.006, -0.83], [1.6, 0, 0.83], TIN);
    for (let i = 0; i <= 6; i++) put([-1.6 + i * w - 0.012, -0.02, -0.83], [-1.6 + i * w + 0.012, -0.006, 0.83], RIB);
    for (let k = 0; k <= 3; k++) put([-1.6, -0.019, -0.83 + k * d - 0.012], [1.6, -0.006, -0.83 + k * d + 0.012], RIB);
    for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) {
      const x = -1.6 + (i + 0.5) * w, z = -0.83 + (k + 0.5) * d, a = 0.17, l = r() < 0.18 ? RUSTY : TIN, top: Vec3 = [x, -0.026, z], at: Vec3[] = [[x - a, -0.006, z - a], [x + a, -0.006, z - a], [x + a, -0.006, z + a], [x - a, -0.006, z + a]];
      for (let n = 0; n < 4; n++) polygon(sink, f, [at[n], at[(n + 1) % 4], top], [[0, -1, -0.12], [0.12, -1, 0], [0, -1, 0.12], [-0.12, -1, 0]][n] as Vec3, l, [[0, 0], [2 * a, 0], [a, a]]);
    }
  },
  /** Where such a square has been: dark, with a rim. Lies against the ceiling. */
  hollow(put) { put([-0.31, 0, -0.31], [0.31, 0.006, 0.31], GRID); put([-0.285, -0.003, -0.285], [0.285, 0, 0.285], look('paint', '#0d0c0b', 0)); },
  /** A rag of ceiling that hangs from its torn edge: laths, plaster that still clings to them, a bent rail and two wires. The edge runs along x, two metres, and it leans out towards +z. */
  rags(put, r, sink, f) {
    const yaw = Math.atan2(f.direction(0, 0, 1)[0], f.direction(0, 0, 1)[2]);
    for (let i = 0, x = -0.95; x < 0.95; i++) {
      const long = 0.18 + r() ** 1.6 * 1.05, wide = 0.035 + r() * 0.02, at = new Frame(f.point(x, 0, -0.02), yaw + (r() - 0.5) * 0.35, 0.5 + r() * 0.95);
      box(sink, at, [-wide, -0.006, 0], [wide, 0.006, long * 0.75], LATH); tube(sink, at, [-wide * 0.3, 0, long * 0.7], [wide * 0.5, 0.004, long], 0.007, PINE, 3);
      if (r() < 0.45) { const w = 0.09 + r() * 0.12, a = long * r() * 0.3, b = a + 0.1 + r() * 0.24; box(sink, at, [-w, 0.007, a], [w * (0.4 + r() * 0.6), 0.024, Math.min(b, long)], PLASTER); }
      x += 0.1 + r() * 0.16;
    }
    // Plaster at the edge itself, in bites, so that no straight line is left.
    for (let x = -1; x < 1;) { const X = Math.min(1, x + 0.06 + r() ** 1.5 * 0.4), d = 0.03 + r() ** 1.7 * 0.36; leaf(sink, f, [[x, 0.01, -0.06], [X, 0.01, -0.06], [X - (X - x) * r() * 0.4, -0.01 - r() * 0.07, d], [x + (X - x) * r() * 0.4, -0.01 - r() * 0.05, d * (0.6 + r() * 0.4)]], [0, 1, 0.1], r() < 0.7 ? PLASTER : CORE); x = X; }
    for (let k = 0; k < 2; k++) { let was: Vec3 = [-0.8 + r() * 1.6, 0, 0]; const drop = 0.5 + r() * 0.9, side = (r() - 0.5) * 0.5; for (let i = 1; i <= 6; i++) { const u = i / 6, p: Vec3 = [was[0] + side / 6, -drop * u * u, 0.1 * Math.sin(u * 3)]; tube(sink, f, was, p, 0.006, WIRE, 4, i === 6); was = p; } }
    { const x = -0.5 + r(), g = new Frame(f.point(x, -0.01, 0), yaw + (r() - 0.5) * 0.6, 0.35 + r() * 0.4), long = 0.7 + r() * 0.6; box(sink, g, [-0.012, -0.02, -0.05], [0.012, 0.004, long], GRID); if (r() < 0.7) box(sink, g, [0.013, -0.01, long * 0.3], [0.32 + r() * 0.2, 0.008, long * 0.3 + 0.4], PLASTER); }
  },
  /** A beam that came down at one end and hangs into the room: its upper end at the origin, 2.6 m along +z. */
  beam(put, r, sink, f) { box(sink, f, [-0.045, -0.12, 0], [0.045, 0.1, 2.35], OAK); for (let i = 0; i < 5; i++) { const x = -0.036 + i * 0.018; tube(sink, f, [x, -0.1 + r() * 0.18, 2.3], [x + (r() - 0.5) * 0.02, -0.1 + r() * 0.18, 2.4 + r() * 0.25], 0.016, PINE, 3); } for (const z of [0.5, 1.1, 1.7]) if (r() < 0.8) box(sink, f, [-0.3 * r() - 0.05, -0.135, z], [0.3 * r() + 0.05, -0.12, z + 0.04], LATH); },
  /** One lath, or a splinter as long as an arm. */
  lath(put, r, sink, f) { const l = 0.4 + r() * 0.5; box(sink, f, [-l, 0, -0.022], [l, 0.012, 0.022], LATH); if (r() < 0.5) box(sink, f, [-l * 0.4, 0.012, -0.07], [l * 0.1, 0.028, 0.06], PLASTER); },
  /** A chair of the hall that has tipped over: it lies on its back. */
  fallen(put, r, sink, f) { const at = new Frame(f.point(0, 0.24, 0.45), Math.atan2(f.direction(0, 0, 1)[0], f.direction(0, 0, 1)[2]), 1.5); chair((a, b, l) => box(sink, at, a, b, l), 0, true); },
  /** A ring to throw to somebody, white and red once, with its line. Lies flat. */
  lifebelt(put, r, sink, f) {
    for (let i = 0; i < 20; i++) { const a = (i / 20) * 2 * Math.PI, b = ((i + 1) / 20) * 2 * Math.PI; tube(sink, f, [Math.sin(a) * 0.29, 0.06, Math.cos(a) * 0.29], [Math.sin(b) * 0.29, 0.06, Math.cos(b) * 0.29], 0.062, i % 5 < 1 ? look('canvas', '#8e2f25', 0.5) : LINEN, 9); }
    let was: Vec3 = [0.36, 0.02, 0]; for (let i = 1; i <= 14; i++) { const a = i * 0.55, p: Vec3 = [Math.cos(a) * (0.36 + i * 0.028), 0.015, Math.sin(a) * (0.36 + i * 0.02)]; tube(sink, f, was, p, 0.009, PINE, 4); was = p; }
  },
  /** A crate of bottles, half of them gone. */
  crates(put, r, sink, f) {
    for (const z of [-0.17, 0.15]) put([-0.27, 0.02, z], [0.27, 0.24, z + 0.02], OAK); for (const x of [-0.27, 0.25]) put([x, 0.02, -0.17], [x + 0.02, 0.27, 0.17], OAK); put([-0.27, 0, -0.17], [0.27, 0.02, 0.17], PINE);
    for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) if (r() < 0.55) bottle(sink, f, [-0.19 + i * 0.125, 0.02, -0.11 + k * 0.11], r() < 0.6 ? GREEN : AMBER, 0.27);
    bottle(sink, new Frame(f.point(0.5, 0.037, 0.1), 0.9, 1.5), [0, 0, 0], GREEN, 0.27);
  },
  /** Roofing that has come up: a dark place where tiles are missing, the tiles beside it and on top of each other, a board that has sprung. Lies on the roof. */
  shingles(put, r, sink, f) {
    const yaw = Math.atan2(f.direction(0, 0, 1)[0], f.direction(0, 0, 1)[2]);
    for (let i = 0; i < 5; i++) { const x = -0.7 + i * 0.3, z = (r() - 0.5) * 0.25, d = 0.3 + r() * 0.35; put([x, 0.004, z - d], [x + 0.29, 0.012, z + d], i % 2 ? CORE : LATH); put([x - 0.012, 0.004, z - d], [x, 0.013, z + d], IRON); }
    for (let i = 0; i < 17; i++) { const a = r() * 6.28, d = 0.45 + r() ** 1.4 * 0.95, at = new Frame(f.point(Math.sin(a) * d, 0.02 + r() * 0.035, Math.cos(a) * d * 0.8), yaw + r() * 6.28, (r() - 0.5) * 0.3); box(sink, at, [-0.1, -0.008, -0.14], [r() < 0.3 ? 0.02 : 0.1, 0.008, 0.14], TILE[Math.floor(r() * TILE.length)]); }
    const b = new Frame(f.point(0.1, 0.02, -0.3), yaw + 0.5 + r(), -0.16); box(sink, b, [-0.07, 0, 0], [0.07, 0.022, 1.25], OAK);
  },
  /** The pipe of a stove that heated the hall, with its cap, leaning. */
  vent(put, r, sink, f) {
    const at = new Frame(f.point(0, 0, 0), Math.atan2(f.direction(0, 0, 1)[0], f.direction(0, 0, 1)[2]), 0.16); tube(sink, at, [0, -0.05, 0], [0, 0.95, 0], 0.11, RUSTY, 12); tube(sink, at, [0, 0.95, 0], [0, 1.02, 0], 0.13, IRON, 12);
    for (let i = 0; i < 3; i++) tube(sink, at, [Math.sin(i * 2.1) * 0.11, 1, Math.cos(i * 2.1) * 0.11], [Math.sin(i * 2.1) * 0.13, 1.16, Math.cos(i * 2.1) * 0.13], 0.008, IRON, 4); tube(sink, at, [0, 1.16, 0], [0, 1.2, 0], 0.2, RUSTY, 12); put([-0.24, 0, -0.24], [0.24, 0.02, 0.24], IRON);
  },
  /** The board over a window that hides the rail of the curtains: 3.2 m, its upper edge at y 0, in front of a wall it looks away from towards -z. */
  pelmet(put) { put([-1.6, -0.4, -0.1], [1.6, 0, 0], WALNUT); put([-1.6, -0.43, -0.13], [1.6, -0.38, 0], GILT); put([-1.6, -0.05, -0.14], [1.6, 0, 0], WALNUT); },
  /** Dark panels as high as a window sill, 3.2 m. */
  panel(put) { put([-1.6, 0, -0.05], [1.6, 0.5, 0], WALNUT); put([-1.6, 0.5, -0.08], [1.6, 0.54, 0], OAK); put([-1.6, 0, -0.07], [1.6, 0.1, 0], IRON); for (let i = 0; i < 4; i++) put([-1.5 + i * 0.8, 0.16, -0.06], [-0.9 + i * 0.8, 0.44, -0.05], look('paint', '#331d12', 0.3)); },
  /** A curtain drawn aside, of plush that has faded in its folds: 0.8 m wide, from its rail at y 0 down to a hand over the floor. */
  drape(put, r, sink, f) {
    const n = 26, FADED = look('canvas', '#54201c', 0.6), wide = 0.36 + r() * 0.1, long = 2.72, waist = 0.5 + r() * 0.12;
    const p = (i: number, y: number): Vec3 => { const u = i / n - 0.5, k = y < -1.75 ? 1 - (1 - waist) * Math.max(0, 1 - Math.abs(y + 1.75) / 0.8) : 1 - (1 - waist) * Math.max(0, 1 + (y + 1.75) / -1.6); return [2 * u * wide * k, y, -0.07 - 0.05 * Math.sin(i * 1.55) * (0.6 + 0.4 * k) - 0.02 * Math.sin(i * 0.7)]; };
    const rows = [0, -0.6, -1.2, -1.75, -2.1, -long];
    for (let i = 0; i < n; i++) for (let j = 0; j + 1 < rows.length; j++) { const a = p(i, rows[j]), b = p(i + 1, rows[j]), c = p(i + 1, rows[j + 1]), d = p(i, rows[j + 1]), nx = (a[2] - b[2]), nz = -(b[0] - a[0]), l = Math.hypot(nx, nz) || 1; polygon(sink, f, [a, b, c, d], [-nx / l, 0, nz / l], (i >> 1) % 2 ? PLUSH : FADED, [[i * 0.05, a[1]], [i * 0.05 + 0.05, b[1]], [i * 0.05 + 0.05, c[1]], [i * 0.05, d[1]]]); }
    put([-wide * waist - 0.02, -1.8, -0.15], [wide * waist + 0.02, -1.72, -0.01], GILT);
  },
};
