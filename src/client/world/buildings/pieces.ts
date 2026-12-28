import * as THREE from 'three/webgpu';
import type { Shape } from './chunks.ts';
import { seeded } from './wounds.ts';

// The shapes loose pieces of buildings are made of, one metre across and stretched to size. Each vertex may carry a colour of its own
// (`own`: rgb and how much of it), so a broken edge shows what is inside and not the paint of the face.

type Own = readonly [r: number, g: number, b: number, share: number];
const GYPSUM: Own = [0.5, 0.475, 0.43, 0.85], FRESH: Own = [0.36, 0.235, 0.13, 0.8], MORTAR: Own = [0.34, 0.31, 0.275, 0.6], NONE: Own = [0, 0, 0, 0];
const TIMBER: Own = [0.27, 0.185, 0.11, 1], WHITE: Own = [0.56, 0.55, 0.52, 1], PAPER: Own = [0.17, 0.23, 0.21, 0.85], DARK: Own = [0.03, 0.03, 0.03, 1], LACQUER: Own = [0.44, 0.43, 0.4, 0.9], TUBE: Own = [0.62, 0.63, 0.6, 1], CLOTH: Own = [0.075, 0.09, 0.115, 0.95];
/** Only what is broken stone has this share: by it the material knows where stones stick out (debris.ts). */
export const STONY = 0.87;
/** Fresh breaks in stone and concrete lie deep and are darker than any face, and a bar in them has rusted. */
const BREAK: Own = [0.125, 0.115, 0.1, STONY], BACK: Own = [0.21, 0.2, 0.18, 0.6], RUST: Own = [0.13, 0.062, 0.034, 1], EDGE: Own = [0.2, 0.19, 0.18, 0.6];

/** Each shape has some variants, so that no heap shows the same outline twice in a row. */
export const VARIANTS: Record<Shape, number> = { block: 3, rough: 7, slab: 3, board: 4, flake: 5, shard: 2, brick: 3, courses: 2, crumb: 3, frame: 1, room: 1, lamp: 1, chair: 1 };
/** From this variant on `rough` is cheap: a lump no longer than a hand shows its outline and nothing more. */
export const SMALL_ROUGH = 4;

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

