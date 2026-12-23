// Indirect light for one block, with the lamps on and off. Also swaps panel names in fixtures.json for panel numbers.
// tools/heavy.sh node --experimental-strip-types tools/city/heroes/square-kit/bake.mjs <slug> [on|off]
import { readFileSync, writeFileSync } from 'node:fs';
import { Color } from 'three';
import { soften } from './soften.mjs';
import { bakeProbes, conditions } from '../../../../src/client/render/bake.ts';
import { buildHero } from '../../buildings/hero.ts';
const [slug, only] = process.argv.slice(2), folder = new URL(`../${slug}/`, import.meta.url), t0 = Date.now();
const { info, meshes, building } = await buildHero(slug, 0), [ox, oy, oz] = info.origin, inside = slug === 'courthouse';
const c = Math.cos(info.yaw), s = Math.sin(info.yaw), corners = info.footprints.flat().map(([x, y]) => [ox + x * c - y * s, oz - x * s - y * c]);
const low = [Math.min(...corners.map((p) => p[0])), Math.min(...corners.map((p) => p[1]))], high = [Math.max(...corners.map((p) => p[0])), Math.max(...corners.map((p) => p[1]))];
const base = oy + (inside ? 1.6 : -1), bounds = { min: [low[0], base, low[1]], max: [high[0], oy + (inside ? 20 : 9.6), high[1]] };
const tri = [], alb = [];
for (const m of [meshes.near, meshes.inside]) for (let i = 0; i < m.index.length; i += 3) {
  const [a, b, d] = [m.index[i] * 3, m.index[i + 1] * 3, m.index[i + 2] * 3], p = m.position;
  const e = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]], f = [p[d] - p[a], p[d + 1] - p[a + 1], p[d + 2] - p[a + 2]];
  if (Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]) < .012) continue;      // small things do not light a room
  for (const q of [a, b, d]) tri.push(ox + p[q], oy + p[q + 1], oz + p[q + 2]);
  for (let k = 0; k < 3; k++) alb.push((m.tint[m.index[i] * 4 + k] / 255) ** 2.2);
}
const lights = JSON.parse(readFileSync(new URL('fixtures.json', folder))).lights.filter((l) => l.circuit !== 'fire' && l.circuit !== 'street' && l.circuit !== 'string');
for (const state of only ? [only] : ['off', 'on']) {
  const bytes = await bakeProbes({ triangles: new Float32Array(tri), albedo: new Float32Array(alb), bounds, ...conditions(6, 15.5, 'lightSnow'), spacing: [1.9, 1.75, 1.9], rays: 56, bounces: 4,
    lights: state === 'on' ? lights.map((l) => ({ position: l.position, candela: l.candela, radius: l.radius, direction: l.direction, angle: l.angle, color: new Color(l.color).toArray() })) : [] });
  soften(bytes);
  writeFileSync(new URL(`${state}.bin`, folder), new Uint8Array(bytes));
  console.log(slug, state, tri.length / 9, 'triangles', lights.length, 'lights', Array.from(new Uint32Array(bytes, 8, 3)).join('x'), `${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
