// Looks for holes: shoots rays at a built person from all round and compares what they hit with each packed level. No graphics chip, some seconds a person.
// node tools/characters/people/holes.mjs <work folder> <packed folder> <id>...   Exit code 1 when a level near the camera has holes.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';

/** Share of the visible surface that may lie deeper than it should, per level, in percent. Far away nobody sees a missing button. */
export const MOST = [0.6, 3, 6, 25];
/** Rays that only graze the outline say nothing: a simpler shape lies some millimetres inside the finer one there, and that is no hole. Cosine. */
const EDGE = 0.4;
/** Metres. On High the levels change at 4.5, 11 and 26 m, see REACH in stage/folk/troupe.ts. */
export const DEEP = [0.012, 0.016, 0.04, 0.08], skip = (l) => l === 15 || l === 16 || l === 11 || l === 17;
export function arrays(path) {
  const b = readFileSync(path), out = {}, at = b.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6])); let n = b.readUInt16LE(at + 10), p = b.readUInt32LE(at + 16);
  while (n--) { const l = b.readUInt16LE(p + 28), size = b.readUInt32LE(p + 24), local = b.readUInt32LE(p + 42), name = b.toString('latin1', p + 46, p + 46 + l).replace('.npy', ''), s = local + 30 + b.readUInt16LE(local + 26) + b.readUInt16LE(local + 28), d = b.subarray(s, s + size), h = d.readUInt16LE(8), T = { '<f4': Float32Array, '|u1': Uint8Array, '<u4': Uint32Array }[/'descr': '([^']+)'/.exec(d.toString('latin1', 10, 10 + h))[1]], raw = d.subarray(10 + h); if (['p', 'tri', 'layer'].includes(name)) out[name] = new T(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)); p += 46 + l + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32); }
  return out;
}
export const tree = (p, index) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(index, 1)); return new MeshBVH(g); };
export function holes(work, packed, id) {
  const d = arrays(join(work, 'built', `${id}.npz`)), who = JSON.parse(readFileSync(join(packed, `${id}.json`), 'utf8')), raw = gunzipSync(readFileSync(join(packed, `${id}.bin.gz`))), blob = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), q = new Int16Array(blob, who.position, who.vertices * 4), extra = new Uint8Array(blob, who.extra, who.vertices * 4), p = new Float32Array(who.vertices * 3);
  for (let i = 0; i < who.vertices; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = (q[i * 4 + k] / 32767) * who.range + (k === 1 ? 0.9 : 0);
  const fine = []; for (let t = 0; t < d.tri.length; t += 3) if (!skip(d.layer[d.tri[t]])) fine.push(d.tri[t], d.tri[t + 1], d.tri[t + 2]);
  const whole = tree(d.p, new Uint32Array(fine)), levels = who.body.map(([at, count]) => { const all = who.wide ? new Uint32Array(blob, at, count) : new Uint16Array(blob, at, count), index = []; for (let t = 0; t < count; t += 3) if (!skip(extra[all[t] * 4])) index.push(all[t], all[t + 1], all[t + 2]); return tree(p, new Uint32Array(index)); });
  const ray = new THREE.Ray(), bad = [0, 0, 0, 0], where = [{}, {}, {}, {}]; let seen = 0;
  for (let a = 0; a < 20; a++) { const c = Math.cos((a / 20) * 2 * Math.PI), s = Math.sin((a / 20) * 2 * Math.PI); ray.direction.set(-s, 0, -c);
    for (let y = 0.05; y < 1.78; y += 0.011) for (let x = -0.62; x < 0.62; x += 0.011) { ray.origin.set(s * 2 + c * x, y, c * 2 - s * x); const hit = whole.raycastFirst(ray, THREE.DoubleSide); if (!hit || Math.abs(hit.face.normal.dot(ray.direction)) < EDGE) continue; seen++; levels.forEach((l, i) => { const h = l.raycastFirst(ray, THREE.DoubleSide); if (!h || h.distance > hit.distance + DEEP[i]) { bad[i]++; const k = `${(Math.floor(y * 10) / 10).toFixed(1)} m`; where[i][k] = (where[i][k] ?? 0) + 1; } }); } }
  return bad.map((n, i) => ({ share: (100 * n) / seen, where: Object.entries(where[i]).sort((u, v) => v[1] - u[1]).slice(0, 3).map(([k, v]) => `${k} ${v}`).join(', ') }));
}
if (process.argv[1]?.endsWith('holes.mjs')) {
  const [work, packed, ...ids] = process.argv.slice(2);
  for (const id of ids) { const r = holes(work, packed, id), fail = r.some((x, i) => x.share > MOST[i]); if (fail) process.exitCode = 1; console.log(`${fail ? 'HOLES' : 'whole'} ${id.padEnd(12)} ${r.map((x) => x.share.toFixed(2) + '%').join(' / ')}   near: ${r[0].where}`); }
}
