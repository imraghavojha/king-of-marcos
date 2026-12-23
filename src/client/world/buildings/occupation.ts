import type { Panel } from '../../../shared/city.ts';
import type { Vec3 } from '../../../shared/types.ts';
import type { Contingent, Occupation } from './api.ts';
import type { Context } from './facade.ts';
import { PanelFlag, type Opening } from './look.ts';
import { Frame, MeshSink, box, hex, layerOf, polygon, tube, type Look } from './mesh.ts';
import { seeded } from './wounds.ts';

// What the army leaves on ordinary buildings. Everything hangs on a panel, so it breaks with it and leaves with the level.

export interface Dress { level: Occupation; contingent: Contingent }

const look = (layer: string, color: string, dirt = 0.5): Look => ({ layer: layerOf(layer), tint: hex(color), dirt });
const PLANK = look('planks', '#8f7452'), DARK = look('planks', '#5e4a35'), LOG = look('lumber', '#7a5f42', 0.7), ROPE = look('canvas', '#a08a60'), TENT = look('canvas', '#c9bd9f', 0.6);
/** Field, charge and trim. The heraldry is invented. */
const ARMS: Record<Contingent, { field: string; charge: string; trim: string }> = {
  pilgrims: { field: '#c8bb9c', charge: '#5b4632', trim: '#8a7650' }, redBoar: { field: '#7d1f1b', charge: '#1c1917', trim: '#c2a35a' }, orsola: { field: '#23406b', charge: '#d8d0bb', trim: '#d8d0bb' },
  guild: { field: '#4b5139', charge: '#c79a3c', trim: '#2b2a22' }, lantern: { field: '#1f2226', charge: '#d9a33f', trim: '#4a4d52' }, household: { field: '#d1c6a8', charge: '#a87b22', trim: '#6a1f2a' },
};

/** Charges as simple shapes, in a square one unit across: triangles and quads, counter-clockwise or not. */
function charge(contingent: Contingent): [number, number][][] {
  const disc = (cx: number, cy: number, r: number, n = 10): [number, number][] => Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * Math.PI * 2) * r, cy + Math.sin((i / n) * Math.PI * 2) * r]);
  const bar = (x0: number, y0: number, x1: number, y1: number): [number, number][] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  switch (contingent) {
    // A walking staff over a well; a boar's tusks; a running wheel; a mason's square; a lantern; three springs.
    case 'pilgrims': return [bar(-0.04, -0.5, 0.04, 0.5), bar(-0.22, 0.24, 0.22, 0.31), disc(0, -0.3, 0.18)];
    case 'redBoar': return [[[-0.4, 0.3], [-0.2, -0.35], [-0.08, 0.1]], [[0.4, 0.3], [0.2, -0.35], [0.08, 0.1]], disc(0, 0.22, 0.16)];
    case 'orsola': return [...Array.from({ length: 6 }, (_, i): [number, number][] => { const t = (i / 6) * Math.PI * 2; return [[0, 0], [Math.cos(t) * 0.45, Math.sin(t) * 0.45], [Math.cos(t + 0.5) * 0.3, Math.sin(t + 0.5) * 0.3]]; }), disc(0, 0, 0.12)];
    case 'guild': return [bar(-0.35, -0.4, -0.22, 0.4), bar(-0.22, -0.4, 0.38, -0.27), [[0.02, 0.4], [0.16, 0.4], [0.38, -0.1], [0.24, -0.1]]];
    case 'lantern': return [disc(0, -0.08, 0.2), bar(-0.24, -0.34, 0.24, -0.27), bar(-0.24, 0.12, 0.24, 0.19), [[-0.14, 0.19], [0.14, 0.19], [0, 0.42]]];
    case 'household': return [disc(-0.24, 0.2, 0.15), disc(0.24, 0.2, 0.15), disc(0, -0.2, 0.15)];
  }
}

