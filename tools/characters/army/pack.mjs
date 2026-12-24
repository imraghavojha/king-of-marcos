// Turns the modelled parts into one compact file: four levels of detail, baked occlusion, 24-byte vertices.
// node pack.mjs <cache folder> <output folder>
// Finished parts are kept in <cache>/packed, so only changed ones are processed again, on up to three threads.
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';

const [cache, out] = isMainThread ? process.argv.slice(2) : workerData;
const done = join(cache, 'packed');
mkdirSync(done, { recursive: true });
await MeshoptSimplifier.ready; await MeshoptEncoder.ready;

/** Reads an uncompressed .npz (a zip of .npy files). */
function npz(path) {
  const b = readFileSync(path), result = {};
  let at = b.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
  let count = b.readUInt16LE(at + 10), p = b.readUInt32LE(at + 16);
  while (count--) {
    const nameLength = b.readUInt16LE(p + 28), size = b.readUInt32LE(p + 24), local = b.readUInt32LE(p + 42);
    const name = b.toString('latin1', p + 46, p + 46 + nameLength).replace('.npy', '');
    const start = local + 30 + b.readUInt16LE(local + 26) + b.readUInt16LE(local + 28), data = b.subarray(start, start + size);
    const headerLength = data.readUInt16LE(8), header = data.toString('latin1', 10, 10 + headerLength);
    const type = /'descr': '([^']+)'/.exec(header)[1], shape = /'shape': \(([^)]*)\)/.exec(header)[1].split(',').filter((s) => s.trim()).map(Number);
    const raw = data.subarray(10 + headerLength), buffer = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
    const T = { '<f4': Float32Array, '|u1': Uint8Array, '<u4': Uint32Array }[type];
    if (T) result[name] = Object.assign(new T(buffer), { shape });
    p += 46 + nameLength + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  return result;
}

// Triangle budgets for the four levels.
const BUDGET = [
  [/^head_/, [7000, 1700, 260, 48]], [/^(hair|beard)_(cropped|short|receding)$/, [2600, 1000, 0, 0]], [/^beard_/, [9000, 2200, 0, 0]], [/^hair_/, [5600, 1800, 0, 0]], [/^helmet_(hood|leatherHood)/, [6400, 1500, 260, 56]], [/^helmet_/, [3400, 800, 190, 48]], [/^crest_/, [700, 260, 70, 18]],
  [/^body_plate/, [8000, 1700, 330, 80]], [/^body_/, [7000, 1700, 340, 80]], [/^over_apron/, [4200, 1000, 220, 52]], [/^over_(tabard|scapular)/, [3000, 800, 190, 48]], [/^over_/, [7000, 1700, 330, 76]], [/^cloak/, [3600, 1000, 240, 56]], [/^scarf/, [2200, 520, 90, 24]], [/^pads/, [2200, 500, 90, 24]],
  [/^pack_(quartermaster|champion|herald|archivist|king|pilgrimCaptain|boarCaptain|orsolaCaptain|guildCaptain|lanternCaptain)/, [9000, 2600, 420, 90]],
  [/^pack_stage/, [6000, 1700, 420, 110]],
  [/^arms_plate/, [7000, 1500, 240, 56]], [/^arms_/, [2800, 700, 170, 48]], [/^hands_gauntlet/, [4600, 800, 80, 16]], [/^hands_/, [5600, 1100, 130, 20]],
  [/^legs_plate/, [6000, 1300, 220, 56]], [/^legs_/, [3000, 800, 180, 48]], [/^feet_/, [2400, 480, 90, 24]], [/^shield_/, [1800, 420, 80, 20]], [/^held_/, [1500, 380, 90, 24]], [/^pack_/, [2000, 460, 100, 24]], [/^belt_/, [800, 200, 40, 0]],
  [/^horse_barding/, [11000, 3000, 620, 150]],
  [/^horse_/, [9000, 2400, 560, 140]], [/^dog_/, [6000, 1600, 340, 90]], [/./, [2000, 500, 100, 24]],
];

const body = npz(join(cache, 'body.npz'));
const rays = 40, reach = 0.2;
const directions = Array.from({ length: rays }, (_, i) => {
  const u = (i + 0.5) / rays, a = i * 2.399963, r = Math.sqrt(u); return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - u)];
});

