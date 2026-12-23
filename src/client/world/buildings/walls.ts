import type { Panel } from '../../../shared/city.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { Frame, MeshSink, UV_BASE, box, hex, layerOf, polygon, tube, type Look, type Tint } from './mesh.ts';
import { seeded } from './wounds.ts';

// Service gear, repairs, water marks and old paint on walls. Coordinates are the panel's own: -z is outdoors.

type P2 = [number, number];
const steel: Look = { layer: layerOf('steel'), tint: hex('#8f928f'), dirt: 0.6 }, dark: Look = { layer: layerOf('paint'), tint: hex('#2b2b2b'), dirt: 0.4 }, unit: Look = { layer: layerOf('paint'), tint: hex('#c4c1b6'), dirt: 0.6 };
const mixTint = (a: Tint, b: Tint, t: number): Tint => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Keeps a point on the panel's face, so marks never hang over an edge. */
const hold = (p: Panel, x: number, y: number): P2 => [Math.min(Math.max(x, -p.half[0]), p.half[0]), Math.min(Math.max(y, -p.half[1]), p.half[1])];

/**
 * A soft water mark. The rim is exactly the wall's own colour and texture, so only the darkening shows and it has no edge.
 * `uv` is where the wall's texture starts on this panel.
 */
export function stain(sink: MeshSink, f: Frame, p: Panel, x: number, y: number, z: number, w: number, h: number, strength: number, wall: Look, uv: P2, seed: number, mirror = false) {
  const spots: P2[] = [], base = { first: -1 };
  const r = seeded(seed), n = 12, out = f.direction(0, 0, -1), at = ([a, b]: P2, look: Look) => { spots.push([a, b]); const id = sink.vertex(f.point(a, b, z - 0.004), out, UV_BASE + uv[0] + (mirror ? a : -a), UV_BASE + uv[1] + b, look); if (base.first < 0) base.first = id; return id; };
  // Where the mark was held at the panel's edge some triangles have no width left.
  const face = (i: number, j: number, k: number) => { const [a, b, c] = [spots[i - base.first], spots[j - base.first], spots[k - base.first]]; if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < -1e-5) sink.triangle(i, j, k); };
  const deep: Look = { ...wall, tint: [wall.tint[0] * (1 - strength), wall.tint[1] * (1 - strength * 1.03), wall.tint[2] * (1 - strength * 1.1)], dirt: 0.9 }, half: Look = { ...deep, tint: mixTint(wall.tint, deep.tint, 0.62) };
  const angles = Array.from({ length: n }, (_, i) => (i / n) * Math.PI * 2), wob = angles.map(() => 0.78 + r() * 0.34);
  const rim = angles.map((t, i) => at(hold(p, x + Math.cos(t) * (w / 2) * wob[i], y + Math.sin(t) * (h / 2) * wob[i]), wall)), ring = angles.map((t, i) => at(hold(p, x + Math.cos(t) * (w / 2) * wob[i] * 0.5, y + (Math.sin(t) * 0.55 - 0.08) * (h / 2) * wob[i]), half)), mid = at(hold(p, x, y - h * 0.06), deep);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    // Seen from outside x runs right to left, so this order faces out.
    face(mid, ring[j], ring[i]); face(ring[i], ring[j], rim[j]); face(ring[i], rim[j], rim[i]);
  }
}

/** Fresh render or odd bricks over old damage. */
export function patch(sink: MeshSink, f: Frame, p: Panel, x: number, y: number, z: number, w: number, h: number, look: Look, uv: P2, seed: number) {
  const r = seeded(seed), n = 9, points = Array.from({ length: n }, (_, i): P2 => { const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), k = 0.82 + r() * 0.18, square = 1 / Math.max(Math.abs(c), Math.abs(s)) * 0.86; return hold(p, x + c * (w / 2) * k * square, y + s * (h / 2) * k * square); });
  polygon(sink, f, points.map(([a, b]): Vec3 => [a, b, z - 0.006]), [0, 0, -1], look, points.map(([a, b]) => [-a, b] as P2), { uv });
}

