// Turns finished garments into the files the game loads: four levels of detail, baked occlusion, and a map of what a garment covers.
// node pack.mjs <folder with the .npz of run.py> <output folder>
import { mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { MeshoptSimplifier } from 'meshoptimizer';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';

await MeshoptSimplifier.ready;
const [work, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

/** Triangles per level: near on High, near on Low, middle, far. A body in play clothes has about 60000, 34000, 8000 and 1200. */
const TARGET = { brother: [15000, 6500, 1700, 380], vest: [9500, 4200, 1100, 260], king: [15000, 6500, 1700, 380], sergeant: [5500, 2600, 700, 200], tree: [15000, 7000, 2200, 520], coats: [14000, 6000, 1500, 340] };
const LAYERS = ['denim', 'canvas', 'jersey', 'nylon', 'flannel', 'leather', 'rubber', 'webbing', 'metal', 'plastic', 'rib', 'stitch', 'fleece'];

function npz(path) {
  const b = readFileSync(path), result = {}, end = b.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
  let count = b.readUInt16LE(end + 10), p = b.readUInt32LE(end + 16);
  while (count--) {
    const long = b.readUInt16LE(p + 28), size = b.readUInt32LE(p + 24), local = b.readUInt32LE(p + 42), name = b.toString('latin1', p + 46, p + 46 + long).replace('.npy', '');
    const start = local + 30 + b.readUInt16LE(local + 26) + b.readUInt16LE(local + 28), data = b.subarray(start, start + size), head = data.readUInt16LE(8), type = /'descr': '([^']+)'/.exec(data.toString('latin1', 10, 10 + head))[1], raw = data.subarray(10 + head), T = { '<f4': Float32Array, '|u1': Uint8Array, '<u4': Uint32Array }[type];
    result[name] = new T(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)); p += 46 + long + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  return result;
}

/** Share of the sky each vertex sees within 25 cm. */
function occlusion(p, n, tri) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(tri.slice(), 1));
  const bvh = new MeshBVH(g), ray = new THREE.Ray(), a = new THREE.Vector3(), t = new THREE.Vector3(), b = new THREE.Vector3(), rays = 28, result = new Float32Array(p.length / 3);
  const dirs = Array.from({ length: rays }, (_, i) => { const u = (i + 0.5) / rays, w = i * 2.399963, r = Math.sqrt(u); return [r * Math.cos(w), r * Math.sin(w), Math.sqrt(1 - u)]; });
  for (let i = 0; i < result.length; i++) {
    a.fromArray(n, i * 3).normalize(); t.set(Math.abs(a.y) < 0.9 ? 0 : 1, Math.abs(a.y) < 0.9 ? 1 : 0, 0).cross(a).normalize(); b.crossVectors(a, t); let open = 0;
    for (const q of dirs) { ray.direction.set(0, 0, 0).addScaledVector(t, q[0]).addScaledVector(b, q[1]).addScaledVector(a, q[2]); ray.origin.fromArray(p, i * 3).addScaledVector(a, 0.004); const hit = bvh.raycastFirst(ray, THREE.DoubleSide); if (!hit || hit.distance > 0.25) open++; else open += (hit.distance / 0.25) ** 2 * 0.7; }
    result[i] = open / rays;
  }
  return result;
}

/** The axes of trunk and arms at rest, from the game's own skeleton. */
const motion = JSON.parse(readFileSync(new URL('../../../assets/built/characters/players/motion.json', import.meta.url))), J = (name) => new THREE.Vector3(...motion.rest[motion.names.indexOf(name)]);
const COLS = 60, STEP = 0.0125;
/**
 * What lies below a garment is left out in the game, so that it can never come through. Round every axis a table of rows and angles
 * says how far out the garment is there, in steps of 2 mm, and 0 where it ends or is about to: the last two centimetres before an edge
 * keep what is below them, because one can look in there.
 */