function occlusion(part, withBody) {
  const n = part.p.length / 3, bodyVerts = withBody ? body.p.length / 3 : 0;
  const position = new Float32Array((n + bodyVerts) * 3); position.set(part.p); if (withBody) position.set(body.p, n * 3);
  const index = new Uint32Array(part.tri.length + (withBody ? body.tri.length : 0)); index.set(part.tri); if (withBody) for (let i = 0; i < body.tri.length; i++) index[part.tri.length + i] = body.tri[i] + n;
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.BufferAttribute(position, 3)); geometry.setIndex(new THREE.BufferAttribute(index, 1));
  const bvh = new MeshBVH(geometry), ray = new THREE.Ray(), normal = new THREE.Vector3(), t = new THREE.Vector3(), b = new THREE.Vector3(), result = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    normal.fromArray(part.n, i * 3); t.set(Math.abs(normal.y) < 0.9 ? 0 : 1, Math.abs(normal.y) < 0.9 ? 1 : 0, 0).cross(normal).normalize(); b.crossVectors(normal, t);
    let open = 0;
    for (const d of directions) {
      ray.direction.set(0, 0, 0).addScaledVector(t, d[0]).addScaledVector(b, d[1]).addScaledVector(normal, d[2]); ray.origin.fromArray(part.p, i * 3).addScaledVector(normal, 0.0015).addScaledVector(ray.direction, 0.0005);
      const hit = bvh.raycastFirst(ray, THREE.DoubleSide, 0, reach); open += hit ? Math.min(1, hit.distance / reach) ** 0.7 : 1;
    }
    result[i] = open / rays;
  }
  return result;
}

const half = (v) => THREE.DataUtils.toHalfFloat(v);
const RANGE = 3.2768;

/** Linen and wool below the belt: 1 on the open edge, 0 from 5 cm up. The game tears the hem there and dirties it. */
function markHems(src, count) {
  const cloth = (i) => (src.mat[i] === 4 || src.mat[i] === 5) && src.p[i * 3 + 1] < 0.95, at = (i) => [0, 1, 2].map((c) => Math.round(src.p[i * 3 + c] * 1e5)).join();
  const sides = new Map(); for (let t = 0; t < src.tri.length; t += 3) for (let k = 0; k < 3; k++) { const a = src.tri[t + k], b = src.tri[t + (k + 1) % 3]; if (!cloth(a) || !cloth(b)) continue; const key = [at(a), at(b)].sort().join('|'), e = sides.get(key); if (e) e.n++; else sides.set(key, { a, b, n: 1 }); }
  const rim = []; for (const e of sides.values()) if (e.n === 1) for (const i of [e.a, e.b]) rim.push([src.p[i * 3], src.p[i * 3 + 1], src.p[i * 3 + 2]]);
  for (let i = 0; i < count; i++) if (cloth(i) && src.wear[i] > 0.95) rim.push([src.p[i * 3], src.p[i * 3 + 1], src.p[i * 3 + 2]]);
  if (!rim.length) return;
  for (let i = 0; i < count; i++) if (cloth(i)) { let d = 1; for (const q of rim) d = Math.min(d, Math.hypot(q[0] - src.p[i * 3], q[1] - src.p[i * 3 + 1], q[2] - src.p[i * 3 + 2])); src.wear[i] = Math.max(0, 1 - d / 0.05); }
}

