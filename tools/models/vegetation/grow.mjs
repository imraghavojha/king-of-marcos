// Grows every plant variant and writes their meshes. node grow.mjs OUT_DIR
// Branches come from space colonisation: buds grow towards free space inside a crown shape, which gives real forks, bends and gaps.
import { mkdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const OUT = process.argv[2];
const BARK = { liveoak: 0, juniper: 1, cypress: 2, pecan: 3, elm: 4, crepe: 5, palm: 6, succulent: 7 };
const CARD = { liveoak_a: 0, liveoak_b: 1, juniper_a: 2, juniper_b: 3, redoak: 4, pecan: 5, elm: 6, cypress: 7, mossball: 8, crepe: 9, sabal: 10, shrub: 11, cane: 12, grass_dry: 13, grass_green: 14, litter: 15, liveoak_far: 16, box: 17, nandina: 18, rosemary: 19, plume: 20, muhly: 21, ivy: 22, weed: 23, pansy_y: 24, pansy_p: 25, cattail_a: 26, cattail_b: 27, rice: 28, drift: 29, mulch: 30, soil: 31, yaupon: 32, inside: 33, strap: 34 };

let seed = 1;
const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const range = (a, b) => a + (b - a) * rnd();
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.28318 * rnd());
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const perp = (d) => norm(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));

class Mesh {
  constructor() { this.v = []; this.i = []; }
  vert(p, n, flex, u, v, layer, limb, ao, phase, radius) { this.v.push([p, n, flex, u, v, layer, limb, ao, phase, radius]); return this.v.length - 1; }
  tri(a, b, c) { this.i.push(a, b, c); }
}

/** Skeleton nodes: position, parent index. */
function colonise({ seeds, attractors, step, reach, kill, up = 0, wobble = 0.1, floor = 0.35, maxNodes = 6000 }) {
  const nodes = seeds.map((s) => ({ p: s.p, parent: s.parent, dir: s.dir ?? [0, 1, 0], kids: 0 }));
  const near = attractors.map(() => ({ d: Infinity, n: -1 })); const alive = attractors.map(() => true);
  let fresh = nodes.map((_, i) => i);
  for (let iter = 0; iter < 400 && nodes.length < maxNodes; iter++) {
    for (let a = 0; a < attractors.length; a++) if (alive[a]) for (const n of fresh) {
      const d = len(sub(attractors[a], nodes[n].p)); if (d < near[a].d) near[a] = { d, n };
    }
    const pull = new Map();
    for (let a = 0; a < attractors.length; a++) {
      if (!alive[a]) continue;
      if (near[a].d < kill) { alive[a] = false; continue; }
      if (near[a].d > reach && iter > 6) continue;
      const { n } = near[a]; const s = pull.get(n) ?? [0, 0, 0]; pull.set(n, add(s, norm(sub(attractors[a], nodes[n].p))));
    }
    fresh = [];
    for (const [n, s] of pull) {
      if (nodes[n].kids > 3) continue;
      const parent = nodes[n];
      const d = norm(add(add(norm(s), parent.dir, 0.55), [gauss() * wobble, up + gauss() * wobble, gauss() * wobble]));
      const p = add(parent.p, d, step);
      if (p[1] < floor) continue;
      parent.kids++; fresh.push(nodes.length); nodes.push({ p, parent: n, dir: d, kids: 0 });
    }
    if (!fresh.length) break;
  }
  return nodes;
}

/** Turns nodes into chains with thickness from the pipe model: a branch is as thick as everything it feeds. */
function chainsOf(nodes, { trunkRadius, tipRadius, smoothing = 2 }) {
  const kids = nodes.map(() => []); nodes.forEach((n, i) => { if (n.parent >= 0) kids[n.parent].push(i); });
  const tips = new Float64Array(nodes.length);
  for (let i = nodes.length - 1; i >= 0; i--) { if (!kids[i].length) tips[i] = 1; if (nodes[i].parent >= 0) tips[nodes[i].parent] += tips[i]; }
  const roots = nodes.map((n, i) => (n.parent < 0 ? i : -1)).filter((i) => i >= 0);
  const most = Math.max(...roots.map((r) => tips[r]));
  const e = Math.log(Math.max(most, 2)) / Math.log(trunkRadius / tipRadius);
  const radius = (i) => tipRadius * tips[i] ** (1 / e);
  const chains = []; let limbs = 0;
  const walk = (start, from, depth, limb) => {
    const chain = { pts: [], r: [], depth, limb, tips: tips[start] };
    if (from >= 0) { chain.pts.push(nodes[from].p); chain.r.push(Math.min(radius(start) * 1.25, radius(from) * 0.92)); }
    const pending = [];
    for (let i = start; ;) {
      chain.pts.push(nodes[i].p); chain.r.push(radius(i));
      if (!kids[i].length) break;
      const order = kids[i].slice().sort((a, b) => tips[b] - tips[a]); for (const k of order.slice(1)) pending.push([k, i]);
      i = order[0];
    }
    chains.push(chain);
    for (const [k, i] of pending) walk(k, i, depth + 1, depth === 0 ? (limbs++ % 31) + 1 : limb);
  };
  for (const r of roots) walk(r, -1, 0, roots.length > 1 ? (limbs++ % 31) + 1 : 0);
  for (const c of chains) for (let s = 0; s < smoothing; s++) { const q = c.pts.map((p) => p.slice()); for (let i = 1; i < q.length - 1; i++) c.pts[i] = add(mix(q[i - 1], q[i + 1], 0.5).map((x) => x * 0.5), q[i], 0.5); }
  return chains;
}

function simplify(chain, tolerance) {
  const { pts } = chain; const keep = new Set([0, pts.length - 1]);
  const split = (a, b) => {
    if (b - a < 2) return; let worst = 0, at = -1; const d = sub(pts[b], pts[a]), l = dot(d, d) || 1;
    for (let i = a + 1; i < b; i++) { const t = clamp(dot(sub(pts[i], pts[a]), d) / l); const e = len(sub(pts[i], add(pts[a], d, t))) / (1 + chain.r[i] * 2); if (e > worst) { worst = e; at = i; } }
    if (worst > tolerance) { keep.add(at); split(a, at); split(at, b); }
  };
  split(0, pts.length - 1); return [...keep].sort((a, b) => a - b);
}

function tube(mesh, chain, { layer, sides, picks, tile, flex, ao, shape, twist = 0 }) {
  const phase = rnd(); let side = null, v = rnd(); const rings = [];
  const around = Math.max(1, Math.round((chain.r[0] * 6.283) / tile));
  picks.forEach((k, i) => {
    const p = chain.pts[k], a = chain.pts[picks[Math.max(i - 1, 0)]], b = chain.pts[picks[Math.min(i + 1, picks.length - 1)]];
    const d = norm(sub(b, a)); side = side ? norm(sub(side, d.map((x) => x * dot(side, d)))) : perp(d); const other = cross(d, side);
    if (i) v += len(sub(p, a)) / (tile * 1.4);
    const ring = [];
    for (let s = 0; s <= sides; s++) {
      const t = (s / sides) * 6.28318 + twist * v; const n = add(side.map((x) => x * Math.cos(t)), other, Math.sin(t));
      const r = chain.r[k] * (shape ? shape(p, t, i) : 1);
      ring.push(mesh.vert(add(p, n, r), n, flex(p, chain.r[k]), (s / sides) * around, v % 1 + Math.floor(v), layer, chain.limb, ao(p), phase, r));
    }
    rings.push(ring);
  });
  for (let i = 0; i < rings.length - 1; i++) for (let s = 0; s < sides; s++) { const [a, b, c, d] = [rings[i][s], rings[i][s + 1], rings[i + 1][s + 1], rings[i + 1][s]]; mesh.tri(a, b, c); mesh.tri(a, c, d); }
}

/** A leaf or twig card that starts at p and grows along d. It turns its face `toward` a direction, or is rolled around d. */
function card(mesh, { p, d, toward, roll, size, width = 1, layer, limb, ao, centre, flex, bend = 0, rows = 1, uv = [0, 0, 1, 1], puff = 0.6, squash = 1 }) {
  const s0 = perp(d), f0 = cross(d, s0); const side = toward ? norm(cross(d, toward)) : add(s0.map((x) => x * Math.cos(roll)), f0, Math.sin(roll)), face = cross(side, d);
  const phase = rnd(), start = mesh.v.length, flip = rnd() < 0.5;
  for (let r = 0; r <= rows; r++) {
    const t = r / rows, mid = add(add(p, d, t * size), [0, -1, 0], bend * t * t * size);
    for (const s of [-0.5, 0.5]) {
      const q = add(mid, side, s * size * width); const away = norm([q[0] - centre[0], (q[1] - centre[1]) * squash, q[2] - centre[2]]);
      const n = norm(add(away.map((x) => x * puff), dot(face, away) < 0 ? face.map((x) => -x) : face, 1 - puff));
      mesh.vert(q, n, flex + (1 - flex) * t * 0.35, uv[0] + (uv[2] - uv[0]) * (flip ? 0.5 - s : s + 0.5), uv[3] + (uv[1] - uv[3]) * t, 16 + layer, limb, ao, phase, 0);
    }
  }
  for (let r = 0; r < rows; r++) { const a = start + r * 2; mesh.tri(a, a + 1, a + 3); mesh.tri(a, a + 3, a + 2); }
}

