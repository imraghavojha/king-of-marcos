// Eyebrows are single hairs, thinner than a pixel from four metres on, and a face without brows is a mask. So every brow is painted on the skin below it as well.
// All bodies share one layout of the skin picture. The hairs of everybody who shares a sheet are laid flat on the skin, softened by a millimetre, and their mean is painted.
// Shading corners instead does not work: ten corners cannot draw a brow, it runs up the forehead.
// The hairs themselves are put right first, once per packed person (`tidy`, pack.mjs calls it): the shared shape for men has a few that stand up on one side, the one
// for women rises too steeply, and a child needs far fewer, fair and flat ones, and a skin sheet of its own (KID, the one after those of textures.py).
// node tools/characters/people/brows.mjs --tidy <packed folder>      for files packed before that
// node tools/characters/people/brows.mjs <packed folder> <clean skins.webp> <out skins.webp>      five seconds. The clean sheet comes from textures.py.
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import sharp from 'sharp';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';

const SKIN = 13, EYE = 14, N = 1024, KID = 10;

/** Where the eyeballs are, and the hairs of brows and lashes as lists of corners, three a triangle. `at(v)`: |x|, y, z in metres. */
function find(body, hair, extra, at) {
  const eye = [0, 0, 0]; let count = 0;
  // Teeth and tongue share the layer of the eyes. Their wear tells them apart.
  for (const v of new Set(body)) if (extra[v * 4] === EYE && extra[v * 4 + 1] <= 76) { at(v).forEach((x, k) => { eye[k] += x; }); count++; }
  for (let k = 0; k < 3; k++) eye[k] /= count;
  // Cards that hang together. Brows lie in the band above the eyeball. The lashes are one long card right at the lid.
  const up = new Map(), root = (a) => { while (up.get(a) !== a) { up.set(a, up.get(up.get(a))); a = up.get(a); } return a; }, cards = new Map(), brow = [], lash = [];
  for (const v of hair) up.set(v, v);
  for (let t = 0; t < hair.length; t += 3) { up.set(root(hair[t + 1]), root(hair[t])); up.set(root(hair[t + 2]), root(hair[t])); }
  for (let t = 0; t < hair.length; t += 3) { const r = root(hair[t]); if (!cards.has(r)) cards.set(r, []); cards.get(r).push(hair[t], hair[t + 1], hair[t + 2]); }
  for (const c of cards.values()) {
    const b = c.map(at), y = b.map((a) => a[1]), top = Math.max(...y), low = Math.min(...y), high = (low + top) / 2 - eye[1];
    if (Math.max(...b.map((a) => a[0])) > 0.075 || Math.max(...b.map((a) => a[2])) > eye[2] + 0.025) continue;
    if (high > 0.005 && top < eye[1] + 0.034 && top - low < 0.022) brow.push(c); else if (Math.abs(high) <= 0.012 && top < eye[1] + 0.02) lash.push(c);
  }
  return { eye, brow, lash };
}
const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];

/** Changes `position`, `tint` and `extra` of a packed person. Not twice: whoever calls it notes it in the person's file. */
export function tidy({ sex, age, range, position, tint, extra, body, hair }) {
  const at = (v) => [Math.abs(position[v * 4] / 32767) * range, (position[v * 4 + 1] / 32767) * range, (position[v * 4 + 2] / 32767) * range], { brow, lash } = find(body[0], hair[0], extra, at), kid = age < 13;
  const info = brow.map((c) => { const y = c.map((v) => at(v)[1]); return { c, x: c.reduce((s, v) => s + at(v)[0], 0) / c.length, right: position[c[0] * 4] > 0, y: (Math.min(...y) + Math.max(...y)) / 2 }; });
  /** The middle line of a brow, a centimetre at a time. */
  const line = (list, x) => middle((list.filter((i) => Math.abs(i.x - x) < 0.005).length > 2 ? list.filter((i) => Math.abs(i.x - x) < 0.005) : list).map((i) => i.y));
  const gone = (c) => { for (const v of c) for (let k = 0; k < 3; k++) position[v * 4 + k] = position[c[0] * 4 + k]; };
  let stray = 0;
  const kept = info.filter((i, n) => { const out = i.x < 0.022 && (Math.abs(i.y - line(info, i.x)) > 0.0035 || kid); if (out) stray++; if (!out && !(kid && n % 3)) return true; gone(i.c); return false; });
  const steep = kid ? 0.25 : sex === 'f' ? 0.6 : 1, thick = kid ? 0.55 : 1, sides = [true, false].map((right) => kept.filter((i) => i.right === right)), moves = [];
  for (const side of sides) { if (!side.length) continue; const mean = side.reduce((s, i) => s + i.y, 0) / side.length; for (const i of side) { const l = line(side, i.x); moves.push([i.c, mean + (l - mean) * steep + (i.y - l) * thick - i.y]); } }
  for (const [c, by] of moves) for (const v of new Set(c)) position[v * 4 + 1] += Math.round((by / range) * 32767);
  const fair = (c, to) => { for (const v of new Set(c)) for (let k = 0; k < 3; k++) tint[v * 4 + k] = to[k]; };
  lashes({ sex, age, lash, fair });
  if (kid) {
    for (const i of kept) fair(i.c, [150, 112, 82]);
    for (let v = 0; v < extra.length / 4; v++) if (extra[v * 4] === SKIN) extra[v * 4 + 3] = KID;
  }
  return { stray, kept: kept.length };
}

