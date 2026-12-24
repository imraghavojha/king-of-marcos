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
const TARGET = [[37000, 15000, 4200, 900], [24000, 7000, 1000, 200], [1800, 1200, 420, 0], [500, 260, 0, 0], [12000, 3600, 700, 260], [1800, 1200, 420, 0]];

/** Hats, packs and shoes are looked at from behind all game, so they keep more. One number per level; Low starts at the second. */
const RICH = { hat: [2.2, 3, 2.2, 2.2], pack: [1.7, 3.6, 2.2, 1.7], shoes: [1.6, 3.2, 2, 1.6], under: [0.5, 0.5, 0.5, 0.5] };
/** Strands near by, a one-piece shell far away. Values are triangle limits per level. */
const HAIR = { hair: [26000, 9000, 0, 0], face: [7000, 2600, 0, 0], hairfar: [0, 0, 420, 160] };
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

/** Cards in a fair random order, so that any first part of them still covers the whole head. */
function shuffled(index) {
  const cards = []; let top = -1;
  for (let i = 0; i < index.length; i += 3) { const low = Math.min(index[i], index[i + 1], index[i + 2]); if (low > top || !cards.length) cards.push([]); cards.at(-1).push(index[i], index[i + 1], index[i + 2]); top = Math.max(top, index[i], index[i + 1], index[i + 2]); }
  let seed = 7; for (let i = cards.length - 1; i > 0; i--) { seed = (seed * 16807) % 2147483647; const j = seed % (i + 1); [cards[i], cards[j]] = [cards[j], cards[i]]; }
  return new Uint32Array(cards.flat());
}

/** Share of the sky each vertex can see within 25 cm, from the finished, dressed body. */
function occlusion(d, body, hidden, clothes) {
  // Gear comes and goes, so clothes are shaded by clothes alone and gear by everything.
  const result = new Float32Array(d.p.length / 3), geared = new Uint8Array(d.p.length / 3); for (let t = 0; t < d.tri.length; t += 3) if (![body, hidden].includes(d.group[t / 3]) && !clothes.includes(d.group[t / 3])) for (let k = 0; k < 3; k++) geared[d.tri[t + k]] = 1;
  for (const pass of [0, 1]) {
  const solid = []; for (let t = 0; t < d.tri.length; t += 3) if (kindOf(d.layer[d.tri[t]]) < 2 && d.group[t / 3] !== hidden && LAYERS[d.layer[d.tri[t]]] !== 'print' && (pass || d.group[t / 3] === body || clothes.includes(d.group[t / 3]))) solid.push(d.tri[t], d.tri[t + 1], d.tri[t + 2]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(d.p, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(solid), 1));
  const bvh = new MeshBVH(g), ray = new THREE.Ray(), n = new THREE.Vector3(), t = new THREE.Vector3(), b = new THREE.Vector3(), rays = 28, dirs = Array.from({ length: rays }, (_, i) => { const u = (i + 0.5) / rays, a = i * 2.399963, r = Math.sqrt(u); return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - u)]; });
  for (let i = 0; i < result.length; i++) {
    if (geared[i] !== pass) continue;
    n.fromArray(d.n, i * 3).normalize(); t.set(Math.abs(n.y) < 0.9 ? 0 : 1, Math.abs(n.y) < 0.9 ? 1 : 0, 0).cross(n).normalize(); b.crossVectors(n, t); let open = 0;
    for (const q of dirs) { ray.direction.set(0, 0, 0).addScaledVector(t, q[0]).addScaledVector(b, q[1]).addScaledVector(n, q[2]); ray.origin.fromArray(d.p, i * 3).addScaledVector(n, d.fold[i] > 0.5 ? 0.006 : 0.0035); const hit = bvh.raycastFirst(ray, THREE.DoubleSide, 0, 0.25); open += hit ? Math.min(1, hit.distance / 0.25) ** 1.5 : 1; }
    result[i] = open / rays;
  }
  }
  return result;
}

