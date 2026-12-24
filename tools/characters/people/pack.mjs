// Turns built people into what the game loads: four levels of detail, baked occlusion, quantised, one file per person.
// node pack.mjs <work folder> <output folder> <id>...      then: node pack.mjs <work> <out> --list id,id,...   writes people.json in that order
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { MeshoptSimplifier } from 'meshoptimizer';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { tidy } from './brows.mjs';

await MeshoptSimplifier.ready;
const [work, out, ...ids] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const swap = (name, data) => { writeFileSync(join(out, `.${name}`), data); renameSync(join(out, `.${name}`), join(out, name)); };

if (ids[0] === '--list') {
  const people = ids[1].split(',').filter((id) => existsSync(join(out, `${id}.json`))).map((id) => JSON.parse(readFileSync(join(out, `${id}.json`), 'utf8')));
  swap('people.json', JSON.stringify({ version: 1, people })); console.log('people.json', people.length, 'people'); process.exit(0);
}

export function npz(path) {
  const b = readFileSync(path), result = {}, at = b.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
  let count = b.readUInt16LE(at + 10), p = b.readUInt32LE(at + 16);
  while (count--) {
    const n = b.readUInt16LE(p + 28), size = b.readUInt32LE(p + 24), local = b.readUInt32LE(p + 42), name = b.toString('latin1', p + 46, p + 46 + n).replace('.npy', '');
    const start = local + 30 + b.readUInt16LE(local + 26) + b.readUInt16LE(local + 28), data = b.subarray(start, start + size), head = data.readUInt16LE(8), type = /'descr': '([^']+)'/.exec(data.toString('latin1', 10, 10 + head))[1];
    const raw = data.subarray(10 + head), T = { '<f4': Float32Array, '|u1': Uint8Array, '<u4': Uint32Array }[type];
    result[name] = new T(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)); p += 46 + n + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  return result;
}

const BONES = 76, SKIN = 13, EYE = 14, HAIR = 15, GLASS = 16, STITCH = 11, PRINT = 17;
/** Threads, laces, buttons, zips and soles: many small pieces that hardly thin out. They get a share of their own, or they take it from the cloth. */
const FINE = new Set([6, 7, 8, 9, STITCH]);
const SHEETS = ['young_f', 'young_m', 'mid_f', 'mid_m', 'old_f', 'old_m', 'dark_young_f', 'dark_young_m', 'dark_old_f', 'dark_old_m'];
/** Which of the players' fifteen expressions a civilian has: blink, pain, shout, worry, wide eyes, open jaw. Same order as FACE in src/client/stage/folk/data.ts. */
const FACE = [0, 2, 3, 7, 9, 10];
/** Triangles for a whole body per level: up to 5 m, 13 m, 32 m and beyond. Hair cards come on top at the first two. */
const BODY = [30000, 9500, 2300, 620], CARDS = [12000, 4200, 0, 0], BROWS = [7000, 2000, 0, 0], SHELL = [0, 0, 420, 130];
const RANGE = 1.25, MORPH = 0.05;

/** Bones of a hand count as one, and a foot with its toes. */
const PART = Object.fromEntries([...[10, 11, 12, 40, 41, 42, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62].map((b) => [b, 9]), ...[17, 18, 19, 43, 44, 45, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74].map((b) => [b, 16]), [23, 22], [27, 26], [46, 8], [47, 15], [63, 7], [75, 14], [2, 3], [6, 3], [13, 3], [1, 0]]);
function kept(fine, coarse, p, joints) {
  const surface = (index) => { const by = new Map(); for (let t = 0; t < index.length; t += 3) { const [a, b, c] = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3], u = [0, 1, 2].map((k) => p[b + k] - p[a + k]), v = [0, 1, 2].map((k) => p[c + k] - p[a + k]), j = joints[index[t] * 4], part = PART[j] ?? j; by.set(part, (by.get(part) ?? 0) + Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2); } return by; };
  const now = surface(coarse); let worst = 1; for (const [part, area] of surface(fine)) if (area > 0.006) worst = Math.min(worst, (now.get(part) ?? 0) / area); return worst;
}

