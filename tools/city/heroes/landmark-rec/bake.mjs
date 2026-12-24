// NOT IN USE. Probe volumes are boxes along the compass. Around this hall they overlap, and a ceiling then reads probes above its roof.
// Kept for the day volumes can be turned: see PLACES.md, "Light".
// tools/heavy.sh node --experimental-strip-types tools/city/heroes/landmark-rec/bake.mjs [volume-day|volume-night ...]
// Light bounced inside the hall, for a winter day and for the night. Needs the published mesh. One volume per process is fine.
import fs from 'node:fs';
import { Color } from 'three';
import { bakeProbes, conditions } from '../../../../src/client/render/bake.ts';
import { readMeshes } from '../../../../src/client/world/buildings/mesh-file.ts';
import { Site } from '../theatre-center/kit.mjs';
const s = new Site('landmark-rec'), site = JSON.parse(fs.readFileSync(new URL('site.json', s.dir)));
const volumes = { courts: [[3, -20, 0.6], [73, 38, 11.4], 3], front: [[-53, 5.6, -0.2], [2.4, 43, 14.4], 2.8], back: [[-53, -33, 0.6], [2.4, 5.4, 14.2], 2.8], pool: [[-49, -68, 0.6], [-14.4, -34.4, 10], 2.6] };
const data = fs.readFileSync('assets/built/city/buildings/heroes/landmark-rec.mesh'), { near, inside } = readMeshes(data.buffer.slice(data.byteOffset, data.byteOffset + data.length));
// Panels of a set are not there in winter break, so they must not throw shade in the bake.
const index = JSON.parse(fs.readFileSync('assets/built/city/buildings/index.json')), hidden = new Set(Object.values(index.sets?.['landmark-rec'] ?? {}).flatMap((runs) => runs.flatMap(([a, n]) => Array.from({ length: n }, (_, i) => a + i))));
const triangles = [], albedo = [], glow = [];
for (const m of [near, inside]) for (let p = 0; p < m.ranges.length / 2; p++) {
  if (hidden.has(p)) continue;
  for (let k = m.ranges[p * 2]; k < m.ranges[p * 2] + m.ranges[p * 2 + 1]; k += 3) {
    const v = m.index[k];
    for (let j = 0; j < 3; j++) { const i = m.index[k + j]; for (let a = 0; a < 3; a++) triangles.push(s.info.origin[a] + m.position[i * 3 + a]); }
    for (let a = 0; a < 3; a++) { const c = (m.tint[v * 4 + a] / 255) ** 2; albedo.push(c); glow.push(m.info[v * 4 + 2] * 2 * c); }
  }
}
const lights = site.lights.filter((l) => !l.set).map((l) => ({ ...l, color: new Color(l.color).toArray() })), names = process.argv.slice(2);
for (const [name, [a, b, spacing]] of Object.entries(volumes)) for (const time of ['day', 'night']) {
  if (names.length && !names.includes(`${name}-${time}`)) continue;
  const corners = Array.from({ length: 8 }, (_, i) => s.world(a.map((v, j) => (i & (1 << j) ? b[j] : v)))), limit = (f) => [0, 1, 2].map((k) => f(...corners.map((p) => p[k]))), started = Date.now();
  const bytes = await bakeProbes({ triangles: new Float32Array(triangles), albedo: new Float32Array(albedo), glow: new Float32Array(glow), lights, bounds: { min: limit(Math.min), max: limit(Math.max) }, spacing, rays: 128, sky: time === 'day' ? conditions(5, 14, 'overcast').sky : [4, 6, 10], bounces: 3 });
  fs.writeFileSync(new URL(`${name}-${time}.probes`, s.dir), new Uint8Array(bytes)); console.log(name, time, bytes.byteLength, Array.from(new Uint32Array(bytes, 8, 3)).join('x'), ((Date.now() - started) / 1000).toFixed(1) + ' s');
}