/**
 * The dark inside of a dense bush: a closed lumpy body in the colour of leaves in deep shade. It is drawn before the leaves of the same plant,
 * so nothing shines through, and whatever lies behind it costs nothing to shade. `square` 1 is an egg, towards 0 a box.
 */
function core(mesh, level, { c, r, square = 1, lump = 0.08, s = 1, ao = [0.30, 0.62], dent }) {
  const nu = [14, 9, 6][level], nv = [7, 5, 3][level], start = mesh.v.length, bend = (x) => Math.sign(x) * Math.abs(x) ** square, at = [], ring = [0];
  for (let i = 1; i <= nu; i++) { const q = (k) => [bend(Math.cos((k / nu) * 6.28318)) * r[0], bend(Math.sin((k / nu) * 6.28318)) * r[2]], [a, b] = [q(i - 1), q(i)]; ring.push(ring[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const a = (i / nu) * 6.28318, b = (j / nv - 0.5) * 3.14159, d = [bend(Math.cos(a)) * bend(Math.cos(b)), bend(Math.sin(b)), bend(Math.sin(a)) * bend(Math.cos(b))];
    const w = 1 + lump * (Math.sin(d[0] * 5 + s) + Math.sin(d[1] * 6 + s * 2.3) + Math.sin(d[2] * 5.5 + s * 1.7)); let p = [c[0] + d[0] * r[0] * w, c[1] + d[1] * r[1] * w, c[2] + d[2] * r[2] * w];
    if (dent) { const e = len(sub(p, dent.p)) / dent.r; if (e < 1) p = mix(p, [p[0], p[1], c[2]], 0.75 * (1 - e * e)); }
    at.push([p, norm([d[0] / r[0], d[1] / r[1], d[2] / r[2]]), ring[i] / ring[nu], d[1]]);
  }
  // The picture is about 55 cm of leaves. Whole repeats around, so that the seam closes.
  const round = Math.max(1, Math.round(ring[nu] / 0.62));
  for (const [p, n, u, up] of at) mesh.vert(p, n, 0.04, u * round, (p[1] + 1) / 0.62, 16 + CARD.inside, 0, ao[0] + (ao[1] - ao[0]) * clamp(up * 0.5 + 0.5), 1, 0);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = start + j * (nu + 1) + i; mesh.tri(q, q + nu + 1, q + 1); mesh.tri(q + 1, q + nu + 1, q + nu + 2); }
}

const LODS = [
  { cards: 1, sides: (r) => (r > 0.16 ? 14 : r > 0.07 ? 9 : r > 0.03 ? 6 : r > 0.012 ? 4 : 3), min: 0, tolerance: 0.012, rows: 1 },
  { cards: 0.62, sides: (r) => (r > 0.16 ? 8 : r > 0.06 ? 5 : 3), min: 0.012, tolerance: 0.05, rows: 1 },
  { cards: 0.20, sides: (r) => (r > 0.14 ? 5 : 3), min: 0.030, tolerance: 0.14, rows: 1 },
];

function tree(spec, s) {
  seed = s * 7919 + 13; const { H, R } = spec;
  const attractors = []; let guard = 0;
  while (attractors.length < spec.points && guard++ < 4e5) {
    const p = [range(-R, R), range(0, H), range(-R, R)]; const w = spec.crown(p[0], p[1], p[2]);
    if (w > 0 && rnd() < w) attractors.push(p);
  }
  const seeds = []; const stems = spec.stems ?? 1;
  for (let k = 0; k < stems; k++) {
    const lean = stems > 1 ? [Math.cos((k / stems) * 6.28 + s) * spec.splay, 1, Math.sin((k / stems) * 6.28 + s) * spec.splay] : [gauss() * (spec.lean ?? 0.05), 1, gauss() * (spec.lean ?? 0.05)];
    let p = [stems > 1 ? lean[0] * 0.25 : 0, -0.45, stems > 1 ? lean[2] * 0.25 : 0], parent = -1, d = norm(lean);
    const n = Math.max(2, Math.ceil((spec.bole + 0.45) / spec.step));
    for (let i = 0; i <= n; i++) {
      seeds.push({ p, parent, dir: d }); parent = seeds.length - 1; const w = i > 1 ? spec.boleWobble ?? 0.05 : 0;
      d = norm([d[0] + gauss() * w, d[1], d[2] + gauss() * w]); p = add(p, d, (spec.bole + 0.45) / n);
    }
  }
  const nodes = colonise({ seeds, attractors, step: spec.step, reach: spec.reach, kill: spec.kill, up: spec.up, wobble: spec.wobble, floor: Math.min(0.35, H * 0.06) });
  const chains = chainsOf(nodes, spec);
  // Yearly hard pruning leaves swollen fists where the thin shoots start.
  if (spec.knuckles) for (const c of chains) c.pts.forEach((p, i) => { if (c.r[i] > 0.012) c.r[i] *= 1 + 0.9 * Math.exp(-(((p[1] - spec.knuckles) / (spec.step * 0.55)) ** 2)); });
  const centre = [0, spec.centre * H, 0]; const reachAt = new Float32Array(8 * 16);
  const bin = (p) => { const d = norm(sub(p, centre)); return Math.min(7, ((d[1] + 1) / 2 * 8) | 0) * 16 + ((((Math.atan2(d[2], d[0]) / 6.28318 + 1) % 1) * 16) | 0); };
  for (const n of nodes) { const b = bin(n.p); reachAt[b] = Math.max(reachAt[b], len(sub(n.p, centre))); }
  const aoAt = (p) => { const t = len(sub(p, centre)) / Math.max(reachAt[bin(p)] + spec.card.size * 0.5, 1); return clamp((spec.leafy ? 0.22 : 0.62) + (spec.leafy ? 0.78 : 0.38) * smooth(0.25, 1, t)) * (0.82 + 0.18 * clamp(p[1] / H)); };
  const pads = spec.pads, padOf = (p) => { let best = null, e = 1e9; for (const q of pads) { const d = Math.hypot((p[0] - q.c[0]) / q.r[0], (p[1] - q.c[1]) / q.r[1], (p[2] - q.c[2]) / q.r[0]); if (d < e) { e = d; best = q; } } return [best, e]; };
  const leafAo = (p) => { if (!pads) return aoAt(p); const [q, e] = padOf(p), under = clamp((p[1] - q.c[1]) / q.r[1] * 0.5 + 0.5); return clamp(0.30 + 0.70 * smooth(0.30, 1.05, e) * (0.60 + 0.40 * under)) * (0.86 + 0.14 * clamp(p[1] / H)); };
  // Leaves are lit as part of their own bough and a little as part of the whole crown.
  const heart = (p) => { if (!pads) return centre; const [q] = padOf(p); return mix([q.c[0], q.c[1] - q.r[1] * 0.5, q.c[2]], centre, 0.25); };
  const flexAt = (p, r) => clamp(0.9 * (1 - Math.min(r / 0.09, 1)) * clamp(len(sub(p, [0, p[1], 0])) / R + p[1] / H * 0.35));

  // Twig positions are fixed once, then each distance level keeps a subset and grows it to cover the same area.
  const spots = [];
  for (const c of chains) {
    let since = rnd() * spec.card.every;
    for (let i = 1; i < c.pts.length; i++) {
      const tip = i === c.pts.length - 1, step = sub(c.pts[i], c.pts[i - 1]), l = len(step), along = norm(step), at = [];
      if (c.r[i] <= spec.card.maxRadius) for (since += l; since >= spec.card.every; since -= spec.card.every) at.push(add(c.pts[i], along, -Math.min(since - spec.card.every, l)));
      if (tip) for (let q = 0; q < (spec.card.tip ?? 1); q++) at.push(c.pts[i]);
      at.forEach((p, q) => {
        const end = tip && q === at.length - 1, out = norm(sub(p, centre)), a = rnd() * 6.283, s0 = perp(along), s1 = cross(along, s0), spread = end ? 0.12 : spec.card.spread;
        const d = norm(add(add(add(along, s0, Math.cos(a) * spread), s1, Math.sin(a) * spread), add([0, spec.card.lift ?? 0, 0], out, spec.card.out ?? 0.25)));
        spots.push({ p, d, limb: c.limb, rank: end ? rnd() * 0.75 : rnd(), roll: rnd() * 6.283, size: spec.card.size * range(0.75, 1.25), layer: spec.card.layers[(rnd() * spec.card.layers.length) | 0], ao: leafAo(add(p, d, spec.card.size * 0.5)), centre: heart(p) });
      });
    }
  }
  spots.sort((a, b) => a.rank - b.rank);
  const lods = LODS.map((lod, level) => {
    const bark = new Mesh(), leaf = new Mesh();
    const least = level === 2 && !spec.leafy ? 0.017 : lod.min;  // bare limbs are what one sees of a winter tree
    for (const c of chains) {
      const r0 = c.r[Math.min(1, c.r.length - 1)]; if (r0 < least) continue;
      let end = c.r.length; while (end > 2 && c.r[end - 1] < least * 0.8) end--;
      const part = { ...c, pts: c.pts.slice(0, end), r: c.r.slice(0, end) };
      tube(bark, part, { layer: BARK[spec.bark], sides: lod.sides(r0), picks: simplify(part, lod.tolerance * (0.4 + r0 * 4)), tile: spec.tile ?? 0.9, flex: flexAt, ao: aoAt, twist: spec.twist ?? 0,
        shape: c.depth === 0 && stems === 1 ? (p, t) => { const f = Math.exp(-Math.max(p[1] + 0.1, 0) / spec.flareHeight); return 1 + spec.flare * f * (1 + (spec.flute ?? 0.2) * Math.cos(t * (spec.lobes ?? 5) + s)); } : null });
    }
    const n = Math.max(6, Math.round(spots.length * lod.cards)), grow = Math.min(lod.cards ** -0.5 * (spec.leafy ? 0.94 : 0.86), 2.9);
    // Outermost first: they hide the rest, which then costs nothing to shade.
    for (const k of spots.slice(0, n).sort((a, b) => b.ao - a.ao)) card(leaf, { p: k.p, d: k.d, roll: k.roll, size: k.size * grow, width: spec.card.width ?? 1, layer: level > 1 && spec.card.far !== undefined ? spec.card.far : k.layer, limb: k.limb, ao: k.ao, centre: k.centre, flex: 0.65, bend: spec.card.bend ?? 0, rows: lod.rows, puff: spec.leafy ? [0.62, 0.74, 0.86][level] : 0.5 });
    if (spec.core) { const all = leaf.i; leaf.i = []; core(leaf, level, { ...spec.core, s }); leaf.i.push(...all); }
    if (spec.moss && level < 2) for (let m = 0; m < spec.moss; m++) {
      seed = s * 31 + m; const c = chains[(rnd() * Math.min(chains.length, 60)) | 0], i = 1 + ((rnd() * (c.pts.length - 1)) | 0); if (c.r[i] > 0.11 || c.pts[i][1] < 2) continue;
      const size = range(0.14, 0.30), p = add(c.pts[i], [0, c.r[i] - size * 0.5, 0]); for (const roll of level ? [0.4] : [0.4, 1.97]) card(leaf, { p, d: [0, 1, 0], roll: roll + m, size, layer: CARD.mossball, limb: c.limb, ao: 0.9, centre: add(p, [0, size / 2, 0]), flex: 0.3, puff: 0.6 });
    }
    if (spec.mistletoe) { const high = chains.filter((c) => c.pts.length > 3 && c.pts[c.pts.length >> 1][1] > H * 0.52); for (let m = 0; m < spec.mistletoe && high.length; m++) {
      seed = s * 57 + m * 7; const c = high[(rnd() * high.length) | 0], i = 1 + ((rnd() * (c.pts.length - 2)) | 0), size = range(0.20, 0.38), hub = c.pts[i], n = [16, 9, 5][level];
      for (let k = 0; k < n; k++) { const y = 1 - 2 * (k + 0.5) / n, a = k * 2.39996, q = Math.sqrt(1 - y * y); card(leaf, { p: hub, d: [Math.cos(a) * q, y, Math.sin(a) * q], roll: rnd() * 6, size: size * [1, 1.15, 1.4][level], layer: CARD.box, limb: c.limb, ao: 0.62 + 0.38 * (y * 0.5 + 0.5), centre: hub, flex: 0.35, puff: 0.7 }); }
    } }
    return { bark, leaf };
  });
  return { name: spec.name, H, R, trunk: spec.trunkRadius, tree: !['shrub', 'thicket', 'sapling'].includes(spec.name), lods };
}

const dome = (R, y0, H, hollow) => (x, y, z) => { const t = (y - y0) / (H - y0); if (t < 0 || t > 1) return 0; const w = Math.hypot(x, z) / R, e = Math.hypot(w, t); return e < 1 && e > hollow ? 0.35 + 0.65 * e : 0; };
const egg = (R, y0, H, peak, hollow = 0) => (x, y, z) => { const t = (y - y0) / (H - y0); if (t < 0 || t > 1) return 0; const w = t < peak ? Math.sqrt(1 - ((peak - t) / peak) ** 2 * 0.85) : Math.sqrt(Math.max(0, 1 - ((t - peak) / (1 - peak)) ** 2)); const e = Math.hypot(x, z) / (R * w + 1e-3); return e < 1 && e >= hollow ? 0.7 + 0.3 * e : 0; };
/** A crown made of separate boughs of leaves with sky between them, each carried by its own limb, as old live oaks grow. */
function boughs(s, H, R, bole) {
  seed = s * 104729 + 3; const pads = [], up = H - bole, tiers = Math.max(1, Math.round(up / (R * 0.95)));
  for (let t = 0; t < tiers; t++) {
    const k = tiers > 1 ? t / tiers : 0, n = Math.round((8.2 - t * 1.4) + rnd()), turn = rnd() * 6.28, wide = 1 - 0.34 * k;
    for (let i = 0; i < n; i++) { const a = turn + ((i + range(-0.28, 0.28)) / n) * 6.283, q = range(0.50, 0.70) * R * wide, w = range(0.32, 0.46) * R; pads.push({ c: [Math.cos(a) * q, bole + up * (0.18 + 0.60 * k + range(0, 0.22)), Math.sin(a) * q], r: [w, Math.max(range(0.16, 0.24) * up, w * 0.46)] }); }
    for (let i = 0; i < 3; i++) { const a = turn + i * 2.1 + rnd(), q = range(0.22, 0.38) * R, w = range(0.30, 0.40) * R; pads.push({ c: [Math.cos(a) * q, bole + up * (0.46 + 0.45 * k + range(0, 0.14)), Math.sin(a) * q], r: [w, Math.max(range(0.16, 0.22) * up, w * 0.46)] }); }
  }
  const crest = 3 + (s % 2); for (let i = 0; i < crest; i++) { const a = rnd() * 6.28, w = range(0.36, 0.48) * R, h = Math.max(range(0.16, 0.22) * up, w * 0.42); pads.push({ c: [Math.cos(a) * R * 0.27, H - h - rnd() * up * 0.12, Math.sin(a) * R * 0.27], r: [w, h] }); }
  return pads;
}
const inPads = (pads, hollow) => (x, y, z) => { let e = 9; for (const q of pads) e = Math.min(e, Math.hypot((x - q.c[0]) / q.r[0], (y - q.c[1]) / q.r[1], (z - q.c[2]) / q.r[0])); return e < 1 && e > hollow ? 0.4 + 0.6 * e : 0; };
const lumpy = (f, s, size, cut) => (x, y, z) => { const n = Math.sin(x * size + s) * Math.sin(y * size * 1.3 + s * 2.1) * Math.sin(z * size + s * 1.7) + 0.5 * Math.sin(x * size * 2.3 + s * 3) * Math.sin(z * size * 1.9 + s); return n > cut ? f(x, y, z) : 0; };

const liveoak = (s, H, R, bole) => { const pads = boughs(s, H, R, bole); return tree({ name: 'liveoak', H, R, bole, pads, leafy: true, bark: 'liveoak', crown: inPads(pads, 0.45), points: 1900, step: 0.32, reach: 5.5, kill: 0.62, up: 0.03, wobble: 0.26, boleWobble: 0.1, lean: 0.14, trunkRadius: 0.055 * R + 0.03, tipRadius: 0.0075, flare: 0.42, flareHeight: 0.42, lobes: 5, flute: 0.35, centre: 0.42, moss: 26, tile: 0.8,
  card: { size: 0.66, every: 0.17, maxRadius: 0.026, spread: 1.0, tip: 3, out: 0.25, lift: 0.14, layers: [CARD.liveoak_a, CARD.liveoak_b], bend: 0.10, far: CARD.liveoak_far } }, s); };
const juniper = (s, H, R, stems) => tree({ name: 'juniper', H, R, bole: stems > 1 ? 0.8 : 1.1, stems, splay: 0.35, leafy: true, bark: 'juniper', crown: lumpy(egg(R, 0.55, H, 0.30, 0.35), s, 1.7, -0.4), points: 1300, step: 0.25, reach: 3, kill: 0.52, up: 0.10, wobble: 0.13, trunkRadius: stems > 1 ? 0.10 : 0.17, tipRadius: 0.0065, flare: 0.3, flareHeight: 0.25, lobes: 6, flute: 0.5, centre: 0.36, tile: 0.7, twist: 0.6,
  card: { size: 0.62, every: 0.14, maxRadius: 0.036, spread: 0.85, tip: 3, out: 0.45, lift: 0.35, layers: [CARD.juniper_a, CARD.juniper_b], width: 0.95 } }, s);
const cypress = (s, H, R) => tree({ name: 'cypress', H, R, bole: H * 0.93, bark: 'cypress', crown: lumpy(egg(R, H * 0.22, H, 0.34), s, 0.9, -0.5), points: 1300, step: 0.42, reach: 4, kill: 0.85, up: 0.04, wobble: 0.13, boleWobble: 0.018, lean: 0.02, trunkRadius: 0.36, tipRadius: 0.0075, flare: 1.35, flareHeight: 0.95, lobes: 7, flute: 0.38, centre: 0.5, tile: 1.1,
  card: { size: 1.15, every: 0.30, maxRadius: 0.036, spread: 0.75, tip: 1, out: 0.2, lift: 0.05, layers: [CARD.cypress], width: 0.9 } }, s);
const pecan = (s, H, R) => tree({ name: 'pecan', H, R, mistletoe: [0, 0, 7, 3][s], bole: H * 0.24, bark: 'pecan', crown: lumpy(egg(R, H * 0.26, H, 0.52, 0.12), s, 0.85, -0.45), points: 1150, step: 0.46, reach: 5.5, kill: 1.0, up: 0.10, wobble: 0.15, trunkRadius: 0.30, tipRadius: 0.0085, flare: 0.4, flareHeight: 0.5, centre: 0.5, tile: 0.95,
  card: { size: 1.40, every: 0.30, maxRadius: 0.046, spread: 0.70, tip: 1, out: 0.25, lift: 0.22, layers: [CARD.pecan], width: 0.9 } }, s);
const elm = (s, H, R) => tree({ name: 'elm', H, R, mistletoe: [0, 5, 0, 8, 0][s], bole: H * 0.22, bark: 'elm', crown: lumpy(egg(R, H * 0.22, H, 0.45), s, 1.25, -0.45), points: 1150, step: 0.34, reach: 4, kill: 0.72, up: 0.05, wobble: 0.19, lean: 0.1, trunkRadius: 0.19, tipRadius: 0.007, flare: 0.35, flareHeight: 0.35, centre: 0.48, moss: 24, tile: 0.8,
  card: { size: 1.10, every: 0.24, maxRadius: 0.042, spread: 0.75, tip: 1, out: 0.2, lift: 0.04, layers: [CARD.elm], bend: 0.08, width: 0.9 } }, s);
const redoak = (s, H, R) => tree({ name: 'redoak', H, R, bole: H * 0.2, bark: 'elm', crown: lumpy(egg(R, H * 0.2, H, 0.42), s, 1.1, -0.4), points: 1050, step: 0.36, reach: 4, kill: 0.78, up: 0.06, wobble: 0.17, trunkRadius: 0.20, tipRadius: 0.0075, flare: 0.35, flareHeight: 0.35, centre: 0.48, tile: 0.8,
  card: { size: 1.0, every: 0.24, maxRadius: 0.032, spread: 0.8, tip: 1, out: 0.25, lift: 0.08, layers: [CARD.redoak, CARD.elm, CARD.elm], width: 0.9 } }, s);
const crepe = (s, H, R, stems) => tree({ name: 'crepe', H, R, bole: H * 0.42, stems, splay: 0.26, bark: 'crepe', crown: egg(R, H * 0.42, H, 0.6), points: 420, step: 0.2, reach: 2.4, kill: 0.36, up: 0.3, wobble: 0.08, boleWobble: 0.03, trunkRadius: 0.052, tipRadius: 0.0055, flare: 0, flareHeight: 0.2, centre: 0.45, tile: 0.55, knuckles: H * 0.56,
  card: { size: 0.62, every: 0.3, maxRadius: 0.018, spread: 0.45, tip: 2, out: 0.15, lift: 0.5, layers: [CARD.crepe] } }, s);
const shrubBare = (s, H, R) => tree({ name: 'thicket', H, R, bole: 0.15, stems: 5, splay: 0.45, bark: 'elm', crown: egg(R, 0.2, H, 0.6), points: 240, step: 0.17, reach: 1.8, kill: 0.36, up: 0.12, wobble: 0.18, trunkRadius: 0.02, tipRadius: 0.004, flare: 0, flareHeight: 1, centre: 0.4, tile: 0.5,
  card: { size: 0.5, every: 0.18, maxRadius: 0.02, spread: 0.8, tip: 1, out: 0.3, lift: 0.2, layers: [CARD.elm] } }, s);

const custom = (name, H, R, trunk, build, isTree = false) => ({ name, H, R, trunk, tree: isTree, lods: [0, 1, 2].map((level) => { const bark = new Mesh(), leaf = new Mesh(); build(bark, leaf, level); return { bark, leaf }; }) });
const noAo = () => 1;

const sabal = (s, H) => custom('sabal', H, 2.0, 0.19, (bark, leaf, level) => {
  seed = s; const top = H - 1.15, lean = gauss() * 0.03; const pts = [], r = [];
  for (let i = 0; i <= 12; i++) { const y = -0.4 + (top + 0.4) * i / 12; pts.push([lean * y * y * 0.12, y, 0]); r.push(0.165 + 0.05 * Math.exp(-Math.max(y, 0) * 2) + (i > 10 ? 0.05 : 0)); }
  const chain = { pts, r, limb: 0 }; tube(bark, chain, { layer: BARK.palm, sides: [14, 8, 5][level], picks: level ? [0, 4, 8, 11, 12] : pts.map((_, i) => i), tile: 0.9, flex: (p) => 0.05 * p[1] / H, ao: (p) => 0.7 + 0.3 * smooth(top, top - 1.2, p[1]) });
  const hub = pts[12], n = [38, 24, 14][level], centre = add(hub, [0, 0.2, 0]);
  for (let k = 0; k < n; k++) {
    const t = k / n, a = k * 2.39996, el = 1.35 - 2.35 * t ** 0.85; const d = norm([Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)]);
    card(leaf, { p: add(hub, [0, range(-0.1, 0.15), 0]), d, roll: 1.5708 + gauss() * 0.4, size: range(1.35, 1.65) * [1, 1.12, 1.3][level], layer: CARD.sabal, limb: 1 + (k % 31), ao: 0.55 + 0.45 * (1 - t), centre, flex: 0.45, bend: 0.12 + 0.1 * t, rows: [3, 1, 1][level], puff: 0.5 });
  }
}, true);

