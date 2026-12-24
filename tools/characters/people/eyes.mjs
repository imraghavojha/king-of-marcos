// What a camera in front of a face sees in the eyes, at every level of detail. No graphics chip, two seconds a person.
// node tools/characters/people/eyes.mjs <packed folder> <id>...   pupil and iris / white of the eye / lid or nothing, in percent of what the first level shows as eye.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';

const EYE = 14, [dir, ...ids] = process.argv.slice(2);
for (const id of ids) {
  const who = JSON.parse(readFileSync(join(dir, `${id}.json`), 'utf8')), raw = gunzipSync(readFileSync(join(dir, `${id}.bin.gz`))), blob = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), n = who.vertices;
  const q = new Int16Array(blob, who.position, n * 4), half = new Uint16Array(blob, who.uv, n * 2), extra = new Uint8Array(blob, who.extra, n * 4), p = new Float32Array(n * 3), uv = Float32Array.from(half, THREE.DataUtils.fromHalfFloat);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = (q[i * 4 + k] / 32767) * who.range + (k === 1 ? 0.9 : 0);
  const kind = (i) => extra[i * 4], out = [], rays = [];
  who.body.forEach(([at, count], level) => {
    const all = who.wide ? new Uint32Array(blob, at, count) : new Uint16Array(blob, at, count), tri = [];
    // Glass, lashes and strands are screens: one looks through them.
    for (let t = 0; t < count; t += 3) if (![15, 16].includes(kind(all[t])) && p[all[t] * 3 + 1] > 1.3) tri.push(all[t], all[t + 1], all[t + 2]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(tri);
    const tree = new MeshBVH(g, { indirect: true }), ray = new THREE.Ray(new THREE.Vector3(), new THREE.Vector3(0, 0, 1)), see = (x, y) => {
      ray.origin.set(x, y, -1); const hit = tree.raycastFirst(ray, THREE.DoubleSide); if (!hit) return null;
      const [a, b, c] = [0, 1, 2].map((k) => tri[hit.faceIndex * 3 + k]), w = new THREE.Vector3(), P = (i) => new THREE.Vector3().fromArray(p, i * 3); THREE.Triangle.getBarycoord(hit.point, P(a), P(b), P(c), w);
      if (kind(a) !== EYE || extra[a * 4 + 1] > 76) return 'lid';
      const u = uv[a * 2] * w.x + uv[b * 2] * w.y + uv[c * 2] * w.z, v = uv[a * 2 + 1] * w.x + uv[b * 2 + 1] * w.y + uv[c * 2 + 1] * w.z; return Math.hypot(u, v) < 0.48 ? 'iris' : 'white';
    };
    if (!level) for (let y = 1.4; y < 1.85; y += 0.0015) for (let x = -0.08; x < 0.08; x += 0.0015) { const s = see(x, y); if (s === 'iris' || s === 'white') rays.push([x, y]); }
    const sum = { iris: 0, white: 0, lid: 0 }; for (const [x, y] of rays) sum[see(x, y) ?? 'lid']++;
    out.push(['iris', 'white', 'lid'].map((k) => Math.round((100 * sum[k]) / Math.max(1, rays.length))).join('/'));
  });
  console.log(id.padEnd(12), out.map((s) => s.padEnd(10)).join('  '));
}