export function blocked(sink: MeshSink, f: Frame, x: number, y: number, z: number, w: number, h: number, arched: boolean, fill: Look, trim: Look, uv: P2) {
  // Drawn proud of the wall by a hair, inside a real frame of lintel, sill and shadowed edge.
  const quad = (x0: number, y0: number, x1: number, y1: number, at: number, look: Look) => polygon(sink, f, [[x1, y0, at], [x0, y0, at], [x0, y1, at], [x1, y1, at]], [0, 0, -1], look, [[-x1, y0], [-x0, y0], [-x0, y1], [-x1, y1]], { uv });
  quad(x - w / 2, y - h / 2, x + w / 2, y + h / 2, z - 0.005, { ...fill, dirt: 0.7 });
  const shade: Look = { ...fill, tint: [fill.tint[0] * 0.4, fill.tint[1] * 0.4, fill.tint[2] * 0.42] };
  quad(x - w / 2, y + h / 2 - 0.035, x + w / 2, y + h / 2, z - 0.007, shade); quad(x - w / 2, y - h / 2, x - w / 2 + 0.018, y + h / 2, z - 0.007, shade); quad(x + w / 2 - 0.018, y - h / 2, x + w / 2, y + h / 2, z - 0.007, shade);
  if (arched) for (let i = 0; i < 9; i++) { const t0 = Math.PI * (i / 9), t1 = Math.PI * ((i + 1) / 9), R = w / 2, S = R + 0.17, at = (t: number, k: number): Vec3 => [x + Math.cos(t) * k, y + h / 2 + Math.sin(t) * k * 0.45, z - 0.03]; polygon(sink, f, [at(t0, R), at(t1, R), at(t1, S), at(t0, S)], [0, 0, -1], trim, [[0, 0], [0.2, 0], [0.2, 0.17], [0, 0.17]]); }
  else box(sink, f, [x - w / 2 - 0.12, y + h / 2, z - 0.025], [x + w / 2 + 0.12, y + h / 2 + 0.19, z], trim, { skip: ['z1'] });
  box(sink, f, [x - w / 2 - 0.07, y - h / 2 - 0.08, z - 0.05], [x + w / 2 + 0.07, y - h / 2, z], trim, { skip: ['z1'] });
}

export function louvre(sink: MeshSink, f: Frame, x: number, y: number, z: number, w: number, h: number, look: Look, far: boolean) {
  box(sink, f, [x - w / 2, y - h / 2, z - 0.03], [x + w / 2, y + h / 2, z], far ? steel : dark, { skip: ['z1'] });
  if (!far) for (let i = 0; i < Math.round(h / 0.07); i++) box(sink, f, [x - w / 2 + 0.02, y - h / 2 + 0.02 + i * 0.07, z - 0.055], [x + w / 2 - 0.02, y - h / 2 + 0.045 + i * 0.07, z - 0.03], { ...look, layer: layerOf('steel') }, { skip: ['z1', 'x0', 'x1'] });
}

/** A riser from the ground, a run along the wall, boxes where they meet, and cable that was never tidied. */
export function conduit(sink: MeshSink, f: Frame, x: number, y: number, z: number, up: number, run: number, seed: number) {
  const r = seeded(seed), d = z - 0.045;
  for (let i = 0; i < 2 + (seed % 2); i++) tube(sink, f, [x + i * 0.055, y, d], [x + i * 0.055, y + up * (i ? 0.7 : 1), d], i ? 0.013 : 0.021, steel, 6, false);
  box(sink, f, [x - 0.16, y + 1.15, z - 0.17], [x + 0.2, y + 1.75, z], { ...steel, tint: hex('#a7aaa5') }, { skip: ['z1'] });
  box(sink, f, [x + 0.28, y + 1.25, z - 0.1], [x + 0.5, y + 1.6, z], steel, { skip: ['z1'] });
  const top = y + up * 0.7;
  tube(sink, f, [x + 0.055, top, d], [x + run, top - 0.02, d], 0.013, steel, 6, false);
  for (let i = 1; i < 5; i++) box(sink, f, [x + (run * i) / 5 - 0.02, top - 0.035, z - 0.065], [x + (run * i) / 5 + 0.02, top + 0.025, z], steel, { skip: ['z1'] });
  let a: Vec3 = [x + run, top, d];
  for (let i = 1; i <= 4; i++) { const b: Vec3 = [x + run - (run * 0.6 * i) / 4, top + 0.35 - Math.sin((i / 4) * Math.PI) * (0.1 + r() * 0.12), z - 0.03]; tube(sink, f, a, b, 0.007, dark, 4, false); a = b; }
}

