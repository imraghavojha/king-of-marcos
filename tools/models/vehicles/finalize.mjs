// Turns the raw Blender meshes into game files: detail levels, compact vertices, compressed streams, one index.
// node finalize.mjs [model...]   Reads data/raw/vehicles/mesh, writes assets/built/vehicles/*.bin and models.json.
// <model>.bin holds everything a Low or Medium machine draws. high/<model>.bin adds the closest level: more vertices after the
// ones above, and its own index. Read the first alone and nothing is missing.
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

const OUT = new URL('../../../assets/built/vehicles/', import.meta.url), RAW = new URL('../../../data/raw/vehicles/mesh/', import.meta.url), SCALE = 16;
const HERO = ['pickup', 'sedan', 'suburban', 'bus', 'golfCart', 'dirtBike', 'glassBoat'];
const SIEGE = ['wagon', 'cart', 'ram', 'siegeTower', 'mantlet', 'trebuchet', 'ballista'];
/** Triangles at the nearest level, glass and all, for the models that are seen from three metres for minutes. Wear lies on the paint in its own skin and is never thinned out. */
const BUDGET = { pickup: 59500, bus: 122000 };
const CLEAR = ['glass', 'lensClear', 'lensRed', 'lensAmber'];
await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready]);

async function build(name) {
  const file = await readFile(new URL(`${name}.raw`, RAW)), n = file.readUInt32LE(0), head = JSON.parse(file.subarray(4, 4 + n));
  const SPARE = 9000; let V = head.chunks.reduce((s, c) => s + c.v, 0) + SPARE; // spare vertices for the coarse levels
  const P = new Float32Array(V * 3), A = new Float32Array(V * 5), raw = new Float32Array(V * 10), info = new Uint8Array(V * 2), sets = { open: [[], [], []], clear: [[], [], []], wear: [[], [], []] };
  let at = 4 + n, base = 0;
  for (const c of head.chunks) {
    const v = new Float32Array(file.buffer.slice(file.byteOffset + at, file.byteOffset + at + c.v * 40)); at += c.v * 40;
    const t = new Uint32Array(file.buffer.slice(file.byteOffset + at, file.byteOffset + at + c.t * 12)); at += c.t * 12;
    raw.set(v, base * 10);
    for (let i = 0; i < c.v; i++) {
      const o = i * 10, b = base + i;
      P.set(v.subarray(o, o + 3), b * 3); A.set([v[o + 3], v[o + 4], v[o + 5], v[o + 8], v[o + 9]], b * 5);
      info[b * 2] = c.mat; info[b * 2 + 1] = c.part;
    }
    const list = sets[CLEAR.includes(head.mats[c.mat]) ? 'clear' : head.meta.keepDecals && head.mats[c.mat] === 'decal' ? 'wear' : 'open'][c.detail];
    for (let i = 0; i < t.length; i++) list.push(t[i] + base);
    base += c.v;
  }
  // From the third level on the windows are painted shut, so nobody sees the seats. Open vehicles keep theirs.
  const INSIDE = ['cloth', 'carpet', 'headliner', 'gauge', 'leather'], shut = !SIEGE.includes(name) && !['glassBoat', 'golfCart', 'dirtBike'].includes(name);
  const empty = (index) => { if (!shut) return index; const r = []; for (let t = 0; t < index.length; t += 3) if (!INSIDE.includes(head.mats[info[index[t] * 2]])) r.push(index[t], index[t + 1], index[t + 2]); return new Uint32Array(r); };
  // Vertices that are the same in every way become one, so that simplifying can cross rows.
  const pick = (kind, detail) => new Uint32Array(sets[kind].slice(0, detail + 1).flat());
  const shrink = (index, tris, error, weight = 0.35) => {
    if (index.length <= tris * 3) return index;
    const [out] = MeshoptSimplifier.simplifyWithAttributes(index, P, 3, A, 5, [weight, weight, weight, 0.1, 0.05], null, Math.floor(tris) * 3, error, ['Prune', 'ErrorAbsolute']);
    return out;
  };
  // The farthest level and the shadow ignore how the surface is joined. A triangle that then spans two materials takes one of them.
  const splits = new Map();
  const crude = (index, tris) => {
    if (index.length <= tris * 3) return index;
    const [out] = MeshoptSimplifier.simplifySloppy(index, P, 3, null, tris * 3, 1), r = [];
    for (let t = 0; t < out.length; t += 3) {
      const v = [out[t], out[t + 1], out[t + 2]], key = (i) => info[i * 2] * 256 + info[i * 2 + 1], keys = v.map(key);
      const want = keys[0] === keys[1] || keys[0] === keys[2] ? keys[0] : keys[1] === keys[2] ? keys[1] : keys.find((k) => k >> 8 === 0) ?? keys[0];
      for (let i = 0; i < 3; i++) {
        if (keys[i] === want) { r.push(v[i]); continue; }
        const id = `${v[i]}_${want}`; let d = splits.get(id);
        if (d === undefined) { d = base++; if (d >= V) throw new Error('No spare vertices left'); splits.set(id, d); P.copyWithin(d * 3, v[i] * 3, v[i] * 3 + 3); raw.copyWithin(d * 10, v[i] * 10, v[i] * 10 + 10); info[d * 2] = want >> 8; info[d * 2 + 1] = want & 255; }
        r.push(d);
      }
    }
    return new Uint32Array(r);
  };
  const hero = HERO.includes(name), siege = SIEGE.includes(name);
  const both = (d) => { const a = pick('open', d), b = pick('clear', d), r = new Uint32Array(a.length + b.length); r.set(a); r.set(b, a.length); return r; };
  const none = new Uint32Array(0);
  const near = pick('open', 2), full = near.length / 3, budget = BUDGET[name];
  const worn = (index, d) => { const w = pick('wear', d); if (!w.length) return index; const r = new Uint32Array(index.length + w.length); r.set(index); r.set(w, index.length); return r; };
  // Sheet metal keeps its shape to 2 mm, because the wear lies that close above it. Everything else shares what is left.
  const SKIN = ['paint', 'paint2'], thin = (index, tris) => {
    const skin = [], rest = []; for (let t = 0; t < index.length; t += 3) (SKIN.includes(head.mats[info[index[t] * 2]]) ? skin : rest).push(index[t], index[t + 1], index[t + 2]);
    const a = shrink(new Uint32Array(skin), tris * 0.4, 0.0018), b = shrink(new Uint32Array(rest), tris - a.length / 3, 0.02, 0.15), r = new Uint32Array(a.length + b.length); r.set(a); r.set(b, a.length);
    console.log(`  skin ${skin.length / 3} -> ${a.length / 3}, rest ${rest.length / 3} -> ${b.length / 3}`); return r;
  };
  const lods = [
    [worn(budget ? thin(near, budget - (pick('clear', 2).length + pick('wear', 2).length) / 3) : hero || siege ? near : shrink(near, 62000, 0.0015), 2), pick('clear', 2)],
    [worn(shrink(pick('open', siege ? 2 : 1), Math.min(30000, full * 0.4) - pick('wear', 1).length / 3, budget ? 0.012 : 0.006), 1), shrink(pick('clear', 1), 1600, 0.004)],
    [shrink(empty(both(siege ? 1 : 0)), Math.min(7500, full * 0.2), 0.03, 0.2), none],
    [shrink(empty(both(0)), Math.min(1700, full * 0.08), 0.12, 0.08), none],
  ];
  const far = siege ? 0.12 : 0.03;
  lods.push([crude(lods[3][0], Math.max(160, Math.min(450, full * far))), none]);
  const shadow = crude(shrink(pick('open', 0), Math.min(3000, full * 0.2), 0.08, 0), Math.max(200, Math.min(1000, full * 0.2)));
  // Coarse levels first in memory: far cars then touch only the start of the buffer.
  const order = [lods[4][0], shadow, lods[3][0], lods[2][0], lods[1][0], lods[1][1], lods[0][0], lods[0][1]];
  const map = new Int32Array(V).fill(-1); let used = 0, baseVertices = 0, baseIndices = 0;
  const ranges = [], total = order.reduce((s, o) => s + o.length, 0), I = new Uint32Array(total); let start = 0;
  for (const [k, part] of order.entries()) {
    if (k === 6) { baseVertices = used; baseIndices = start; }
    const sorted = part.slice();
    if (part.length) { // cache order first, then number vertices as they appear
      const [remap] = MeshoptEncoder.reorderMesh(sorted, true, false); void remap;
      const back = new Uint32Array(V); for (let v = 0; v < V; v++) if (remap[v] !== 0xffffffff) back[remap[v]] = v;
      for (let i = 0; i < sorted.length; i++) sorted[i] = back[sorted[i]];
    }
    for (let i = 0; i < sorted.length; i++) { const v = sorted[i]; if (map[v] < 0) map[v] = used++; I[start + i] = map[v]; }
    ranges.push([start, part.length]); start += part.length;
  }
  const STRIDE = 20, bytes = new Uint8Array(used * STRIDE), view = new DataView(bytes.buffer), box = [[9e9, 9e9, 9e9], [-9e9, -9e9, -9e9]];
  const half = (x) => { const f = new Float32Array([x]), u = new Uint32Array(f.buffer)[0], s = (u >> 16) & 0x8000, e = ((u >> 23) & 255) - 112, m = (u >> 13) & 1023; return e <= 0 ? s : e > 30 ? s | 0x7bff : s | (e << 10) | m; };
  const s8 = (x) => Math.round(Math.max(-1, Math.min(1, x)) * 127), u8 = (x) => Math.round(Math.max(0, Math.min(1, x)) * 255);
  for (let v = 0; v < V; v++) {
    const m = map[v]; if (m < 0) continue; const o = m * STRIDE, r = v * 10;
    for (let k = 0; k < 3; k++) { const x = raw[r + k]; view.setInt16(o + k * 2, Math.round(x / SCALE * 32767), true); box[0][k] = Math.min(box[0][k], x); box[1][k] = Math.max(box[1][k], x); view.setInt8(o + 8 + k, s8(raw[r + 3 + k])); }
    view.setInt16(o + 6, info[v * 2 + 1], true);
    view.setUint8(o + 12, info[v * 2]); view.setUint8(o + 13, u8(raw[r + 8])); view.setUint8(o + 14, u8(raw[r + 9])); view.setUint8(o + 15, 255);
    view.setUint16(o + 16, half(raw[r + 6]), true); view.setUint16(o + 18, half(raw[r + 7]), true);
  }
  const save = async (file, v0, v1, i0, i1) => {
    const vb = MeshoptEncoder.encodeVertexBuffer(bytes.slice(v0 * STRIDE, v1 * STRIDE), v1 - v0, STRIDE), ib = MeshoptEncoder.encodeIndexBuffer(new Uint8Array(I.slice(i0, i1).buffer), i1 - i0, 4);
    await writeFile(new URL(file, OUT), Buffer.concat([vb, ib]));
    return { vertices: v1 - v0, indices: i1 - i0, split: vb.length, size: vb.length + ib.length };
  };
  const { size, ...coarse } = await save(`${name}.bin`, 0, baseVertices, 0, baseIndices), { size: extra, ...fine } = await save(`high/${name}.bin`, baseVertices, used, baseIndices, total);
  const [l4, sh, l3, l2, l1, g1, l0, g0] = ranges, round = (a) => a.map((x) => +x.toFixed(3));
  const entry = {
    class: hero ? 'hero' : siege ? 'siege' : 'parked', ...coarse, fine, min: round(box[0]), max: round(box[1]),
    lods: [[l0, g0], [l1, g1], [l2, [0, 0]], [l3, [0, 0]], [l4, [0, 0]]], shadow: sh,
    parts: head.parts.map((p) => ({ ...p, kind: p.name.startsWith('glass') ? 'glass' : /^wheel[FR]/.test(p.name) ? 'wheel' : p.kind ?? null })), meta: head.meta,
  };
  console.log(`${name.padEnd(11)} ${used} verts  tris ${[l0, l1, l2, l3, l4].map((r) => r[1] / 3).join(' / ')}  glass ${g0[1] / 3}/${g1[1] / 3}  shadow ${sh[1] / 3}  ${(size / 1e6).toFixed(2)} + ${(extra / 1e6).toFixed(2)} MB`);
  return [entry, head.mats];
}
await mkdir(new URL('high/', OUT), { recursive: true });
const all = (await readdir(RAW)).filter((f) => f.endsWith('.raw')).map((f) => f.slice(0, -4)).sort(), asked = process.argv.slice(2);
const index = asked.length ? JSON.parse(await readFile(new URL('models.json', OUT))) : { scale: SCALE, mats: [], models: {} };
for (const name of asked.length ? asked : all) { const [entry, mats] = await build(name); index.models[name] = entry; index.mats = mats; }
await writeFile(new URL('models.json', OUT), JSON.stringify(index));
