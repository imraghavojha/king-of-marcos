// A person as packed, without a graphics chip: the built body left, one packed level right. Red is where the packed one lies deeper than it should.
// node tools/characters/people/peek.mjs <work folder> <packed folder> <id> <out.png> [level] [angle in degrees]
import { gunzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { arrays, tree, DEEP, skip } from './holes.mjs';
import sharp from 'sharp';
const [work, packed, id, out, level = '0', angle = '180'] = process.argv.slice(2), L = Number(level);
const d = arrays(join(work, 'built', `${id}.npz`)), who = JSON.parse(readFileSync(join(packed, `${id}.json`), 'utf8')), raw = gunzipSync(readFileSync(join(packed, `${id}.bin.gz`))), blob = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
const q = new Int16Array(blob, who.position, who.vertices * 4), extra = new Uint8Array(blob, who.extra, who.vertices * 4), p = new Float32Array(who.vertices * 3);
for (let i = 0; i < who.vertices; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = (q[i * 4 + k] / 32767) * who.range + (k === 1 ? 0.9 : 0);
const pick = (index, layer) => { const o = []; for (let t = 0; t < index.length; t += 3) if (!skip(layer(index[t]))) o.push(index[t], index[t + 1], index[t + 2]); return new Uint32Array(o); };
const [at, count] = who.body[L], whole = tree(d.p, pick(d.tri, (v) => d.layer[v])), thin = tree(p, pick(who.wide ? new Uint32Array(blob, at, count) : new Uint16Array(blob, at, count), (v) => extra[v * 4]));
const a = (Number(angle) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), ray = new THREE.Ray(), step = 0.0025, w = 440, h = 720, img = Buffer.alloc(w * 2 * h * 3, 40), sun = new THREE.Vector3(0.4 * c + 0.8 * s, 0.6, 0.8 * c - 0.4 * s).normalize(), deep = {}, layers = {};
ray.direction.set(-s, 0, -c);
for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
  const x = (i - w / 2) * step, y = 1.8 - j * step; ray.origin.set(s * 2 + c * x, y, c * 2 - s * x);
  const one = whole.raycastFirst(ray, THREE.DoubleSide), two = thin.raycastFirst(ray, THREE.DoubleSide);
  const paint = (hit, side, red) => { if (!hit) return; const g = 60 + 180 * Math.max(0, Math.abs(hit.face.normal.dot(sun))), o = (j * w * 2 + side * w + i) * 3; img[o] = red ? 255 : g; img[o + 1] = red ? 30 : g; img[o + 2] = red ? 30 : g; };
  const bad = one && (!two || two.distance > one.distance + DEEP[L]);
  if (bad) { const k = two ? Math.min(20, Math.round((two.distance - one.distance) * 100)) : 'nothing'; deep[k] = (deep[k] ?? 0) + 1; const l = d.layer[one.face.a]; layers[l] = (layers[l] ?? 0) + 1; }
  paint(one, 0, false); paint(two ?? (bad ? one : null), 1, bad);
}
await sharp(img, { raw: { width: w * 2, height: h, channels: 3 } }).png().toFile(out); console.log(id, 'depth in cm', JSON.stringify(deep), 'layers', JSON.stringify(layers));