export function gasMeters(sink: MeshSink, f: Frame, x: number, y: number, z: number, wide: number, h: number, deep: number) {
  const n = Math.max(1, Math.round(wide / 0.42)), pipe: Look = { ...steel, tint: hex('#b6a53e'), dirt: 0.7 }, low = y + 0.3, d = z - deep * 0.55;
  tube(sink, f, [x - wide / 2, low, d], [x + wide / 2, low, d], 0.028, pipe, 7);
  for (let i = 0; i < n; i++) {
    const s = x - wide / 2 + (i + 0.5) * (wide / n);
    tube(sink, f, [s - 0.09, low, d], [s - 0.09, low + 0.3, d], 0.017, pipe, 6, false); tube(sink, f, [s + 0.09, low + 0.25, d], [s + 0.09, low + 0.62, d], 0.017, pipe, 6, false); tube(sink, f, [s + 0.09, low + 0.62, d], [s + 0.09, low + 0.62, z], 0.017, pipe, 6, false);
    box(sink, f, [s - 0.14, low + 0.12, d - 0.1], [s + 0.14, low + 0.36, d + 0.08], unit); tube(sink, f, [s, low + 0.24, d - 0.13], [s, low + 0.24, d - 0.1], 0.07, steel, 12);
  }
  tube(sink, f, [x - wide / 2, y, d], [x - wide / 2, low, d], 0.028, pipe, 7, false);
  void h;
}

export function splitUnit(sink: MeshSink, f: Frame, x: number, y: number, z: number, w: number, h: number, count: number, far: boolean) {
  for (let k = 0; k < count; k++) {
    const y0 = y + k * (h + 0.28), d = z - 0.12;
    box(sink, f, [x - w / 2, y0, d - 0.32], [x + w / 2, y0 + h, d], unit);
    if (far) continue;
    for (const s of [-1, 1]) { box(sink, f, [x + s * w * 0.36 - 0.02, y0 - 0.05, z - 0.46], [x + s * w * 0.36 + 0.02, y0, z], steel); box(sink, f, [x + s * w * 0.36 - 0.02, y0 - 0.34, z - 0.04], [x + s * w * 0.36 + 0.02, y0, z], steel); }
    tube(sink, f, [x - w * 0.13, y0 + h / 2, d - 0.335], [x - w * 0.13, y0 + h / 2, d - 0.32], h * 0.4, dark, 16);
    for (let i = 0; i < 5; i++) box(sink, f, [x - w * 0.13 - h * 0.38, y0 + h * 0.18 + i * h * 0.15, d - 0.345], [x - w * 0.13 + h * 0.38, y0 + h * 0.18 + i * h * 0.15 + 0.012, d - 0.335], unit);
    tube(sink, f, [x + w * 0.42, y0 + 0.1, z - 0.06], [x + w * 0.42, y0 + h + 0.6, z - 0.06], 0.028, unit, 6, false);
  }
}

export function hood(sink: MeshSink, f: Frame, x: number, y: number, z: number, w: number, d: number, trim: Look) {
  box(sink, f, [x - w / 2, y, z - d], [x + w / 2, y + 0.07, z], { ...trim, layer: layerOf('seamMetal'), dirt: 0.6 });
  for (const s of [-1, 1]) tube(sink, f, [x + s * (w / 2 - 0.05), y + 0.02, z - d + 0.05], [x + s * (w / 2 - 0.05), y + 0.55, z], 0.012, steel, 5, false);
  box(sink, f, [x - 0.09, y - 0.13, z - 0.14], [x + 0.09, y - 0.02, z], dark); box(sink, f, [x - 0.07, y - 0.145, z - 0.12], [x + 0.07, y - 0.13, z - 0.02], { layer: 0, tint: hex('#ffe2b0'), glow: 0.8 });
}