function blade(mesh, p, d, length, w, { thick = 0, droop = 0, segs = 5, ao = 1, limb = 0, flex = 0.2, uv = [0.55, 0.95] }) {
  const side = perp(d), start = mesh.v.length, phase = rnd(); let q = p, dir = d;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, width = w * (t < 0.35 ? 0.72 + 0.8 * t : 1) * Math.sqrt(Math.max(1 - t ** 2.2, 0.0004)), up = cross(side, dir), nn = up[1] < 0 ? up.map((x) => -x) : up;
    for (const s of [-1, 0, 1]) mesh.vert(add(add(q, side, s * width), nn, s ? thick * (1 - t) : -thick * 0.6 * (1 - t)), norm(add(nn, side, s * 0.35)), flex * t, uv[0] + (uv[1] - uv[0]) * (s * 0.5 + 0.5), t, BARK.succulent, limb, ao * (0.45 + 0.55 * t), phase, 0);
    dir = norm(add(dir, [0, -droop, 0])); q = add(q, dir, length / segs);
  }
  for (let i = 0; i < segs; i++) for (let s = 0; s < 2; s++) { const a = start + i * 3 + s; mesh.tri(a, a + 1, a + 4); mesh.tri(a, a + 4, a + 3); mesh.tri(a, a + 4, a + 1); mesh.tri(a, a + 3, a + 4); }
}
const agave = custom('agave', 0.95, 0.95, 0.2, (bark, _, level) => { seed = 5; const n = [32, 20, 12][level]; for (let k = 0; k < n; k++) { const t = k / n, el = 0.22 + 1.2 * t; blade(bark, [0, 0.05 + 0.1 * t, 0], [Math.cos(k * 2.4) * Math.cos(el), Math.sin(el), Math.sin(k * 2.4) * Math.cos(el)], range(0.8, 0.95) * (1 - 0.25 * t), 0.085, { thick: 0.03, droop: -0.05, segs: [6, 3, 2][level], ao: 0.7 + 0.3 * t }); } });
const yucca = (s, stem) => custom('yucca', 0.75 + stem, 0.7, 0.08, (bark, _, level) => {
  seed = s; const n = [95, 48, 22][level]; if (stem) tube(bark, { pts: [[0, -0.2, 0], [0.03, stem, 0.02]], r: [0.085, 0.07], limb: 0 }, { layer: BARK.palm, sides: 6, picks: [0, 1], tile: 0.4, flex: () => 0, ao: noAo });
  for (let k = 0; k < n; k++) { const t = k / n, el = (stem ? -0.5 : 0.1) + 1.7 * t; blade(bark, [0.03 * (stem > 0), stem + 0.03, 0], [Math.cos(k * 2.4) * Math.cos(el), Math.sin(el), Math.sin(k * 2.4) * Math.cos(el)], range(0.55, 0.72), [0.011, 0.02, 0.036][level], { droop: 0.04, segs: [3, 2, 1][level], ao: 0.6 + 0.4 * t, flex: 0.3 }); }
});
const pear = (s) => custom('pear', 0.95, 0.9, 0.3, (bark, _, level) => {
  seed = s; const pads = []; for (let k = 0; k < 7; k++) { const a = k * 2.4 + s; pads.push({ p: [Math.cos(a) * 0.38 * rnd(), -0.03, Math.sin(a) * 0.38 * rnd()], d: norm([Math.cos(a) * 0.55, 1, Math.sin(a) * 0.55]), size: range(0.24, 0.31), roll: rnd() * 3.14, g: 0 }); }
  for (let i = 0; i < pads.length && pads.length < 27; i++) { const q = pads[i]; if (q.g > 2) continue; for (let c = 0; c < 1 + (rnd() < 0.7); c++) pads.push({ p: add(add(q.p, q.d, q.size * 0.93), perp(q.d), gauss() * 0.05), d: norm(add(q.d, [gauss() * 0.45, 0.15, gauss() * 0.45])), size: range(0.18, 0.26), roll: rnd() * 3.14, g: q.g + 1 }); }
  const sides = [14, 9, 6][level];
  for (const { p, d, size, roll } of pads) {
    const s0 = perp(d), f0 = cross(d, s0), side = add(s0.map((x) => x * Math.cos(roll)), f0, Math.sin(roll)), face = cross(side, d), c = add(p, d, size * 0.52), ph = rnd();
    for (const f of [-1, 1]) {
      const ao = 0.5 + 0.5 * clamp(p[1] / 0.4), uo = rnd() * 0.05, hub = bark.vert(add(c, face, f * 0.022), face.map((x) => x * f), 0.05, 0.25 + uo, 0.5, BARK.succulent, 0, ao, ph, 0), ring = [];
      for (let k = 0; k <= sides; k++) { const t = (k / sides) * 6.28318, x = Math.sin(t) * 0.38 * (1 + 0.12 * Math.cos(t)), y = Math.cos(t) * 0.5; const e = add(side.map((q) => q * Math.sin(t)), d, Math.cos(t)); ring.push(bark.vert(add(add(c, side, x * size), d, y * size), norm(add(e, face, f * 0.6)), 0.05, 0.25 + uo + x * 0.45, 0.5 - y * 0.8, BARK.succulent, 0, ao, ph, 0)); }
      for (let k = 0; k < sides; k++) if (f > 0) bark.tri(hub, ring[k + 1], ring[k]); else bark.tri(hub, ring[k], ring[k + 1]);
    }
  }
});
const cane = (s) => custom('cane', 3.4, 1.5, 0.3, (_, leaf, level) => { seed = s; const n = [22, 13, 7][level]; for (let k = 0; k < n; k++) { const a = rnd() * 6.28, q = Math.sqrt(rnd()) * 0.85, p = [Math.cos(a) * q, -0.1, Math.sin(a) * q], h = range(2.3, 3.4); for (const roll of level ? [rnd() * 3] : [0.2, 1.77]) card(leaf, { p, d: norm([gauss() * 0.1 + p[0] * 0.12, 1, gauss() * 0.1 + p[2] * 0.12]), roll: roll + a, size: h, width: [0.42, 0.5, 0.75][level], layer: CARD.cane, limb: 0, ao: 0.85, centre: [0, 0.8, 0], flex: 0.35, bend: 0.06, rows: level ? 1 : 3, puff: 0.5 }); } });
const bunch = (s, H, green) => custom('bunchgrass', H, H * 0.8, 0.1, (_, leaf, level) => { seed = s; for (let k = 0; k < [6, 4, 2][level]; k++) card(leaf, { p: [gauss() * 0.05, -0.04, gauss() * 0.05], d: norm([gauss() * 0.16, 1, gauss() * 0.16]), roll: k * 1.1 + s, size: H * range(0.9, 1.1), width: 1.35, layer: green ? CARD.grass_green : CARD.grass_dry, limb: 0, ao: 0.95, centre: [0, -0.2, 0], flex: 0.45, rows: level ? 1 : 2, puff: 0.7 }); });
const knees = custom('knees', 0.7, 0.9, 0.3, (bark, _, level) => { seed = 8; for (let k = 0; k < 9; k++) { const a = rnd() * 6.28, q = 0.15 + rnd() * 0.75, h = range(0.22, 0.7), x = Math.cos(a) * q, z = Math.sin(a) * q; const c = { pts: [0, 0.25, 0.6, 0.9, 1].map((t) => [x + gauss() * 0.01, -0.2 + (h + 0.2) * t, z]), r: [0.13, 0.085, 0.055, 0.035, 0.004].map((r) => r * (0.6 + h)), limb: 0 }; tube(bark, c, { layer: BARK.cypress, sides: [8, 5, 4][level], picks: level ? [0, 2, 4] : [0, 1, 2, 3, 4], tile: 0.5, flex: () => 0, ao: (p) => 0.5 + clamp(p[1]) }); } });