// Discard the least area first. Keep the original order and concave corners.
function simplify(outline: readonly (readonly [number, number])[], limit: number) {
  const keep = outline.map((_, i) => i);
  while (keep.length > limit) {
    let at = 0, best = Infinity;
    for (let i = 0, n = keep.length; i < n; i++) {
      const [x, y] = outline[keep[i]], [a, b] = outline[keep[(i + n - 1) % n]], [c, d] = outline[keep[(i + 1) % n]];
      const area = Math.abs((a - x) * (d - y) - (b - y) * (c - x));
      if (area < best) { best = area; at = i; }
    }
    keep.splice(at, 1);
  }
  return keep;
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

/** Triangles with one normal each. `own` is asked once for each, so that no two facets of a break are quite the same. */
function facets(list: (readonly [a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, own: Own])[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(), position = new Float32Array(list.length * 9), own = new Float32Array(list.length * 12);
  list.forEach(([a, b, c, o], i) => { [a, b, c].forEach((p, k) => { p.toArray(position, i * 9 + k * 3); own.set(o, i * 12 + k * 4); }); });
  g.setAttribute('position', new THREE.BufferAttribute(position, 3)); g.computeVertexNormals(); g.setAttribute('own', new THREE.BufferAttribute(own, 4));
  return g;
}
/** Stubs of steel that stick out of a break, bent. */
function steel(r: () => number, bars: number, out: Parameters<typeof facets>[0][number][]) {
  // Steel is as thick as a finger however large the piece: about 0.6 by 0.5 by 0.25 m.
  for (let b = 0; b < bars; b++) {
    const long = b % 2, u = -0.3 + (0.6 * (b + 0.5)) / bars + (r() - 0.5) * 0.12, z = (r() - 0.5) * 0.4, side = r() < 0.5 ? -1 : 1, far = 0.62 + r() * 0.3, bend = (r() - 0.6) * 0.5;
    const at = (o: number, i: number, dz: number) => { const e = (i / 4) * 6.283, w = u + 0.014 * Math.cos(e), t = z + dz + 0.036 * Math.sin(e); return long ? new THREE.Vector3(side * o, w, t) : new THREE.Vector3(w, side * o, t); };
    for (const [o0, o1, z0, z1] of [[0.3, (0.45 + far) / 2, 0, bend * 0.2], [(0.45 + far) / 2, far, bend * 0.2, bend]]) for (let i = 0; i < 4; i++) {
      const p = at(o0, i, z0), q = at(o0, i + 1, z0), s = at(o1, i + 1, z1), t = at(o1, i, z1), turned = (side > 0) === !!long;
      out.push(turned ? [p, q, s, RUST] : [p, s, q, RUST], turned ? [p, s, t, RUST] : [p, t, s, RUST]);
    }
  }
}
/**
 * A lump out of a wall or a floor, thin along z: an uneven outline, both faces still flat but smaller than the middle, and between them the
 * break, which has crumbled. `slant`: how far the break leans, so that one face is larger than the other. `bars`: stubs that stick out.
 */
function lump(r: () => number, corners: number, slant: number, bars = 0): THREE.BufferGeometry {
  const turn = r() * 6.28, ring = (z: number, k: number, loose: number, deep = 0) => Array.from({ length: corners }, (_, i) => {
    const a = turn + ((i + spread[i]) / corners) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), out = (0.5 / Math.max(Math.abs(c), Math.abs(s))) * (1 - bite[i]) * k * (1 - r() * loose);
    return new THREE.Vector3(c * out, s * out, z + (r() - 0.5) * deep);
  });
  const spread = Array.from({ length: corners }, () => (r() - 0.5) * 0.95), bite = Array.from({ length: corners }, () => (r() < 0.36 ? 0.14 + r() * 0.24 : r() * 0.06));
  const rings = [ring(-0.5, 0.97 - slant * r(), 0.24), ring((r() - 0.5) * 0.3, 1, 0.04, 0.62), ring(0.5, 0.99, 0.2)], out: Parameters<typeof facets>[0][number][] = [];
  const broken = (): Own => { const k = 0.7 + r() * 0.6; return [BREAK[0] * k, BREAK[1] * k, BREAK[2] * k, BREAK[3]]; };
  for (let j = 0; j < 2; j++) for (let i = 0; i < corners; i++) { const n = (i + 1) % corners, a = rings[j][i], b = rings[j][n], c = rings[j + 1][n], d = rings[j + 1][i]; out.push([a, b, c, broken()], [a, c, d, broken()]); }
  for (const [k, list] of [rings[0], rings[2]].entries()) for (let i = 2; i < corners; i++) out.push(k ? [list[0], list[i - 1], list[i], NONE] : [list[0], list[i], list[i - 1], NONE]);
  steel(r, bars, out);
  return facets(out);
}
/**
 * The same for a piece one stands next to. The outline is a polygon that has been chewed: every side runs in small steps, the rims of both faces
 * have crumbled away in bites, and the break between them is a rough slope of many small facets. One face kept its paint, the other is bare.
 */
function boulder(r: () => number, corners: number, slant: number, bars = 0, across = 15, depth = false): THREE.BufferGeometry {
  const turn = r() * 6.28, points = Array.from({ length: corners }, (_, i) => {
    const a = turn + ((i + (r() - 0.5) * 0.9) / corners) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), out = (0.5 / Math.max(Math.abs(c), Math.abs(s))) * (r() < 0.36 ? 0.86 - r() * 0.24 : 1 - r() * 0.06);
    return [c * out, s * out] as const;
  });
  // Along the outline by equal steps of angle, so that the rings lie over each other.
  const outline = Array.from({ length: across }, (_, k) => {
    const a = ((k + (r() - 0.5) * 0.5) / across) * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a);
    let best = 0.3;
    for (let i = 0; i < corners; i++) { const [ax, ay] = points[i], [bx, by] = points[(i + 1) % corners], ex = bx - ax, ey = by - ay, den = dx * ey - dy * ex; if (Math.abs(den) < 1e-6) continue; const t = (ax * ey - ay * ex) / den, u = (ax * dy - ay * dx) / den; if (t > 0 && u >= -0.001 && u <= 1.001) best = Math.max(best, t); }
    return [dx * best, dy * best] as const;
  });
  const lean = Array.from({ length: across }, () => slant * (0.5 + r())), chip = [0, 1].map(() => Array.from({ length: across }, () => (r() < 0.3 ? 0.08 + r() * 0.16 : 0.015 + r() * 0.045)));
  const ring = (z: number, inset: (k: number) => number, loose: number, deep: number) => outline.map(([x, y], k) => { const m = 1 - inset(k) - lean[k] * (0.5 - z) - r() * loose; return new THREE.Vector3(x * m, y * m, z + (r() - 0.5) * deep); });
  const rings = [ring(-0.5, (k) => chip[0][k], 0.02, 0), ring(-0.32, () => 0, 0.09, 0.2), ring(0.04, () => 0, 0.13, 0.3), ring(0.34, () => 0, 0.08, 0.18), ring(0.5, (k) => chip[1][k], 0.02, 0)];
  if (depth) {
    // Keep the two outside shoulders of the break. Remove the least bend on
    // both rings together so adjacent sides still share an edge.
    const keep = simplify(outline, 11);
    const sides: Parameters<typeof facets>[0][number][] = [];
    const [front, back] = [0, 4].map(j => keep.map(i => {
      const v = rings[j][i].clone().lerp(rings[j === 0 ? 1 : 3][i], 0.6);
      v.z = j === 0 ? -0.48 : 0.48;
      return v;
    }));
    const lo = new THREE.Vector3(0, 0, -0.48), hi = new THREE.Vector3(0, 0, 0.48);
    for (let i = 0; i < keep.length; i++) {
      const n = (i + 1) % keep.length;
      sides.push([front[i], front[n], back[n], NONE], [front[i], back[n], back[i], NONE],
        [lo, front[n], front[i], NONE], [hi, back[i], back[n], NONE]);
    }
    return facets(sides);
  }
  const out: Parameters<typeof facets>[0][number][] = [], broken = (): Own => { const k = 0.62 + r() * 0.7; return [BREAK[0] * k, BREAK[1] * k, BREAK[2] * k, BREAK[3]]; };
  for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < across; i++) {
    const n = (i + 1) % across, a = rings[j][i], b = rings[j][n], c = rings[j + 1][n], d = rings[j + 1][i];
    if (r() < 0.5) out.push([a, b, c, broken()], [a, c, d, broken()]); else out.push([a, b, d, broken()], [b, c, d, broken()]);
  }
  for (const [k, list] of [rings[0], rings[4]].entries()) {
    // No face is whole: towards the rim its skin has come off in scales, and there one looks at stones a finger deeper.
    const z = k ? 0.5 : -0.5, middle = new THREE.Vector3(0, 0, z), inner = list.map((p) => { const m = 0.5 + r() * 0.36; return new THREE.Vector3(p.x * m, p.y * m, z * (1 - r() * 0.05)); });
    let off = r() < 0.5;
    for (let i = 0; i < across; i++) {
      const n = (i + 1) % across, face = k ? NONE : BACK; if (r() < 0.4) off = !off;
      const rim = off ? broken() : face, push = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, o: Own) => out.push(k ? [a, b, c, o] : [a, c, b, o]);
      push(inner[i], list[i], list[n], rim); push(inner[i], list[n], inner[n], off && r() < 0.7 ? rim : face); push(middle, inner[i], inner[n], face);
    }
  }
  steel(r, bars, out);
  return facets(out);
}
/** Sheet metal, a rail or a bar that was torn off: long along y, bowed, with a kink in it, its ends uneven. Its bow is a little more than it is thick. */
function bent(r: () => number, bow: number, depth: boolean): THREE.BufferGeometry {
  const rows = 6, cols = 3, kink = 0.3 + r() * 0.4, much = (r() < 0.5 ? -1 : 1) * bow, twist = (r() - 0.5) * bow, grid = Array.from({ length: rows }, (_, j) => Array.from({ length: cols }, (_, i) => {
    const v = j / (rows - 1), u = i / (cols - 1), end = j === 0 || j === rows - 1, rim = i !== 1;
    return [(u - 0.5) * (rim ? 1 - r() * 0.13 : 1), (v - 0.5) * (end ? 1 - r() * 0.17 : 1), much * (v < kink ? v / kink : (1 - v) / (1 - kink)) - much / 2 + twist * (u - 0.5) * (v - 0.5) * 4 + (r() - 0.5) * 0.3];
  }));
  if (depth) for (const row of grid) row.splice(1, 1);
  const width = grid[0].length;
  const p = (j: number, i: number, s: number) => new THREE.Vector3(grid[j][i][0], grid[j][i][1], grid[j][i][2] + s * 0.4), out: Parameters<typeof facets>[0][number][] = [];
  const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, o: Own) => out.push([a, b, c, o], [a, c, d, o]);
  for (let j = 0; j + 1 < rows; j++) for (let i = 0; i + 1 < width; i++) { quad(p(j, i, 1), p(j, i + 1, 1), p(j + 1, i + 1, 1), p(j + 1, i, 1), NONE); quad(p(j, i, -1), p(j + 1, i, -1), p(j + 1, i + 1, -1), p(j, i + 1, -1), NONE); }
  for (let j = 0; j + 1 < rows; j++) { quad(p(j, 0, -1), p(j, 0, 1), p(j + 1, 0, 1), p(j + 1, 0, -1), EDGE); quad(p(j, width - 1, 1), p(j, width - 1, -1), p(j + 1, width - 1, -1), p(j + 1, width - 1, 1), EDGE); }
  for (let i = 0; i + 1 < width; i++) { quad(p(0, i, -1), p(0, i + 1, -1), p(0, i + 1, 1), p(0, i, 1), EDGE); quad(p(rows - 1, i, 1), p(rows - 1, i + 1, 1), p(rows - 1, i + 1, -1), p(rows - 1, i, -1), EDGE); }
  return facets(out);
}

