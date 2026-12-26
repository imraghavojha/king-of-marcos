// Turns one built character into the file the game loads: four levels of detail and baked occlusion.
// node pack.mjs <work folder> <output folder> <id>...
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { MeshoptSimplifier } from 'meshoptimizer';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';

await MeshoptSimplifier.ready;
const [work, out, ...ids] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

function npz(path) {
  const b = readFileSync(path), result = {}, at = b.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
  let count = b.readUInt16LE(at + 10), p = b.readUInt32LE(at + 16);
  while (count--) {
    const nameLength = b.readUInt16LE(p + 28), size = b.readUInt32LE(p + 24), local = b.readUInt32LE(p + 42), name = b.toString('latin1', p + 46, p + 46 + nameLength).replace('.npy', '');
    const start = local + 30 + b.readUInt16LE(local + 26) + b.readUInt16LE(local + 28), data = b.subarray(start, start + size), head = data.readUInt16LE(8), type = /'descr': '([^']+)'/.exec(data.toString('latin1', 10, 10 + head))[1];
    const raw = data.subarray(10 + head), T = { '<f4': Float32Array, '|u1': Uint8Array, '<u4': Uint32Array }[type];
    result[name] = new T(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
    p += 46 + nameLength + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  return result;
}

const LAYERS = ['denim', 'canvas', 'jersey', 'nylon', 'flannel', 'leather', 'rubber', 'webbing', 'metal', 'plastic', 'rib', 'stitch', 'fleece', 'skin', 'eye', 'hair', 'glass', 'print', 'indigo'];
/** Bones in the skeleton. The game refuses a file made for another number, see data.ts. */
const BONES = 76;
const KINDS = ['cloth', 'skin', 'hair', 'glass', 'limb', 'brow'];
const kindOf = (layer) => (LAYERS[layer] === 'skin' || LAYERS[layer] === 'eye' ? 1 : LAYERS[layer] === 'hair' ? 2 : LAYERS[layer] === 'glass' ? 3 : 0);
/** Only faces act. Hands, arms and the hair on top of the head go without the fifteen expressions, which are large. */
const splitKind = (d, groups, t) => { const v = d.tri[t], kind = kindOf(d.layer[v]), group = groups[d.group[t / 3]]; return kind === 1 && (group === 'under' || Math.abs(d.p[v * 3]) > 0.2 || d.p[v * 3 + 1] < 1.3) ? 4 : kind === 2 && group === 'face' ? 5 : kind; };
// Share of a kind's triangles kept at each level, for the body as a whole: near on High, near on Low, middle, far.
const TARGET = [[37000, 15000, 4200, 1300], [24000, 7000, 2200, 420], [1800, 1200, 420, 0], [500, 260, 0, 0], [12000, 3600, 700, 260], [1800, 1200, 420, 0]];

/** Hats, packs and shoes are looked at from behind all game, so they keep more. One number per level; Low starts at the second. */
const RICH = { hat: [2.2, 3, 4, 5], pack: [1.5, 2.6, 1.7, 2.1], shoes: [1.6, 3.2, 3.8, 4], under: [0.5, 0.5, 0.5, 0.5] };
/** Strands near by, a one-piece shell far away. Values are triangle limits per level. */
const HAIR = { hair: [34000, 9600, 0, 0], face: [7000, 2600, 0, 0], hairfar: [0, 0, 480, 300] };
/** Metres and slope that the largest stored morph value stands for. */
const MORPH = 0.06, SLOPE = 2, MORPHS = [5, 15, 0, 0, 0, 15];

/** The smallest share of any body part's surface that a coarser mesh keeps, 0 to 1. Pruning loves to drop gloves, which are loose pieces. */
function kept(fine, coarse, position, joints, weights) {
  const surface = (index) => {
    const by = new Map();
    for (let t = 0; t < index.length; t += 3) {
      const [a, b, c] = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3], u = [0, 1, 2].map((k) => position[b + k] - position[a + k]), v = [0, 1, 2].map((k) => position[c + k] - position[a + k]), i = index[t] * 4; let best = 0;
      for (let k = 1; k < 4; k++) if (weights[i + k] > weights[i + best]) best = k;
      const part = PART[joints[i + best]] ?? joints[i + best]; by.set(part, (by.get(part) ?? 0) + Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2);
    }
    return by;
  };
  const now = surface(coarse); let worst = 1; for (const [part, area] of surface(fine)) if (area > 0.004) worst = Math.min(worst, (now.get(part) ?? 0) / area); return worst;
}
/** All bones of a hand count as one part, and a foot with its toes. */
const PART = Object.fromEntries([...[10, 11, 12, 40, 41, 42, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62].map((b) => [b, 9]), ...[17, 18, 19, 43, 44, 45, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74].map((b) => [b, 16]), [23, 22], [27, 26], [46, 8], [47, 15], [63, 7], [75, 14], [2, 3], [1, 0]]);