/** Leaf sprays standing out from the surface of a solid shape, over a dark core that stops light from showing through. */
const clipped = (name, s, layer, count, size, form, H, R, more) => custom(name, H, R, 0.05, (bark, leaf, level) => {
  seed = s; more?.(bark, leaf, level); const n = Math.round(count * [1, 0.5, 0.22][level]);
  for (let k = 0; k < n; k++) {
    const f = form(k, n); if (!f) continue; const { p, d, ao, long = 1, free = 0 } = f, big = size * long * range(0.8, 1.2) * [1, 1.32, 1.9][level];
    // Along the surface like shingles, mostly upwards, with the tips lifted out of it. `free` ones stand straight out.
    const t0 = norm(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), t1 = cross(t0, d), a = 1.5708 + gauss() * (Math.abs(d[1]) < 0.8 ? 0.75 : 3), out = free ? 1.6 : range(0.35, 0.95), way = norm(add(add(t0.map((x) => x * Math.cos(a)), t1, Math.sin(a) * (t1[1] < 0 ? -1 : 1)), d, out));
    card(leaf, { p: add(add(p, way, -big * 0.42), d, -0.03), d: way, toward: norm(add(d, [gauss() * 0.4, gauss() * 0.3 + 0.2, gauss() * 0.4])), size: big, layer, limb: 0, ao: clamp(ao * range(0.80, 1.05)), centre: add(p, d, -0.5), flex: 0.22, puff: 0.7 });
  }
});
/** Stems between the soil and the leaves. */
const legs = (bark, level, s, n, reach, top, r = 0.011) => { if (level === 2) return; seed = s * 13 + 5; for (let k = 0; k < n; k++) { const a = rnd() * 6.283, x = reach[0] * (rnd() * 2 - 1), z = reach[1] * (rnd() * 2 - 1), h = top * range(0.8, 1.2), mid = [x + gauss() * 0.02, h * 0.5, z + gauss() * 0.02]; tube(bark, { pts: [[x * 0.8, -0.08, z * 0.8], mid, [x + Math.cos(a) * 0.05, h, z + Math.sin(a) * 0.05]], r: [r * 1.3, r, r * 0.7], limb: 0 }, { layer: BARK.elm, sides: level ? 3 : 5, picks: level ? [0, 2] : [0, 1, 2], tile: 0.4, flex: () => 0, ao: (p) => 0.75 - 0.5 * clamp(p[1] / top) }); } };
/**
 * One metre of clipped hedge along x, 70 cm deep and 85 cm high. Its ends have the same height in every variant, so any two fit together.
 * `bite`: where something tore a piece out and the twigs show. `shoots`: how many twigs have outgrown the last cut.
 */