for (const id of ids) {
  const d = npz(join(work, 'built', `${id}.npz`)), groups = JSON.parse(readFileSync(join(work, 'built', `${id}.json`))), ao = occlusion(d, groups.indexOf('body'), groups.indexOf('under'), [groups.indexOf('hat'), groups.indexOf('shoes')]), kinds = [], blobs = []; let bytes = 0;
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
    const levels = groups.map((name, g) => TARGET[kind].map((target, level) => {
      let index = new Uint32Array(perGroup[g]); if (!index.length || (name === 'under' && level > 1)) return [0, 0];
      if (kind === 2 || kind === 5) { const limit = HAIR[name][level]; if (!limit) return [0, 0]; if (index.length / 3 > limit) { if (name === 'hairfar') [index] = MeshoptSimplifier.simplifySloppy(index, position, 3, null, limit * 3, 1); else if (kind === 5) { const high = (i) => position[index[i] * 3 + 1] > 1.64, first = [], rest = []; for (let i = 0; i < index.length; i += 6) (high(i) ? first : rest).push(...index.subarray(i, i + 6)); index = new Uint32Array([...first, ...shuffled(new Uint32Array(rest))]).slice(0, Math.floor(limit / 2) * 6); /* a man without brows is seen at once, a thinner beard is not */ } else index = shuffled(index).slice(0, Math.floor(limit / 2) * 6); } return [put(index), index.length]; }
      // Stitching is finer than a pixel beyond a few metres.
      if (level >= 2 && kind === 0) index = index.filter((_, i) => LAYERS[extra[index[i - (i % 3)] * 4]] !== 'stitch');
      const want = Math.floor(Math.min(1, (target * (RICH[name]?.[level] ?? 1)) / bodyTotal) * (index.length / 3)) * 3; if (!want) return [0, 0];
      if (level === 3) [index] = MeshoptSimplifier.simplifySloppy(index, position, 3, null, want, 1);
      else if (level === 2) {
        // Small loose pieces such as buttons and straps defeat a plain collapse, so take whichever method lands nearest the budget.
        const fine = index, tries = [[0.03, ['Prune']], [0.08, ['Prune']], [0.2, ['Prune']], [0.5, []], [1, []]].map(([error, flags]) => MeshoptSimplifier.simplifyWithAttributes(index, position, 3, traits, 6, [0.6, 0.6, 0.6, 0.3, 0.3, 0.3], null, want, error, flags)[0]);
        tries.push(MeshoptSimplifier.simplifySloppy(index, position, 3, null, want, 1)[0]);
        const cost = tries.map((x, i) => Math.abs(Math.log(Math.max(x.length, 3) / want)) + (i === 5 ? 0.45 : 0) + (name === 'body' ? Math.max(0, 0.45 - kept(fine, x, position, joints, weights)) * 12 : 0)); index = tries[cost.indexOf(Math.min(...cost))];
      } else if (want < index.length) {
        // Collars are what a face is framed by, so what lies round the neck is thinned out by itself, and less.
        const near = [], rest = [], around = (i) => kind === 0 && name === 'body' && position[i * 3 + 1] > 1.42 && Math.abs(position[i * 3]) < 0.17; for (let i = 0; i < index.length; i += 3) (around(index[i]) && around(index[i + 1]) && around(index[i + 2]) ? near : rest).push(index[i], index[i + 1], index[i + 2]);
        const thin = (part, wanted) => wanted >= part.length ? new Uint32Array(part) : MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(part), position, 3, traits, 6, [0.6, 0.6, 0.6, 0.3, 0.3, 0.3], null, Math.floor(wanted / 3) * 3, [0.02, 0.05][level], near.length ? ['LockBorder'] : [])[0];
        const first = near.length ? thin(near, Math.min(near.length, want * [0.25, 0.13][level])) : []; index = new Uint32Array([...first, ...thin(rest, Math.max(want - first.length, want * [0.88, 1][level]))]);
      }
      return [put(index), index.length];
    }));
    kinds.push({ name: KINDS[kind], vertices: n, position: put(position), normal: put(normal), uv: put(uv), skinIndex: put(joints), skinWeight: put(weights), color: put(color), extra: put(extra), morphs, morph: morphs ? put(morph) : 0, slope: slope && morphs ? put(slope) : -1, levels });
  }
  const packed = gzipSync(Buffer.concat(blobs), { level: 9 }); 
  // Swapped in one step, so a running page never reads half a file.
  for (const [name, data] of [[`${id}.bin.gz`, packed], [`${id}.json`, JSON.stringify({ bones: BONES, faces: MORPHS[1], bytes, groups, morphRange: MORPH, slopeRange: SLOPE, kinds })]]) { writeFileSync(join(out, `.${name}`), data); renameSync(join(out, `.${name}`), join(out, name)); }
  console.log(id, (packed.length / 1e6).toFixed(2), 'MB', kinds.map((k) => `${k.name} ${[0, 1, 2, 3].map((l) => k.levels.reduce((s, g) => s + g[l][1] / 3, 0)).join('/')}`).join('  '));
}
