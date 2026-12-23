import { buildHero } from '../../buildings/hero.ts';
import { bakeProbes, conditions } from '../../../../src/client/render/bake.ts';
import { readFileSync, writeFileSync } from 'node:fs';
import { Color } from 'three';
for (const slug of ['strip-tapo', 'lake-hall']) {
  const folder = new URL('../' + slug + '/', import.meta.url);
  const { meshes, info } = await buildHero(slug, 0);
  const triangles = [],
    albedo = [];
  const hall = slug === 'lake-hall';
  const [x, y, z] = info.origin,
    r = hall ? 9 : 11.7;
  const bounds = { min: [x - r, y + 0.34, z - r], max: [x + r, y + 3.41, z + r] };
  for (const m of [meshes.near, meshes.inside]) {
    for (let i = 0; i < m.index.length; i += 3) {
      const vi = m.index[i];
      if (Math.abs(m.position[vi * 3]) > r + 5 || Math.abs(m.position[vi * 3 + 2]) > r + 5) continue;
      for (let j = 0; j < 3; j++) {
        const at = m.index[i + j] * 3;
        triangles.push(x + m.position[at], y + m.position[at + 1], z + m.position[at + 2]);
        albedo.push((m.tint[vi * 4 + j] / 255) ** 2.2);
      }
    }
  }
  const { lights } = JSON.parse(readFileSync(new URL('site.json', folder)));
  for (const on of [true, false]) {
    const data = await bakeProbes({
      triangles: new Float32Array(triangles),
      albedo: new Float32Array(albedo),
      bounds,
      ...conditions(hall ? 3 : 1, hall ? 7.48 : 21.4, hall ? 'fog' : 'rain'),
      spacing: 1.55,
      rays: 96,
      bounces: 2,
      lights: lights.filter((l) => on || !l.grid).map((l) => ({ ...l, color: new Color(l.color).toArray() })),
    });
    writeFileSync(new URL(on ? 'on.bin' : 'off.bin', folder), new Uint8Array(data));
    console.log(slug, on, data.byteLength);
  }
}