function banner(sink: MeshSink, f: Frame, x: number, top: number, z: number, w: number, h: number, who: Contingent, r: () => number) {
  const arms = ARMS[who], field = look('canvas', arms.field, 0.45), mark = look('canvas', arms.charge, 0.3), rows = 6, sway = r() * 6;
  const deep = (t: number) => z - 0.05 - Math.sin(t * 5 + sway) * 0.035;
  for (let i = 0; i < rows; i++) {
    const t0 = i / rows, t1 = (i + 1) / rows, y0 = top - h * t0, y1 = top - h * t1, z0 = deep(t0), z1 = deep(t1), n: Vec3 = [0, (z0 - z1) / (h / rows), -1], l = Math.hypot(...n), out: Vec3 = [0, n[1] / l, n[2] / l];
    // The hem is cut in two tails.
    const last = i === rows - 1, points: Vec3[][] = last ? [[[x + w / 2, y1, z1], [x, y0, z0], [x + w / 2, y0, z0]], [[x, y0, z0], [x - w / 2, y1, z1], [x - w / 2, y0, z0]]] : [[[x + w / 2, y1, z1], [x - w / 2, y1, z1], [x - w / 2, y0, z0], [x + w / 2, y0, z0]]];
    for (const p of points) { polygon(sink, f, p, out, field, p.map(([a, b]) => [-a, b])); polygon(sink, f, p.map(([a, b, c]) => [a, b, c + 0.004]), [0, -out[1], -out[2]], field, p.map(([a, b]) => [a, b])); }
  }
  for (const s of [-1, 1]) polygon(sink, f, [[x + s * w * 0.5, top - h * 0.8, z - 0.093], [x + s * w * 0.42, top - h * 0.8, z - 0.093], [x + s * w * 0.42, top, z - 0.093], [x + s * w * 0.5, top, z - 0.093]], [0, 0, -1], look('canvas', arms.trim), [[0, 0], [0.1, 0], [0.1, 1], [0, 1]]);
  const size = w * 0.8;
  for (const shape of charge(who)) polygon(sink, f, shape.map(([a, b]): Vec3 => [x + a * size, top - h * 0.38 + b * size, z - 0.098]), [0, 0, -1], mark, shape);
  tube(sink, f, [x - w / 2 - 0.08, top + 0.02, z - 0.05], [x + w / 2 + 0.08, top + 0.02, z - 0.05], 0.022, DARK, 6);
}

function boards(sink: MeshSink, f: Frame, hole: NonNullable<Panel['opening']>, z: number, r: () => number, tight: boolean) {
  const [x0, y0, x1, y1] = hole, n = Math.max(2, Math.round((y1 - y0) / (tight ? 0.2 : 0.42)));
  for (let i = 0; i < n; i++) {
    const y = y0 + ((i + 0.5) * (y1 - y0)) / n + (r() - 0.5) * 0.06, tilt = (r() - 0.5) * (tight ? 0.05 : 0.22), w = (x1 - x0) / 2 + 0.12 + r() * 0.16, m = new Frame(f.point((x0 + x1) / 2 + (r() - 0.5) * 0.08, y, z - 0.045 - r() * 0.02)), d = f.direction(1, 0, 0);
    const turned = new Frame(m.origin, Math.atan2(-d[2], d[0]));
    // Tilt by shearing the board's ends; a real plank nailed a little crooked.
    const c = Math.cos(tilt), s = Math.sin(tilt), at = (a: number, b: number, k: number): Vec3 => [a * c - b * s, a * s + b * c, k], h = 0.085 + r() * 0.03, l = i % 3 ? PLANK : DARK;
    polygon(sink, turned, [at(w, -h, -0.014), at(-w, -h, -0.014), at(-w, h, -0.014), at(w, h, -0.014)], [0, 0, -1], l, [[-w, -h], [w, -h], [w, h], [-w, h]]);
    for (const e of [-1, 1]) { polygon(sink, turned, [at(-w, e * h, -0.014), at(w, e * h, -0.014), at(w, e * h, 0.014), at(-w, e * h, 0.014)], [-s * e, c * e, 0], l, [[0, 0], [2 * w, 0], [2 * w, 0.03], [0, 0.03]]); polygon(sink, turned, [at(e * w, -h, -0.014), at(e * w, h, -0.014), at(e * w, h, 0.014), at(e * w, -h, 0.014)], [c * e, s * e, 0], l, [[0, 0], [0.2, 0], [0.2, 0.03], [0, 0.03]]); }
  }
}

/** Two bays of rough scaffold with a ladder, on one wall panel. `down` is how far the ground lies below its middle. */
function scaffold(sink: MeshSink, f: Frame, p: Panel, down: number) {
  const w = p.half[0], z = -p.half[2], out = z - 1.25, top = p.half[1] + 1.1;
  for (const x of [-w + 0.1, w - 0.1]) for (const d of [z - 0.15, out]) tube(sink, f, [x, -down - 0.3, d], [x + 0.03, top, d], 0.05, LOG, 7);
  for (let y = -down + 2; y < top - 0.8; y += 2) {
    for (const d of [z - 0.15, out]) tube(sink, f, [-w - 0.15, y - 0.06, d], [w + 0.15, y - 0.03, d], 0.04, LOG, 6);
    for (let i = 0; i < 5; i++) box(sink, f, [-w - 0.1, y, out + i * 0.22 + 0.02], [w + 0.1, y + 0.035, out + i * 0.22 + 0.21], i % 2 ? PLANK : DARK);
    tube(sink, f, [-w, y + 0.95, out], [w, y + 1, out], 0.032, LOG, 6);
    for (const x of [-w + 0.1, w - 0.1]) tube(sink, f, [x, y - 0.12, out], [x, y + 0.08, out], 0.07, ROPE, 7);
  }
  tube(sink, f, [-w + 0.1, -down, out], [w - 0.1, top - 1, out], 0.032, LOG, 6);
}