const hedge = (s, { bite, shoots = 5, sag = 0, name = 'hedge' } = {}) => {
  const top = (x) => 0.80 - sag * Math.max(0, 1 - (x / 0.36) ** 2) + 0.022 * Math.sin(x * 9 + s) * (1 - (x / 0.55) ** 2), hole = bite && { p: [bite[0], bite[1], bite[2] * 0.33], r: bite[3] };
  return clipped(name, s, CARD.box, 205, 0.27, (k, n) => {
    if (k >= n - Math.round(shoots * n / 205)) { const x = range(-0.45, 0.45), z = range(-0.22, 0.22); return { p: [x, top(x) + 0.06, z], d: norm([gauss() * 0.25, 1, gauss() * 0.25]), ao: 1, long: range(0.9, 1.25), free: 1 }; }
    const x = range(-0.50, 0.50), side = rnd() < 0.5 ? 1 : -1; let q;
    if (rnd() < 0.13) { const y = range(0.06, 0.74); q = { p: [side * 0.49, y, range(-0.24, 0.24)], d: [side, 0.12, 0], ao: 0.40 + 0.62 * y }; } // the ends of a row
    else if (rnd() < 0.34) q = { p: [x, top(x) + range(-0.03, 0.02), range(-0.31, 0.31)], d: [0, 1, 0], ao: 1 };
    else { const y = 0.03 + 0.77 * rnd() ** 0.9; q = { p: [x, y, side * (0.33 - 0.05 * y + 0.02 * Math.sin(x * 7 + y * 9 + s))], d: [0, 0.12, side], ao: 0.40 + 0.62 * y }; }
    return hole && len(sub(q.p, hole.p)) < hole.r * range(0.75, 1.1) ? null : q;
  }, 1.0, 0.65, (bark, leaf, level) => {
    core(leaf, level, { c: [0, 0.39 - sag * 0.4, 0], r: [0.49, 0.32 - sag * 0.4, 0.22], square: 0.5, lump: 0.03, s, dent: hole }); legs(bark, level, s, 6, [0.40, 0.12], 0.14, 0.008);
    if (hole && level < 2) for (let k = 0; k < 9; k++) { const z = Math.sign(hole.p[2]), p0 = [hole.p[0] + gauss() * 0.10, hole.p[1] - 0.12 + gauss() * 0.05, hole.p[2] - z * 0.20], p1 = add(p0, [gauss() * 0.10, range(0.08, 0.20), z * range(0.10, 0.22)]); tube(bark, { pts: [p0, p1], r: [0.006, 0.0025], limb: 0 }, { layer: BARK.elm, sides: 3, picks: [0, 1], tile: 0.3, flex: () => 0.1, ao: () => 0.6 }); }
  });
};
/** A round bush. `ragged` 0 is clipped to a ball, 1 has not seen shears for years. */
const bush = (name, s, layer, H, R, count, size, ragged) => {
  const wave = (d) => 1 + ragged * 0.16 * (Math.sin(d[0] * 4.3 + s) + Math.sin(d[1] * 5.1 + s * 2.1) + Math.sin(d[2] * 4.7 + s * 3.3)), mid = H * 0.47, ry = H * 0.45, rx = R * 0.80;
  return clipped(name, s, layer, count, size, (k, n) => {
    const y = 1 - 1.80 * (k + 0.5) / n, a = k * 2.39996, q = Math.sqrt(Math.max(0, 1 - y * y)), d = [Math.cos(a) * q, y, Math.sin(a) * q], w = wave(d) * range(1 - 0.10 * ragged, 1 + 0.06 * ragged);
    return { p: [d[0] * rx * w, mid + d[1] * ry * w, d[2] * rx * w], d: norm([d[0], d[1] + 0.25 * ragged, d[2]]), ao: 0.45 + 0.55 * clamp(y * 0.6 + 0.55), ...(y > 0.2 && rnd() < 0.30 * ragged ? { long: 1.3, free: 1 } : {}) };
  }, H, R, (bark, leaf, level) => { core(leaf, level, { c: [0, mid, 0], r: [rx * 0.70, ry * 0.72, rx * 0.70], lump: 0.03 + 0.05 * ragged, s }); legs(bark, level, s, 5, [R * 0.18, R * 0.18], H * 0.18, 0.009); });
};
/**
 * A bush nobody planted: yaupon, cenizo, agarita. Fifteen to twenty thin stems rise from the ground side by side, lean apart, fork near the top and carry
 * their leaves at the ends. The crown is several lopsided heads with sky between them, and below it stand last year's dead twigs.
 */
