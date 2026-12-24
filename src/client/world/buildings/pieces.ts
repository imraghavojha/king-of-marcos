import * as THREE from 'three/webgpu';
import type { Shape } from './chunks.ts';
import { seeded } from './wounds.ts';

// The shapes loose pieces of buildings are made of, one metre across and stretched to size. Each vertex may carry a colour of its own
// (`own`: rgb and how much of it), so a broken edge shows what is inside and not the paint of the face.

type Own = readonly [r: number, g: number, b: number, share: number];
const GYPSUM: Own = [0.5, 0.475, 0.43, 0.85], FRESH: Own = [0.36, 0.235, 0.13, 0.8], MORTAR: Own = [0.34, 0.31, 0.275, 0.6], NONE: Own = [0, 0, 0, 0];
const TIMBER: Own = [0.27, 0.185, 0.11, 1], WHITE: Own = [0.56, 0.55, 0.52, 1], PAPER: Own = [0.17, 0.23, 0.21, 0.85], DARK: Own = [0.03, 0.03, 0.03, 1];

/** Each shape has some variants, so that no heap shows the same outline twice in a row. */
export const VARIANTS: Record<Shape, number> = { block: 1, rough: 1, board: 2, flake: 5, shard: 1, brick: 1, courses: 1, crumb: 1, frame: 1, room: 1 };

const paint = (g: THREE.BufferGeometry, pick: (nx: number, ny: number, nz: number) => Own): THREE.BufferGeometry => {
  const flat = g.index ? g.toNonIndexed() : g, n = flat.attributes.normal, own = new Float32Array(n.count * 4);
  for (let i = 0; i < n.count; i++) own.set(pick(n.getX(i), n.getY(i), n.getZ(i)), i * 4);
  flat.setAttribute('own', new THREE.BufferAttribute(own, 4));
  flat.deleteAttribute('uv');
  return flat;
};
const box = (x: number, y: number, z: number, w: number, h: number, d: number, own: Own) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), () => own);
const sheet = (line: readonly (readonly [number, number])[], z0: number, z1: number, face: Own, edge: Own) => {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(line.map(([x, y]) => new THREE.Vector2(x, y))), { depth: z1 - z0, bevelEnabled: false }).translate(0, 0, z0);
  return paint(g, (_, __, nz) => (Math.abs(nz) > 0.5 ? face : edge));
};
function join(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'own'] as const) {
    const size = name === 'own' ? 4 : 3, data = new Float32Array(parts.reduce((n, p) => n + p.attributes[name].count * size, 0)); let at = 0;
    for (const p of parts) { data.set(p.attributes[name].array as Float32Array, at); at += p.attributes[name].count * size; }
    out.setAttribute(name, new THREE.BufferAttribute(data, size));
  }
  return out;
}

/** Roughly a rectangle, so that neighbours still fit, but broken by hand: crumbled corners, bites, a long clean stretch here and there. */
function ragged(r: () => number, w = 1, h = 1): [number, number][] {
  const out: [number, number][] = [];
  for (let side = 0; side < 4; side++) {
    const clean = r() < 0.3, n = clean ? 2 : 5;
    let drift = r() * 0.03;
    for (let k = 0; k < n; k++) {
      const t = -0.5 + (k + 0.25 + r() * 0.5) / n, bite = !clean && r() < 0.24 ? 0.05 + r() * 0.08 : 0;
      drift = Math.min(0.07, Math.max(0, drift + (r() - 0.5) * 0.05));
      const u = Math.max(-0.47, Math.min(0.47, t)), o = 0.5 - drift - bite - (Math.abs(u) > 0.36 ? r() * 0.05 : 0);
      out.push(side === 0 ? [u * w, -o * h] : side === 1 ? [o * w, u * h] : side === 2 ? [-u * w, o * h] : [-o * w, -u * h]);
    }
  }
  return out;
}

