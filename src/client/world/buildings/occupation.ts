import type { Panel } from '../../../shared/city.ts';
import type { Vec3 } from '../../../shared/types.ts';
import type { Contingent, Occupation } from './api.ts';
import type { Context } from './facade.ts';
import { PanelFlag, type Opening } from './look.ts';
import { Frame, MeshSink, box, hex, layerOf, polygon, tube, type Look } from './mesh.ts';
import { stain } from './walls.ts';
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

/** Houses that burned when the army came. The same answer for picture, soot and light. */
export const isBurnt = (building: number, level: Occupation) => level >= 2 && (Math.imul(building, 2654435761) >>> 0) % 100 < (level === 3 ? 16 : 7);

/** What is left of a window or door after a fire: a black hole and a scorched frame. */
export function burntOpening(sink: MeshSink, f: Frame, p: Panel, wall: Look, uv: [number, number], seed: number) {
  const [x0, y0, x1, y1] = p.opening!, black = look('charred', '#0c0b0a', 1), char = look('charred', '#2b2522', 1), z = -p.half[2], r = seeded(seed), w = x1 - x0;
  polygon(sink, f, [[x1, y0, 0.05], [x0, y0, 0.05], [x0, y1, 0.05], [x1, y1, 0.05]], [0, 0, -1], black, [[0, 0], [w, 0], [w, y1 - y0], [0, y1 - y0]], { ao: 0.2 });
  for (const s of [x0, x1 - 0.05]) box(sink, f, [s, y0, z + 0.03], [s + 0.05, y1 - r() * (y1 - y0) * 0.4, z + 0.09], char, { turn: true });
  box(sink, f, [x0, y0, z + 0.03], [x1, y0 + 0.05, z + 0.09], char);
  // Smoke licked out of the top and climbed the wall.
  const deep: Look = { ...wall, dirt: 1 };
  stain(sink, f, p, (x0 + x1) / 2, y1 + 0.25, z, w * 1.5, 2.1, 0.96, deep, uv, seed);
  stain(sink, f, p, (x0 + x1) / 2 + (r() - 0.5) * 0.3, y1 + 0.02, z - 0.002, w * 1.1, 0.9, 0.97, deep, uv, seed + 1);
}

/** A front door that was not opened politely: the leaf hangs inwards, the frame is split at the lock. */
export function brokenDoor(sink: MeshSink, f: Frame, p: Panel, door: Look, frame: Look, seed: number) {
  const [w, h] = p.half, r = seeded(seed), swing = 0.9 + r() * 0.5, side = r() < 0.5 ? -1 : 1, hinge = f.point(side * (w - 0.05), 0, 0.02), d = f.direction(-side * Math.cos(swing), 0, Math.sin(swing));
  for (const s of [-1, 1]) box(sink, f, [s > 0 ? w - 0.05 : -w, -h, -0.05], [s > 0 ? w : -w + 0.05, h, 0.03], frame, { turn: true });
  box(sink, f, [-w + 0.05, h - 0.05, -0.05], [w - 0.05, h, 0.03], frame);
  const leaf = new Frame(hinge, Math.atan2(-d[2], d[0])), long = 2 * w - 0.1, low = -h + 0.02;
  box(sink, leaf, [0, low, -0.02], [long, h - 0.06, 0.02], door, { turn: true });
  for (let i = 0; i < 5; i++) { const y = -0.25 + r() * 0.6, l = 0.08 + r() * 0.2, x = -side * (w - 0.05); box(sink, f, [Math.min(x, x + side * l), y, -0.03], [Math.max(x, x + side * l), y + 0.02 + r() * 0.03, 0.0], PLANK); }
  for (let i = 0; i < 4; i++) { const x = (r() - 0.5) * w * 1.6, z = -0.3 - r() * 0.9, l = 0.15 + r() * 0.3; box(sink, f, [x - l, -h, z], [x + l, -h + 0.02, z + 0.05], i % 2 ? PLANK : door); }
}