const wild = (s, H, R, { layer = CARD.yaupon, stems = 17, spray = 0.30, per = 9, open = 0.74, name = 'shrub' } = {}) => custom(name, H, R, 0.05, (bark, leaf, level) => {
  seed = s * 911 + 7; const heads = []; for (let k = 0; k < 4; k++) { const a = k * 1.9 + s, q = R * range(0.25, 0.55); heads.push([Math.cos(a) * q, H * range(0.42, 0.72), Math.sin(a) * q, R * range(0.38, 0.56), H * range(0.22, 0.34)]); }
  // A stem goes to the head on its own side, so they lean apart and do not cross.
  const nearest = (a) => heads.reduce((b, h) => (Math.cos(a - Math.atan2(h[2], h[0])) + gauss() * 0.35 > Math.cos(a - Math.atan2(b[2], b[0])) ? h : b)), dead = [];
  const keep = [1, 0.55, 0.15][level], grow = [1, 1.3, 2.3][level];
  for (let k = 0; k < stems; k++) {
    // Every stem has its own place in the ground and its own head to reach.
    const a = k * 2.39996 + s, q = R * 0.27 * Math.sqrt((k + 0.5) / stems), h = nearest(a), b = rnd() * 6.283, e = Math.sqrt(rnd()), foot = [Math.cos(a) * q, -0.06, Math.sin(a) * q], tip = [h[0] + Math.cos(b) * h[3] * e, h[1] + h[4] * range(-0.5, 1) * Math.sqrt(1 - e * e * 0.8), h[2] + Math.sin(b) * h[3] * e];
    const bow = [gauss() * 0.04, 0, gauss() * 0.04], at = (t) => { const p = mix(foot, tip, t); const lean = t * t; return [foot[0] + (tip[0] - foot[0]) * (0.35 * t + 0.65 * lean) + bow[0] * 4 * t * (1 - t), p[1], foot[2] + (tip[2] - foot[2]) * (0.35 * t + 0.65 * lean) + bow[2] * 4 * t * (1 - t)]; }, thick = range(0.0038, 0.0078) * (0.6 + 0.4 * H), flex = (p) => 0.35 * clamp(p[1] / H);
    const line = [0, 0.3, 0.6, 0.85, 1].map(at); if (level < 2) tube(bark, { pts: line, r: [thick, thick * 0.9, thick * 0.7, thick * 0.45, 0.002], limb: 0 }, { layer: BARK.elm, sides: level ? 3 : 4, picks: level ? [0, 2, 4] : [0, 1, 2, 3, 4], tile: 0.35, flex, ao: (p) => 0.45 + 0.5 * clamp(p[1] / H) });
    dead.push([at(range(0.12, 0.42)), Math.atan2(tip[2] - foot[2], tip[0] - foot[0])]);
    for (let f = 0; f < per; f++) {
      const t = 1 - open * (f / per) ** 1.3 * range(0.8, 1.1), p = at(t), w = f * 2.4 + k, up = range(0.15, 0.8), out = norm([p[0], 0.001, p[2]]), d = norm([Math.cos(w) * 0.8 + out[0] * 0.5, up, Math.sin(w) * 0.8 + out[2] * 0.5]), size = spray * range(0.72, 1.2), roll = rnd() * 6.283, reach = f ? range(0.03, 0.13) : 0, use = rnd() < keep || f === 0 && level < 2; if (!use) continue;
      const root = add(p, d, reach); if (reach > 0.05 && !level) tube(bark, { pts: [p, root], r: [thick * 0.4, 0.002], limb: 0 }, { layer: BARK.elm, sides: 3, picks: [0, 1], tile: 0.3, flex, ao: () => 0.6 });
      card(leaf, { p: add(root, d, -size * 0.12), d, roll, size: size * grow, layer, limb: 1 + (k % 31), ao: 0.42 + 0.58 * clamp((p[1] / H - 0.35) * 1.2 + Math.hypot(p[0], p[2]) / R * 0.35), centre: [h[0], h[1] - h[4] * 1.2, h[2]], flex: 0.5, bend: 0.06, puff: 0.55 });
    }
  }
  // Dead twigs, each on a stem. From afar two of them stand for all the stems.
  for (let k = 0; k < [9, 5, 2][level]; k++) { const [p, a] = dead[(k * 5) % dead.length], w = a + gauss() * 1.1; card(leaf, { p: level === 2 ? [0, -0.02, 0] : p, d: level === 2 ? norm([k ? 0.12 : -0.1, 1, k ? -0.1 : 0.12]) : norm([Math.cos(w) * 0.7, range(0.35, 1), Math.sin(w) * 0.7]), roll: rnd() * 6.283, size: level === 2 ? H * 0.6 : range(0.2, 0.34), layer: CARD.elm, limb: 0, ao: 0.45, centre: [0, 0, 0], flex: 0.2, puff: 0.4 }); }
});
const boxHedge = hedge(31, { name: 'box' }), boxBall = bush('box', 32, CARD.box, 0.95, 0.60, 112, 0.25, 0.25);
/** Fans on long stalks that come straight out of the ground. */
const palmetto = (s, H) => custom('palmetto', H, 0.9, 0.05, (_, leaf, level) => { seed = s; const n = [13, 9, 6][level]; for (let k = 0; k < n; k++) { const a = k * 2.39996 + s, el = 1.35 - 0.95 * (k / n) ** 0.8; card(leaf, { p: [Math.cos(a) * 0.05, -0.05, Math.sin(a) * 0.05], d: norm([Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)]), roll: 1.5708 + gauss() * 0.35, size: H * range(0.85, 1.1), layer: CARD.sabal, limb: 0, ao: 0.95 - 0.3 * (k / n), centre: [0, -0.2, 0], flex: 0.3, bend: 0.10, rows: [4, 2, 1][level], puff: 0.45 }); } });
const rosemary = clipped('rosemary', 33, CARD.rosemary, 46, 0.46, (k, n) => { const y = 1 - 0.95 * (k + 0.5) / n, a = k * 2.39996, q = Math.sqrt(Math.max(0, 1 - y * y)), d = [Math.cos(a) * q, y, Math.sin(a) * q]; return { p: [d[0] * 0.42, 0.10 + d[1] * 0.34, d[2] * 0.42], d, ao: 0.55 + 0.45 * y }; }, 0.65, 0.65);
const stems = (name, s, layer, n, H, R, size, more) => custom(name, H, R, 0.05, (bark, leaf, level) => { seed = s; const m = Math.max(2, Math.round(n * [1, 0.6, 0.35][level])); for (let k = 0; k < m; k++) { const a = k * 2.39996, q = Math.sqrt((k + 0.4) / m) * R * 0.42, p = [Math.cos(a) * q, -0.03, Math.sin(a) * q]; card(leaf, { p, d: norm([p[0] * 0.7 / R + gauss() * 0.10, 1, p[2] * 0.7 / R + gauss() * 0.10]), roll: a + gauss(), size: size * range(0.72, 1.12) * [1, 1.08, 1.2][level], width: [1, 1.15, 1.35][level], layer: Array.isArray(layer) ? layer[k % layer.length] : layer, limb: 0, ao: 0.92, centre: [0, H * 0.2, 0], flex: 0.4, bend: 0.03, rows: level ? 1 : 2, puff: 0.65 }); } more?.(leaf, level); });
/** Bare canes from one root, each with a loose head of fronds. */
const nandina = (s, H) => custom('nandina', H, 0.55, 0.05, (bark, leaf, level) => {
  seed = s; const canes = 10; for (let k = 0; k < canes; k++) {
    const a = k * 2.39996 + s, q = Math.sqrt((k + 0.4) / canes), h = H * range(0.52, 0.86) * (1.05 - 0.25 * q), foot = [Math.cos(a) * q * 0.11, -0.05, Math.sin(a) * q * 0.11], head = [Math.cos(a) * q * 0.24, h, Math.sin(a) * q * 0.24], fronds = 5, keep = [5, 3, 1][level];
    if (level < 2) tube(bark, { pts: [foot, add(mix(foot, head, 0.5), [gauss() * 0.02, 0, gauss() * 0.02]), head], r: [0.008, 0.007, 0.005], limb: 0 }, { layer: BARK.elm, sides: level ? 3 : 4, picks: level ? [0, 2] : [0, 1, 2], tile: 0.35, flex: (p) => 0.25 * clamp(p[1] / H), ao: () => 0.55 });
    for (let f = 0; f < fronds; f++) { const b = a + f * 1.9 + gauss() * 0.3, u = 1 - 0.16 * f, el = 1.15 - 0.27 * f, size = range(0.36, 0.48) * (H + 0.4) / 1.4, roll = 1.5708 + gauss() * 0.7, d = norm([Math.cos(b) * Math.cos(el), Math.sin(el), Math.sin(b) * Math.cos(el)]); if (f >= keep) continue; card(leaf, { p: mix(foot, head, u), d, roll, size: size * [1, 1.25, 2.0][level], layer: CARD.nandina, limb: 0, ao: 0.62 + 0.38 * u * (h / H), centre: [0, H * 0.35, 0], flex: 0.4, bend: 0.16, rows: level ? 1 : 2, puff: 0.6 }); }
  }
});
const border = (s, H) => stems('border', s, CARD.strap, 6, H, 0.28, H * 1.05);
const muhly = stems('muhly', 41, CARD.muhly, 9, 0.85, 0.6, 0.88);
const pampas = (s) => stems('pampas', s, CARD.grass_dry, 13, 2.6, 1.3, 1.65, (leaf, level) => { for (let k = 0; k < [11, 8, 6][level]; k++) { const a = k * 2.39996 + s, q = 0.10 + 0.22 * rnd(); card(leaf, { p: [Math.cos(a) * q, 0, Math.sin(a) * q], d: norm([Math.cos(a) * 0.17 + gauss() * 0.04, 1, Math.sin(a) * 0.17 + gauss() * 0.04]), roll: a, size: range(2.0, 2.75), width: [0.62, 0.7, 0.85][level], layer: CARD.plume, limb: 0, ao: 1, centre: [0, 1, 0], flex: 0.5, bend: 0.05, rows: level ? 1 : 3, puff: 0.6 }); } });
const reed = (s, H) => stems('reed', s, [CARD.cattail_a, CARD.cattail_b], [9, 7, 11][s % 3], H, 0.7, H);
const weedy = (s, H) => stems('weed', s, CARD.weed, 4, H, H * 0.5, H);
const pansies = (s) => custom('pansy', 0.24, 0.24, 0.02, (_, leaf, level) => { seed = s; const n = [13, 7, 4][level]; for (let k = 0; k < n; k++) { const a = k * 2.39996 + s, q = 0.11 * Math.sqrt(k / n); card(leaf, { p: [Math.cos(a) * q, -0.015, Math.sin(a) * q], d: norm([Math.cos(a) * 0.55, 1, Math.sin(a) * 0.55]), roll: 1.5708 - a + gauss() * 0.3, size: range(0.22, 0.28), width: 1.25, layer: s % 2 ? CARD.pansy_y : CARD.pansy_p, limb: 0, ao: 0.95, centre: [0, -0.1, 0], flex: 0.15, puff: 0.75 }); } });
const vine = (s) => custom('vine', 1.35, 0.6, 0.02, (_, leaf, level) => { seed = s; const n = [15, 8, 4][level]; for (let k = 0; k < n; k++) { const y = range(-0.05, 0.75), side = k % 2 ? 1 : -1; card(leaf, { p: [range(-0.42, 0.42), y, side * range(0.02, 0.11)], d: norm([gauss() * 0.3, 1, side * 0.12]), roll: (side > 0 ? 0 : 3.14159) + gauss() * 0.35, size: range(0.55, 0.85) * [1, 1.25, 1.6][level], width: 1.05, layer: CARD.ivy, limb: 0, ao: 0.6 + 0.4 * clamp(y + 0.3), centre: [0, y, -side * 0.6], flex: 0.12, puff: 0.6 }); } });
const sapling = (s, H, R) => tree({ name: 'sapling', H, R, bole: H * 0.3, bark: 'elm', crown: egg(R, H * 0.25, H, 0.45), points: 150, step: 0.20, reach: 2, kill: 0.38, up: 0.16, wobble: 0.14, trunkRadius: 0.028, tipRadius: 0.0045, flare: 0, flareHeight: 1, centre: 0.5, tile: 0.5, card: { size: 0.62, every: 0.20, maxRadius: 0.018, spread: 0.7, tip: 1, out: 0.2, lift: 0.15, layers: [CARD.elm, CARD.elm, s % 2 ? CARD.redoak : CARD.elm], width: 0.9 } }, s + 40);
/** Long ribbons rising from the river bed and trailing downstream, towards +z. */
const rice = (s) => custom('rice', 0.5, 1.6, 0.05, (_, leaf, level) => { seed = s; const n = [10, 6, 4][level]; for (let k = 0; k < n; k++) { const x = gauss() * 0.24, z = gauss() * 0.22, rise = range(0.10, 0.34); card(leaf, { p: [x, -0.04, z], d: norm([gauss() * 0.09, rise, 1]), roll: 1.5708 + gauss() * 0.5, size: range(1.3, 2.3), width: [0.42, 0.5, 0.66][level], layer: CARD.rice, limb: 0, ao: 0.7 + 0.3 * rnd(), centre: [0, -1, 0.8], flex: 0.55, bend: rise * 0.5, rows: level ? 3 : 6, puff: 0.7 }); } });
/** A low mound lying on the ground, seen from above. The shader tilts it to the slope. */
const patch = (name, layer, L, D, rise, s) => custom(name, rise, L / 2, 0.02, (_, leaf, level) => {
  seed = s; const nx = [6, 4, 2][level], nz = [4, 2, 1][level], start = leaf.v.length;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / nz, x = (u - 0.5) * 2, z = (v - 0.5) * 2, e = clamp(1 - x * x) * clamp(1 - z * z); leaf.vert([x * L / 2, 0.012 + rise * e * (level === 2 ? 1 : range(0.8, 1.15)), z * D / 2], norm([x * rise * 1.6 / L, 1, z * rise * 1.6 / D]), 0, u, v, 16 + layer, 0, 0.95, 0.5 + 0.1 * s, 0); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = start + j * (nx + 1) + i; leaf.tri(a, a + nx + 1, a + 1); leaf.tri(a + 1, a + nx + 1, a + nx + 2); }
  if (layer === CARD.drift && level < 2) for (let k = 0; k < (level ? 7 : 16) * (D < 0.4 ? 0.7 : 1); k++) { const x = range(-0.42, 0.42) * L, z = range(-0.40, 0.40) * D, c = (rnd() * 4) | 0, r = 3 - ((rnd() * 3) | 0); card(leaf, { p: [x, rise * 0.6, z], d: norm([gauss(), range(0.1, 0.9), gauss()]), roll: rnd() * 6, size: range(0.055, 0.09), layer: CARD.litter, limb: 0, ao: 1, centre: [x, -0.2, z], flex: 0.1, uv: [c / 4, r / 4, (c + 1) / 4, (r + 1) / 4], puff: 0.6 }); }
});