function shuffled(index) {
  const cards = []; let top = -1;
  for (let i = 0; i < index.length; i += 3) { const low = Math.min(index[i], index[i + 1], index[i + 2]); if (low > top || !cards.length) cards.push([]); cards.at(-1).push(index[i], index[i + 1], index[i + 2]); top = Math.max(top, index[i], index[i + 1], index[i + 2]); }
  let seed = 7; for (let i = cards.length - 1; i > 0; i--) { seed = (seed * 16807) % 2147483647; const j = seed % (i + 1); [cards[i], cards[j]] = [cards[j], cards[i]]; }
  return cards.flat();
}

/** Cards of more than three square centimetres. */
function large(index, p) {
  const out = []; let from = 0, top = -1;
  const end = (to) => { let area = 0; for (let t = from; t < to; t += 3) { const [a, b, c] = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3], u = [0, 1, 2].map((k) => p[b + k] - p[a + k]), v = [0, 1, 2].map((k) => p[c + k] - p[a + k]); area += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2; } if (area > 3e-4) for (let t = from; t < to; t++) out.push(index[t]); from = to; };
  for (let i = 0; i < index.length; i += 3) { if (Math.min(index[i], index[i + 1], index[i + 2]) > top && i) end(i); top = Math.max(top, index[i], index[i + 1], index[i + 2]); }
  end(index.length); return out;
}

/** Thins one stretch of triangles. Faces and hands are thinned apart from the rest, and less. */
function thin(index, want, level, p, traits, joints, seam = null) {
  want = Math.max(0, Math.floor(want / 3) * 3); if (want >= index.length) return new Uint32Array(index); if (want < 12) return new Uint32Array(0); index = new Uint32Array(index);
  // The shape counts most. With 0.6 for the normals every pleat was kept and the sleeves fell in.
  const weights = [0.15, 0.15, 0.15, 0.08, 0.08, 0.08], tries = [];
  // `seam`: corners that stay, because another piece is thinned by itself and has to go on fitting there. Never all edges: a garment has metres of them.
  // Near the camera no loose piece may be dropped: pockets, buttons and collars are loose pieces.
  // 'Permissive': edges where only the normal or the weave changes may go. Without it a coat never gets below nine thousand triangles, and whoever asks for less gets sheets of paper.
  const loose = level > 1 ? ['Prune'] : [];
  for (const [error, flags] of [[0.02, []], [0.06, loose], [0.2, loose], [0.6, []], [1, []]]) tries.push(MeshoptSimplifier.simplifyWithAttributes(index, p, 3, traits, 6, weights, seam, want, error, ['Permissive', ...flags])[0]);
  if (!seam) tries.push(MeshoptSimplifier.simplifySloppy(index, p, 3, null, want, 1)[0]);
  const cost = tries.map((x, i) => Math.max(0, Math.log(Math.max(x.length, 3) / want)) * 1.6 + Math.max(0, Math.log(want / Math.max(x.length, 3))) * 0.5 + (!seam && i === tries.length - 1 ? [9, 1.6, 0.5, 0.1][level] : i * 0.02) + Math.max(0, 0.5 - kept(index, x, p, joints)) * [8, 8, 3, 1.5][level]);
  return tries[cost.indexOf(Math.min(...cost))];
}

const half = new Uint16Array(1), toHalf = (v) => { half[0] = THREE.DataUtils.toHalfFloat(v); return half[0]; };