/** Signs the searchers left: counted, emptied, sick, holy. Chalk and ochre, a hand's width across. */
function chalk(sink: MeshSink, f: Frame, x: number, y: number, z: number, r: () => number) {
  const c: Look = { layer: layerOf('stucco'), tint: hex(r() < 0.7 ? '#d9d5c6' : '#a8602c'), dirt: 0.2 }, at = z - 0.006;
  const line = (x0: number, y0: number, x1: number, y1: number, t = 0.014) => { const l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = (-(y1 - y0) / l) * t, ny = ((x1 - x0) / l) * t; polygon(sink, f, [[x + x0 + nx, y + y0 + ny, at], [x + x1 + nx, y + y1 + ny, at], [x + x1 - nx, y + y1 - ny, at], [x + x0 - nx, y + y0 - ny, at]], [0, 0, -1], c, [[0, 0], [l, 0], [l, 0.03], [0, 0.03]]); };
  const ring = (s: number) => { for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, b = ((i + 1.15) / 12) * Math.PI * 2; line(Math.cos(a) * s, Math.sin(a) * s, Math.cos(b) * s, Math.sin(b) * s); } };
  const kind = Math.floor(r() * 5);
  if (kind === 0) { ring(0.2); line(-0.14, -0.14, 0.14, 0.14); line(-0.14, 0.14, 0.14, -0.14); }
  else if (kind === 1) { line(0, -0.24, 0, 0.24, 0.02); line(-0.14, 0.09, 0.14, 0.09, 0.02); }
  else if (kind === 2) { const n = 2 + Math.floor(r() * 3); for (let i = 0; i < n; i++) line(-0.16 + i * 0.075, -0.12, -0.14 + i * 0.075, 0.13); if (n === 4) line(-0.21, -0.05, 0.13, 0.06); }
  else if (kind === 3) { line(-0.2, -0.16, 0, 0.2); line(0, 0.2, 0.2, -0.16); line(0.2, -0.16, -0.2, -0.16); line(0, -0.07, 0, 0.05, 0.022); }
  else { ring(0.13); line(0.13, 0, 0.34, 0); line(0.34, 0, 0.26, 0.07); line(0.34, 0, 0.26, -0.07); }
}

const FRIDGE = look('paint', '#c9c6bb', 0.6), TICK = look('canvas', '#c9c1ab', 0.75), SCREEN = look('paint', '#15171a', 0.2);
type Heap = { sink: MeshSink; f: Frame; r: () => number };
/** One household object thrown down at (x, z). `y` is the ground. */
function thrown({ sink, f, r }: Heap, x: number, y: number, z: number) {
  const g = new Frame(f.point(x, y, z), Math.atan2(-f.direction(1, 0, 0)[2], f.direction(1, 0, 0)[0]) + r() * 6.28), put = (a: Vec3, b: Vec3, l: Look, turn = false) => box(sink, g, a, b, l, { turn }), cloth = CLOTH[Math.floor(r() * CLOTH.length)];
  switch (Math.floor(r() * 8)) {
    case 0: put([-0.85, 0, -0.36], [0.85, 0.68, 0.36], FRIDGE); put([-0.3, 0.68, -0.34], [0.84, 0.72, 0.34], FRIDGE); put([-0.84, 0.05, -0.38], [-0.2, 0.62, -0.36], STEEL); break;
    case 1: put([-0.98, 0, -0.68], [0.98, 0.2, 0.68], TICK); put([-0.6, 0.2, -0.5], [0.3, 0.26, 0.4], cloth); break;
    case 2: put([-0.5, 0, -0.24], [0.5, 0.72, 0.24], OAK); for (let i = 0; i < 3; i++) put([-0.46, 0.06 + i * 0.22, -0.26 - (i === 1 ? 0.2 : 0)], [0.46, 0.25 + i * 0.22, -0.24], look('lumber', '#7a5836')); break;
    case 3: put([-0.55, 0, -0.03], [0.55, 0.66, 0.05], SCREEN); put([-0.3, 0, -0.1], [0.3, 0.03, 0.14], SCREEN); break;
    case 4: for (let i = 0; i < 6; i++) { const a = r() * 0.5 - 0.25, b = r() * 0.5 - 0.25, s = 0.16 + r() * 0.16; put([a - s, 0, b - s], [a + s, 0.06 + r() * 0.16, b + s], CLOTH[Math.floor(r() * CLOTH.length)]); } break;
    case 5: put([-0.95, 0.05, -0.42], [0.95, 0.42, 0.42], cloth); put([-0.95, 0.42, 0.2], [0.95, 0.84, 0.42], cloth); put([-0.95, 0.05, -0.42], [-0.76, 0.62, 0.42], cloth); break;
    case 6: put([-0.7, 0, -0.03], [0.7, 0.8, 0.02], OAK); for (const s of [-1, 1]) for (const e of [0.08, 0.68]) put([s * 0.6 - 0.03, e, 0.02], [s * 0.6 + 0.03, e + 0.05, 0.7], OAK); break;
    default: for (let i = 0; i < 4; i++) { const a = (i % 2) * 0.5 - 0.25, b = i > 1 ? 0.34 : 0; put([a - 0.22, b, -0.2 + r() * 0.1], [a + 0.22, b + 0.32, 0.2 + r() * 0.1], look('osb', '#b89a6c')); }
  }
}
const OAK = look('lumber', '#8a6340'), STEEL = look('steel', '#9da0a0'), CLOTH = ['#6b5a48', '#56656b', '#7a4a3c', '#d0c9b4', '#3f4a5c', '#8a7a4c'].map((c) => look('canvas', c, 0.6));

