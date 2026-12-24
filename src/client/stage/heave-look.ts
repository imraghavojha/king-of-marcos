import type { Block, Loose, Piece } from '../../shared/course.ts';
import type { Vec3 } from '../../shared/types.ts';
import { box, Frame, hex, layerOf, MeshSink, polygon, tube, type Look, type MeshData } from '../world/buildings/mesh.ts';

// What the blocks of a moving piece look like, made of the same materials as the town's buildings.

const look = (layer: string, color: string, dirt = 0.4, glow = 0): Look => ({ layer: layerOf(layer), tint: hex(color), dirt, glow });
const CONCRETE = look('concrete', '#8d8a82', 0.6), RAW = look('concreteBroken', '#9b958a', 0.5), CARPET = look('carpet', '#5b4a3c', 0.9), CEILING = look('ceilingTile', '#c9c6bc', 0.5),
  STEEL = look('steel', '#7d7f7f', 0.5), RUST = look('steel', '#4a3428', 0.9), DARK = look('paint', '#15191c', 0.2), FRAME = look('paint', '#3a3d3e', 0.5), SPANDREL = look('concrete', '#a39c8c', 0.8),
  DRYWALL = look('drywall', '#b9b3a4', 0.5), BRICK = look('brickTan', '#9c7f62', 0.7), ASPHALT = look('membrane', '#3b3b3c', 0.7), WHITE = look('paint', '#c9c7bd', 0.7), YELLOW = look('paint', '#b08a26', 0.7),
  LAMP = look('paint', '#e8efe9', 0.1, 0.35), BLACK = look('paint', '#1b1b1c', 0.3), OAK = look('lumber', '#8a6340', 0.4), PAPER = look('paint', '#e4e1d6', 0.1), CLOTH = look('canvas', '#46525e', 0.5);

type Random = () => number;
export function dice(text: string): Random {
  let n = 2166136261;
  for (const c of text) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return () => ((n = Math.imul(n ^ (n >>> 15), 2246822507) ^ Math.imul(n ^ (n >>> 13), 3266489909)) >>> 0) / 4294967296;
}
const spans = (from: number, to: number, step: number) => { const n = Math.max(1, Math.round((to - from) / step)), w = (to - from) / n; return Array.from({ length: n }, (_, i) => [from + i * w, from + (i + 1) * w] as const); };

/** Where it broke: teeth of concrete and bent bars. Without it a slab reads as a box. */
function tear(sink: MeshSink, f: Frame, [w, h, d]: Vec3, side: 'x0' | 'x1' | 'z0' | 'z1', r: Random) {
  const along = side[0] === 'x' ? d : w, out = side[0] === 'x' ? w : d, sign = side[1] === '0' ? -1 : 1;
  const at = (u: number, y: number, o: number): Vec3 => (side[0] === 'x' ? [sign * (out + o), y, u] : [u, y, sign * (out + o)]);
  for (let u = -along; u < along; ) {
    const wide = 0.18 + r() * 0.75, reach = 0.08 + r() ** 2 * 0.75, low = -h * (0.3 + r() * 0.7), high = h * (0.55 + r() * 0.44), next = Math.min(along, u + wide);
    const tooth = new Frame(f.point(...at((u + next) / 2, 0, 0)), Math.atan2(f.direction(0, 0, 1)[0], f.direction(0, 0, 1)[2]) + (r() - 0.5) * 0.5, (r() - 0.5) * 0.22);
    const half = (next - u) / 2 + 0.03;
    if (side[0] === 'x') box(sink, tooth, [sign > 0 ? -0.3 : -reach, low, -half], [sign > 0 ? reach : 0.3, high, half], RAW);
    else box(sink, tooth, [-half, low, sign > 0 ? -0.3 : -reach], [half, high, sign > 0 ? reach : 0.3], RAW);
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
  concrete: (s, f, [w, h, d]) => box(s, f, [-w, -h, -d], [w, h, d], CONCRETE),
  brick: (s, f, [w, h, d]) => box(s, f, [-w, -h, -d], [w, h, d], BRICK),
  steel: (s, f, [w, h, d]) => box(s, f, [-w, -h, -d], [w, h, d], STEEL),
  wood: (s, f, [w, h, d]) => box(s, f, [-w, -h, -d], [w, h, d], OAK),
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
      if (pick < 0.25) box(s, at, [-size, 0, -size * 0.8], [size * (0.4 + r() * 0.6), 0.022, size * 0.8], CEILING);
      else if (pick < 0.6) box(s, at, [-size, -0.01, -size * 0.7], [size, size * (0.6 + r()), size * 0.7], RAW);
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

/** Things that slide. Their foot is at y 0. */
const THINGS: Record<string, (put: (a: Vec3, b: Vec3, l: Look) => void, r: Random, sink: MeshSink, f: Frame) => void> = {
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
  tile(put) { put([-0.3, 0, -0.26], [0.22, 0.022, 0.3], CEILING); },
  chunk(put) { put([-0.07, 0, -0.05], [0.07, 0.09, 0.05], RAW); put([-0.03, 0.02, -0.08], [0.09, 0.07, 0.03], RAW); },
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
  crate(put) { put([-0.4, 0, -0.4], [0.4, 0.8, 0.4], OAK); },
};
function thing(sink: MeshSink, f: Frame, model: string, r: Random) {
  const make = THINGS[model];
  if (!make) throw new Error('Nothing is called ' + model + '. There are ' + Object.keys(THINGS).join(', '));
  make((a, b, l) => box(sink, f, a, b, l), r, sink, f);
}
export function drawLoose(def: Pick<Loose, 'model' | 'at'>): MeshData {
  const sink = new MeshSink();
  thing(sink, new Frame([0, 0, 0]), def.model, dice(def.model + def.at));
  return sink.finish();
}
/** What lies about on a floor, one of each. */
export const LITTER = ['paper', 'tile', 'chunk', 'folder'] as const;
