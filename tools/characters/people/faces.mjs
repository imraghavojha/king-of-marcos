// Faces from the front without a graphics chip: shape, eyes, stubble the skin sheet (skins.webp in the same folder), and hair cut out as the game does it (hair.webp there). To compare two folders of packed people.
// node tools/characters/people/faces.mjs <out.png> <id,id,...> <packed folder> [another folder]    per person and folder: level 0, level 1, level 1 with the pixels of 4.5 m, enlarged.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import sharp from 'sharp';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';

const [file, names, ...dirs] = process.argv.slice(2), S = 168, FINE = 0.24 / S, FAR = 0.0052, sheet = names.split(','), skins = await Promise.all(dirs.map((d) => sharp(join(d, 'skins.webp')).removeAlpha().raw().toBuffer())), cards = await Promise.all(dirs.map((d) => sharp(join(d, 'hair.webp')).ensureAlpha().raw().toBuffer({ resolveWithObject: true }))), W = S * 3 * dirs.length, out = Buffer.alloc(W * S * sheet.length * 3), sun = new THREE.Vector3(-0.45, 0.65, -0.62).normalize();
sheet.forEach((id, row) => dirs.forEach((dir, col) => {
  const who = JSON.parse(readFileSync(join(dir, 'people.json'), 'utf8')).people.find((w) => w.id === id), raw = gunzipSync(readFileSync(join(dir, `${id}.bin.gz`))), blob = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), n = who.vertices;
  const q = new Int16Array(blob, who.position, n * 4), nor = new Int8Array(blob, who.normal, n * 4), ex = new Uint8Array(blob, who.extra, n * 4), tint = new Uint8Array(blob, who.tint, n * 4), half = new Uint16Array(blob, who.uv, n * 2), p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = (q[i * 4 + k] / 32767) * who.range + (k === 1 ? 0.9 : 0);
  const tries = [0, 1].map((level) => {
    const list = ([at, count]) => (who.wide ? new Uint32Array(blob, at, count) : new Uint16Array(blob, at, count)), all = [...list(who.body[level]), ...list(who.hair[level])], count = all.length, tri = [];
    for (let t = 0; t < count; t += 3) if (ex[all[t] * 4] !== 16 && p[all[t] * 3 + 1] > 1.3) tri.push(all[t], all[t + 1], all[t + 2]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(tri); return { tri, tree: new MeshBVH(g, { indirect: true }) };
  });
  const ray = new THREE.Ray(new THREE.Vector3(), new THREE.Vector3(0, 0, 1)), w = new THREE.Vector3(), P = (i) => new THREE.Vector3().fromArray(p, i * 3);
  const see = ({ tri, tree }, x, y) => {
    ray.origin.set(x, y, -1); const H = cards[col], hits = tree.raycast(ray, THREE.DoubleSide).sort((a, b) => a.distance - b.distance);
    // Hair is a card with holes. What lies behind a hole counts.
    const hit = hits.find((h) => { const v = [0, 1, 2].map((k) => tri[h.faceIndex * 3 + k]); if (ex[v[0] * 4] !== 15) return true; THREE.Triangle.getBarycoord(h.point, P(v[0]), P(v[1]), P(v[2]), w); const [X, Y] = [0, 1].map((c) => THREE.DataUtils.fromHalfFloat(half[v[0] * 2 + c]) * w.x + THREE.DataUtils.fromHalfFloat(half[v[1] * 2 + c]) * w.y + THREE.DataUtils.fromHalfFloat(half[v[2] * 2 + c]) * w.z); const o = Math.min(H.info.height - 1, Math.max(0, Math.floor(Y * H.info.height))) * H.info.width + Math.min(H.info.width - 1, Math.max(0, Math.floor(X * H.info.width))); return H.data[o * 4 + 3] > 115; }); if (!hit) return [40, 44, 52];
    const v = [0, 1, 2].map((k) => tri[hit.faceIndex * 3 + k]); THREE.Triangle.getBarycoord(hit.point, P(v[0]), P(v[1]), P(v[2]), w); const b = [w.x, w.y, w.z], mix = (f) => v.reduce((s, i, k) => s + f(i) * b[k], 0);
    const lit = 0.35 + 0.65 * Math.max(0, mix((i) => nor[i * 4]) / 127 * sun.x + mix((i) => nor[i * 4 + 1]) / 127 * sun.y + mix((i) => nor[i * 4 + 2]) / 127 * sun.z), layer = ex[v[0] * 4];
    let c = [0, 1, 2].map((k) => (mix((i) => tint[i * 4 + k]) / 255) ** 2.2);
    if (layer === 14 && ex[v[0] * 4 + 1] <= 76) { const r = Math.hypot(mix((i) => THREE.DataUtils.fromHalfFloat(half[i * 2])), mix((i) => THREE.DataUtils.fromHalfFloat(half[i * 2 + 1]))); c = r < 0.16 ? [0.004, 0.004, 0.004] : r < 0.48 ? c : [0.5, 0.44, 0.4]; }
    // As material.ts has it, with pores half open.
    if (layer === 13) { const a = mix((i) => ex[i * 4 + 1]) / 255; const X = Math.floor(mix((i) => THREE.DataUtils.fromHalfFloat(half[i * 2])) * 1024), Y = Math.floor(mix((i) => THREE.DataUtils.fromHalfFloat(half[i * 2 + 1])) * 1024), o = ((ex[v[0] * 4 + 3] * 1024 + Y) * 1024 + X) * 3; c = c.map((x, k) => { x *= (skins[col][o + k] / 255) ** 2.2; x += (x * [0.42, 0.43, 0.46][k] - x) * a * 0.55; return x + ([0.018, 0.014, 0.013][k] - x) * a * 0.3; }); }
    return c.map((x) => Math.min(255, 255 * (x * lit * 1.5) ** (1 / 2.2)));
  };
  const put = (part, f) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const c = f(x, y), o = ((row * S + y) * W + (col * 3 + part) * S + x) * 3; for (let k = 0; k < 3; k++) out[o + k] = c[k]; } };
  const mid = 1.63; for (const level of [0, 1]) put(level, (x, y) => see(tries[level], (S / 2 - x) * -FINE, mid + (S / 2 - y) * FINE));
  const kept = new Map(); put(2, (x, y) => { const X = Math.floor((x - S / 2) * FINE / FAR), Y = Math.floor((S / 2 - y) * FINE / FAR), key = `${X},${Y}`; if (!kept.has(key)) { const sum = [0, 0, 0]; for (let i = 0; i < 9; i++) see(tries[1], (X + (i % 3 + 0.5) / 3) * FAR, mid + (Y + ((i / 3 | 0) + 0.5) / 3) * FAR).forEach((c, k) => { sum[k] += c / 9; }); kept.set(key, sum); } return kept.get(key); });
}));
await sharp(out, { raw: { width: W, height: S * sheet.length, channels: 3 } }).png().toFile(file);