export function shape(name: Shape, variant = 0, depth = false): THREE.BufferGeometry {
  const r = seeded(name.length * 977 + variant * 4051);
  switch (name) {
    case 'block': return bent(r, [0.5, 1.15, 0.85][variant], depth);
    // One nearly square, one long and pointed, one with a leaning break, one with many corners.
    case 'rough': return variant < SMALL_ROUGH ? boulder(r, [6, 5, 7, 9][variant], [0.05, 0.12, 0.24, 0.08][variant], 0, 15, depth) : lump(r, [6, 5, 7][variant - SMALL_ROUGH], [0.12, 0.25, 0.42][variant - SMALL_ROUGH]);
    case 'slab': return boulder(r, [7, 6, 8][variant], [0.08, 0.18, 0.06][variant], [4, 3, 5][variant], 18, depth);
    case 'lamp': {
      // A ceiling lamp, 1.2 by 0.3 by 0.09 m: a tray of bent sheet, one tube still in it, the other gone, and the lid hanging off one end.
      const parts = [box(0, 0, -0.03, 0.29, 1.19, 0.012, LACQUER), box(-0.14, 0, 0, 0.012, 1.19, 0.07, LACQUER), box(0.14, 0.02, 0, 0.012, 1.15, 0.07, LACQUER), box(0, -0.59, 0, 0.29, 0.012, 0.07, LACQUER), box(0, 0.59, 0, 0.29, 0.012, 0.07, LACQUER), box(0, 0, -0.012, 0.05, 1.1, 0.03, WHITE)];
      if (depth) return join([...parts.slice(0, 5), box(0.04, 0.33, 0.042, 0.24, 0.5, 0.004, LACQUER)]).scale(1 / 0.3, 1 / 1.2, 1 / 0.09);
      for (const x of [-0.075, 0.075]) for (const y of [-0.56, 0.56]) parts.push(box(x, y, 0.005, 0.03, 0.03, 0.045, DARK));
      parts.push(paint(new THREE.CylinderGeometry(0.013, 0.013, 1.09, 6).translate(-0.075, 0, 0.012), () => TUBE), box(0.04, 0.33, 0.042, 0.24, 0.5, 0.004, LACQUER));
      return join(parts).scale(1 / 0.3, 1 / 1.2, 1 / 0.09);
    }
    case 'chair': {
      // An office chair on its back, 0.56 by 0.92 by 0.52 m, thin along z like everything here: seat, back, post and five feet.
      const parts = [box(0, 0.02, 0.0, 0.46, 0.09, 0.46, CLOTH), box(0, 0.27, -0.2, 0.42, 0.38, 0.07, CLOTH), box(0, 0.09, -0.22, 0.06, 0.2, 0.03, DARK), box(0, -0.17, 0, 0.05, 0.3, 0.05, DARK)];
      if (depth) return join([parts[0], parts[1], parts[3], box(0, -0.34, 0, 0.47, 0.03, 0.04, DARK), box(0, -0.34, 0, 0.04, 0.03, 0.47, DARK)]).scale(1 / 0.56, 1 / 0.92, 1 / 0.52);
      for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.283 + 0.3; parts.push(paint(new THREE.BoxGeometry(0.25, 0.03, 0.04).rotateY(-a).translate(0.125 * Math.cos(a), -0.34, 0.125 * Math.sin(a)), () => DARK), paint(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 6).rotateZ(1.571).translate(0.24 * Math.cos(a), -0.385, 0.24 * Math.sin(a)), () => DARK)); }
      for (const x of [-0.25, 0.25]) parts.push(box(x, 0.14, 0, 0.04, 0.03, 0.26, DARK), box(x, 0.06, 0, 0.03, 0.16, 0.04, DARK));
      return join(parts).scale(1 / 0.56, 1 / 0.92, 1 / 0.52);
    }
    case 'brick': {
      // A cube cut into 2 x 2 faces, corners knocked in, flat shaded. The first only loses a little at its corners, of the others an end is gone.
      const parts = variant ? 2 : 1, k0 = variant ? 0.5 : 0.3, g = new THREE.BoxGeometry(1, 1, 1, parts, parts, parts), p = g.attributes.position, moved = new Map<string, [number, number, number]>();
      for (let i = 0; i < p.count; i++) {
        const c = [p.getX(i), p.getY(i), p.getZ(i)], key = c.map((v) => v.toFixed(2)).join(), edges = c.filter((v) => Math.abs(v) > 0.4).length;
        let v = moved.get(key);
        if (!v) { const k = 1 - k0 * (edges === 3 ? 0.12 + r() * 0.26 : edges === 2 ? r() * 0.16 : -r() * 0.05); const end = variant && c[0] > 0.4 ? 0.62 + r() * 0.38 : 1; moved.set(key, (v = [c[0] * k * end, c[1] * k, c[2] * k])); }
        p.setXYZ(i, ...v);
      }
      const flat = g.toNonIndexed(); flat.computeVertexNormals();
      return paint(flat, (_, __, nz) => (Math.abs(nz) < 0.5 ? [...MORTAR.slice(0, 3), 0.3] as unknown as Own : NONE));
    }
    case 'board': {
      // Snapped across the grain: a few long splinters at both ends, clean edges along it.
      const line: [number, number][] = [], lean = [0, 0.07, 0.16, -0.11][variant];
      for (const end of [-1, 1]) for (let k = 0; k <= 6; k++) { const long = r() < 0.3, x = end * (k / 6 - 0.5) * -1; line.push([x, end * (0.5 - Math.max(0, lean * (x * end + 0.5)) - Math.max(0, -lean * (0.5 - x * end)) - (long ? 0 : 0.012 + r() * 0.04))]); }
      return paint(new THREE.ExtrudeGeometry(new THREE.Shape(line.map(([x, y]) => new THREE.Vector2(x, y))), { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5), (_, ny) => (Math.abs(ny) > 0.35 ? FRESH : NONE));
    }
    case 'flake': {
      if (depth) return sheet(SHEETS[variant][0], -0.5, 0.46, NONE, GYPSUM);
      const [line, clean] = SHEETS[variant], edge = line.flatMap((a, i) => [a, ...(clean.includes(i) ? [] : crack(r, a, line[(i + 1) % line.length]))]), core = sheet(edge, -0.5, 0.46, NONE, GYPSUM);
      if (variant % 2) return core;
      // The paper on its face tore somewhere else than the board behind it.
      const paper = line.map(([x, y], i): [number, number] => { const k = clean.includes(i) || clean.includes((i + line.length - 1) % line.length) ? 1 : 0.9 + r() * 0.17; return [x * k, y * k]; });
      return join([core, sheet(paper.flatMap((a, i) => [a, ...(clean.includes(i) ? [] : crack(r, a, paper[(i + 1) % paper.length], 0.17).filter((_, k) => k % 2))]), 0.46, 0.5, NONE, NONE)]);
    }
    case 'courses':
      // Three courses, each set off by half a brick.
      return sheet((variant ? (l: [number, number][]) => l.map(([x, y]): [number, number] => [-x, -y]) : (l: [number, number][]) => l)([[-0.46, -0.5], [0.29, -0.5], [0.31, -0.17], [0.5, -0.17], [0.48, 0.17], [0.24, 0.17], [0.22, 0.5], [-0.5, 0.48], [-0.5, 0.17], [-0.27, 0.17], [-0.25, -0.17], [-0.46, -0.17]]), -0.5, 0.5, NONE, MORTAR);
    case 'shard': return sheet(variant ? [[-0.5, -0.2], [-0.05, -0.5], [0.5, -0.36], [0.22, 0.05], [0.3, 0.5]] : [[-0.5, -0.38], [0.08, -0.33], [0.36, -0.5], [0.5, 0.16], [-0.12, 0.5]], -0.5, 0.5, NONE, NONE);
    case 'crumb': {
      const g = new THREE.IcosahedronGeometry(0.5, 0), p = g.attributes.position, moved = new Map<string, number>();
      for (let i = 0; i < p.count; i++) { const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(2)).join(); let k = moved.get(key); if (!k) moved.set(key, (k = 0.65 + r() * 0.5)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
      g.computeVertexNormals();
      return paint(g, () => (r() < 0.12 ? BREAK : NONE));
    }
    case 'frame': {
      // The lower corner of a window with what was left of the wall round it: 1.3 by 1.5 by 0.16 m.
      const wall: [number, number][] = [[-0.6, -0.72], [-0.2, -0.75], [0.12, -0.66], [0.48, -0.74], [0.65, -0.55], [0.6, -0.3], [-0.2, -0.3], [-0.2, 0.52], [-0.31, 0.7], [-0.44, 0.6], [-0.55, 0.74], [-0.65, 0.42], [-0.58, 0.1], [-0.65, -0.3]];
      if (depth) return join([
        sheet(simplify(wall, 10).map(i => wall[i]), -0.076, 0.065, NONE, FRESH),
        box(-0.165, 0.12, -0.01, 0.07, 0.86, 0.16, WHITE), box(0.22, -0.286, -0.035, 0.9, 0.075, 0.19, WHITE),
        box(0.24, 0.02, 0, 0.035, 0.5, 0.04, WHITE),
      ]).scale(1 / 1.3, 1 / 1.5, 1 / 0.16);
      return join([
        sheet(wall, -0.08, -0.05, NONE, FRESH), sheet(wall.map(([x, y]) => [x * 0.94 + 0.01, y * 0.95]), 0.055, 0.07, [...GYPSUM.slice(0, 3), 0.9] as unknown as Own, GYPSUM),
        box(-0.56, 0, 0, 0.042, 1.3, 0.1, TIMBER), box(-0.24, -0.02, 0, 0.042, 1.36, 0.1, TIMBER), box(0.1, -0.36, 0, 0.98, 0.042, 0.1, TIMBER),
        box(-0.165, 0.12, -0.01, 0.07, 0.86, 0.16, WHITE), box(0.2, -0.265, -0.01, 0.8, 0.07, 0.16, WHITE), box(0.22, -0.31, -0.1, 0.92, 0.035, 0.07, WHITE), box(0.24, 0.02, 0, 0.035, 0.5, 0.04, WHITE),
      ]).scale(1 / 1.3, 1 / 1.5, 1 / 0.16);
    }
    case 'room': {
      // Out of a living room: papered board with its skirting and a socket, still nailed to two studs. 1.2 by 1.4 by 0.13 m.
      const line = ragged(r, 1.18, 1.38).map(([x, y]): [number, number] => [x, Math.max(y, -0.66)]), parts = [sheet(line, 0.044, 0.056, NONE, GYPSUM)];
      if (depth) return join([sheet(simplify(line, 10).map(i => line[i]), 0.044, 0.058, NONE, GYPSUM),
        box(0, -0.6, 0.06, 1.0, 0.1, 0.018, WHITE),
        box(-0.33, 0.04, 0, 0.042, 1.3, 0.09, TIMBER), box(0.11, -0.08, 0, 0.042, 1.14, 0.09, TIMBER),
      ]).scale(1 / 1.2, 1 / 1.4, 1 / 0.13);
      for (let k = 0; k < 5; k++) { const x = -0.44 + k * 0.22, top = 0.3 + r() * 0.2, low = -0.5 + r() * 0.06; parts.push(box(x, (top + low) / 2, 0.0575, 0.085, top - low, 0.003, PAPER)); }
      parts.push(box(0, -0.6, 0.06, 1.0, 0.1, 0.018, WHITE), box(0.21, -0.36, 0.06, 0.075, 0.12, 0.012, WHITE));
      for (const y of [-0.335, -0.385]) for (const x of [0.198, 0.222]) parts.push(box(x, y, 0.0665, 0.006, 0.018, 0.002, DARK));
      parts.push(box(-0.33, 0.04, 0, 0.042, 1.3, 0.09, TIMBER), box(0.11, -0.08, 0, 0.042, 1.14, 0.09, TIMBER));
      return join(parts).scale(1 / 1.2, 1 / 1.4, 1 / 0.13);
    }
  }
}