export function bars(sink: MeshSink, f: Frame, x: number, y: number, z: number, w: number, h: number) {
  for (const s of [-1, 1]) box(sink, f, [x - w / 2, y + (s * h) / 2 - 0.012, z - 0.07], [x + w / 2, y + (s * h) / 2 + 0.012, z - 0.045], dark);
  for (let i = 0; i <= Math.round(w / 0.12); i++) { const s = x - w / 2 + (w * i) / Math.round(w / 0.12); tube(sink, f, [s, y - h / 2, z - 0.057], [s, y + h / 2, z - 0.057], 0.008, dark, 4, false); }
}

/** The part of a convex shape inside a rectangle. */
function cut(points: P2[], x0: number, y0: number, x1: number, y1: number): P2[] {
  let out = points;
  for (const [axis, limit, sign] of [[0, x0, 1], [0, x1, -1], [1, y0, 1], [1, y1, -1]] as const) {
    const from = out;
    out = [];
    from.forEach((a, i) => { const b = from[(i + 1) % from.length], da = (a[axis] - limit) * sign, db = (b[axis] - limit) * sign; if (da >= 0) out.push(a); if (da >= 0 !== db >= 0) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } });
  }
  return out;
}

const disc = (x: number, y: number, r: number, n = 14, squash = 1): P2[] => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * Math.PI * 2) * r, y + Math.sin((i / n) * Math.PI * 2) * r * squash]);