function process_(name) {
  const words = [], morphs = [];
  const src = npz(join(cache, 'parts', `${name}.npz`)), count = src.p.length / 3, budget = BUDGET.find(([re]) => re.test(name))[1];
  markHems(src, count);
  const cards = /^(hair|beard)_/.test(name);
  // Normals and position drive the simplifier. Material borders stay where they are.
  const attributes = new Float32Array(count * 5); for (let i = 0; i < count; i++) attributes.set([src.n[i * 3], src.n[i * 3 + 1], src.n[i * 3 + 2], src.uv[i * 2], src.uv[i * 2 + 1]], i * 5);
  const teeth = 17, lods = []; let current = new Uint32Array(src.tri);
  for (let level = 0; level < 4; level++) {
    const target = budget[level] * 3; let list = current;
    if (level > 0 && name.startsWith('head_')) list = list.filter((_, i) => src.mat[list[i - (i % 3)]] !== teeth);
    if (target === 0) list = new Uint32Array(0);
    else if (list.length > target) {
      if (cards) {
        // Thin out by whole locks. Losing single segments would leave floating chips.
        const root = new Int32Array(count).map((_, i) => i), find = (i) => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; };
        for (let i = 0; i < src.tri.length; i += 3) { const a = find(src.tri[i]); root[find(src.tri[i + 1])] = a; root[find(src.tri[i + 2])] = a; }
        const locks = new Map(); for (let i = 0; i < list.length; i += 3) { const k = find(list[i]); if (!locks.has(k)) locks.set(k, []); locks.get(k).push(list[i], list[i + 1], list[i + 2]); }
        const all = [...locks.values()], keep = target / list.length, kept = []; let owed = 0; for (const lock of all) { owed += keep; if (owed >= 1 || all.length === 1) { owed -= 1; kept.push(...lock); } }
        list = new Uint32Array(kept); } else {
        const uvWeight = name.startsWith('head_') ? 0.6 : 0.02;
        let [reduced] = MeshoptSimplifier.simplifyWithAttributes(list, src.p, 3, attributes, 5, level < 2 ? [0.6, 0.6, 0.6, uvWeight, uvWeight] : [0.2, 0.2, 0.2, 0, 0], null, target, level === 0 ? 0.02 : level === 1 ? 0.08 : 0.5, level < 2 ? [] : ['Permissive', 'Prune']);
        if (level >= 1 && reduced.length > target * 1.3) [reduced] = MeshoptSimplifier.simplifyWithAttributes(list, src.p, 3, attributes, 5, [0.1, 0.1, 0.1, 0, 0], null, target, 1, ['Permissive', 'Prune']);
        if (level >= 2 && reduced.length > target * 1.5) [reduced] = MeshoptSimplifier.simplifySloppy(list, src.p, 3, null, target, 1);
        list = reduced;
      }
    }
    current = list.length ? list : current; lods.push(new Uint32Array(list));
  }
  // Order vertices so the coarse levels use the first ones, then drop the unused.
  const remap = new Int32Array(count).fill(-1), order = [];
  for (let level = 3; level >= 0; level--) { const list = lods[level]; if (!list.length) continue; const [optimised] = [list]; MeshoptEncoder.reorderMesh(new Uint32Array(optimised), true, true); for (const i of list) if (remap[i] < 0) { remap[i] = order.length; order.push(i); } }
  if (order.length > 32767) throw new Error(`${name} has too many vertices`);
  const small = { p: new Float32Array(order.length * 3), n: new Float32Array(order.length * 3), tri: lods[0].map((i) => remap[i]) };
  order.forEach((i, k) => { for (let c = 0; c < 3; c++) { small.p[k * 3 + c] = src.p[i * 3 + c]; small.n[k * 3 + c] = src.n[i * 3 + c]; } });
  const ao = occlusion(small, !/^(head|held|shield|crest|bird|arrow|horse|dog|bodypart|gore)/.test(name));
  const min = [9, 9, 9], max = [-9, -9, -9];
  order.forEach((i, k) => {
    const q = (v) => Math.max(0, Math.min(65535, Math.round((v / RANGE * 0.5 + 0.5) * 65535)));
    const [x, y, z] = [src.p[i * 3], src.p[i * 3 + 1], src.p[i * 3 + 2]]; [x, y, z].forEach((v, c) => { min[c] = Math.min(min[c], v); max[c] = Math.max(max[c], v); });
    let [nx, ny, nz] = [src.n[i * 3], src.n[i * 3 + 1], src.n[i * 3 + 2]]; const l = Math.abs(nx) + Math.abs(ny) + Math.abs(nz) || 1; nx /= l; ny /= l; nz /= l;
    if (nz < 0) [nx, ny] = [(1 - Math.abs(ny)) * (nx >= 0 ? 1 : -1), (1 - Math.abs(nx)) * (ny >= 0 ? 1 : -1)];
    const oct = (v) => Math.round((v * 0.5 + 0.5) * 255), byte = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
    const w = [0, 1, 2, 3].map((j) => byte(src.bw[i * 4 + j])); w[0] += 255 - (w[0] + w[1] + w[2] + w[3]);
    words.push(q(x) | (q(y) << 16), q(z) | (oct(nx) << 16) | (oct(ny) << 24), half(src.uv[i * 2]) | (half(src.uv[i * 2 + 1]) << 16),
      src.bi[i * 4] | (src.bi[i * 4 + 1] << 8) | (src.bi[i * 4 + 2] << 16) | (src.bi[i * 4 + 3] << 24), w[0] | (w[1] << 8) | (w[2] << 16) | (w[3] << 24),
      byte(name.startsWith('head_') ? (src.mat[i] === 16 ? 0.6 + 0.4 * ao[k] : 0.4 + 0.6 * ao[k]) : ao[k]) | (byte(src.wear[i]) << 8) | (src.mat[i] << 16) | (src.slot[i] << 21) | (src.arms[i] << 26));
    if (src.morph) for (let m = 0; m < 6; m++) { const e = (c) => Math.max(0, Math.min(1023, Math.round(src.morph[i * 18 + m * 3 + c] / 0.04 * 511.5 + 511.5))); morphs.push(e(0) | (e(1) << 10) | (e(2) << 20)); }
  });
  const local = lods.map((list) => Uint16Array.from(list, (i) => remap[i]));
  const head = Buffer.from(JSON.stringify({ name, vertexCount: order.length, morph: !!src.morph, min: min.map((v) => +v.toFixed(3)), max: max.map((v) => +v.toFixed(3)), lods: local.map((l) => l.length) }).padEnd(1024));
  writeFileSync(join(done, `${name}.bin`), Buffer.concat([head, ...[Uint32Array.from(words), Uint32Array.from(morphs), ...local].map((a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength))]));
}