/** Low tests hair by a threshold: a single short hair at the edge of the hair is there as a black speck of a pixel, or not at all. Its level goes without them (`fringe` and `down` in head.py, single squares in the last two lanes). */
function coarseHair(index, uv) {
  const out = []; for (let i = 0; i < index.length;) { let end = i + 3, top = Math.max(index[i], index[i + 1], index[i + 2]); while (end < index.length && Math.min(index[end], index[end + 1], index[end + 2]) <= top) { top = Math.max(top, index[end], index[end + 1], index[end + 2]); end += 3; } const card = index.subarray(i, end), lane = Math.min(...[...card].map((v) => uv[v * 2])) * 8; if (card.length > 6 || lane < 5.9) out.push(...card); i = end; }
  return Uint32Array.from(out);
}
/** For the same reason brows and stubble are drawn there without the skin between the hairs, as solid bars: they take part of its colour. */
function paler(index, position, normal, color, extra, add) {
  const made = new Map(), skin = [126, 88, 68]; return index.map((v) => { if (!made.has(v)) { const much = position[v * 3 + 1] > 1.64 ? 0.4 : 0.55; made.set(v, add(v, [0, 1, 2].map((k) => normal[v * 4 + k]), [0, 1, 2, 3].map((k) => (k < 3 ? Math.round(color[v * 4 + k] + (skin[k] - color[v * 4 + k]) * much) : color[v * 4 + 3])), [0, 1, 2].map((k) => extra[v * 4 + k]))); } return made.get(v); });
}

/** Cards in a fair random order, so that any first part of them still covers the whole head. */
function shuffled(index) {
  const cards = []; let top = -1;
  for (let i = 0; i < index.length; i += 3) { const low = Math.min(index[i], index[i + 1], index[i + 2]); if (low > top || !cards.length) cards.push([]); cards.at(-1).push(index[i], index[i + 1], index[i + 2]); top = Math.max(top, index[i], index[i + 1], index[i + 2]); }
  let seed = 7; for (let i = cards.length - 1; i > 0; i--) { seed = (seed * 16807) % 2147483647; const j = seed % (i + 1); [cards[i], cards[j]] = [cards[j], cards[i]]; }
  return new Uint32Array(cards.flat());
}

/** Points at the same place become one, so that a coat is one sheet again and not a hundred pieces. */
function welder(position, n) {
  const at = new Map(), out = new Uint32Array(n); for (let i = 0; i < n; i++) { const key = `${Math.round(position[i * 3] * 5000)} ${Math.round(position[i * 3 + 1] * 5000)} ${Math.round(position[i * 3 + 2] * 5000)}`, old = at.get(key); if (old === undefined) at.set(key, i); out[i] = old ?? i; } return out;
}
const NONE = [];
/** Stripes, zips and buckles lie a millimetre over the cloth, and cloth thinned by a few millimetres swallows them: at two metres Mohit's cuffs lost their white line. These corners keep their
 *  place, their own and those of the cloth close round them. What counts is a small piece in another colour than what it lies on, above the belt: below it, held corners tore the crotch. */
function trims(index, position, color, layer, weld) {
  const up = new Map(), root = (v) => { while (up.get(v) !== v) { up.set(v, up.get(up.get(v))); v = up.get(v); } return v; }; for (const v of index) if (!up.has(weld[v])) up.set(weld[v], weld[v]);
  for (let i = 0; i < index.length; i += 3) for (const k of [1, 2]) { const a = root(weld[index[i]]), b = root(weld[index[i + k]]); if (a !== b) up.set(a, b); }
  const pieces = new Map(); for (let i = 0; i < index.length; i += 3) { const r = root(weld[index[i]]); (pieces.get(r) ?? pieces.set(r, []).get(r)).push(index[i], index[i + 1], index[i + 2]); }
  const CELL = 0.012, cell = (v, d = NONE) => [0, 1, 2].map((k) => Math.floor(position[v * 3 + k] / CELL) + (d[k] ?? 0)).join(), base = new Map(), held = new Uint8Array(position.length / 3); let much = 0;
  for (const p of pieces.values()) if (p.length > 3600) for (const v of p) { const k = cell(v); (base.get(k) ?? base.set(k, new Set()).get(k)).add(v); }
  for (const p of pieces.values()) {
    if (p.length > 3600 || !['rib', 'metal', 'webbing', 'nylon'].includes(LAYERS[layer(p[0])]) || p.some((v) => position[v * 3 + 1] < 0.93)) continue; const own = [...new Set(p)], under = new Set(); for (const v of own) for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const b of base.get(cell(v, [x, y, z])) ?? NONE) under.add(b);
    const mean = (l) => [0, 1, 2].map((k) => l.reduce((a, v) => a + color[v * 4 + k], 0) / l.length); if (!under.size) continue; const a = mean(own), b = mean([...under]); if ((Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2])) / 3 < 45) continue;
    for (const v of own) held[v] = 1; for (const v of under) held[v] = 1; much += p.length;
  }
  // A few buckles are not worth it: what is held here is missing elsewhere, on Aadin it was his gloves.
  return much > 900 ? { held, much } : null;
}
/** The far levels of clothes. Thinning joins points of different cloth, and a triangle between leather and denim would be drawn as everything whose number lies between
 *  them: metal, lettering, holes. So every coarse triangle gets one material and new corners, with colour, shade and slope of the cloth it stands for.
 *  It gets one dye too (`tone`, in steps of 40): where white meets red, a triangle is one or the other, and the stripe keeps its edge. */
