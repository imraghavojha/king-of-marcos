// tools/heavy.sh node --experimental-strip-types tools/city/heroes/theatre-center/bake.mjs <slug ...>
import { bakeProbes } from '../../../../src/client/render/bake.ts';
import { readMeshes } from '../../../../src/client/world/buildings/mesh-file.ts';
import { Color } from 'three';
import { Site } from './kit.mjs';
import fs from 'node:fs';
for (const slug of process.argv.slice(2)) {
  const s = new Site(slug),
    site = JSON.parse(fs.readFileSync(new URL('site.json', s.dir)));
  const data = fs.readFileSync('assets/built/city/buildings/heroes/' + slug + '.mesh');
  const { near, inside } = readMeshes(data.buffer.slice(data.byteOffset, data.byteOffset + data.length));
  const count = near.index.length + inside.index.length;
  const triangles = new Float32Array(count * 3),
    albedo = new Float32Array(count),
    glow = new Float32Array(count);
  let ptr = 0;
  for (const m of [near, inside])
    for (const i of m.index) {
      for (let j = 0; j < 3; j++) {
        triangles[3 * ptr + j] = s.info.origin[j] + m.position[i * 3 + j];
        if (ptr % 3 === 0) {
          albedo[ptr + j] = (m.tint[i * 4 + j] / 255) ** 2;
          glow[ptr + j] = m.info[4 * i + 2] * 2 * albedo[ptr + j];
        }
      }
      ptr++;
    }
  const [a, b] = site.probes;
  const points = Array.from({ length: 8 }, (_, i) => s.world(a.map((v, j) => (i & (1 << j) ? b[j] : v))));
  const limits = (f) => a.map((_, i) => f(...points.map((p) => p[i])));
  const lights = site.lights.map((l) => ({ ...l, color: new Color(l.color).toArray() }));
  const bytes = await bakeProbes({
    triangles,
    albedo,
    glow,
    lights,
    bounds: { min: limits(Math.min), max: limits(Math.max) },
    spacing: 1.95,
    rays: 32,
    sky: slug === 'theatre-center' ? [11, 14, 20] : [108, 127, 153],
    bounces: 3,
  });
  fs.writeFileSync(new URL('probes.bin', s.dir), new Uint8Array(bytes));
  console.log(slug, bytes.byteLength, Array.from(new Uint32Array(bytes, 8, 3)));
}