/** Local pictures as flat shapes, back to front, in metres from the lower left corner. */
function painting(w: number, h: number, seed: number): { shape: P2[]; color: string }[] {
  const r = seeded(seed * 131 + 7), out: { shape: P2[]; color: string }[] = [], add = (shape: P2[], color: string) => out.push({ shape, color });
  const band = (y0: (t: number) => number, color: string, n = 16) => { for (let i = 0; i < n; i++) { const a = (w * i) / n, b = (w * (i + 1)) / n; add([[a, 0], [b, 0], [b, y0((i + 1) / n)], [a, y0(i / n)]], color); } };
  const kind = seed % 4;
  if (kind === 0) {
    // The river: sun, bluffs, cypress knees, turtles in green water.
    add([[0, 0], [w, 0], [w, h], [0, h]], '#e3b98a'); add(disc(w * (0.25 + r() * 0.5), h * 0.62, h * 0.24, 18), '#d9713f');
    band((t) => h * (0.52 + 0.1 * Math.sin(t * 7 + seed)), '#8f9a6c'); band((t) => h * (0.42 + 0.07 * Math.sin(t * 11 + 2)), '#5f7350'); band((t) => h * (0.33 + 0.02 * Math.sin(t * 20)), '#3f8a86'); band((t) => h * (0.2 + 0.03 * Math.sin(t * 14 + 1)), '#2f6f78'); band((t) => h * (0.08 + 0.025 * Math.sin(t * 17 + 3)), '#245560');
    for (let i = 0; i < 4; i++) { const x = w * (0.08 + r() * 0.84), t = 0.09 + r() * 0.08; add([[x - t * 2.2, h * 0.28], [x + t * 2.2, h * 0.28], [x + t, h * 0.48], [x - t, h * 0.48]], '#6b4a38'); add([[x - t, h * 0.48], [x + t, h * 0.48], [x + t * 0.7, h], [x - t * 0.7, h]], '#6b4a38'); }
    for (let i = 0; i < 3; i++) { const x = w * (0.1 + r() * 0.8), y = h * (0.08 + r() * 0.1); add(disc(x, y, 0.2, 10, 0.62), '#6f7f3c'); add(disc(x + 0.24, y + 0.03, 0.07, 8), '#a8a85a'); }
  } else if (kind === 1) {
    // Hard-edged blocks in desert colours.
    add([[0, 0], [w, 0], [w, h], [0, h]], '#e0d2b4'); const colors = ['#c4552e', '#d9a03c', '#2f6f78', '#7a2f3a', '#3f4a5c', '#8fa08f'], s = h / 2;
    for (let i = 0; i * s < w + s; i++) for (let j = 0; j < 2; j++) { const x = i * s, y = j * s, c = colors[Math.floor(r() * 6)]; if (r() < 0.8) add(r() < 0.5 ? [[x, y], [x + s, y], [x + s, y + s]] : [[x, y], [x + s, y + s], [x, y + s]], c); if (r() < 0.25) add(disc(x + s / 2, y + s / 2, s * 0.28), colors[Math.floor(r() * 6)]); }
  } else if (kind === 2) {
    // A blind salamander the length of the wall, white on spring blue.
    add([[0, 0], [w, 0], [w, h], [0, h]], '#256a78'); band((t) => h * (0.16 + 0.05 * Math.sin(t * 9 + seed)), '#1c4f5c'); for (let i = 0; i < 26; i++) add(disc(r() * w, r() * h, 0.03 + r() * 0.07, 8), '#6fb0b4');
    const n = 18, y = (t: number) => h * (0.5 + 0.16 * Math.sin(t * 6.5 + 0.5)), wide = (t: number) => h * 0.15 * Math.sin(Math.min(t * 1.25 + 0.12, 1) * Math.PI) ** 0.6 + 0.02; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, x0 = w * (0.1 + a * 0.8), x1 = w * (0.1 + b * 0.8); add([[x0, y(a) - wide(a)], [x1, y(b) - wide(b)], [x1, y(b) + wide(b)], [x0, y(a) + wide(a)]], '#ecdccb'); }
    for (const t of [0.28, 0.62]) for (const s of [-1, 1]) { const x = w * (0.1 + t * 0.8), y0 = y(t); add([[x, y0], [x + 0.07, y0], [x + 0.3, y0 + s * h * 0.3], [x + 0.24, y0 + s * h * 0.3]], '#ecdccb'); } add(disc(w * 0.1, y(0) , h * 0.13, 12, 0.7), '#ecdccb'); for (let i = 0; i < 5; i++) add([[w * 0.14 + i * 0.03, y(0.05)], [w * 0.16 + i * 0.03, y(0.05)], [w * 0.17 + i * 0.07, y(0.05) + h * 0.24]], '#c4453c');
  } else {
    // Striped evening sky with prickly pear and bluebonnets.
    const sky = ['#3f3a5c', '#7a3f5c', '#b8505a', '#d9713f', '#e3a04c', '#ecc77a']; sky.forEach((c, i) => add([[0, h * (1 - (i + 1) / 6)], [w, h * (1 - (i + 1) / 6)], [w, h * (1 - i / 6)], [0, h * (1 - i / 6)]], c)); band((t) => h * (0.22 + 0.06 * Math.sin(t * 5 + seed)), '#4f5a3c');
    for (let i = 0; i < Math.round(w / 1.6); i++) { const x = r() * w, s = 0.26 + r() * 0.2; add(disc(x, h * 0.26, s, 10, 1.3), '#6f8a5c'); add(disc(x + s * 0.8, h * 0.26 + s * 1.3, s * 0.7, 10, 1.3), '#7f9a68'); add(disc(x - s * 0.7, h * 0.26 + s * 1.2, s * 0.65, 10, 1.3), '#7f9a68'); }
    for (let i = 0; i < w * 5; i++) { const x = r() * w, y = r() * h * 0.17; add(disc(x, y + 0.08, 0.045, 6, 1.9), '#4a5aa8'); }
  }
  return out;
}

/** The share of a mural that falls on this panel. (x, y) is the mural's middle in the panel's space. */
export function mural(sink: MeshSink, f: Frame, p: Panel, x: number, y: number, z: number, w: number, h: number, seed: number, wall: Look) {
  const flip = (a: number) => x + w / 2 - a, y0 = y - h / 2, r = seeded(seed), fade = 0.12 + r() * 0.2;
  painting(w, h, seed).forEach(({ shape, color }, k) => {
    const piece = cut(shape.map(([a, b]): P2 => [flip(a), y0 + b]), -p.half[0], -p.half[1], p.half[0], p.half[1]);
    if (piece.length < 3) return;
    // Painted on the wall itself: its texture shows, and years of sun have pulled the colours toward it.
    const look: Look = { layer: wall.layer, tint: mixTint(hex(color), wall.tint, fade), dirt: 0.45 };
    polygon(sink, f, piece.map(([a, b]): Vec3 => [a, b, z - 0.004 - k * 0.00012]), [0, 0, -1], look, piece.map(([a, b]) => [-a, b] as P2));
  });
}