function tent(sink: MeshSink, f: Frame, y: number, w: number, d: number, who: Contingent) {
  const h = 2, stripe = look('canvas', ARMS[who].field, 0.5);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const x0 = -w + (2 * w * i) / 4, x1 = x0 + w / 2, l = Math.hypot(h, d), side: Vec3[] = [[x0, y + 0.05, s * d], [x1, y + 0.05, s * d], [x1, y + h, 0], [x0, y + h, 0]], cloth = i % 2 && who !== 'pilgrims' ? stripe : TENT, uv: [number, number][] = [[x0, 0], [x1, 0], [x1, l], [x0, l]];
    polygon(sink, f, side, [0, d / l, (s * h) / l], cloth, uv); polygon(sink, f, side, [0, -d / l, (-s * h) / l], cloth, uv, { ao: 0.6 });
  }
  for (const n of [-1, 1]) polygon(sink, f, [[-w, y + 0.05, -d], [-w, y + 0.05, d], [-w, y + h, 0]], [n, 0, 0], TENT, [[0, 0], [2 * d, 0], [d, h]]);
  for (const x of [-w, w]) tube(sink, f, [x, y, 0], [x, y + h + 0.25, 0], 0.035, LOG, 6);
}

/** Sharpened logs from the corner of a house out across the gap beside it. */
function palisade(sink: MeshSink, f: Frame, x: number, sign: number, length: number, down: number, r: () => number) {
  const n = Math.round(length / 0.21);
  for (let i = 0; i < n; i++) {
    const at = x + sign * (i + 0.5) * 0.21, lean = (r() - 0.5) * 0.09, top = -down + 2.1 + r() * 0.5, a = 0.085 + r() * 0.03;
    tube(sink, f, [at, -down - 1.2, 0], [at + lean, top, 0.02], a, i % 4 ? LOG : DARK, 7, false);
    for (let k = 0; k < 7; k++) { const t0 = (k / 7) * Math.PI * 2, t1 = ((k + 1) / 7) * Math.PI * 2, m = (t0 + t1) / 2; polygon(sink, f, [[at + lean + Math.cos(t0) * a, top, 0.02 + Math.sin(t0) * a], [at + lean + Math.cos(t1) * a, top, 0.02 + Math.sin(t1) * a], [at + lean, top + 0.28, 0.02]], [Math.cos(m) * 0.94, 0.34, Math.sin(m) * 0.94], PLANK, [[0, 0], [0.1, 0], [0.05, 0.3]]); }
  }
  for (const y of [0.5, 1.6]) tube(sink, f, [x, -down + y, 0.14], [x + sign * length, -down + y, 0.14], 0.055, LOG, 6);
}

/** Dressing for one panel. Which panels get what follows from the building's seed, so it never shuffles. */
export function dress(sink: MeshSink, f: Frame, p: Panel, id: number, style: Opening, flags: number, c: Context, d: Dress, ends: { first: boolean; last: boolean }) {
  if (d.level === 0) return;
  const r = seeded(c.look.seed ^ Math.imul(id + 1, 2654435761)), roll = r(), house = seeded(c.look.seed)(), front = (flags & PanelFlag.front) !== 0, down = p.center[1] - c.building.min[1] - 0.4;
  if (p.kind === 'wall' && !p.outline && !(flags & PanelFlag.indoors)) {
    const door = style.endsWith('Door'), glazed = p.opening && style !== 'none' && !door;
    if (glazed && roll < [0, 0.1, 0.38, 0.72][d.level] * (p.storey === 0 ? 1.2 : 0.6)) boards(sink, f, p.opening!, -p.half[2], r, d.level === 3);
    if (door && p.opening && front && d.level === 3 && roll < 0.45) boards(sink, f, p.opening, -p.half[2], r, false);
    if (front && d.level >= 2 && !door && house < (d.level === 3 ? 0.75 : 0.4) && roll > 0.6 && p.half[1] > 1.1) {
      const side = p.opening ? (p.half[0] - (p.opening[2] - p.opening[0]) / 2 > 0.7 ? -(p.half[0] - 0.42) : 0) : 0;
      banner(sink, f, side, p.half[1] - 0.2, -p.half[2] - 0.02, side ? 0.72 : Math.min(1.3, p.half[0] * 1.3), p.half[1] * 1.55, d.contingent, r);
    }
    if (d.level === 3 && p.storey === 1 && !front && house > 0.72 && roll < 0.3) scaffold(sink, f, p, down);
    if (d.level >= 2 && p.storey === 0 && front && (ends.first || ends.last) && house > (d.level === 3 ? 0.35 : 0.7)) palisade(sink, f, ends.first ? -p.half[0] : p.half[0], ends.first ? -1 : 1, 4.5, down, r);
  }
  if (p.kind === 'roof' && p.pitch === 0 && !p.outline && d.level >= 2 && Math.min(p.half[0], p.half[2]) > 1.5 && roll < (d.level === 3 ? 0.14 : 0.05)) tent(sink, f, p.half[1], Math.min(p.half[0] - 0.2, 1.8), 1.25, d.contingent);
}