function dyed(coarse, fine, { position, color, extra, normal, uv }, add) {
  // Where two pieces of cloth meet, points at the same place lie far apart on the cloth. A triangle takes the three that belong together; if there are none it is laid out flat from its
  // first corner (cloth is measured in metres). Else the folds of half a shirt are squeezed into it: fine lines across the shoulder.
  const spot = (v) => `${Math.round(position[v * 3] * 5000)} ${Math.round(position[v * 3 + 1] * 5000)} ${Math.round(position[v * 3 + 2] * 5000)}`, twins = new Map(); for (const v of new Set(fine)) { const k = spot(v); if (!twins.has(k)) twins.set(k, []); twins.get(k).push(v); }
  const apart = (a, b) => Math.hypot(...[0, 1, 2].map((k) => position[a * 3 + k] - position[b * 3 + k])), on = (a, b) => Math.hypot(uv[a * 2] - uv[b * 2], uv[a * 2 + 1] - uv[b * 2 + 1]);
  const laid = (q) => {
    const own = q.map((v) => twins.get(spot(v)) ?? [v]), far = [apart(q[0], q[1]), apart(q[1], q[2]), apart(q[2], q[0])].map((x) => Math.max(x, 1e-4)); let best = q, least = Infinity;
    for (const a of own[0]) for (const b of own[1]) for (const c of own[2]) { const worst = Math.max(on(a, b) / far[0], on(b, c) / far[1], on(c, a) / far[2]); if (worst < least) { least = worst; best = [a, b, c]; } }
    if (least < 3) return { from: best, flat: null };
    const x = (far[0] ** 2 + far[2] ** 2 - far[1] ** 2) / (2 * far[0]), y = Math.sqrt(Math.max(0, far[2] ** 2 - x * x)), [u, v] = [uv[best[0] * 2], uv[best[0] * 2 + 1]]; return { from: best, flat: [[u, v], [u + far[0], v], [u + x, v + y]] };
  };
  const mid = [], CELL = 0.03, cells = new Map(), cell = (i, j, k) => ((i + 512) * 1024 + j + 512) * 1024 + k + 512, area = (a, b, c) => { const u = [0, 1, 2].map((k) => position[b * 3 + k] - position[a * 3 + k]), v = [0, 1, 2].map((k) => position[c * 3 + k] - position[a * 3 + k]); return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; };
  for (let t = 0; t < fine.length; t += 3) { const q = [fine[t], fine[t + 1], fine[t + 2]], f = area(...q), size = Math.hypot(...f) / 2; if (size < 1e-9) continue; const c = [0, 1, 2].map((k) => (position[q[0] * 3 + k] + position[q[1] * 3 + k] + position[q[2] * 3 + k]) / 3), key = cell(...c.map((x) => Math.floor(x / CELL))), paint = q[0] * 4; mid.push({ q, c, size, f: f.map((x) => x / (size * 2)), layer: extra[paint], tone: ((extra[paint] * 8 + Math.round(color[paint] / 40)) * 8 + Math.round(color[paint + 1] / 40)) * 8 + Math.round(color[paint + 2] / 40) }); (cells.get(key) ?? cells.set(key, []).get(key)).push(mid.length - 1); }
  // Only cloth that faces the same way counts: the tread under a shoe and the lining of a coat are close by and never seen from here.
  const near = (x, y, z, r, to) => { for (let reach = r; ; reach *= 1.8) { const out = [], lo = [x, y, z].map((v) => Math.floor((v - reach) / CELL)), hi = [x, y, z].map((v) => Math.floor((v + reach) / CELL)); for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) for (const m of cells.get(cell(i, j, k)) ?? NONE) { const c = mid[m].c, d = Math.hypot(c[0] - x, c[1] - y, c[2] - z); if (d < reach) out.push([mid[m], mid[m].size * (1 - d / reach) * Math.max(0.02, mid[m].f[0] * to[0] + mid[m].f[1] * to[1] + mid[m].f[2] * to[2]) ** 2]); } if (out.length || reach > 0.5) return out; } };
  const facing = new Map(), wide = new Map(); for (let t = 0; t < coarse.length; t += 3) { const q = [coarse[t], coarse[t + 1], coarse[t + 2]], f = area(...q); for (let e = 0; e < 3; e++) { const a = q[e], b = q[(e + 1) % 3], n = facing.get(a) ?? facing.set(a, [0, 0, 0]).get(a), w = wide.get(a) ?? wide.set(a, [0, 0]).get(a); for (let k = 0; k < 3; k++) n[k] += f[k]; w[0] += Math.hypot(...[0, 1, 2].map((k) => position[a * 3 + k] - position[b * 3 + k])); w[1]++; } }
  const made = new Map(), out = new Uint32Array(coarse.length);
  for (let t = 0; t < coarse.length; t += 3) {
    const q = [coarse[t], coarse[t + 1], coarse[t + 2]], c = [0, 1, 2].map((k) => (position[q[0] * 3 + k] + position[q[1] * 3 + k] + position[q[2] * 3 + k]) / 3), votes = new Map(), dyes = new Map(), face = area(...q), wideness = Math.hypot(...face) || 1, side = Math.sqrt(wideness) * 0.6 + 0.006; for (const [m, w] of near(...c, side, face.map((x) => x / wideness))) { votes.set(m.layer, (votes.get(m.layer) ?? 0) + w); dyes.set(m.tone, (dyes.get(m.tone) ?? 0) + w); }
    const layer = [...votes].sort((a, b) => b[1] - a[1])[0]?.[0] ?? extra[q[0] * 4], dye = [...dyes].filter(([k]) => k >> 9 === layer).sort((a, b) => b[1] - a[1])[0]?.[0] ?? -1 - layer, main = dye < 0 ? NONE : [(dye >> 6) & 7, (dye >> 3) & 7, dye & 7].map((x) => x * 40);
    const sheet = laid(q);
    for (let e = 0; e < 3; e++) {
      const a = q[e], key = `${sheet.from[e]} ${dye}${sheet.flat ? ` ${t}` : ''}`; let i = made.get(key);
      if (i === undefined) {
        const [far, times] = wide.get(a), sum = [0, 0, 0, 0, 0, 0], slope = [0, 0, 0]; let weight = 0; const f = facing.get(a), l = Math.hypot(...f) || 1, all = near(position[a * 3], position[a * 3 + 1], position[a * 3 + 2], Math.max(0.012, (far / times) * 0.55), f.map((x) => x / l)), same = all.filter(([m]) => extra[m.q[0] * 4] === layer && main.every((x, k) => Math.abs(color[m.q[0] * 4 + k] - x) < 44)), alike = same.length ? same : all.filter(([m]) => extra[m.q[0] * 4] === layer);
        for (const [m, w] of alike.length ? alike : all) for (const v of m.q) { for (let k = 0; k < 4; k++) sum[k] += color[v * 4 + k] * w; sum[4] += extra[v * 4 + 1] * w; sum[5] += extra[v * 4 + 2] * w; for (let k = 0; k < 3; k++) slope[k] += normal[v * 4 + k] * w; weight += w; }
        const h = Math.hypot(...slope) || 1, turn = f[0] * slope[0] + f[1] * slope[1] + f[2] * slope[2] < 0 ? -1 : 1, n = [0, 1, 2].map((k) => (f[k] / l) * turn * 0.65 + (slope[k] / h) * 0.35), g = Math.hypot(...n) || 1; made.set(key, i = add(sheet.from[e], n.map((x) => Math.round((x / g) * 127)), sum.slice(0, 4).map((x) => Math.round(x / weight)), [layer, Math.round(sum[4] / weight), Math.round(sum[5] / weight)], sheet.flat?.[e]));
      }
      out[t + e] = i;
    }
  }
  // A sole two centimetres high falls between such large triangles. What is lost in detail stays in the mean: the garment as a whole keeps its colour.
  const mean = (index, dye) => { const s = [0, 0, 0]; let all = 0; for (let t = 0; t < index.length; t += 3) { const q = [index[t], index[t + 1], index[t + 2]], w = q.map((v) => v), f = area(...w.map((v) => dye.place(v))), l = Math.hypot(...f); if (l < 1e-9 || f[1] / l < -0.5) continue; for (const v of q) { const c = dye.colour(v), open = l * (c[3] / 255) ** 2; for (let k = 0; k < 3; k++) s[k] += c[k] * open; all += open; } } return s.map((x) => x / (all || 1)); };
  const was = mean(fine, { place: (v) => v, colour: (v) => color.subarray(v * 4, v * 4 + 4) }), now = mean(out, { place: (v) => add.of(v).from, colour: (v) => add.of(v).dye }), gain = was.map((x, k) => Math.max(0.7, Math.min(1.4, x / (now[k] || 1))));
  for (const v of made.values()) { const d = add.of(v).dye; for (let k = 0; k < 3; k++) d[k] = Math.max(0, Math.min(255, Math.round(d[k] * gain[k]))); }
  return out;
}