/** How a sheet of board breaks: some edges are still the ones from the factory, dead straight, the others run in steps and points. Corners, and which of the sides after them are clean. */
const SHEETS: readonly (readonly [line: readonly (readonly [number, number])[], clean: readonly number[]])[] = [
  [[[-0.5, -0.5], [0.5, -0.5], [0.46, 0.16], [0.1, 0.5], [-0.5, 0.34]], [0, 4]],
  [[[-0.5, -0.5], [0.4, -0.46], [0.5, -0.2], [-0.16, 0.5], [-0.5, 0.5]], [3, 4]],
  [[[-0.5, -0.4], [0.5, -0.5], [0.46, -0.04], [0.02, 0.06], [-0.04, 0.5], [-0.5, 0.5]], [4, 5]],
  [[[-0.5, -0.22], [0.36, -0.5], [0.5, 0.2], [-0.5, 0.5]], [3]],
  [[[-0.46, -0.44], [-0.06, -0.5], [0.06, -0.14], [0.24, -0.48], [0.5, -0.3], [0.5, 0.5], [-0.5, 0.5]], [4, 5]],
];
/** What lies between two corners along a break: halved twice or three times, each time off to one side, less and less. */
function crack(r: () => number, a: readonly [number, number], b: readonly [number, number], off = 0.13): [number, number][] {
  const go = (p: readonly [number, number], q: readonly [number, number], by: number, depth: number): [number, number][] => {
    const dx = q[0] - p[0], dy = q[1] - p[1];
    if (!depth || Math.hypot(dx, dy) < 0.2) return [];
    const t = 0.3 + r() * 0.4, o = (r() - 0.62) * 2 * by, m: [number, number] = [Math.max(-0.5, Math.min(0.5, p[0] + dx * t + dy * o)), Math.max(-0.5, Math.min(0.5, p[1] + dy * t - dx * o))];
    return [...go(p, m, by * 1.15, depth - 1), m, ...go(m, q, by * 1.15, depth - 1)];
  };
  return go(a, b, off, 3);
}