/** Washing, saddles and fodder on whatever fence is handy. `y` runs from -h to h. */
function fenceLife(sink: MeshSink, f: Frame, p: Panel, d: Dress, r: () => number) {
  const [w, h, t] = p.half, arms = ARMS[d.contingent], horses = d.contingent === 'orsola' || d.contingent === 'household';
  if (r() < (d.level === 3 ? 0.3 : 0.16)) for (let x = -w + 0.1; x < w - 0.4;) {
    const wide = 0.4 + r() * 0.45, drop = Math.min(0.5 + r() * 0.5, h * 1.7), c = look('canvas', r() < 0.4 ? arms.field : ['#c9bd9f', '#a89a7c', '#8a7a62', '#d6cdb6'][Math.floor(r() * 4)], 0.5);
    if (r() < 0.8) { for (const s of [-1, 1]) { const z = s * (t + 0.03), fall = s < 0 ? drop : drop * 0.6; polygon(sink, f, [[x, h + 0.02, z], [x + wide, h + 0.02, z], [x + wide - 0.03, h - fall, z + s * 0.05], [x + 0.04, h - fall - 0.05, z + s * 0.03]], [0, 0.1 * 1, s], c, [[0, 0], [wide, 0], [wide, fall], [0, fall]]); } polygon(sink, f, [[x, h + 0.022, -t - 0.03], [x + wide, h + 0.022, -t - 0.03], [x + wide, h + 0.022, t + 0.03], [x, h + 0.022, t + 0.03]], [0, 1, 0], c, [[0, 0], [wide, 0], [wide, 0.1], [0, 0.1]]); }
    x += wide + 0.1 + r() * 0.3;
  }
  if (r() < (horses ? 0.24 : 0.05)) {
    const straw = look('planks', '#bf9f4c', 0.3), n = 1 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) { const x = (r() - 0.5) * w, z = t + 0.45 + i * 0.12, y = i === 2 ? 0.42 : 0; box(sink, f, [x - 0.5, -h + y, z - 0.24], [x + 0.5, -h + y + 0.42, z + 0.24], straw); }
    for (let i = 0; i < 9; i++) { const x = (r() - 0.5) * 2 * w, z = t + 0.2 + r() * 1.3, s = 0.12 + r() * 0.25; polygon(sink, f, [[x - s, -h + 0.075, z], [x, -h + 0.075, z + s * 0.6], [x + s, -h + 0.075, z], [x, -h + 0.075, z - s * 0.6]], [0, 1, 0], straw, [[0, 0], [0.2, 0.1], [0.4, 0], [0.2, -0.1]]); }
  }
}