for (const id of ids) {
  const d = npz(join(work, 'built', `${id}.npz`)), groups = JSON.parse(readFileSync(join(work, 'built', `${id}.json`), 'utf8')), who = JSON.parse(readFileSync(join(work, 'built', `${id}.who.json`), 'utf8')), total = d.p.length / 3;
  const kindOf = (t) => { const l = d.layer[d.tri[t]], g = groups[d.group[t / 3]]; return l === HAIR ? (g === 'hairfar' ? 'shell' : g === 'hair' ? 'cards' : 'brow') : l === GLASS ? 'glass' : l === SKIN || l === EYE ? (Math.abs(d.p[d.tri[t] * 3]) < 0.13 && d.p[d.tri[t] * 3 + 1] > 1.44 ? 'face' : 'skin') : 'cloth'; };
  const sets = { cloth: [], skin: [], face: [], glass: [], cards: [], brow: [], shell: [] }; for (let t = 0; t < d.tri.length; t += 3) if (d.layer[d.tri[t]] !== PRINT) sets[kindOf(t)].push(d.tri[t], d.tri[t + 1], d.tri[t + 2]);
  const traits = new Float32Array(total * 6); for (let i = 0; i < total; i++) for (let k = 0; k < 3; k++) { traits[i * 6 + k] = d.n[i * 3 + k]; traits[i * 6 + 3 + k] = d.color[i * 3 + k] / 255; }
  // What lies under other clothes and never sees the sky is not drawn, except right at the edges, where cloth moves.
  const solid = []; for (let t = 0; t < d.tri.length; t += 3) if (!['cards', 'brow', 'shell', 'glass'].includes(kindOf(t))) solid.push(d.tri[t], d.tri[t + 1], d.tri[t + 2]);
  const worn = [...new Set(solid)], seen = new Float32Array(total).fill(1), light = shadeOf(d, worn, solid); worn.forEach((v, i) => { seen[v] = light[i]; });
  // Cloth and skin right under another garment go as well, or the coarser levels, which move every layer a little, push them through it.
  // A pocket, a collar or a belt hides nothing: they are thinned out by themselves, and where they shrink the coat below has to be there.
  const under = coveredBy(d, worn, garment(d, solid)), layers = [4, 3, 2, 1].map((rings) => inner(d, solid, under, rings));
  const bare = (list, level) => { const o = []; for (let t = 0; t < list.length; t += 3) if (!(layers[level][list[t]] && layers[level][list[t + 1]] && layers[level][list[t + 2]])) o.push(list[t], list[t + 1], list[t + 2]); return o; };
  const shown = (list, least) => { const o = []; for (let t = 0; t < list.length; t += 3) if (!(under[list[t]] && under[list[t + 1]] && under[list[t + 2]]) || Math.max(seen[list[t]], seen[list[t + 1]], seen[list[t + 2]]) > least) o.push(list[t], list[t + 1], list[t + 2]); return o; };
  const body = [], hair = [];
  /** Cloth round the neck frames the face and keeps more. Small hard pieces get at most a quarter near by and less further off. */
  const garments = (list, want, level) => {
    const fine = [], neck = [], rest = [], high = (v) => d.p[v * 3 + 1] > 1.36 && Math.abs(d.p[v * 3]) < 0.23;
    for (let t = 0; t < list.length; t += 3) (FINE.has(d.layer[list[t]]) ? fine : level < 2 && high(list[t]) && high(list[t + 1]) && high(list[t + 2]) ? neck : rest).push(list[t], list[t + 1], list[t + 2]);
    let seam = null;
    if (neck.length) { const spot = (v) => `${Math.round(d.p[v * 3] * 2e4)},${Math.round(d.p[v * 3 + 1] * 2e4)},${Math.round(d.p[v * 3 + 2] * 2e4)}`, one = new Set(neck.map(spot)), both = new Set(rest.map(spot).filter((k) => one.has(k))); seam = new Uint8Array(total); for (const v of [...neck, ...rest]) if (both.has(spot(v))) seam[v] = 1; }
    const small = thin(fine, want * [0.24, 0.16, 0.12, 0.08][level], level, d.p, traits, d.joints), collar = neck.length ? thin(neck, Math.min(neck.length, want * [0.30, 0.24][level]), level, d.p, traits, d.joints, seam) : [];
    return [...small, ...collar, ...thin(rest, Math.max(want - small.length - collar.length, want * 0.5), level, d.p, traits, d.joints, seam)];
  };
  for (let level = 0; level < 4; level++) {
    const wear = shown(bare(sets.cloth, level), [-1, -1, 0.06, 0.12][level]), cloth = level < 1 ? wear : wear.filter((_, i) => d.layer[wear[i - (i % 3)]] !== STITCH), share = (n) => BODY[level] * 3 * n, one = (name, part) => sets[name].length ? thin(shown(name === 'skin' ? bare(sets[name], level) : sets[name], [-1, -1, 0.05, 0.08][level]), share(part), level, d.p, traits, d.joints) : [];
    const face = one('face', [0.27, 0.27, 0.22, 0.17][level]), skin = one('skin', Math.min(0.24, sets.skin.length / (sets.skin.length + sets.cloth.length) + 0.05)); body.push([...face, ...skin, ...garments(cloth, share(1) - face.length - skin.length, level), ...(level < 2 ? sets.glass : [])]);
    // A shell of hair is one piece and stays whole. Only loose strands are thinned out.
    const shellOf = (i) => d.uv[sets.cards[i - (i % 3)] * 2] > 0.5 || d.uv[sets.cards[i - (i % 3)] * 2 + 1] > 0.2857, whole = sets.cards.filter((_, i) => shellOf(i)), loose = sets.cards.filter((_, i) => !shellOf(i)), room = Math.max(0, CARDS[level] * 3 - whole.length);
    // Beyond five metres the short fine hairs of long hair are thinner than a pixel. A short cut consists of nothing else and keeps them.
    const broad = level ? large(loose, d.p) : loose, strands = broad.length > room * 0.6 ? broad : loose;
    // Brows and lashes first: a thinner beard is not seen, a missing brow is.
    const cards = CARDS[level] ? [...whole, ...shuffled(strands).slice(0, room - (room % 6))] : [], browAt = (i) => d.p[sets.brow[i - (i % 3)] * 3 + 1] > 1.64, brow = BROWS[level] ? [...sets.brow.filter((_, i) => browAt(i)), ...shuffled(sets.brow.filter((_, i) => !browAt(i)))].slice(0, BROWS[level] * 3) : [];
    const shell = SHELL[level] && sets.shell.length ? (sets.shell.length > SHELL[level] * 3 ? MeshoptSimplifier.simplifySloppy(new Uint32Array(sets.shell), d.p, 3, null, SHELL[level] * 3, 1)[0] : sets.shell) : []; hair.push([...cards, ...brow, ...shell]);
  }
  // Only what is still drawn is kept. Finest level first, so that coarse levels use a part of the same vertices.
  const map = new Map(), source = [], use = (list) => list.map((index) => Uint32Array.from(index, (v) => { let i = map.get(v); if (i === undefined) { i = source.length; map.set(v, i); source.push(v); } return i; }));
  const faceFirst = [...new Set([...body[0], ...body[1], ...hair[0], ...hair[1]])].filter((v) => FACE.some((m) => Math.abs(d.morph[(m * total + v) * 3]) + Math.abs(d.morph[(m * total + v) * 3 + 1]) + Math.abs(d.morph[(m * total + v) * 3 + 2]) > 1e-5)); for (const v of faceFirst) { map.set(v, source.length); source.push(v); }
  const levels = { body: use(body), hair: use(hair) }, n = source.length;
  const shade = Float32Array.from(source, (v) => seen[v]);
  const position = new Int16Array(n * 4), normal = new Int8Array(n * 4), uv = new Uint16Array(n * 2), joints = new Uint8Array(n * 4), weights = new Uint8Array(n * 4), tint = new Uint8Array(n * 4), extra = new Uint8Array(n * 4), sheet = SHEETS.indexOf(who.sheet);
  source.forEach((v, i) => {
    for (let k = 0; k < 3; k++) { position[i * 4 + k] = Math.round(Math.max(-1, Math.min(1, (d.p[v * 3 + k] - (k === 1 ? 0.9 : 0)) / RANGE)) * 32767); normal[i * 4 + k] = Math.round(d.n[v * 3 + k] * 127); tint[i * 4 + k] = Math.max(0, Math.min(255, Math.round(d.color[v * 3 + k]))); }
    uv[i * 2] = toHalf(d.uv[v * 2]); uv[i * 2 + 1] = toHalf(d.uv[v * 2 + 1]); tint[i * 4 + 3] = Math.round(shade[i] * 255); extra[i * 4] = d.layer[v]; extra[i * 4 + 1] = Math.round(Math.min(1, d.wear[v]) * 255); extra[i * 4 + 2] = Math.round(Math.min(1, d.fold[v]) * 255); extra[i * 4 + 3] = sheet; let rest = 255;
    for (let k = 3; k >= 0; k--) { joints[i * 4 + k] = d.joints[v * 4 + k]; weights[i * 4 + k] = k ? Math.round(d.weights[v * 4 + k] * 255) : rest; rest -= k ? weights[i * 4 + k] : 0; }
  });
  tidy({ ...who, range: RANGE, position, tint, extra, body: levels.body, hair: levels.hair });
  const moving = faceFirst.length, morph = new Int16Array(moving * FACE.length * 4); FACE.forEach((m, k) => { for (let i = 0; i < moving; i++) for (let c = 0; c < 3; c++) morph[(k * moving + i) * 4 + c] = Math.round(Math.max(-1, Math.min(1, d.morph[(m * total + source[i]) * 3 + c] / MORPH)) * 32767); });
  const blobs = []; let bytes = 0; const put = (a) => { const at = bytes; blobs.push(Buffer.from(a.buffer, a.byteOffset, a.byteLength)); bytes += a.byteLength; const pad = (4 - (bytes % 4)) % 4; if (pad) { blobs.push(Buffer.alloc(pad)); bytes += pad; } return at; };
  const wide = n > 65535, index = (l) => { const a = wide ? l : Uint16Array.from(l); return [put(a), a.length]; };
  const info = { ...who, tidy: 2, bones: BONES, vertices: n, moving, faces: FACE.length, range: RANGE, morphRange: MORPH, wide, position: put(position), normal: put(normal), uv: put(uv), joints: put(joints), weights: put(weights), tint: put(tint), extra: put(extra), morph: put(morph), body: levels.body.map(index), hair: levels.hair.map(index) }; info.bytes = bytes;
  // A person without a coat or without legs is seen at once, so no such file leaves here.
  const cover = (index) => { const by = new Map(); for (let t = 0; t < index.length; t += 3) { const [a, b, c] = [source[index[t]] * 3, source[index[t + 1]] * 3, source[index[t + 2]] * 3], u = [0, 1, 2].map((k) => d.p[b + k] - d.p[a + k]), v = [0, 1, 2].map((k) => d.p[c + k] - d.p[a + k]), j = d.joints[(a / 3) * 4], part = PART[j] ?? j; by.set(part, (by.get(part) ?? 0) + Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2); } return by; }, finest = cover(levels.body[0]);
  levels.body.forEach((index, level) => { const now = cover(index); for (const [part, area] of finest) if (area > 0.02 && (now.get(part) ?? 0) < area * [1, 0.45, 0.2, 0.04][level]) { console.error(`${id}: level ${level} lost bone ${part}: ${Math.round(((now.get(part) ?? 0) / area) * 100)}% of its surface is left`); process.exitCode = 1; } });
  const packed = gzipSync(Buffer.concat(blobs), { level: 9 }); swap(`${id}.bin.gz`, packed); swap(`${id}.json`, JSON.stringify(info));
  console.log(id, (packed.length / 1e6).toFixed(2), 'MB,', n, 'vertices,', moving, 'in the face; body', info.body.map((l) => l[1] / 3).join('/'), 'hair', info.hair.map((l) => l[1] / 3).join('/'));
}

