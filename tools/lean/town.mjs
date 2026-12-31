// Bakes the buildings of whole city tiles for the lean renderer. Every mission loads the same files.
// node --experimental-strip-types tools/lean/town.mjs --missions 01-quiet-hours[,...]|all [--reach 420] [--whole 190: metres within which houses are whole] [--out assets/built/lean/town] [--built assets/built] [--part 1/3] [--only missing|tile,tile] [--list 1: only says which tiles]
//
// Two files per city tile (houses and rooms, and `-far` with the plain shapes), gzip: u32 length of a JSON header, the header, then vertices of 20 bytes, u32 indices, u32 runs and clusters, sorted as in src/client/lean/columns.ts.
//   vertex   0 i16 x3 position from the corner of its square, 1/128 m    6 u8 sky that reaches it    7 u8 texture layer, 255 none
//            8 i8 x3 normal, 11 u8 shine    12 u16 x2 texture coordinates, 1/1024 of a repeat    16 u8 x4 square root of the linear colour, glow
//            panes (layer 253) have a number of their own, 1 to 65535, and their building's in place of the texture coordinates, and glow 255 in a shop
//   squares  64 m each, with three stretches of the index: 0 the houses with frames and railings, 1 their plain shapes, 2 the rooms
//   runs     three numbers each: building (place in `buildings`) * 65536 + panel, first index, number of indices. Emptying them breaks a wall.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const args = {}; for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].slice(2)] = process.argv[i + 1];
const built = resolve(args.built ?? 'assets/built'), out = resolve(args.out ?? 'assets/built/lean/town'), reach = Number(args.reach ?? 420), whole = Number(args.whole ?? 190), S = 64;
const load = (p) => import(pathToFileURL(resolve(p)).href), file = (p) => { const b = readFileSync(`${built}/${p}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const { encode, tidy } = await load('src/client/lean/columns.ts'), { answer } = await load('src/client/world/buildings/worker.ts'), { LAYERS } = await load('src/client/world/buildings/mesh.ts'), { CAMPAIGN } = await load('content/missions/index.ts'), { missionFor } = await load('content/missions/campaign.ts');
const index = JSON.parse(readFileSync(`${built}/city/buildings/index.json`)), clampByte = (v) => Math.max(0, Math.min(255, Math.round(v)));

// ---- which tiles: everything that can be seen from where a mission goes
const spots = [];
for (const id of args.missions === 'all' ? CAMPAIGN : args.missions.split(',')) { const m = await missionFor(id, {}); spots.push([m.start[0], m.start[2], 40]); for (const a of Object.values(m.areas)) if (a.radius < 500) spots.push([a.center[0], a.center[2], a.radius]); }
// Mission 11 drives along streets between its places, and the maps to walk about in are rectangles.
if (args.missions === 'all' || args.missions.includes('11-last-mile')) for (const road of Object.values((await load('content/missions/11-last-mile/places.ts')).roads)) for (const [x, z] of road) spots.push([x, z, 10]);
const fields = args.missions === 'all' ? Object.entries(JSON.parse(readFileSync('tools/pack/packs.json')).areas).filter(([n]) => n.startsWith('explore-')).map(([, r]) => r) : [];
/** Nobody stands at the edge of such a map to look at a house, so their rectangles count as this much farther away. */ const INSIDE = 60;
const wanted = new Map();
index.buildings.forEach((b, id) => { const l = wanted.get(b.tile) ?? { ids: [], near: Infinity }; l.ids.push(id); for (const [x, z, r] of spots) l.near = Math.min(l.near, Math.hypot(Math.max(b.min[0] - x, 0, x - b.max[0]), Math.max(b.min[2] - z, 0, z - b.max[2])) - r); for (const [x0, z0, x1, z1] of fields) l.near = Math.min(l.near, Math.hypot(Math.max(b.min[0] - x1, 0, x0 - b.max[0]), Math.max(b.min[2] - z1, 0, z0 - b.max[2])) + INSIDE); wanted.set(b.tile, l); });
const [part, parts] = (args.part ?? '1/1').split('/').map(Number), names = [...wanted].filter(([n, l]) => l.near < reach && (existsSync(`${built}/city/buildings/tiles/${n}.bin`) || console.log('no such tile:', n))).map(([n]) => n).sort().filter((_, i) => i % parts === part - 1);

if (args.only) { const only = args.only === 'missing' ? names.filter((n) => !existsSync(`${out}/${n}-far.bin`) || wanted.get(n).near <= whole && !existsSync(`${out}/${n}.bin`)) : names.filter((n) => args.only.split(',').includes(n)); names.splice(0, names.length, ...only); }
if (args.list) { console.log(names.length, 'tiles,', names.filter((n) => wanted.get(n).near <= whole).length, 'with whole houses:', names.join(' ')); process.exit(); }
mkdirSync(out, { recursive: true }); let bytes = 0, all = [0, 0, 0]; const p = new Float64Array(16);
for (const name of names) {
  const { ids } = wanted.get(name), data = file(`city/buildings/tiles/${name}.bin`), slugs = [...new Set(ids.map((id) => index.buildings[id].hero && index.heroes[index.buildings[id].source]).filter(Boolean))], meshes = () => slugs.map((s) => [s, file(`city/buildings/heroes/${s}.mesh`)]);
  // The plain shapes lie in a file of their own, because they are wanted from much farther away.
  for (const distant of [false, true]) {
  if (!distant && wanted.get(name).near > whole) continue;
  const squares = new Map(), vertices = []; let nv = 0;
  const square = (x, z) => { const i = Math.floor(x / S), j = Math.floor(z / S), k = `${i},${j}`; let q = squares.get(k); if (!q) squares.set(k, q = { i, j, lo: Infinity, hi: -Infinity, sections: [0, 1, 2, 3].map(() => ({ idx: [], runs: [] })) }); return q; };
  /** Copies triangles `from` to `to` of a mesh into the squares their middles lie in. `maps` remembers the vertices already copied. */
  const add = (section, get, indices, from, to, key, maps) => {
    for (let t = from; t < to; t += 3) {
      const tri = [indices[t], indices[t + 1], indices[t + 2]]; if (tri[0] === tri[1] || tri[1] === tri[2] || tri[0] === tri[2]) continue;
      let x = 0, z = 0; for (const i of tri) { get(i, p); x += p[0] / 3; z += p[2] / 3; }
      const q = square(x, z), s = q.sections[section]; let map = maps.get(q); if (!map) maps.set(q, map = new Map());
      const last = s.runs[s.runs.length - 1]; if (key >= 0) { if (last && last[0] === key && last[1] + last[2] === s.idx.length) last[2] += 3; else s.runs.push([key, s.idx.length, 3]); }
      for (const i of tri) {
        let n = map.get(i);
        if (n === undefined) {
          map.set(i, n = nv++); get(i, p); const b = Buffer.alloc(20), lim = (v) => Math.max(-32768, Math.min(32767, Math.round(v * 128)));
          b.writeInt16LE(lim(p[0] - q.i * S), 0); b.writeInt16LE(lim(p[1]), 2); b.writeInt16LE(lim(p[2] - q.j * S), 4); b[6] = clampByte(p[6] * 255); b[7] = p[7];
          for (let k = 0; k < 3; k++) { b.writeInt8(Math.max(-127, Math.min(127, Math.round(p[3 + k] * 127))), 8 + k); b[16 + k] = clampByte(Math.sqrt(Math.max(0, Math.min(1, p[10 + k]))) * 255); }
          b[11] = clampByte(p[14] * 255); b.writeUInt16LE(Math.round(p[8] * 1024) & 65535, 12); b.writeUInt16LE(Math.round(p[9] * 1024) & 65535, 14); b[19] = clampByte(p[13] * 255); vertices.push(b);
          if (p[1] < q.lo) q.lo = p[1]; if (p[1] > q.hi) q.hi = p[1];
        }
        s.idx.push(n);
      }
    }
  };
  const reader = ({ position, normal, uv, tint, info, slots }, origin, glass, room) => (i, o) => {
    const layer = tint[i * 4 + 3], metres = LAYERS[layer]?.metres ?? 1;
    o[0] = position[i * 3] + origin[0]; o[1] = position[i * 3 + 1] + origin[1]; o[2] = position[i * 3 + 2] + origin[2]; for (let k = 0; k < 3; k++) o[3 + k] = normal[i * 4 + k] / 127;
    if (glass) {
      // A pane by day is dark and mirrors the sky. Layer 253 tells the shader that it may be looked through close by. Signs and wire keep their colour.
      const pane = layer < 250; o[6] = 1; o[7] = pane ? 253 : 255; o[8] = o[9] = 0; for (let k = 0; k < 3; k++) o[10 + k] = pane ? [0.018, 0.021, 0.024][k] : (tint[i * 4 + k] / 255) ** 2; o[13] = 0; o[14] = pane ? 1 : 0.1;
      // A pane has a number of its own, the one that decides in the full game whether it is lit, and the number of its building. Glow says that it is a shop.
      if (pane) { const id = slots[i * 2], seed = (info[i * 4 + 3] * 0.618034 + id * 0.7548777 % 1) % 1; o[8] = Math.max(1, Math.round(seed * 65535)) / 1024; o[9] = id / 1024; o[13] = info[i * 4 + 1] >= 0.95 * 255 ? 1 : 0; }
      return;
    }
    const dull = 1 - info[i * 4 + 1] / 255 * 0.22; o[6] = info[i * 4] / 255 * (room ? 0.35 : 1); o[7] = layer < LAYERS.length ? layer : 255; o[8] = uv[i * 2] / 256 / metres; o[9] = uv[i * 2 + 1] / 256 / metres;
    for (let k = 0; k < 3; k++) o[10 + k] = (tint[i * 4 + k] / 255) ** 2 * dull; o[13] = info[i * 4 + 2] / 255; o[14] = LAYERS[layer]?.metal ? 0.5 : 0.04;
  };
  /** A mesh with the ranges of its panels, building number `n` of this file. */
  const put = (section, mesh, origin, glass, n, ranges, room = false) => { if (!mesh?.index.length) return; const get = reader(mesh, origin, glass, room), maps = new Map(); if (!ranges) { add(section, get, mesh.index, 0, mesh.index.length, -1, maps); return; } for (let k = 0; k < ranges.length / 2; k++) if (ranges[k * 2 + 1]) add(section, get, mesh.index, ranges[k * 2], ranges[k * 2] + ranges[k * 2 + 1], n * 65536 + k, maps); };

  if (!distant) {
  const heroes = ids.filter((id) => index.buildings[id].hero), mid = answer({ kind: 'mid', tile: name, data, heroes: meshes(), origin: [0, 0, 0], gone: heroes.map((id) => [id, Array.from({ length: index.buildings[id].panels }, (_, i) => i)]), army: [] });
  ids.forEach((id, n) => {
    const b = index.buildings[id], middle = [0, 1, 2].map((k) => (b.min[k] + b.max[k]) / 2), whole = answer({ kind: 'near', low: true, tile: name, data, heroes: meshes(), id, around: [{ at: middle, radius: 400 }], broken: [] }); if (!whole) return;
    if (b.hero) { put(0, whole.solid, whole.origin, false, n, whole.solid.ranges); put(3, whole.glass, whole.origin, true, n, whole.glass.ranges); }
    else { put(0, mid.solid, mid.origin, false, n, mid.solid.parts?.get(id)); put(3, mid.glass, mid.origin, true, n, mid.glass.parts?.get(id)); }
    if (whole.inside) put(2, whole.inside, whole.origin, false, n, whole.inside.ranges, true);
  });
  } else { const far = answer({ kind: 'far', tiles: [[name, data]], heroes: meshes(), origin: [0, 0, 0] }); put(1, far.solid, far.origin, false, 0, null); put(1, far.glass, far.origin, true, 0, null); }

  // Neighbouring panels go together into clusters of a few metres, so that only what the camera can see has to be drawn.
  const ib = [], runs = [], list = [], clusters = []; let ni = 0;
  const cluster = (s) => {
    const parts = (s.runs.length ? s.runs : Array.from({ length: Math.ceil(s.idx.length / 600) }, (_, i) => [-1, i * 600, Math.min(600, s.idx.length - i * 600)])).flatMap(([key, at, n]) => Array.from({ length: Math.ceil(n / 2400) }, (_, i) => [key, at + i * 2400, Math.min(2400, n - i * 2400)])).map(([key, at, n]) => {
      const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; for (let i = at; i < at + n; i++) { const b = vertices[s.idx[i]]; for (let c = 0; c < 3; c++) { const v = b.readInt16LE(c * 2) / 128; box[c] = Math.min(box[c], v); box[c + 3] = Math.max(box[c + 3], v); } }
      const cell = [0, 1, 2].map((c) => Math.max(0, Math.floor(((box[c] + box[c + 3]) / 2 + 512) / (c === 1 ? 3.4 : 7)))); let order = 0; for (let bit = 7; bit >= 0; bit--) for (const c of [1, 0, 2]) order = order * 2 + ((cell[c] >> bit) & 1); return { key, at, n, box, order };
    }).sort((a, b) => a.order - b.order), idx = [], own = [], first = clusters.length / 8; let open = null;
    for (const p of parts) {
      const grown = open && open.box.map((v, c) => (c < 3 ? Math.min(v, p.box[c]) : Math.max(v, p.box[c]))), big = grown && (grown[3] - grown[0] > 13 || grown[5] - grown[2] > 13 || grown[4] - grown[1] > 7 || open.n + p.n > 4500);
      if (!open || (big && open.n > 90)) { if (open) clusters.push(open.at, open.n, ...open.box); open = { at: ni + idx.length, n: 0, box: [...p.box] }; } else open.box = grown;
      if (p.key >= 0) own.push([p.key, ni + idx.length, p.n]); for (let i = p.at; i < p.at + p.n; i++) idx.push(s.idx[i]); open.n += p.n;
    }
    if (open) clusters.push(open.at, open.n, ...open.box); return { idx, own, first, count: clusters.length / 8 - first };
  };
  for (const q of squares.values()) list.push({ i: q.i, j: q.j, y: [q.lo, q.hi].map((v) => +v.toFixed(2)), sections: q.sections.map((s, k) => { const c = cluster(s); ib.push(Uint32Array.from(c.idx)); ni += c.idx.length; all[k] += c.idx.length / 3; for (const r of c.own) runs.push(...r); return [c.first, c.count]; }) });
  const flat = tidy({ vertices: new Uint8Array(Buffer.concat(vertices)), indices: Uint32Array.from(ib.flatMap((a) => [...a])), runs: Uint32Array.from(runs), clusters: Float32Array.from(clusters) });
  let head = JSON.stringify({ columns: 1, arranged: true, vertices: flat.vertices.length / 20, indices: ni, runs: runs.length / 3, clusters: clusters.length / 8, buildings: ids, squares: list }); while ((head.length + 4) % 4) head += ' ';
  const u4 = Buffer.alloc(4); u4.writeUInt32LE(head.length); const z = gzipSync(Buffer.concat([u4, Buffer.from(head), encode(flat)]), { level: 9 }); writeFileSync(`${out}/${name}${distant ? '-far' : ''}.bin`, z); bytes += z.length;
  }
}
console.log(`${names.length} tiles of the city, triangles: houses ${Math.round(all[0] / 1000)}k, plain ${Math.round(all[1] / 1000)}k, rooms ${Math.round(all[2] / 1000)}k, ${(bytes / 1e6).toFixed(1)} MB packed`);