/** Share of the sky each vertex can see within 25 cm, from the finished, dressed body. */
function occlusion(d, body, hidden, clothes) {
  // Gear comes and goes, so clothes are shaded by clothes alone and gear by everything.
  const result = new Float32Array(d.p.length / 3), geared = new Uint8Array(d.p.length / 3); for (let t = 0; t < d.tri.length; t += 3) if (![body, hidden].includes(d.group[t / 3]) && !clothes.includes(d.group[t / 3])) for (let k = 0; k < 3; k++) geared[d.tri[t + k]] = 1;
  // How much each point follows the left arm, less how much it follows the right one.
  const ARM = [new Set([7, 8, 9, 10, 11, 12, 40, 41, 42, 46, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63]), new Set([14, 15, 16, 17, 18, 19, 43, 44, 45, 47, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75])], pull = Float32Array.from({ length: d.p.length / 3 }, (_, i) => { let w = 0; for (let k = 0; k < 4; k++) ARM.forEach((s, n) => { if (s.has(d.joints[i * 4 + k])) w += n ? -d.weights[i * 4 + k] : d.weights[i * 4 + k]; }); return w; });
  for (const pass of [0, 1]) {
  const solid = []; for (let t = 0; t < d.tri.length; t += 3) if (kindOf(d.layer[d.tri[t]]) < 2 && d.group[t / 3] !== hidden && LAYERS[d.layer[d.tri[t]]] !== 'print' && (pass || d.group[t / 3] === body || clothes.includes(d.group[t / 3]))) solid.push(d.tri[t], d.tri[t + 1], d.tri[t + 2]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(d.p, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(solid), 1));
  const bvh = new MeshBVH(g), ray = new THREE.Ray(), n = new THREE.Vector3(), t = new THREE.Vector3(), b = new THREE.Vector3(), rays = 28, dirs = Array.from({ length: rays }, (_, i) => { const u = (i + 0.5) / rays, a = i * 2.399963, r = Math.sqrt(u); return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - u)]; });
  // Arms hang when this is worked out and are somewhere else in play. What an arm shades on his side, and his side on the arm, would stay there as a black patch and
  // look like a hole under the armpit. So the two do not see each other, except where they are one piece of cloth and touch.
  const at = g.index.array, parts = (h, i) => h.distance > 0.006 && Math.abs(pull[at[h.faceIndex * 3]] - pull[i]) > 0.22, near = (i) => { let first = bvh.raycastFirst(ray, THREE.DoubleSide, 0, 0.25); if (first && parts(first, i)) { first = null; for (const h of bvh.raycast(ray, THREE.DoubleSide, 0, 0.25)) if (!parts(h, i) && (!first || h.distance < first.distance)) first = h; } return first ? Math.min(1, first.distance / 0.25) : 1; };
  for (let i = 0; i < result.length; i++) {
    if (geared[i] !== pass) continue;
    n.fromArray(d.n, i * 3).normalize(); t.set(Math.abs(n.y) < 0.9 ? 0 : 1, Math.abs(n.y) < 0.9 ? 1 : 0, 0).cross(n).normalize(); b.crossVectors(n, t); let open = 0;
    for (const q of dirs) { ray.direction.set(0, 0, 0).addScaledVector(t, q[0]).addScaledVector(b, q[1]).addScaledVector(n, q[2]); ray.origin.fromArray(d.p, i * 3).addScaledVector(n, d.fold[i] > 0.5 ? 0.006 : 0.0035); open += near(i) ** 1.5; }
    result[i] = open / rays;
  }
  }
  // 28 rays from each point leave a grain, and skin shows it as three-cornered patches on neck and chest. There each point takes the mean of its neighbours.
  // The face keeps its own: the corners of the eyes and the mouth are one point wide.
  const skin = LAYERS.indexOf('skin'), key = (v) => `${Math.round(d.p[v * 3] * 5000)} ${Math.round(d.p[v * 3 + 1] * 5000)} ${Math.round(d.p[v * 3 + 2] * 5000)}`, first = new Map(), same = new Uint32Array(result.length), beside = new Map();
  for (let i = 0; i < result.length; i++) if (d.layer[i] === skin && d.p[i * 3 + 1] < 1.56) { const k = key(i); if (!first.has(k)) first.set(k, i); same[i] = first.get(k); beside.set(same[i], new Set()); }
  for (let t = 0; t < d.tri.length; t += 3) for (let e = 0; e < 3; e++) { const a = d.tri[t + e], b = d.tri[t + (e + 1) % 3]; if (d.layer[a] !== skin || !first.has(key(a)) || !first.has(key(b))) continue; const [p, q] = [same[a], same[b]]; if (p !== q && beside.has(p) && beside.has(q)) { beside.get(p).add(q); beside.get(q).add(p); } }
  for (let pass = 0; pass < 6; pass++) { const next = new Map(); for (const [v, near] of beside) { if (!near.size) continue; let sum = 0; for (const q of near) sum += result[q]; const much = Math.min(1, Math.max(0, (1.56 - d.p[v * 3 + 1]) / 0.03)); next.set(v, result[v] + (sum / near.size - result[v]) * 0.6 * much); } for (const [v, x] of next) result[v] = x; }
  for (let i = 0; i < result.length; i++) if (beside.has(same[i]) && d.layer[i] === skin && d.p[i * 3 + 1] < 1.56) result[i] = result[same[i]];
  return result;
}