/** One card of black lashes makes a black hole of an eye two metres away. */
function lashes({ sex, age, lash, fair }) {
  if (sex === 'f') for (const c of lash) fair(c, age < 13 || age > 60 ? [124, 92, 72] : age > 45 ? [104, 76, 58] : [74, 54, 43]);
}

function open(dir, w) {
  const raw = gunzipSync(readFileSync(join(dir, `${w.id}.bin.gz`))), blob = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), n = w.vertices, list = ([at, count]) => (w.wide ? new Uint32Array(blob, at, count) : new Uint16Array(blob, at, count));
  return { ...w, blob, position: new Int16Array(blob, w.position, n * 4), extra: new Uint8Array(blob, w.extra, n * 4), tint: new Uint8Array(blob, w.tint, n * 4), half: new Uint16Array(blob, w.uv, n * 2), body: w.body.map(list), hair: w.hair.map(list) };
}

function tidyAll(dir) {
  for (const { id } of JSON.parse(readFileSync(join(dir, 'people.json'), 'utf8')).people) {
    const file = join(dir, `${id}.json`), w = JSON.parse(readFileSync(file, 'utf8')); if (w.tidy > 1) continue;
    const all = open(dir, w), said = w.tidy ? { stray: 0, kept: 'lashes only' } : tidy(all), at = (v) => [Math.abs(all.position[v * 4] / 32767) * w.range, (all.position[v * 4 + 1] / 32767) * w.range, (all.position[v * 4 + 2] / 32767) * w.range], swap = (path, data) => { writeFileSync(path + '.new', data); renameSync(path + '.new', path); };
    if (w.tidy) lashes({ ...w, lash: find(all.body[0], all.hair[0], all.extra, at).lash, fair: (c, to) => { for (const v of new Set(c)) for (let k = 0; k < 3; k++) all.tint[v * 4 + k] = to[k]; } });
    swap(join(dir, `${id}.bin.gz`), gzipSync(Buffer.from(all.blob), { level: 9 })); swap(file, JSON.stringify({ ...w, tidy: 2 })); console.log(id, said.stray, 'stray,', said.kept, 'kept');
  }
}