/** Share of the sky within 25 cm that each kept vertex sees, cast against the whole dressed body. */
function shadeOf(d, source, solid) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(d.p, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(solid), 1));
  const bvh = new MeshBVH(g), ray = new THREE.Ray(), n = new THREE.Vector3(), t = new THREE.Vector3(), b = new THREE.Vector3(), rays = 20, dirs = Array.from({ length: rays }, (_, i) => { const u = (i + 0.5) / rays, a = i * 2.399963, r = Math.sqrt(u); return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - u)]; });
  return Float32Array.from(source, (v) => {
    n.fromArray(d.n, v * 3).normalize(); t.set(Math.abs(n.y) < 0.9 ? 0 : 1, Math.abs(n.y) < 0.9 ? 1 : 0, 0).cross(n).normalize(); b.crossVectors(n, t); let open = 0;
    for (const q of dirs) { ray.direction.set(0, 0, 0).addScaledVector(t, q[0]).addScaledVector(b, q[1]).addScaledVector(n, q[2]); ray.origin.fromArray(d.p, v * 3).addScaledVector(n, d.fold[v] > 0.5 ? 0.006 : 0.0035); const hit = bvh.raycastFirst(ray, THREE.DoubleSide, 0, 0.25); open += hit ? Math.min(1, hit.distance / 0.25) ** 1.5 : 1; }
    return open / rays;
  });
}