/** The share of strands that end below the sheet: fewer for a close crop, whose last strands are single ones, more for hair that is combed up. */
const ENDS = { raghav_home: 0.55, mohit: 0.97 };
/** Without a hat, the sheet rises to where most strands end, or a full head of hair becomes a bathing cap at twenty metres. */
function fluffed(d, groups, sheet, ends) {
  const strands = groups.indexOf('hair'), mine = new Set(), tips = new Set(); for (let t = 0; t < d.tri.length; t += 3) { const set = d.group[t / 3] === sheet ? mine : d.group[t / 3] === strands ? tips : null; if (set) for (let k = 0; k < 3; k++) set.add(d.tri[t + k]); }
  const o = [0, 1.675, -0.045], polar = (i) => { const v = [0, 1, 2].map((k) => d.p[i * 3 + k] - o[k]), l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l, l]; }, all = [...tips].map(polar), new_ = new Map();
  for (const i of mine) { const v = polar(i), near = []; for (const q of all) if (Math.abs(v[1] - q[1]) < 0.18 && v[0] * q[0] + v[1] * q[1] + v[2] * q[2] > 0.985) near.push(q[3]); if (near.length < 12) continue; near.sort((a, b) => a - b); const top = near[Math.floor(near.length * ends)]; if (top > v[3]) new_.set(i, [0, 1, 2].map((k) => o[k] + v[k] * Math.min(top, v[3] + 0.04))); }
  for (const [i, v] of new_) for (let k = 0; k < 3; k++) d.p[i * 3 + k] = v[k]; return d;
}