async function paint(dir, clean, out) {
const who = JSON.parse(readFileSync(join(dir, 'people.json'), 'utf8')).people, sheets = new Map();
for (const w of who) {
  const { extra, tint, half, position: q, ...r } = open(dir, w), n = w.vertices, p = new Float32Array(n * 3), at = (v) => [Math.abs(p[v * 3]), p[v * 3 + 1], p[v * 3 + 2]], body = r.body[0];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = (q[i * 4 + k] / 32767) * w.range + (k === 1 ? 0.9 : 0);
  const brow = find(body, r.hair[0], extra, at).brow.flat();
  if (brow.length < 60) { console.log('NO BROWS', w.id); continue; }
  const face = []; for (let t = 0; t < body.length; t += 3) if (extra[body[t] * 4] === SKIN && p[body[t] * 3 + 1] > 1.55) face.push(body[t], body[t + 1], body[t + 2]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex([...face]);
  const tree = new MeshBVH(g, { indirect: true }), P = (i) => new THREE.Vector3().fromArray(p, i * 3), b = new THREE.Vector3(), hit = {}, flat = new Map(), uv = (i) => [THREE.DataUtils.fromHalfFloat(half[i * 2]), THREE.DataUtils.fromHalfFloat(half[i * 2 + 1])];
  for (const v of new Set(brow)) { tree.closestPointToPoint(P(v), hit); const c = [0, 1, 2].map((k) => face[hit.faceIndex * 3 + k]); THREE.Triangle.getBarycoord(hit.point, P(c[0]), P(c[1]), P(c[2]), b); const a = c.map(uv); flat.set(v, [0, 1].map((k) => (a[0][k] * b.x + a[1][k] * b.y + a[2][k] * b.z) * N)); }
  // How much of a pixel is hair: a card is a third hair.
  const cover = new Float32Array(N * N);
  for (let t = 0; t < brow.length; t += 3) {
    const [A, B, C] = [0, 1, 2].map((k) => flat.get(brow[t + k])), area = Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])) / 2; if (area > 400) continue;
    const m = Math.max(1, Math.ceil(area * 3)); for (let i = 0; i < m; i++) { let r = (i + 0.5) / m, s = (i * 0.6180339887) % 1; r = Math.sqrt(r); const x = Math.floor(A[0] * (1 - r) + B[0] * r * (1 - s) + C[0] * r * s), y = Math.floor(A[1] * (1 - r) + B[1] * r * (1 - s) + C[1] * r * s); if (x >= 0 && y >= 0 && x < N && y < N) cover[y * N + x] += (area / m) * 0.45; }
  }
  const sheet = [...new Set(face)].map((v) => extra[v * 4 + 3])[0], fair = [...new Set(brow)].reduce((s, v, _, l) => s + (tint[v * 4] * 0.3 + tint[v * 4 + 1] * 0.6 + tint[v * 4 + 2] * 0.1) / 255 / l.length, 0);
  if (!sheets.has(sheet)) sheets.set(sheet, []); sheets.get(sheet).push({ id: w.id, cover, deep: Math.max(0.4, Math.min(1, 1.12 - 1.1 * fair)) * (w.age < 13 ? 0.5 : w.sex === 'f' ? 0.8 : 1) });
}
const { data: ten, info } = await sharp(clean).removeAlpha().raw().toBuffer({ resolveWithObject: true });
// A child has the skin of the young, without their brows.
const data = Buffer.concat([ten.subarray(0, KID * N * N * 3), ten.subarray(0, N * N * 3)]);
for (const [sheet, all] of sheets) {
  const sum = new Float32Array(N * N); for (const a of all) for (let i = 0; i < sum.length; i++) sum[i] += (1 - Math.exp(-a.cover[i])) * a.deep / all.length;
  // Two passes of a small box: about a millimetre.
  let now = sum; for (let pass = 0; pass < 2; pass++) for (const step of [1, N]) { const next = new Float32Array(N * N); for (let i = 2 * step; i < now.length - 2 * step; i++) if (now[i] || now[i - 2 * step] || now[i + 2 * step] || now[i - step] || now[i + step]) next[i] = (now[i - 2 * step] + now[i - step] + now[i] + now[i + step] + now[i + 2 * step]) / 5; now = next; }
  let most = 0; for (let i = 0; i < now.length; i++) { const k = Math.min(0.62, now[i] * 0.9); if (k < 0.01) continue; most = Math.max(most, k); const o = (sheet * N * N + i) * 3; for (let c = 0; c < 3; c++) data[o + c] = Math.round(data[o + c] * (1 - k) + data[o + c] * [0.30, 0.27, 0.26][c] * k); }
  console.log('sheet', sheet, all.map((a) => a.id).join(' '), 'darkest', most.toFixed(2));
}
await sharp(data, { raw: { width: info.width, height: data.length / 3 / info.width, channels: 3 } }).webp({ quality: 90, effort: 5 }).toFile(out);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) { const [a, b, c] = process.argv.slice(2); if (a === '--tidy') tidyAll(b); else await paint(a, b, c); }
