// Bakes one share of one probe volume. client.mjs adds the three shares together for the hour and the state of the power.
//   node --experimental-strip-types tools/city/heroes/arba/bake.mjs <slug> <volume> sky|small|lamps
import { readFileSync, writeFileSync } from 'node:fs';
import { Color } from 'three';
import { bakeProbes } from '../../../../src/client/render/bake.ts';
import { readMeshes } from '../../../../src/client/world/buildings/mesh-file.ts';
const [slug, name, share] = process.argv.slice(2), dir = new URL(`../${slug}/`, import.meta.url), t0 = performance.now();
const site = JSON.parse(readFileSync(new URL('fixtures.json', dir))), volume = site.volumes[name];
const file = readFileSync(new URL(`${process.env.GAME_ROOT ? `file://${process.env.GAME_ROOT}` : "../../../.."}/assets/built/city/buildings/heroes/${slug}.mesh`, import.meta.url));
const { near, inside } = readMeshes(file.buffer.slice(file.byteOffset, file.byteOffset + file.length));
const triangles = [], albedo = [], glow = [], reach = 6;
for (const m of [near, inside]) for (let i = 0; i < m.index.length; i += 3) {
  const p = [0, 1, 2].map((k) => [0, 1, 2].map((a) => site.origin[a] + m.position[m.index[i + k] * 3 + a]));
  if ([0, 1, 2].some((a) => Math.max(p[0][a], p[1][a], p[2][a]) < volume.min[a] - reach || Math.min(p[0][a], p[1][a], p[2][a]) > volume.max[a] + reach)) continue;
  triangles.push(...p.flat());
  const v = m.index[i] * 4, colour = [0, 1, 2].map((k) => (m.tint[v + k] / 255) ** 2.2);
  albedo.push(...colour);
  // Screens and bulbs are drawn far brighter than they light a room, so the lamps in fixtures.json do that work.
  glow.push(0, 0, 0);
}
const lights = share === 'sky' ? [] : site.lights.filter((l) => !l.battery && l.grid === (share === 'lamps')).map((l) => ({ ...l, color: new Color(l.color).toArray() }));
const bytes = await bakeProbes({ triangles: new Float32Array(triangles), albedo: new Float32Array(albedo), glow: new Float32Array(glow), bounds: volume, spacing: volume.spacing,
  sky: share === 'sky' ? [100, 100, 100] : [0, 0, 0], lights, rays: name === 'home' ? (share === 'lamps' ? 72 : 112) : share === 'lamps' ? 28 : 44, bounces: 3 });
writeFileSync(new URL(`${name}.${share}.bin`, dir), new Uint8Array(bytes));
console.log(slug, name, share, [...new Uint32Array(bytes, 8, 3)].join(' x '), `${lights.length} lamps, ${(triangles.length / 9) | 0} triangles, ${((performance.now() - t0) / 1000).toFixed(1)} s`);