/** The far sheet has a fringe of its own that hangs over the forehead. It ends where the hair itself begins: `hairline` in head.py. */
function trimmed(d, hair) {
  const A = [0, 26, 42, 54, 64, 70, 75, 79, 87, 91, 104, 116, 130, 150, 180], Y = [1.720, 1.721, 1.719, 1.710, 1.692, 1.674, 1.652, 1.634, 1.634, 1.652, 1.656, 1.640, 1.603, 1.583, 1.576], tri = [], group = [];
  for (let t = 0; t < d.tri.length; t += 3) {
    const v = [d.tri[t], d.tri[t + 1], d.tri[t + 2]]; if (d.group[t / 3] === hair) {
      const [x, y, z] = [0, 1, 2].map((k) => v.reduce((s, i) => s + d.p[i * 3 + k], 0) / 3), a = Math.atan2(Math.abs(x), -(z + 0.05)) * 180 / Math.PI, i = Math.max(1, A.findIndex((q) => q >= a)), line = Y[i - 1] + (Y[i] - Y[i - 1]) * (a - A[i - 1]) / (A[i] - A[i - 1]); if (a < 100 && y < line - 0.008) continue; // the strands near by hang that much lower
    }
    tri.push(...v); group.push(d.group[t / 3]);
  }
  return { ...d, tri: Uint32Array.from(tri), group: d.group.constructor.from(group) };
}

