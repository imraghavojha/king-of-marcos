// Bakes the buildings and parked cars around a place for the lean renderer: one vertex buffer, tiles of 64 m, two levels of detail.
// node --experimental-strip-types tools/lean/town.mjs --at 3560,-300 --reach 520 --out refs/perf/pass6/data [--built assets/built]
//
// cars.bin, cars.json: every car model once, in two levels, and where each car stands. Same vertices, 1/4096 m, layer 254 takes the paint.
// town.bin: vertices of 20 bytes, then u32 indices. town.json: the tiles and what each level draws.
//   0  i16 x3  position from the tile's corner, 1/128 m     6  u8 sky that reaches it   7  u8 texture layer, 255 none
//   8  i8  x3  normal    11  u8 shine
//   12 u16 x2  texture coordinates, 1/1024 of a repeat, so a texel is never far off
//   16 u8  x4  square root of the linear colour, then how much it glows
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';

const args = {}; for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].slice(2)] = process.argv[i + 1];
const built = resolve(args.built ?? 'assets/built'), out = resolve(args.out), [cx, cz] = args.at.split(',').map(Number), reach = Number(args.reach ?? 520), TILE = 64;
const load = (p) => import(pathToFileURL(resolve(p)).href), file = (p) => { const b = readFileSync(`${built}/${p}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const { answer } = await load('src/client/world/buildings/worker.ts'), { LAYERS } = await load('src/client/world/buildings/mesh.ts');
const { loadHeight, GROUND_PATH } = await load('src/shared/height.ts'), { cutGround } = await load('src/shared/city-load.ts');
await MeshoptDecoder.ready; await MeshoptSimplifier.ready;
const index = JSON.parse(readFileSync(`${built}/city/buildings/index.json`)), MEAN = 0.35, UV = 256;

/** Every 64 m tile keeps its own vertices for each level: 0 with windows, frames and railings, 1 the plain shape. */
const tiles = new Map();
const tileAt = (x, z) => { const i = Math.floor(x / TILE), j = Math.floor(z / TILE), k = `${i},${j}`; let t = tiles.get(k); if (!t) tiles.set(k, t = { i, j, levels: [0, 1].map(() => ({ v: [], n: 0, idx: [] })) }); return t; };
const clampByte = (v) => Math.max(0, Math.min(255, Math.round(v)));

/** `get(i)` fills `p` with one vertex: position, normal, sky, layer, u, v, rgb (linear), glow, shine. Triangles go to the tile of their middle. */
const p = new Float64Array(16);
function add(level, count, indices, get, from = 0, to = indices.length) {
  const px = new Float64Array(count), pz = new Float64Array(count), seen = new Uint8Array(count), maps = new Map();
  const where = (i) => { if (!seen[i]) { get(i, p); px[i] = p[0]; pz[i] = p[2]; seen[i] = 1; } };
  for (let t = from; t < to; t += 3) {
    const a = indices[t], b = indices[t + 1], c = indices[t + 2]; if (a === b || b === c || a === c) continue;
    where(a); where(b); where(c);
    const x = (px[a] + px[b] + px[c]) / 3, z = (pz[a] + pz[b] + pz[c]) / 3, far = Math.hypot(x - cx, z - cz); if (far > reach) continue;
    const tile = tileAt(x, z), L = tile.levels[level]; let m = maps.get(tile); if (!m) maps.set(tile, m = new Map());
    for (const i of [a, b, c]) {
      let n = m.get(i);
      if (n === undefined) {
        m.set(i, n = L.n++); get(i, p);
        const bytes = new Uint8Array(20), d = new DataView(bytes.buffer), lim = (v) => Math.max(-32768, Math.min(32767, Math.round(v * 128)));
        d.setInt16(0, lim(p[0] - tile.i * TILE), true); d.setInt16(2, lim(p[1]), true); d.setInt16(4, lim(p[2] - tile.j * TILE), true);
        bytes[6] = clampByte(p[6] * 255); bytes[7] = p[7];
        for (let k = 0; k < 3; k++) d.setInt8(8 + k, Math.max(-127, Math.min(127, Math.round(p[3 + k] * 127))));
        bytes[11] = clampByte(p[14] * 255);
        d.setUint16(12, Math.round(p[8] * 1024) & 65535, true); d.setUint16(14, Math.round(p[9] * 1024) & 65535, true);
        for (let k = 0; k < 3; k++) bytes[16 + k] = clampByte(Math.sqrt(Math.max(0, Math.min(1, p[10 + k]))) * 255);
        bytes[19] = clampByte(p[13] * 255); L.v.push(bytes);
      }
      L.idx.push(n);
    }
  }
}

// ---- buildings
function building(level, mesh, origin, glass) {
  const { position, normal, uv, tint, info, index: idx } = mesh;
  // Texture coordinates wrap at 64 repeats. Every wall starts from its own whole number, so none runs over the edge.
  add(level, position.length / 3, idx, (i, o) => {
    const layer = tint[i * 4 + 3], metres = LAYERS[layer]?.metres ?? 1;
    o[0] = position[i * 3] + origin[0]; o[1] = position[i * 3 + 1] + origin[1]; o[2] = position[i * 3 + 2] + origin[2];
    for (let k = 0; k < 3; k++) o[3 + k] = normal[i * 4 + k] / 127;
    if (glass) {
      // A pane by day: dark, and it mirrors the sky. Signs and wire keep their colour.
      const pane = layer < 250; o[6] = 1; o[7] = 255; o[8] = o[9] = 0;
      for (let k = 0; k < 3; k++) o[10 + k] = pane ? [0.018, 0.021, 0.024][k] : (tint[i * 4 + k] / 255) ** 2;
      o[13] = 0; o[14] = pane ? 1 : 0.1; return;
    }
    const dirt = info[i * 4 + 1] / 255, dull = 1 - dirt * 0.22;
    o[6] = info[i * 4] / 255; o[7] = layer < LAYERS.length ? layer : 255; o[8] = uv[i * 2] / UV / metres; o[9] = uv[i * 2 + 1] / UV / metres;
    for (let k = 0; k < 3; k++) o[10 + k] = (tint[i * 4 + k] / 255) ** 2 * dull;
    o[13] = info[i * 4 + 2] / 255; o[14] = LAYERS[layer]?.metal ? 0.5 : 0.04;
  });
}
const cityTiles = new Map();
index.buildings.forEach((b, id) => { const dx = Math.max(b.min[0] - cx, 0, cx - b.max[0]), dz = Math.max(b.min[2] - cz, 0, cz - b.max[2]); if (Math.hypot(dx, dz) < reach) { const l = cityTiles.get(b.tile) ?? []; l.push(id); cityTiles.set(b.tile, l); } });
const heroes = [];
for (const [name] of cityTiles) {
  const data = file(`city/buildings/tiles/${name}.bin`), all = index.buildings.flatMap((b, id) => (b.tile === name ? [id] : [])), slugs = [...new Set(all.map((id) => index.buildings[id].hero && index.heroes[index.buildings[id].source]).filter(Boolean))];
  heroes.push(...slugs); const meshes = () => slugs.map((s) => [s, file(`city/buildings/heroes/${s}.mesh`)]);
  // The middle level near the player: windows, frames and railings are in it. Its far level is the plain shape of the house.
  // Landmarks close by come whole, with every baluster. The rest of the tile comes without them.
  const close = all.filter((id) => { const b = index.buildings[id]; return b.hero && Math.hypot(Math.max(b.min[0] - cx, 0, cx - b.max[0]), Math.max(b.min[2] - cz, 0, cz - b.max[2])) < 140; });
  const mid = answer({ kind: 'mid', tile: name, data, heroes: meshes(), origin: [0, 0, 0], gone: close.map((id) => [id, Array.from({ length: index.buildings[id].panels }, (_, i) => i)]), army: [] }), far = answer({ kind: 'far', tiles: [[name, data]], heroes: meshes(), origin: [0, 0, 0] });
  building(0, mid.solid, mid.origin, false); building(0, mid.glass, mid.origin, true);
  for (const id of close) { const whole = answer({ kind: 'near', tile: name, data, heroes: meshes(), id, around: null, broken: [] }); if (whole) { building(0, whole.solid, whole.origin, false); building(0, whole.glass, whole.origin, true); } }
  building(1, far.solid, far.origin, false); building(1, far.glass, far.origin, true);
}

// ---- parked cars, standing on the ground, one level each
const ground = loadHeight(file(GROUND_PATH)); cutGround(ground, index.cuts ?? []);
const cars = JSON.parse(readFileSync(`${built}/vehicles/parked.json`)), lib = JSON.parse(readFileSync(`${built}/vehicles/models.json`)), PAINTS = [[25, 0xdcdcd8, 0], [6, 0xd9d5c8, 0.2], [18, 0x141517, 0.4], [15, 0x55585b, 0.9], [14, 0x9fa3a5, 1], [4, 0x23344f, 0.8], [3, 0x3d5f86, 0.8], [4, 0x7a1a1c, 0.6], [3, 0x9c2420, 0], [3, 0x8a7c62, 0.8], [2, 0x2d4034, 0.7], [1, 0x5b2a36, 0.7], [1, 0x7e4a20, 0.7], [1, 0xb8a135, 0]];
const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), rgb = (h) => [16, 8, 0].map((s) => linear(((h >> s) & 255) / 255));
const MATS = { chrome: [0.5, 1], trim: [0.02, 0.2], rubber: [0.015, 0], tyre: [0.018, 0], alloy: [0.35, 0.6], steel: [0.3, 0.4], cloth: [0.05, 0], plastic: [0.03, 0.05], carpet: [0.03, 0], headliner: [0.3, 0], under: [0.02, 0], reflector: [0.4, 1], iron: [0.08, 0.1], alu: [0.4, 0.5], glass: [0.015, 1], lensClear: [0.35, 1], bulbHead: [0.5, 1], frit: [0.01, 0.6], gauge: [0.02, 0] };
const RED = [0.25, 0.01, 0.01], AMBER = [0.4, 0.13, 0.01], models = new Map();
const model = (name) => {
  let m = models.get(name); if (m) return m; const e = lib.models[name], bytes = new Uint8Array(file(`vehicles/${name}.bin`)), v = new Uint8Array(e.vertices * 20), i = new Uint32Array(e.indices);
  MeshoptDecoder.decodeVertexBuffer(v, e.vertices, 20, bytes.subarray(0, e.split)); MeshoptDecoder.decodeIndexBuffer(new Uint8Array(i.buffer), e.indices, 4, bytes.subarray(e.split));
  models.set(name, m = { e, d: new DataView(v.buffer), v, i }); return m;
};
const carV = [], carI = [], kinds = {}; let carN = 0, carM = 0; const stand = [];
for (const [kind, x, z, yaw, seed, mood] of cars.cars) {
  if (Math.hypot(x - cx, z - cz) > Math.min(reach, 330)) continue;
  const name = cars.models[kind], { e, d, v, i: idx } = model(name);
  if (!kinds[name]) {
    // lods: 0 needs the fine file, 1 is 31,000 triangles, 2 is 7,500, 3 is 3,700, 4 is 350.
    kinds[name] = [3, 4].map((lod) => {
      const map = new Map(), first = carM;
      for (const [from, n] of e.lods[lod]) for (let t = from; t < from + n; t++) {
        const i = idx[t]; let to = map.get(i);
        if (to === undefined) {
          map.set(i, to = carN++); const k = i * 20, b = new Uint8Array(20), o = new DataView(b.buffer), mat = lib.mats[v[k + 12]] ?? 'trim', paint = /^paint/.test(mat), Y = d.getInt16(k + 2, true) / 32767 * lib.scale;
          for (let q = 0; q < 3; q++) { o.setInt16(q * 2, Math.max(-32768, Math.min(32767, Math.round(d.getInt16(k + q * 2, true) / 32767 * lib.scale * 4096))), true); o.setInt8(8 + q, d.getInt8(k + 8 + q)); }
          const c = /Red|Tail/.test(mat) ? RED : /Amber|Turn/.test(mat) ? AMBER : Array(3).fill((MATS[mat] ?? [0.05, 0])[0]);
          b[6] = clampByte(Math.min(1, 0.35 + Y * 0.65) * 255); b[7] = paint ? 254 : 255; b[11] = clampByte((paint ? 0.3 : (MATS[mat] ?? [0, 0.1])[1]) * 255);
          for (let q = 0; q < 3; q++) b[16 + q] = clampByte(Math.sqrt(c[q]) * 255); carV.push(b);
        }
        carI.push(to); carM++;
      }
      return [first, carM - first];
    });
  }
  let s = (seed * 2654435761 + 1) >>> 0; const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let pick = rnd() * PAINTS.reduce((n, c) => n + c[0], 0), paint = PAINTS[0]; for (const c of PAINTS) { pick -= c[0]; if (pick < 0) { paint = c; break; } }
  const cos = Math.cos(yaw), sin = Math.sin(yaw), h = (a, b) => ground.heightAt(x + a * cos + b * sin, z - a * sin + b * cos), front = h(0, -1.35), back = h(0, 1.35), left = h(-0.75, 0), right = h(0.75, 0);
  stand.push([name, x, +((front + back + left + right) / 4).toFixed(3), z, yaw, +((front - back) / 2.7).toFixed(4), +((right - left) / 1.5).toFixed(4), ...(mood & 8 ? [0.02, 0.018, 0.016] : rgb(paint[1])).map((v) => +v.toFixed(4))]);
}

// ---- write
mkdirSync(out, { recursive: true });
const list = [], vertices = [], indices = []; let nv = 0, ni = 0; const sums = [0, 0];
for (const t of tiles.values()) {
  const levels = t.levels.map((L, k) => {
    const at = { vertex: nv, first: ni, count: L.idx.length };
    for (const b of L.v) vertices.push(b); nv += L.n; indices.push(Uint32Array.from(L.idx, (i) => i + at.vertex)); ni += L.idx.length; sums[k] += L.idx.length / 3; return [at.first, at.count];
  });
  let lo = Infinity, hi = -Infinity; for (const L of t.levels) for (const b of L.v) { const y = new DataView(b.buffer).getInt16(2, true) / 128; if (y < lo) lo = y; if (y > hi) hi = y; }
  if (lo < hi) list.push({ i: t.i, j: t.j, y: [lo, hi], levels });
}
const vb = Buffer.concat(vertices), ib = Buffer.concat(indices.map((a) => Buffer.from(a.buffer)));
writeFileSync(`${out}/town.bin`, Buffer.concat([vb, ib])); writeFileSync(`${out}/town.json`, JSON.stringify({ tile: TILE, vertices: nv, indices: ni, layers: LAYERS.length, mean: MEAN, tiles: list }));
writeFileSync(`${out}/cars.bin`, Buffer.concat([Buffer.concat(carV), Buffer.from(Uint32Array.from(carI).buffer)])); writeFileSync(`${out}/cars.json`, JSON.stringify({ vertices: carN, indices: carM, kinds, stand }));
console.log(`${list.length} tiles, ${stand.length} cars of ${Object.keys(kinds).length} kinds, ${new Set(heroes).size} landmarks, triangles by level ${sums.map((n) => Math.round(n / 1000) + 'k').join(' ')}, ${((vb.length + ib.length) / 1e6).toFixed(1)} MB`);