/** Dressing for one panel. Which panels get what follows from the building's seed, so it never shuffles. */
export function dress(sink: MeshSink, f: Frame, p: Panel, id: number, style: Opening, flags: number, c: Context, d: Dress, ends: { first: boolean; last: boolean }) {
  if (d.level === 0) return;
  const r = seeded(c.look.seed ^ Math.imul(id + 1, 2654435761)), roll = r(), house = seeded(c.look.seed)(), front = (flags & PanelFlag.front) !== 0, down = p.center[1] - c.building.min[1] - 0.4;
  if (p.kind === 'rail') { if (!p.supports.length && !p.furnishing && d.level >= 2) fenceLife(sink, f, p, d, r); return; }
  if (p.kind === 'wall' && !p.outline && !(flags & PanelFlag.indoors)) {
    const door = style.endsWith('Door'), glazed = p.opening && style !== 'none' && !door, burnt = isBurnt(c.building.id, d.level);
    if (glazed && !burnt && roll < [0, 0.1, 0.38, 0.72][d.level] * (p.storey === 0 ? 1.2 : 0.6)) boards(sink, f, p.opening!, -p.half[2], r, d.level === 3);
    if (door && p.opening && front && style !== 'garageDoor' && style !== 'rollDoor') {
      const [x0, , x1] = p.opening, z = -p.half[2], side = r() < 0.5 && x0 + p.half[0] > 0.5 ? x0 - 0.34 : Math.min(x1 + 0.34, p.half[0] - 0.24);
      if (r() < 0.8) chalk(sink, f, side, -p.half[1] + 1.35 + r() * 0.25, z, r);
      // What came out of the door and was not worth carrying.
      if (d.level >= 2 && r() < 0.6) { const n = 2 + Math.floor(r() * 4); for (let i = 0; i < n; i++) thrown({ sink, f, r }, (r() - 0.5) * 5, -down - 0.02, z - 2.6 - r() * 2.6); }
      if (d.level === 3 && r() < 0.34) for (let i = 0; i < 6; i++) thrown({ sink, f, r }, -2.4 + i * 0.95 + (r() - 0.5) * 0.3, -down + (i % 3 === 1 ? 0.55 : 0), z - 4.6 - r() * 0.5);
    }
    if (front && d.level >= 2 && !door && !burnt && house < (d.level === 3 ? 0.75 : 0.4) && roll > 0.6 && p.half[1] > 1.1) {
      const side = p.opening ? (p.half[0] - (p.opening[2] - p.opening[0]) / 2 > 0.7 ? -(p.half[0] - 0.42) : 0) : 0;
      banner(sink, f, side, p.half[1] - 0.2, -p.half[2] - 0.02, side ? 0.72 : Math.min(1.3, p.half[0] * 1.3), p.half[1] * 1.55, d.contingent, r);
    }
    if (d.level === 3 && p.storey === 1 && !front && house > 0.72 && roll < 0.3) scaffold(sink, f, p, down);
    if (d.level >= 2 && p.storey === 0 && front && (ends.first || ends.last) && house > (d.level === 3 ? 0.55 : 0.8)) palisade(sink, f, ends.first ? -p.half[0] : p.half[0], ends.first ? -1 : 1, 3.6, down, r);
  }
  if (p.kind === 'roof' && p.pitch === 0 && !p.outline && d.level >= 2 && Math.min(p.half[0], p.half[2]) > 1.5 && roll < (d.level === 3 ? 0.14 : 0.05)) tent(sink, f, p.half[1], Math.min(p.half[0] - 0.2, 1.8), 1.25, d.contingent);
}