const VARIANTS = [
  liveoak(1, 9.5, 6.4, 2.1), liveoak(2, 11, 6.0, 2.6), liveoak(3, 8.2, 6.6, 1.8), liveoak(4, 12.5, 5.6, 3.4), liveoak(5, 6.5, 3.2, 2.0),
  juniper(1, 6.5, 2.8, 1), juniper(2, 7.8, 2.9, 3), juniper(3, 5.2, 2.6, 4), juniper(4, 9, 3.0, 1),
  cypress(1, 21, 5.0), cypress(2, 25, 5.6), cypress(3, 17, 4.6),
  pecan(1, 16, 6.4), pecan(2, 19, 6.8), pecan(3, 14, 5.8),
  elm(1, 10, 4.2), elm(2, 12, 4.2), elm(3, 8.5, 3.6), elm(4, 6, 2.5),
  redoak(1, 10, 4.4), redoak(2, 11.5, 4.6), redoak(3, 7.5, 3.4),
  crepe(1, 4.2, 1.7, 5), crepe(2, 3.6, 1.5, 4), sabal(1, 6), sabal(2, 9),
  wild(1, 1.25, 0.9), wild(2, 1.9, 1.15, { stems: 21, spray: 0.34 }), shrubBare(1, 1.8, 1.1), shrubBare(2, 2.5, 1.3),
  cane(1), cane(2), agave, yucca(1, 0), yucca(2, 0.7), pear(1), pear(2), bunch(1, 0.85, false), bunch(2, 0.6, false), bunch(3, 0.7, true), knees,
  boxHedge, boxBall, rosemary, nandina(51, 1.15), nandina(52, 0.85), muhly, pampas(1), pampas(2), reed(3, 1.9), reed(4, 1.35), reed(5, 2.3), weedy(61, 0.34), weedy(62, 0.55), pansies(1), pansies(2), vine(1), vine(2), sapling(1, 3.4, 0.95), sapling(2, 2.3, 0.7), sapling(3, 4.6, 1.3), rice(1), rice(2),
  patch('drift', CARD.drift, 1.55, 0.55, 0.055, 1), patch('drift', CARD.drift, 1.25, 1.05, 0.05, 2), patch('drift', CARD.drift, 1.5, 0.30, 0.035, 3), patch('mulch', CARD.mulch, 1.45, 1.25, 0.05, 1), patch('soil', CARD.soil, 1.35, 0.80, 0.014, 1), patch('soil', CARD.soil, 1.7, 1.5, 0.016, 2),
  // instances.bin refers to plants by their place in this list, so new ones go to the end. planted.mjs spreads neighbours over the variants of a family.
  hedge(71, { shoots: 9 }), hedge(72, { bite: [0.12, 0.52, 1, 0.24], shoots: 4 }), hedge(73, { sag: 0.10, shoots: 6 }), hedge(74, { bite: [-0.2, 0.74, -1, 0.20], shoots: 8 }),
  bush('ball', 75, CARD.box, 1.0, 0.58, 112, 0.26, 0.45), bush('yaupon', 76, CARD.yaupon, 1.15, 0.68, 118, 0.33, 0.8), bush('yaupon', 77, CARD.yaupon, 1.0, 0.75, 118, 0.33, 1), bush('yaupon', 78, CARD.yaupon, 1.4, 0.62, 118, 0.34, 0.9),
  nandina(79, 1.0), palmetto(80, 1.15), palmetto(81, 0.85), border(82, 0.36), border(83, 0.28),
  wild(3, 0.85, 0.8, { layer: CARD.nandina, stems: 14, spray: 0.27, per: 7 }), wild(4, 1.55, 0.85, { stems: 16, per: 10, open: 0.8 }), wild(5, 1.1, 1.2, { layer: CARD.shrub, stems: 19, spray: 0.32 }), wild(6, 2.4, 1.2, { stems: 17, spray: 0.36, open: 0.62 }),
];