if (!isMainThread) {
  parentPort.on('message', (name) => { if (!name) process.exit(0); process_(name); parentPort.postMessage(name); });
  parentPort.postMessage(null);
} else {
  const names = readdirSync(join(cache, 'parts')).filter((f) => f.endsWith('.npz')).map((f) => f.slice(0, -4)).sort();
  const age = (f) => (existsSync(f) ? statSync(f).mtimeMs : 0), stale = names.filter((n) => age(join(done, `${n}.bin`)) < age(join(cache, 'parts', `${n}.npz`)));
  await Promise.all(Array.from({ length: Math.min(3, stale.length) }, () => new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: [cache, out] }); worker.on('error', reject); worker.on('exit', resolve); worker.on('message', () => worker.postMessage(stale.pop() ?? ''));
  })));
  const vertexChunks = [], morphChunks = [], indexChunks = [], parts = []; let vertexBase = 0, morphBase = 0, indexBase = 0;
  for (const name of names) {
    const file = readFileSync(join(done, `${name}.bin`)), head = JSON.parse(file.toString('utf8', 0, 1024)); let at = 1024; const take = (bytes) => file.subarray(at, at += bytes);
    vertexChunks.push(take(head.vertexCount * 24)); if (head.morph) morphChunks.push(take(head.vertexCount * 24));
    const entry = { name, vertexBase, vertexCount: head.vertexCount, morphBase: head.morph ? morphBase : -1, min: head.min, max: head.max, lods: [] };
    for (const n of head.lods) { entry.lods.push([indexBase, n]); indexChunks.push(take(n * 2)); indexBase += n; if (indexBase % 2) { indexChunks.push(Buffer.alloc(2)); indexBase++; } }
    vertexBase += head.vertexCount; if (head.morph) morphBase += head.vertexCount; parts.push(entry);
  }
  const blob = Buffer.concat([...vertexChunks, ...morphChunks, ...indexChunks]);
  writeFileSync(join(out, 'army.bin.gz'), gzipSync(blob, { level: 6 }));
  writeFileSync(join(out, 'army.json'), JSON.stringify({ range: RANGE, vertexWords: vertexBase * 6, morphWords: morphBase * 6, indexCount: indexBase, headFit: JSON.parse(readFileSync(join(cache, 'head_fit.json'), 'utf8')), parts }));
  const sum = (l) => Math.round(parts.reduce((t, p) => t + p.lods[l][1] / 3, 0));
  console.log(`${stale.length === 0 ? 'nothing stale, ' : ''}${parts.length} parts, ${vertexBase} vertices, triangles per level ${[0, 1, 2, 3].map(sum).join(' / ')}, raw ${(blob.length / 1e6).toFixed(1)} MB`);
}