function covers(p, tri, [low, high], sleeves, margin) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(tri.slice(), 1)); const bvh = new MeshBVH(g), ray = new THREE.Ray(), list = [];
  // Where a sleeve is sewn in, a ray from the trunk runs down the arm and one from the shoulder into the trunk. That is no opening.
  const joints = ['L', 'R'].map((S) => J(`upperarm${S}`)), line = new THREE.Vector3(), at = new THREE.Vector3(), inside = (name, along) => name === 'trunk' ? joints.some((j) => { ray.at(Math.max(0, line.copy(j).sub(ray.origin).dot(ray.direction)), at); return line.copy(j).sub(ray.origin).dot(ray.direction) > 0 && at.distanceTo(j) < 0.085; }) : name.startsWith('upper') && along < 0.09;
  // Without sleeves it lies close to the body, and one looks in from the side less than into a coat.
  const edge = margin ?? (sleeves ? 2 : 1), table = (name, from, to, limit) => {
    const d = to.clone().sub(from), length = d.length(); d.normalize(); const x = new THREE.Vector3(0, 0, -1).addScaledVector(d, d.z).normalize(), y = new THREE.Vector3().crossVectors(d, x), rows = Math.ceil(length / STEP) + 1, far = new Uint8Array(rows * COLS);
    for (let r = 0; r < rows; r++) for (let c = 0; c < COLS; c++) { const a = (c / COLS) * 2 * Math.PI; ray.origin.copy(from).addScaledVector(d, r * STEP); ray.direction.set(0, 0, 0).addScaledVector(x, Math.cos(a)).addScaledVector(y, Math.sin(a)); // Without sleeves the outermost layer counts: a collar has an inside too.
      const hit = sleeves ? bvh.raycastFirst(ray, THREE.DoubleSide) : bvh.raycast(ray, THREE.DoubleSide).filter((h) => h.distance < limit).sort((p, q) => q.distance - p.distance)[0]; if (hit && hit.distance < limit) far[r * COLS + c] = Math.max(1, Math.min(255, Math.floor(hit.distance / 0.002))); else if (sleeves && inside(name, r * STEP)) far[r * COLS + c] = 110; }
    const kept = far.slice(); for (let r = 0; r < rows; r++) for (let c = 0; c < COLS; c++) for (let i = -edge; i <= edge; i++) for (let j = -edge; j <= edge; j++) { const q = r + i; if (q < 0 ? name === 'trunk' : q >= rows ? name === 'trunk' : false) kept[r * COLS + c] = 0; else if (q >= 0 && q < rows && !far[q * COLS + (c + j + COLS) % COLS]) kept[r * COLS + c] = 0; }
    list.push({ name, from: from.toArray(), d: d.toArray(), x: x.toArray(), y: y.toArray(), rows, cols: COLS, step: STEP, far: kept });
  };
  table('trunk', new THREE.Vector3(0, low, -0.03), new THREE.Vector3(0, high, -0.03), 0.42);
  if (sleeves) for (const S of ['L', 'R']) { table(`upper${S}`, J(`upperarm${S}`), J(`forearm${S}`), 0.16); table(`fore${S}`, J(`forearm${S}`), J(`hand${S}`), 0.16); }
  return list;
}