/** Only the large pieces: whole garments, a tenth of a square metre and more. */
function garment(d, solid) {
  const spot = new Map(), up = new Map(), find = (a) => { while (up.get(a) !== a) { up.set(a, up.get(up.get(a))); a = up.get(a); } return a; }, at = (v) => { const k = `${Math.round(d.p[v * 3] * 2e4)},${Math.round(d.p[v * 3 + 1] * 2e4)},${Math.round(d.p[v * 3 + 2] * 2e4)}`; let s = spot.get(k); if (s === undefined) { spot.set(k, (s = v)); up.set(v, v); } return s; };
  const same = solid.map(at), area = new Map(), size = (a, b, c) => { const u = [0, 1, 2].map((k) => d.p[b * 3 + k] - d.p[a * 3 + k]), v = [0, 1, 2].map((k) => d.p[c * 3 + k] - d.p[a * 3 + k]); return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2; };
  for (let t = 0; t < solid.length; t += 3) { const a = find(same[t]); up.set(find(same[t + 1]), a); up.set(find(same[t + 2]), find(a)); }
  for (let t = 0; t < solid.length; t += 3) { const r = find(same[t]); area.set(r, (area.get(r) ?? 0) + size(solid[t], solid[t + 1], solid[t + 2])); }
  const out = []; for (let t = 0; t < solid.length; t += 3) if (area.get(find(same[t])) > 0.1) out.push(solid[t], solid[t + 1], solid[t + 2]); return out;
}
/** 1 for every vertex that has the inside of another garment in front of it, whichever way one looks out. A crease sees the outside of its own cloth. */
function coveredBy(d, worn, solid) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(d.p, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(solid), 1));
  const bvh = new MeshBVH(g, { indirect: true }), ray = new THREE.Ray(), n = new THREE.Vector3(), t = new THREE.Vector3(), b = new THREE.Vector3(), out = new Uint8Array(d.p.length / 3), cone = [[0, 0], ...Array.from({ length: 6 }, (_, i) => [0.55 * Math.cos(i * 1.047), 0.55 * Math.sin(i * 1.047)])];
  for (const v of worn) {
    n.fromArray(d.n, v * 3).normalize(); t.set(Math.abs(n.y) < 0.9 ? 0 : 1, Math.abs(n.y) < 0.9 ? 1 : 0, 0).cross(n).normalize(); b.crossVectors(n, t); let hidden = 0;
    for (const [x, y] of cone) { ray.direction.copy(n).addScaledVector(t, x).addScaledVector(b, y).normalize(); ray.origin.fromArray(d.p, v * 3).addScaledVector(n, 0.002); const hit = bvh.raycastFirst(ray, THREE.DoubleSide, 0, 0.11); if (hit) { const [i, j, k] = [hit.face.a, hit.face.b, hit.face.c], out_ = (d.n[i * 3] + d.n[j * 3] + d.n[k * 3]) * ray.direction.x + (d.n[i * 3 + 1] + d.n[j * 3 + 1] + d.n[k * 3 + 1]) * ray.direction.y + (d.n[i * 3 + 2] + d.n[j * 3 + 2] + d.n[k * 3 + 2]) * ray.direction.z; if (out_ > 0.3) hidden++; } }
    out[v] = hidden === cone.length ? 1 : 0;
  }
  return out;
}
/** The same without its outermost `rings`: where layers end, both stay, because they slide over each other when somebody moves. */
function inner(d, solid, under, rings) {
  // Corners that lie on one spot count as one, or every seam would be an edge.
  const spot = new Map(), same = new Uint32Array(under.length); for (const v of new Set(solid)) { const k = `${Math.round(d.p[v * 3] * 2e4)},${Math.round(d.p[v * 3 + 1] * 2e4)},${Math.round(d.p[v * 3 + 2] * 2e4)}`; if (!spot.has(k)) spot.set(k, v); same[v] = spot.get(k); }
  let now = new Uint8Array(under.length).fill(1); for (const v of new Set(solid)) if (!under[v]) now[same[v]] = 0;
  for (let r = 0; r < rings; r++) { const next = now.slice(); for (let t = 0; t < solid.length; t += 3) { const [a, b, c] = [same[solid[t]], same[solid[t + 1]], same[solid[t + 2]]]; if (!(now[a] && now[b] && now[c])) next[a] = next[b] = next[c] = 0; } now = next; }
  return Uint8Array.from(under, (_, v) => now[same[v]] && under[v] ? 1 : 0);
}
