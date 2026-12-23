import { isFlat, type BuildId, type Panel } from '../../../shared/city.ts';
import { clipConvex } from './cut.ts';
import { layerOf, type Tint } from './mesh.ts';
import { FAMILY, RAW, seeded } from './wounds.ts';

/** Everything the page needs to break a panel. The worker sends it. */
export interface PanelSpec { build: BuildId; kind: Panel['kind']; center: Panel['center']; half: Panel['half']; yaw: number; pitch: number; mass: number; outline: number[] | null; opening: Panel['opening']; outer: { layer: number; tint: Tint }; inner: { layer: number; tint: Tint };
  /** The building's ground slabs, one list shared by every panel of a message. */
  slabs: readonly Slab[] }
export interface Slab { x: number; z: number; cos: number; sin: number; w: number; d: number; top: number }

export const SHAPES = ['block', 'rough', 'plate', 'shard'] as const;
export type Shape = (typeof SHAPES)[number];
/** Position and size in the panel's own space. */
export interface Chunk { shape: Shape; x: number; y: number; z: number; w: number; h: number; d: number; spin: number; layer: number; tint: Tint; heavy: number }

const raw = (l: { layer: number; tint: Tint }) => ({ layer: l.layer, tint: l.tint });

/** Cuts a panel into the pieces its material breaks into. Together they fill the panel, so nothing jumps when they part. */
export function cutPanel(p: PanelSpec, seed: number, detail: number): Chunk[] {
  const r = seeded(seed), flat = isFlat(p.kind), W = p.half[0], H = p.half[flat ? 2 : 1], T = p.half[flat ? 1 : 2], out: Chunk[] = [], family = FAMILY[p.build];
  const area = 4 * W * H;
  /** Rectangle in the plane, and a depth range from the outdoor face (0) to the indoor one (1). */
  const add = (shape: Shape, x0: number, y0: number, x1: number, y1: number, d0: number, d1: number, l: { layer: number; tint: Tint }, heavy = 1, spin = 0) => {
    for (const [a, b, c, e] of p.opening ? around([x0, y0, x1, y1], p.opening) : [[x0, y0, x1, y1]]) {
      const w = c - a, h = e - b, x = (a + c) / 2, y = (b + e) / 2;
      if (w < 0.03 || h < 0.03) continue;
      if (p.outline && !clipConvex(p.outline, x, y)) continue;
      const depth = -T + (d0 + d1) * T, thick = Math.max((d1 - d0) * 2 * T, 0.006);
      out.push(flat ? { shape, x, y: -depth, z: y, w, h: thick, d: h, spin, heavy, ...raw(l) } : { shape, x, y, z: depth, w, h, d: thick, spin, heavy, ...raw(l) });
    }
  };
  /** Uneven grid. Rows shift like courses when asked. */
  const grid = (cw: number, ch: number, bond: boolean, make: (x0: number, y0: number, x1: number, y1: number) => void) => {
    const rows = Math.max(1, Math.round((2 * H) / (ch / detail)));
    for (let j = 0; j < rows; j++) {
      const y0 = -H + (2 * H * j) / rows, y1 = -H + (2 * H * (j + 1)) / rows;
      for (let x = -W; x < W - 0.01;) { const w = Math.min((cw / detail) * (0.6 + r() * 0.8) * (bond && j % 2 && x === -W ? 0.5 : 1), W - x), to = W - x - w < cw * 0.2 ? W : x + w; make(x, y0, to, y1); x = to; }
    }
  };
  switch (family) {
    case 'glass': grid(area > 3 ? 0.4 : 0.24, area > 3 ? 0.55 : 0.34, true, (a, b, c, d) => add('shard', a - r() * 0.05, b - r() * 0.08, c + r() * 0.09, d + r() * 0.05, 0.4, 0.6, { layer: layerOf('steel'), tint: [0.45, 0.52, 0.5] }, 0.4, r() * 6)); break;
    case 'masonry': {
      const block = p.build === 'limestone' ? 0.62 : p.build === 'block' ? 0.45 : 0.4;
      grid(block, block * 0.6, true, (a, b, c, d) => { if (T > 0.13 && r() < 0.55) { add('rough', a, b, c, d, 0, 0.55, p.outer, 2); add('rough', a, b, c, d, 0.55, 1, r() < 0.5 ? p.outer : RAW.mortar, 2); } else add('rough', a, b, c, d, 0, 1, p.outer, 2); });
      break;
    }
    case 'concrete': grid(0.85, 0.75, false, (a, b, c, d) => add('rough', a, b, c, d, 0, 1, r() < 0.45 ? RAW.concrete : p.outer, 3)); for (let i = 0; i < Math.ceil(area * 0.5 * detail); i++) { const x = (r() * 2 - 1) * W, y = (r() * 2 - 1) * H * 0.4; add('block', x, y, x + 0.03, y + 0.7 + r() * 0.8, 0.46, 0.46 + 0.02 / (2 * T), RAW.rebar, 1); } break;
    case 'stud': {
      if (p.build === 'studSiding') grid(1.5, 0.2, true, (a, b, c, d) => add('block', a, b, c, d, 0, 0.13, p.outer)); else grid(0.42, 0.26, true, (a, b, c, d) => add('rough', a, b, c, d, 0, p.build === 'studStucco' ? 0.14 : 0.38, p.outer, 1.6));
      grid(0.75, 0.8, false, (a, b, c, d) => add('plate', a, b, c, d, 0.9, 1, p.inner, 0.7));
      for (let x = -W + 0.05; x < W; x += 0.42) add('block', x, -H, x + 0.04, H * (r() < 0.4 ? 0.1 : 1), 0.4, 0.88, RAW.stud);
      grid(0.55, 1.2, false, (a, b, c, d) => { if (r() < 0.55 * detail) add('plate', a, b, c, d, 0.42, 0.85, RAW.wool, 0.25); });
      break;
    }
    case 'timber': {
      grid(0.8, 0.7, false, (a, b, c, d) => { add('plate', a, b, c, d, 0, 0.14, p.outer, 0.8); if (r() < 0.6 * detail) add('plate', a, b, c, d, 0.15, 0.26, RAW.sheathing, 0.7); });
      for (let x = -W + 0.05; x < W; x += 0.5) add('block', x, -H, x + 0.04, H * (r() < 0.4 ? 0 : 1), 0.28, 1, RAW.stud);
      if (p.kind === 'floor') grid(1, 1, false, (a, b, c, d) => add('plate', a, b, c, d, 0.93, 1, p.inner, 0.6));
      break;
    }
    case 'deck': grid(0.8, 0.8, false, (a, b, c, d) => add('rough', a, b, c, d, 0, 0.5, p.outer, 1.5)); grid(1.3, 1.2, false, (a, b, c, d) => add('plate', a, b, c, d, 0.85, 1, RAW.steel, 0.8)); break;
    case 'sheet': grid(1.1, 1.2, false, (a, b, c, d) => add('plate', a, b, c, d, 0, 0.12, p.outer, 0.7)); for (let x = -W + 0.05; x < W; x += 1.2) add('block', x, -H, x + 0.05, H, 0.4, 0.9, RAW.steel); break;
    case 'board': grid(p.kind === 'column' ? 1 : 0.55, 0.6, false, (a, b, c, d) => add(p.kind === 'column' ? 'block' : 'plate', a, b, c, d, 0, p.kind === 'partition' ? 0.12 : 1, p.outer, 0.7)); if (p.kind === 'partition') { grid(0.7, 0.7, false, (a, b, c, d) => add('plate', a, b, c, d, 0.88, 1, p.inner, 0.7)); for (let x = -W + 0.05; x < W; x += 0.5) add('block', x, -H, x + 0.04, H, 0.15, 0.85, RAW.stud); } break;
    case 'metal': grid(p.kind === 'rail' ? 0.9 : 2, p.kind === 'rail' ? 0.35 : 1.6, false, (a, b, c, d) => add('block', a, b + (d - b) * (p.kind === 'rail' ? 0.8 : 0), c, d, 0, 1, p.outer, 1.4)); break;
  }
  return out;
}

/** The parts of a rectangle outside a hole. */
function around([x0, y0, x1, y1]: number[], [a, b, c, d]: readonly number[]): number[][] {
  if (x1 <= a || x0 >= c || y1 <= b || y0 >= d) return [[x0, y0, x1, y1]];
  const m0 = Math.max(y0, b), m1 = Math.min(y1, d);
  return [[x0, y0, x1, m0], [x0, m1, x1, y1], [x0, m0, Math.min(x1, a), m1], [Math.max(x0, c), m0, x1, m1]].filter(([p, q, s, t]) => s - p > 0.02 && t - q > 0.02);
}
