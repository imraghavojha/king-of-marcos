// Finds plants that somebody modelled in a building out of big flat facets. Real plants come from here (planting.py), with leaves and levels of detail.
// node --experimental-strip-types tools/models/vegetation/lumps.mjs [slug ...]      a table; --json for the machine
// A plant is known by its colour (leaf green, or leaf brown on a thing that also has green) and by its shape: faces that look in all directions. A
// painted wall or a sofa has faces in a few directions only. A leaf is large when its longest side is over 9 cm.
import { closeSync, existsSync, openSync, readFileSync, readSync, readdirSync } from 'node:fs';

/** The leaf colours of the home-made plants that stand outdoors, by the kit they come from, and what grows there instead. */
const KITS = [
  { colours: ['canvas#526041', 'canvas#585f36', 'canvas#6a7847', 'canvas#46572e', 'canvas#637743', 'canvas#8c9345', 'canvas#616438', 'canvas#656836', 'canvas#727944'], as: 'bed' }, // houses along the country and city streets
  { colours: ['canvas#43552c', 'canvas#657939', 'canvas#465f31', 'canvas#355638', 'canvas#506432', 'canvas#71783b', 'canvas#6d7a45', 'canvas#8a8a4a', 'canvas#4c5a3a', 'canvas#5b6943', 'canvas#69734b', 'canvas#5e7257'], as: 'bed' }, // the strip
  { colours: ['canvas#6d6a45', 'canvas#4d5b36', 'canvas#5b6440', 'canvas#41553a', 'canvas#4a5c3c', 'canvas#3a4d38', 'canvas#5d6b4c', 'canvas#6a7657', 'canvas#6b7a4c'], as: 'bed' },
  { colours: ['paint#5d7049', 'paint#6f7a48', 'paint#5f6f55', 'paint#6f7d62', 'paint#7d8a6c', 'paint#56663f', 'paint#66744a', 'paint#55614c', 'paint#5f6c55', 'paint#7f9a45', 'paint#486543', 'paint#4b6338', 'paint#4f6a3c', 'paint#4e6b3d', 'paint#5f7a45', 'paint#50683a', 'paint#5f7a42', 'paint#47603a', 'paint#4a6650', 'paint#7d8a4a', 'paint#6f7d42', 'paint#5f7d45', 'paint#687552', 'paint#3b6f4a'], as: 'bed' }, // campus halls
  { colours: ['paint#3f5531', 'paint#4d6338', 'paint#5f7443', 'paint#6f7d4a', 'paint#7f8c74', 'paint#8d987f', 'paint#6b7963', 'paint#a39460', 'paint#b5a572', 'paint#8a8150', 'paint#7f8450', 'paint#7a4f9a', 'paint#4c5f38'], as: 'bed' }, // the raised beds round the Square
  { colours: ['paint#3f5a34', 'paint#4f6b3a', 'paint#5d7a45', 'paint#4d6b3a', 'paint#5f7f45', 'paint#4a6638', 'paint#56733f', 'paint#6a8448', 'paint#4c6a43', 'paint#5d7c4c', 'paint#6f8a52'], as: 'pot' },
  { colours: ['paint#58695b', 'paint#647a68', 'paint#6f8574'], as: 'agave' },
];
const KIT = new Map(KITS.flatMap((k) => k.colours.map((c) => [c, k.as]))), plain = (m) => m.replace(/@.*/, '').replace(/!.*/, '');
const HEROES = new URL('../../city/heroes/', import.meta.url);
const TYPE = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, WIDE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
/** Leaf green: hue 55 to 165 degrees, not neon, not nearly grey. */
export function leafy(name) {
  const m = /^(paint|canvas|carpet|fabric|plaster|cloth)#([0-9a-f]{6})/.exec(name ?? ''); if (!m) return false;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(m[2].slice(i, i + 2), 16) / 255), hi = Math.max(r, g, b), lo = Math.min(r, g, b), c = hi - lo; if (c < 0.06 || c / hi < 0.16 || hi < 0.12) return false;
  const h = hi === r ? 60 * (((g - b) / c + 6) % 6) : hi === g ? 60 * ((b - r) / c + 2) : 60 * ((r - g) / c + 4); return h > 55 && h < 165;
}
const mul = (a, b) => { const o = new Float64Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const local = (n) => { if (n.matrix) return n.matrix; const [x, y, z, w] = n.rotation ?? [0, 0, 0, 1], [a, b, c] = n.scale ?? [1, 1, 1], [p, q, s] = n.translation ?? [0, 0, 0]; return [(1 - 2 * (y * y + z * z)) * a, 2 * (x * y + z * w) * a, 2 * (x * z - y * w) * a, 0, 2 * (x * y - z * w) * b, (1 - 2 * (x * x + z * z)) * b, 2 * (y * z + x * w) * b, 0, 2 * (x * z + y * w) * c, 2 * (y * z - x * w) * c, (1 - 2 * (x * x + y * y)) * c, 0, p, q, s, 1]; };

export function lumpsOf(slug) {
  // Only the parts that matter are read: all models together are several gigabytes.
  const fd = openSync(new URL(`${slug}/model.glb`, HEROES)), take = (at, length) => { const b = Buffer.alloc(length); readSync(fd, b, 0, length, at); return b; }, n = take(12, 4).readUInt32LE(0), g = JSON.parse(take(20, n)), bin = 20 + n + 8, hero = JSON.parse(readFileSync(new URL(`${slug}/hero.json`, HEROES), 'utf8'));
  const green = new Set((g.materials ?? []).flatMap((m, i) => (leafy(m.name) ? [i] : []))); if (!green.size) { closeSync(fd); return []; }
  const read = (i) => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], T = TYPE[a.componentType], w = WIDE[a.type], step = v.byteStride ?? w * T.BYTES_PER_ELEMENT, at = bin + (v.byteOffset ?? 0) + (a.byteOffset ?? 0), out = new T(a.count * w), size = w * T.BYTES_PER_ELEMENT, raw = take(at, (a.count - 1) * step + size); for (let k = 0; k < a.count; k++) out.set(new T(raw.buffer.slice(raw.byteOffset + k * step, raw.byteOffset + k * step + size)), k * w); return out; };
  const co = Math.cos(hero.yaw), si = Math.sin(hero.yaw), found = [], lids = [];
  const visit = (i, m0) => {
    const node = g.nodes[i], m = mul(m0, local(node)); for (const c of node.children ?? []) visit(c, m);
    const e = node.extras; if (e?.size && (e.panel === 'floor' || e.panel === 'roof')) { const [w, , d] = [e.size[0], 0, e.size[1] < e.size[2] ? e.size[2] : e.size[1]].map((x) => (x ?? 0) / 2), pts = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([x, z]) => [m[0] * x + m[8] * z + m[12], m[2] * x + m[10] * z + m[14]]); lids.push([Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1])), m[13]]); }
    if (node.mesh === undefined) return;
    const tris = [];
    for (const p of g.meshes[node.mesh].primitives) {
      if (!green.has(p.material)) continue; const v = read(p.attributes.POSITION), ix = p.indices === undefined ? Uint32Array.from({ length: v.length / 3 }, (_, k) => k) : read(p.indices);
      for (let k = 0; k < ix.length; k += 3) { const q = [0, 1, 2].map((e) => { const o = ix[k + e] * 3, [x, y, z] = [v[o], v[o + 1], v[o + 2]]; return [0, 1, 2].map((r) => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]); }), a = q[1].map((x, e) => x - q[0][e]), b = q[2].map((x, e) => x - q[0][e]), u = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...u); if (l < 1e-7) continue; tris.push({ c: [0, 1, 2].map((e) => (q[0][e] + q[1][e] + q[2][e]) / 3), n: u.map((x) => x / l), side: Math.max(Math.hypot(...a), Math.hypot(...b), Math.hypot(...q[2].map((x, e) => x - q[1][e]))), area: l / 2, material: g.materials[p.material].name }); }
    }
    if (tris.length < 6) return;
    // Things in one node that stand apart are separate plants.
    const cells = new Map(), key = (c) => c.map((x) => Math.floor(x / 0.6)); tris.forEach((t, k) => { const s = key(t.c).join(); cells.has(s) ? cells.get(s).push(k) : cells.set(s, [k]); });
    const seen = new Set(); for (const start of cells.keys()) { if (seen.has(start)) continue; const stack = [start], part = []; seen.add(start); while (stack.length) { const s = stack.pop(); part.push(...cells.get(s)); const [x, y, z] = s.split(',').map(Number); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const t = `${x + a},${y + b},${z + c}`; if (cells.has(t) && !seen.has(t)) { seen.add(t); stack.push(t); } } }
      const l = part.map((k) => tris[k]); if (l.length < 6) continue; const ways = new Set(l.map((t) => t.n.map((x) => Math.round(x * 2)).join())); const lo = [0, 1, 2].map((e) => Math.min(...l.map((t) => t.c[e]))), hi = [0, 1, 2].map((e) => Math.max(...l.map((t) => t.c[e]))); const size = hi.map((x, e) => x - lo[e]);
      const sides = l.map((t) => t.side).sort((a, b) => a - b), side = sides[sides.length >> 1], big = l.reduce((s, t) => s + (t.side > 0.09 ? t.area : 0), 0); if (ways.size < 9 || Math.max(...size) < 0.3 || size[1] < 0.12 || side < 0.09) continue;
      const mid = lo.map((x, e) => (x + hi[e]) / 2); found.push({ lo, hi, mid, at: l.map((t) => t.c), slug, node: node.name, x: hero.origin[0] + mid[0] * co + mid[2] * si, y: hero.origin[1] + lo[1], z: hero.origin[2] - mid[0] * si + mid[2] * co, wide: Math.max(size[0], size[2]), high: size[1], side, faces: l.length, big, ways: ways.size, materials: [...new Set(l.map((t) => t.material))] }); }
  };
  for (const r of g.scenes[g.scene ?? 0].nodes) visit(r, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); closeSync(fd);
  // Indoors: under a roof and inside the outline of the house. A bed under an awning on the pavement is outdoors.
  const within = (x, z) => (hero.footprints ?? []).some((f) => { const r = typeof f[0][0] === 'number' ? f : f[0]; let odd = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [p, q] = r[j]; if (b > -z !== q > -z && x < ((p - a) * (-z - b)) / (q - b) + a) odd = !odd; } return odd; });
  for (const q of found) { q.covered = within(q.mid[0], q.mid[2]) && lids.some(([a, b, c, d, y]) => y > q.hi[1] - 0.1 && q.mid[0] > a && q.mid[0] < b && q.mid[2] > c && q.mid[2] < d); const as = q.materials.map((m) => KIT.get(plain(m))).filter(Boolean); q.as = as.length * 2 > q.materials.length ? as[0] : null; }
  return found;
}