const index = { bones: 76, pieces: {} };
for (const file of readdirSync(work).filter((f) => f.endsWith('.npz')).sort()) {
  const name = file.slice(0, -4), d = npz(join(work, file)), more = JSON.parse(readFileSync(join(work, `${name}.json`))), n = d.p.length / 3, target = TARGET[name]; if (!target) throw new Error(`no triangle budget for ${name}`);
  const traits = new Float32Array(n * 6); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { traits[i * 6 + k] = d.n[i * 3 + k]; traits[i * 6 + 3 + k] = d.color[i * 3 + k] / 255; }
  let last = d.tri; const levels = target.map((want, level) => {
    if (level === 3) return MeshoptSimplifier.simplifySloppy(last, d.p, 3, null, want * 3, 1)[0];
    // Small loose pieces such as buckles defeat a plain collapse further off, so whatever lands nearest the budget is taken.
    const tries = (level === 2 ? [[0.03, ['Prune']], [0.08, ['Prune', 'Permissive']], [0.2, ['Prune', 'Permissive']], [0.6, ['Permissive']]] : [[[0.02, 0.05][level], []], [0.12, []], [0.12, ['Permissive']]]).map(([error, flags]) => MeshoptSimplifier.simplifyWithAttributes(last, d.p, 3, traits, 6, [0.6, 0.6, 0.6, 0.4, 0.4, 0.4], null, want * 3, error, flags)[0]);
    last = tries.sort((a, b) => Math.abs(Math.log(a.length / want / 3)) - Math.abs(Math.log(b.length / want / 3)))[0]; return last;
  });
  // Only what the first level still uses goes into the file. Every coarser one picks from it.
  const map = new Int32Array(n).fill(-1), source = []; for (const l of levels) for (const v of l) if (map[v] < 0) { map[v] = source.length; source.push(v); }
  const m = source.length, position = new Float32Array(m * 3), normal = new Int8Array(m * 4), uv = new Float32Array(m * 2), joints = new Uint8Array(m * 4), weights = new Uint8Array(m * 4), color = new Uint8Array(m * 4), extra = new Uint8Array(m * 4), ao = occlusion(d.p, d.n, d.tri);
  source.forEach((v, i) => {
    let rest = 255; for (let k = 0; k < 3; k++) { position[i * 3 + k] = d.p[v * 3 + k]; normal[i * 4 + k] = Math.round(d.n[v * 3 + k] * 127); color[i * 4 + k] = d.color[v * 3 + k]; }
    uv[i * 2] = d.uv[v * 2]; uv[i * 2 + 1] = d.uv[v * 2 + 1]; color[i * 4 + 3] = Math.round(ao[v] * 255); extra[i * 4] = d.layer[v]; extra[i * 4 + 1] = Math.round(Math.min(1, d.wear[v]) * 255); extra[i * 4 + 2] = Math.round(d.fold[v] * 255);
    for (let k = 3; k >= 0; k--) { joints[i * 4 + k] = d.joints[v * 4 + k]; weights[i * 4 + k] = k ? Math.round(d.weights[v * 4 + k] * 255) : rest; rest -= k ? weights[i * 4 + k] : 0; }
  });
  const blobs = []; let bytes = 0; const put = (array) => { const at = bytes; blobs.push(Buffer.from(array.buffer, array.byteOffset, array.byteLength)); bytes += array.byteLength; const pad = (4 - (bytes % 4)) % 4; if (pad) { blobs.push(Buffer.alloc(pad)); bytes += pad; } return at; };
  const piece = { vertices: m, position: put(position), normal: put(normal), uv: put(uv), skinIndex: put(joints), skinWeight: put(weights), color: put(color), extra: put(extra), levels: levels.map((l) => [put(new Uint32Array(l, 0, l.length).map((v) => map[v])), l.length]), hides: more.hides, sways: more.sways, ...(more.head ? { head: more.head } : {}), covers: more.cover ? covers(d.p, d.tri, more.cover, !!more.sleeves, more.margin).map(({ far, ...c }) => ({ ...c, far: put(far) })) : [] };
  const blob = Buffer.concat(blobs); piece.bytes = blob.length; index.pieces[name] = piece; const file_ = `wear_${name}.bin.gz`; writeFileSync(join(out, `.${file_}`), gzipSync(blob, { level: 9 })); renameSync(join(out, `.${file_}`), join(out, file_));
  console.log(`PACK ${name} ${m} vertices, ${levels.map((l) => l.length / 3).join(' / ')} triangles, layers ${[...new Set(d.layer)].map((l) => LAYERS[l]).join(' ')}, covered ${piece.covers.map((c) => { let s = 0; for (let i = 0; i < c.rows * c.cols; i++) s += blob[c.far + i] ? 1 : 0; return `${c.name} ${Math.round((100 * s) / (c.rows * c.cols))}%`; }).join(' ')}, ${Math.round(gzipSync(blob).length / 1024)} KB`);
}
writeFileSync(join(out, '.wear.json'), JSON.stringify(index)); renameSync(join(out, '.wear.json'), join(out, 'wear.json'));