function pack(kind) {
  const total = VARIANTS.reduce((n, v) => n + v.lods.reduce((m, l) => m + l[kind].v.length, 0), 0), tris = VARIANTS.reduce((n, v) => n + v.lods.reduce((m, l) => m + l[kind].i.length, 0), 0);
  const pos = new Float32Array(total * 3), nor = new Int8Array(total * 4), uv = new Uint16Array(total * 2), dat = new Uint8Array(total * 4), rad = new Float32Array(total), idx = new Uint32Array(tris);
  let v = 0, i = 0;
  VARIANTS.forEach((variant) => variant.lods.forEach((lod) => {
    const m = lod[kind], base = v; lod[`${kind}Range`] = [i, m.i.length];
    for (const [p, n, flex, s, t, layer, limb, ao, phase, r] of m.v) {
      pos.set(p, v * 3); nor.set([n[0] * 127, n[1] * 127, n[2] * 127, clamp(flex) * 127], v * 4); uv.set([clamp(s / 16) * 65535, clamp(t / 16) * 65535], v * 2); dat.set([layer, limb, clamp(ao) * 255, phase * 255], v * 4); rad[v] = r; v++;
    }
    for (const q of m.i) idx[i++] = base + q;
  }));
  return { total, tris, parts: [pos, nor, uv, dat, rad, idx] };
}
const kinds = { bark: pack('bark'), leaf: pack('leaf') };
const header = { bark: { vertices: kinds.bark.total, indices: kinds.bark.tris }, leaf: { vertices: kinds.leaf.total, indices: kinds.leaf.tris },
  variants: VARIANTS.map((v) => {
    let r = 0, h = 0; for (const m of [v.lods[0].bark, v.lods[0].leaf]) for (const [p] of m.v) { r = Math.max(r, Math.hypot(p[0], p[2])); h = Math.max(h, p[1]); }
    return { name: v.name, height: v.H, radius: v.R, trunk: v.trunk, tree: v.tree, boundRadius: +r.toFixed(2), boundHeight: +h.toFixed(2), lods: v.lods.map((l) => ({ bark: l.barkRange, leaf: l.leafRange })) };
  }) };
mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/plants.json`, JSON.stringify(header));
const body = Buffer.concat([kinds.bark, kinds.leaf].flatMap((k) => k.parts.map((a) => Buffer.from(a.buffer))));
writeFileSync(`${OUT}/plants.bin`, gzipSync(body, { level: 7 }));
console.table(header.variants.map((v, i) => ({ i, name: v.name, H: v.boundHeight, R: v.boundRadius, ...Object.fromEntries(v.lods.map((l, k) => [`L${k}`, `${l.bark[1] / 3}+${l.leaf[1] / 3}`])) })));
console.log((body.length / 1e6).toFixed(1), 'MB in memory');