/** Which faces of a model go and which plants come. Boxes are in the model's own axes; rows are those of planting.py. */
export function replacement(slug) {
  const hero = JSON.parse(readFileSync(new URL(`${slug}/hero.json`, HEROES), 'utf8')), c = Math.cos(hero.yaw), s = Math.sin(hero.yaw), boxes = [], rows = []; let seed = 7; for (const ch of slug) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296), r3 = (x) => Math.round(x * 1000) / 1000;
  // A gardener plants a house with two or three kinds, not with ten.
  const taste = [['box', 'nandina', 'border'], ['yaupon', 'rosemary', 'bunchgrass'], ['nandina', 'yaupon', 'border'], ['box', 'rosemary', 'border'], ['yaupon', 'nandina', 'bunchgrass']][Math.floor(rnd() * 5)];
  for (const q of lumpsOf(slug)) {
    if (!q.as || q.covered) continue; boxes.push([q.node, ...q.lo.map((x) => r3(x - 0.3)), ...q.hi.map((x) => r3(x + 0.3))]);
    const wx = q.hi[0] - q.lo[0], wz = q.hi[2] - q.lo[2], high = q.high + 0.08, flat = high < 0.3, gap = flat ? 0.55 : Math.min(Math.max(high * 1.1, 0.6), 1.1), nx = Math.max(1, Math.round(wx / gap)), nz = Math.max(1, Math.round(wz / gap));
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const x = q.lo[0] + wx * (i + 0.5) / nx + (nx > 1 ? (rnd() - 0.5) * gap * 0.35 : 0), z = q.lo[2] + wz * (j + 0.5) / nz + (nz > 1 ? (rnd() - 0.5) * gap * 0.35 : 0);
      if (nx * nz > 1 && !q.at.some((p) => Math.hypot(p[0] - x, p[2] - z) < gap * 0.75)) continue;
      const u = rnd(), name = q.as === 'agave' ? 'agave' : q.as === 'pot' ? (high > 0.9 ? 'palmetto' : u < 0.5 ? 'yaupon' : 'nandina') : flat ? (u < 0.45 ? 'border' : u < 0.8 ? 'bunchgrass' : 'weed') : u < 0.6 ? taste[0] : u < 0.85 ? taste[1] : taste[2];
      const natural = { box: 1, yaupon: 1.2, nandina: 1, rosemary: 0.65, border: 0.32, bunchgrass: 0.7, weed: 0.45, agave: 0.95, palmetto: 1 }[name], one = nx * nz === 1, size = Math.min(Math.max(name === 'border' || name === 'weed' ? 0.9 + 0.3 * rnd() : (one ? Math.max(high, q.wide * 0.75) : high * (0.85 + 0.4 * rnd())) / natural, 0.42), 1.5);
      rows.push([name, r3(hero.origin[0] + x * c + z * s), r3(hero.origin[1] + q.lo[1] - 0.05), r3(hero.origin[2] - x * s + z * c), r3(rnd() * 6.283), r3(size), r3(size), r3(rnd()), Math.floor(rnd() * 65536), q.node]);
    }
  }
  // Clumps overlap where a builder wanted them thick. Real plants need room, and the small renderer draws at most some 150 new ones in 50 m.
  const apart = []; for (const r of rows) if (!apart.some((q) => Math.hypot(q[1] - r[1], q[3] - r[3]) < 0.5)) apart.push(r);
  return { boxes, rows: apart };
}
/** Is this face part of a plant that is replaced? `x, y, z` is its middle in the model's axes. */
export const goes = (boxes, node, material, x, y, z) => KIT.has(plain(material)) && boxes.some((b) => b[0] === node && x > b[1] && y > b[2] && z > b[3] && x < b[4] && y < b[5] && z < b[6]);
export const slugs = () => readdirSync(HEROES).filter((s) => existsSync(new URL(`${s}/model.glb`, HEROES)) && existsSync(new URL(`${s}/hero.json`, HEROES))).sort();
if (process.argv[1]?.endsWith('lumps.mjs')) {
  const json = process.argv.includes('--json'), part = process.argv.find((a) => a.startsWith('--part='))?.slice(7).split('/').map(Number), only = process.argv.slice(2).filter((a) => !a.startsWith('--')), all = (only.length ? only : slugs()).filter((_, i) => !part || i % part[1] === part[0] - 1).flatMap(lumpsOf);
  if (json) console.log(JSON.stringify(all.map(({ at, ...q }) => q))); else for (const q of all) console.log(`${q.slug.padEnd(26)}${q.node.slice(0, 26).padEnd(28)}${q.x.toFixed(1).padStart(8)}${q.y.toFixed(1).padStart(7)}${q.z.toFixed(1).padStart(8)}  ${q.wide.toFixed(1)} x ${q.high.toFixed(1)} m  ${q.faces} faces, ${(q.side * 100).toFixed(0)} cm`);
}