/** Far hair is one sheet over the skull, and a coarse hat would let it through. It goes a centimetre under the hat. */
function tucked(d, groups, id) {
  const hat = groups.indexOf('hat'), hair = groups.indexOf('hairfar'); if (hair < 0) return d; if (hat < 0) return trimmed(fluffed(d, groups, hair, ENDS[id] ?? 0.86), hair); const lid = [], mine = new Set(); for (let t = 0; t < d.tri.length; t += 3) { if (d.group[t / 3] === hat) lid.push(d.tri[t], d.tri[t + 1], d.tri[t + 2]); if (d.group[t / 3] === hair) for (let k = 0; k < 3; k++) mine.add(d.tri[t + k]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(d.p, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(lid), 1)); const bvh = new MeshBVH(g, { indirect: true }), ray = new THREE.Ray(), o = new THREE.Vector3(0, 1.675, -0.045), v = new THREE.Vector3();
  for (const i of mine) { v.fromArray(d.p, i * 3); const far = v.distanceTo(o); ray.origin.copy(o); ray.direction.copy(v).sub(o).normalize(); const hit = bvh.raycastFirst(ray, THREE.DoubleSide), most = hit ? hit.distance - 0.012 : Infinity; if (far > most) v.copy(o).addScaledVector(ray.direction, most).toArray(d.p, i * 3); }
  return d;
}

for (const id of ids) {
  const groups = JSON.parse(readFileSync(join(work, 'built', `${id}.json`))), d = tucked(npz(join(work, 'built', `${id}.npz`)), groups, id), ao = occlusion(d, groups.indexOf('body'), groups.indexOf('under'), [groups.indexOf('hat'), groups.indexOf('shoes')]), kinds = [], blobs = []; let bytes = 0;
  const put = (array) => { const at = bytes; blobs.push(Buffer.from(array.buffer, array.byteOffset, array.byteLength)); bytes += array.byteLength; const pad = (4 - (bytes % 4)) % 4; if (pad) { blobs.push(Buffer.alloc(pad)); bytes += pad; } return at; };
  for (let kind = 0; kind < KINDS.length; kind++) {
    const map = new Map(), source = [], perGroup = groups.map(() => []);
    for (let t = 0; t < d.tri.length; t += 3) { if (splitKind(d, groups, t) !== kind) continue; for (let k = 0; k < 3; k++) { const v = d.tri[t + k]; if (!map.has(v)) { map.set(v, source.length); source.push(v); } perGroup[d.group[t / 3]].push(map.get(v)); } }
    const n = source.length; if (!n) continue;
    const position = new Float32Array(n * 3), normal = new Int8Array(n * 4), uv = new Float32Array(n * 2), joints = new Uint8Array(n * 4), weights = new Uint8Array(n * 4), color = new Uint8Array(n * 4), extra = new Uint8Array(n * 4), traits = new Float32Array(n * 6);
    source.forEach((v, i) => {
      for (let k = 0; k < 3; k++) { position[i * 3 + k] = d.p[v * 3 + k]; normal[i * 4 + k] = Math.round(d.n[v * 3 + k] * 127); color[i * 4 + k] = Math.max(0, Math.min(255, Math.round(d.color[v * 3 + k]))); traits[i * 6 + k] = d.n[v * 3 + k]; traits[i * 6 + 3 + k] = d.color[v * 3 + k] / 255; }
      uv[i * 2] = d.uv[v * 2]; uv[i * 2 + 1] = d.uv[v * 2 + 1]; color[i * 4 + 3] = Math.round(ao[v] * 255); extra[i * 4] = d.layer[v]; extra[i * 4 + 1] = Math.round(Math.min(1, d.wear[v]) * 255); extra[i * 4 + 2] = Math.round(Math.min(1, d.fold[v]) * 255); let rest = 255;
      for (let k = 3; k >= 0; k--) { joints[i * 4 + k] = d.joints[v * 4 + k]; weights[i * 4 + k] = k ? Math.round(d.weights[v * 4 + k] * 255) : rest; rest -= k ? weights[i * 4 + k] : 0; }
    });
    const morphs = MORPHS[kind], morph = new Int16Array(n * morphs * 3), slope = kind === 2 || kind === 5 || !morphs ? null : new Int8Array(n * morphs * 3 + (4 - ((n * morphs * 3) % 4)) % 4), all = d.p.length / 3;
    for (let m = 0; m < morphs; m++) source.forEach((v, i) => { for (let k = 0; k < 3; k++) { morph[(m * n + i) * 3 + k] = Math.round(Math.max(-1, Math.min(1, d.morph[(m * all + v) * 3 + k] / MORPH)) * 32767); if (slope) slope[(m * n + i) * 3 + k] = Math.round(Math.max(-1, Math.min(1, d.morphn[(m * all + v) * 3 + k] / SLOPE)) * 127); } });
    const total = perGroup.reduce((s, g) => s + g.length, 0) / 3, bodyTotal = (perGroup[groups.indexOf('body')]?.length ?? total * 3) / 3;
    // Corners made for the far levels, behind the real ones: whose place, weights and folds they take, and their own slope, colour and material.
    const extras = [], add = (from, slope, dye, kindOfCloth, place) => { extras.push({ from, slope, dye, cloth: kindOfCloth, place }); return n + extras.length - 1; }; add.of = (v) => extras[v - n]; const weld = kind === 0 ? welder(position, n) : null;
    const levels = groups.map((name, g) => TARGET[kind].map((target, level) => {
      let index = new Uint32Array(perGroup[g]); if (!index.length || (name === 'under' && level > 1)) return [0, 0];
      if (kind === 2 || kind === 5) { const limit = HAIR[name][level]; if (!limit) return [0, 0]; if (name === 'hair' && level === 1) index = coarseHair(index, uv); if (index.length / 3 > limit) { if (name === 'hairfar') [index] = MeshoptSimplifier.simplify(index, position, 3, limit * 3, 1, ['Permissive']); else if (kind === 5) { const high = (i) => position[index[i] * 3 + 1] > 1.64, first = [], rest = []; for (let i = 0; i < index.length; i += 6) (high(i) ? first : rest).push(...index.subarray(i, i + 6)); index = new Uint32Array([...first, ...shuffled(new Uint32Array(rest))]).slice(0, Math.floor(limit / 2) * 6); /* a man without brows is seen at once, a thinner beard is not */ } else index = shuffled(index).slice(0, Math.floor(limit / 2) * 6); } if (kind === 5 && level === 1) index = paler(index, position, normal, color, extra, add); return [put(index), index.length]; }
      // Stitching is finer than a pixel beyond a few metres.
      if (level >= 2 && kind === 0) index = index.filter((_, i) => LAYERS[extra[index[i - (i % 3)] * 4]] !== 'stitch');
      let want = Math.floor(Math.min(1, (target * (RICH[name]?.[level] ?? 1)) / bodyTotal) * (index.length / 3)) * 3; if (!want) return [0, 0];
      if (level >= 2) {
        // Folded cloth is full of edges that a plain collapse may not touch: it stops at a quarter of the triangles or throws the coat away. 'Permissive' may cross them and lands on the budget.
        // For limbs, take whichever attempt lands nearest the budget without losing one.
        // Cloth beneath other cloth (belt, waist of the trousers, lining) is never seen from there, and thinned out it would come through what covers it.
        const hidden = (t) => weld && name === 'body' && color[index[t] * 4 + 3] < 13 && color[index[t + 1] * 4 + 3] < 13 && color[index[t + 2] * 4 + 3] < 13;
        // Low draws this level close by. A standing collar with a lining is two thin walls 5 mm apart: they cross as soon as either gets corners of its own. So it is thinned
        // by itself, by a millimetre and a half at most, and where it meets the rest neither side may move.
        const stands = (t) => level === 2 && weld && name === 'body' && [0, 1, 2].every((k) => position[index[t + k] * 3 + 1] > 1.468 && Math.abs(position[index[t + k] * 3]) < 0.17);
        const collar = index.filter((_, i) => stands(i - (i % 3)) && !hidden(i - (i % 3)));
        const fine = index.filter((_, i) => !hidden(i - (i % 3)) && !stands(i - (i % 3))), from = weld ? fine.map((v) => weld[v]).filter((_, i, a) => { const t = i - (i % 3); return a[t] !== a[t + 1] && a[t + 1] !== a[t + 2] && a[t] !== a[t + 2]; }) : fine;
        const held = collar.length ? new Uint8Array(n) : null; if (held) { const mine = new Set(from); for (const v of collar) if (mine.has(weld[v])) held[weld[v]] = held[v] = 1; }
        const tries = (weld ? [1] : [0.03, 0.08, 0.2, 0.5, 1]).map((error) => (weld ? (collar.length ? MeshoptSimplifier.simplifyWithAttributes(from, position, 3, traits, 6, [0, 0, 0, 0, 0, 0], held, want, error, ['Prune', 'Permissive']) : MeshoptSimplifier.simplify(from, position, 3, want, error, ['Prune', 'Permissive'])) : MeshoptSimplifier.simplifyWithAttributes(from, position, 3, traits, 6, [0.6, 0.6, 0.6, 0.3, 0.3, 0.3], null, want, error, error < 0.4 ? ['Prune'] : ['Prune', 'Permissive']))[0]);
        const cost = tries.map((x) => Math.abs(Math.log(Math.max(x.length, 3) / want)) + (name === 'body' ? Math.max(0, 0.55 - kept(fine, x, position, joints, weights)) * 12 : 0)); index = tries[cost.indexOf(Math.min(...cost))];
        if (weld) index = dyed(index, fine, { position, color, extra, normal, uv }, add);
        if (collar.length) { const kept_ = MeshoptSimplifier.simplifyWithAttributes(collar, position, 3, traits, 6, [0.3, 0.3, 0.3, 0.3, 0.3, 0.3], held, 0, 0.0015, ['ErrorAbsolute'])[0]; console.log(`${id} level ${level}: collar ${kept_.length / 3} of ${collar.length / 3}`); index = new Uint32Array([...index, ...kept_]); }
      } else if (want < index.length) {
        // Collars are what a face is framed by, so what lies round the neck is thinned out by itself, and less.
        const near = [], rest = [], around = (i) => kind === 0 && name === 'body' && position[i * 3 + 1] > 1.42 && Math.abs(position[i * 3]) < 0.17; for (let i = 0; i < index.length; i += 3) (around(index[i]) && around(index[i + 1]) && around(index[i + 2]) ? near : rest).push(index[i], index[i + 1], index[i + 2]);
        // Their two sides lie 5 mm apart: thinned more freely than that, the lining comes through.
        const trim = level === 1 && weld && name === 'body' ? trims(index, position, color, (v) => extra[v * 4], weld) : null; if (trim) console.log(`${id} level 1: ${trim.much / 3} triangles of stripes, zips and buckles keep their place, ${trim.held.reduce((a, b) => a + b)} corners`);
        const thin = (part, wanted, error = [0.02, 0.05][level]) => wanted >= part.length ? new Uint32Array(part) : MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(part), position, 3, traits, 6, [0.6, 0.6, 0.6, 0.3, 0.3, 0.3], trim?.held ?? null, Math.floor(wanted / 3) * 3, error, near.length ? ['LockBorder'] : [])[0];
        if (trim) want += trim.much; const first = near.length ? thin(near, Math.min(near.length, want * [0.25, 0.20][level]), 0.008) : []; index = new Uint32Array([...first, ...thin(rest, Math.max(want - first.length, want * [0.88, 1][level]))]);
      }
      return [put(index), index.length];
    }));
    const more = extras.length, longer = (a, wide, own) => { const b = new a.constructor((n + more) * wide); b.set(a.subarray(0, n * wide)); extras.forEach((x, i) => { for (let k = 0; k < wide; k++) b[(n + i) * wide + k] = own?.(x)[k] ?? a[x.from * wide + k]; }); return b; };
    const shapes = (a, pad = 0) => { const b = new a.constructor((n + more) * morphs * 3 + pad); for (let m = 0; m < morphs; m++) { b.set(a.subarray(m * n * 3, (m + 1) * n * 3), m * (n + more) * 3); extras.forEach((x, i) => { for (let k = 0; k < 3; k++) b[(m * (n + more) + n + i) * 3 + k] = a[(m * n + x.from) * 3 + k]; }); } return b; }, even = (4 - (((n + more) * morphs * 3) % 4)) % 4;
    kinds.push({ name: KINDS[kind], vertices: n + more, position: put(longer(position, 3)), normal: put(longer(normal, 4, (x) => [...x.slope, 0])), uv: put(longer(uv, 2, (x) => x.place ?? [undefined, undefined])), skinIndex: put(longer(joints, 4)), skinWeight: put(longer(weights, 4)), color: put(longer(color, 4, (x) => x.dye)), extra: put(longer(extra, 4, (x) => [...x.cloth, 0])), morphs, morph: morphs ? put(shapes(morph)) : 0, slope: slope && morphs ? put(shapes(slope, even)) : -1, levels });
  }
  const packed = gzipSync(Buffer.concat(blobs), { level: 9 }); 
  // Swapped in one step, so a running page never reads half a file.
  for (const [name, data] of [[`${id}.bin.gz`, packed], [`${id}.json`, JSON.stringify({ bones: BONES, faces: MORPHS[1], mood: 2, bytes, groups, morphRange: MORPH, slopeRange: SLOPE, kinds })]]) { writeFileSync(join(out, `.${name}`), data); renameSync(join(out, `.${name}`), join(out, name)); }
  console.log(id, (packed.length / 1e6).toFixed(2), 'MB', kinds.map((k) => `${k.name} ${[0, 1, 2, 3].map((l) => k.levels.reduce((s, g) => s + g[l][1] / 3, 0)).join('/')}`).join('  '));
}