export function shape(name: Shape, variant = 0): THREE.BufferGeometry {
  const r = seeded(name.length * 977 + variant * 4051);
  switch (name) {
    case 'block': return paint(new THREE.BoxGeometry(1, 1, 1), () => NONE);
    case 'rough': case 'brick': {
      // A cube cut into 2 x 2 faces, corners knocked in, flat shaded. A brick only loses a little at its corners.
      const parts = name === 'brick' ? 1 : 2, k0 = name === 'brick' ? 0.3 : 1, g = new THREE.BoxGeometry(1, 1, 1, parts, parts, parts), p = g.attributes.position, moved = new Map<string, [number, number, number]>();
      for (let i = 0; i < p.count; i++) {
        const c = [p.getX(i), p.getY(i), p.getZ(i)], key = c.map((v) => v.toFixed(2)).join(), edges = c.filter((v) => Math.abs(v) > 0.4).length;
        let v = moved.get(key);
        if (!v) { const k = 1 - k0 * (edges === 3 ? 0.12 + r() * 0.26 : edges === 2 ? r() * 0.16 : -r() * 0.05); moved.set(key, (v = [c[0] * k, c[1] * k, c[2] * k])); }
        p.setXYZ(i, ...v);
      }
      const flat = g.toNonIndexed(); flat.computeVertexNormals();
      return paint(flat, (_, __, nz) => (name === 'brick' && Math.abs(nz) < 0.5 ? [...MORTAR.slice(0, 3), 0.3] as unknown as Own : NONE));
    }
    case 'board': {
      // Snapped across the grain: a few long splinters at both ends, clean edges along it.
      const line: [number, number][] = [];
      for (const end of [-1, 1]) for (let k = 0; k <= 6; k++) { const long = r() < 0.3; line.push([end * (k / 6 - 0.5) * -1, end * (0.5 - (long ? 0 : 0.012 + r() * 0.04))]); }
      return paint(new THREE.ExtrudeGeometry(new THREE.Shape(line.map(([x, y]) => new THREE.Vector2(x, y))), { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5), (_, ny) => (Math.abs(ny) > 0.35 ? FRESH : NONE));
    }
    case 'flake': {
      const [line, clean] = SHEETS[variant], edge = line.flatMap((a, i) => [a, ...(clean.includes(i) ? [] : crack(r, a, line[(i + 1) % line.length]))]), core = sheet(edge, -0.5, 0.46, NONE, GYPSUM);
      if (variant % 2) return core;
      // The paper on its face tore somewhere else than the board behind it.
      const paper = line.map(([x, y], i): [number, number] => { const k = clean.includes(i) || clean.includes((i + line.length - 1) % line.length) ? 1 : 0.9 + r() * 0.17; return [x * k, y * k]; });
      return join([core, sheet(paper.flatMap((a, i) => [a, ...(clean.includes(i) ? [] : crack(r, a, paper[(i + 1) % paper.length], 0.17).filter((_, k) => k % 2))]), 0.46, 0.5, NONE, NONE)]);
    }
    case 'courses':
      // Three courses, each set off by half a brick.
      return sheet([[-0.46, -0.5], [0.29, -0.5], [0.31, -0.17], [0.5, -0.17], [0.48, 0.17], [0.24, 0.17], [0.22, 0.5], [-0.5, 0.48], [-0.5, 0.17], [-0.27, 0.17], [-0.25, -0.17], [-0.46, -0.17]], -0.5, 0.5, NONE, MORTAR);
    case 'shard': return sheet([[-0.5, -0.38], [0.36, -0.5], [0.5, 0.16], [-0.12, 0.5]], -0.5, 0.5, NONE, NONE);
    case 'crumb': {
      const g = new THREE.IcosahedronGeometry(0.5, 0), p = g.attributes.position, moved = new Map<string, number>();
      for (let i = 0; i < p.count; i++) { const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(2)).join(); let k = moved.get(key); if (!k) moved.set(key, (k = 0.65 + r() * 0.5)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
      g.computeVertexNormals();
      return paint(g, () => NONE);
    }
    case 'frame': {
      // The lower corner of a window with what was left of the wall round it: 1.3 by 1.5 by 0.16 m.
      const wall: [number, number][] = [[-0.6, -0.72], [-0.2, -0.75], [0.12, -0.66], [0.48, -0.74], [0.65, -0.55], [0.6, -0.3], [-0.2, -0.3], [-0.2, 0.52], [-0.31, 0.7], [-0.44, 0.6], [-0.55, 0.74], [-0.65, 0.42], [-0.58, 0.1], [-0.65, -0.3]];
      return join([
        sheet(wall, -0.08, -0.05, NONE, FRESH), sheet(wall.map(([x, y]) => [x * 0.94 + 0.01, y * 0.95]), 0.055, 0.07, [...GYPSUM.slice(0, 3), 0.9] as unknown as Own, GYPSUM),
        box(-0.56, 0, 0, 0.042, 1.3, 0.1, TIMBER), box(-0.24, -0.02, 0, 0.042, 1.36, 0.1, TIMBER), box(0.1, -0.36, 0, 0.98, 0.042, 0.1, TIMBER),
        box(-0.165, 0.12, -0.01, 0.07, 0.86, 0.16, WHITE), box(0.2, -0.265, -0.01, 0.8, 0.07, 0.16, WHITE), box(0.22, -0.31, -0.1, 0.92, 0.035, 0.07, WHITE), box(0.24, 0.02, 0, 0.035, 0.5, 0.04, WHITE),
      ]).scale(1 / 1.3, 1 / 1.5, 1 / 0.16);
    }
    case 'room': {
      // Out of a living room: papered board with its skirting and a socket, still nailed to two studs. 1.2 by 1.4 by 0.13 m.
      const line = ragged(r, 1.18, 1.38).map(([x, y]): [number, number] => [x, Math.max(y, -0.66)]), parts = [sheet(line, 0.044, 0.056, NONE, GYPSUM)];
      for (let k = 0; k < 5; k++) { const x = -0.44 + k * 0.22, top = 0.3 + r() * 0.2, low = -0.5 + r() * 0.06; parts.push(box(x, (top + low) / 2, 0.0575, 0.085, top - low, 0.003, PAPER)); }
      parts.push(box(0, -0.6, 0.06, 1.0, 0.1, 0.018, WHITE), box(0.21, -0.36, 0.06, 0.075, 0.12, 0.012, WHITE));
      for (const y of [-0.335, -0.385]) for (const x of [0.198, 0.222]) parts.push(box(x, y, 0.0665, 0.006, 0.018, 0.002, DARK));
      parts.push(box(-0.33, 0.04, 0, 0.042, 1.3, 0.09, TIMBER), box(0.11, -0.08, 0, 0.042, 1.14, 0.09, TIMBER));
      return join(parts).scale(1 / 1.2, 1 / 1.4, 1 / 0.13);
    }
  }
}
