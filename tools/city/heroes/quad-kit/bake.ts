// Bakes the indirect light inside a campus hero, once with the power on and once off.
//   tools/heavy.sh node --experimental-strip-types tools/city/heroes/quad-kit/bake.ts old-main --day 13 --hour 10 [--spacing 1.8 --rays 96]
// hero.json says where: "probes": [{ "name": "", "box": [x0, y0, z0, x1, y1, z1] }] in the model's axes.
// Writes assets/built/probes/<slug>[-name]-on.bin and -off.bin, for render.probes.add().
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { bakeProbes, conditions } from '../../../../src/client/render/bake.ts';
import { Frame } from '../../../../src/client/world/buildings/mesh.ts';
import type { Vec3, WeatherId } from '../../../../src/shared/types.ts';
import { buildHero } from '../../buildings/hero.ts';

const args = process.argv.slice(2), slug = args[0], value = (n: string, d: string) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d);
const root = fileURLToPath(new URL('../../../../', import.meta.url)), here = `${root}tools/city/heroes/${slug}/`;
const { info, meshes } = await buildHero(slug, 0);
const { probes } = JSON.parse(await readFile(`${here}hero.json`, 'utf8')) as { probes: { name?: string; box: number[] }[] };
const lights = (JSON.parse(await readFile(`${here}lights.json`, 'utf8')) as { lights: { position: Vec3; color: string; candela: number; radius: number }[] }).lights;
const place = new Frame(info.origin, info.yaw), linear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const parts = [meshes.near, meshes.inside], count = parts.reduce((n, m) => n + m.index.length / 3, 0);
const all = new Float32Array(count * 9), tint = new Float32Array(count * 3);
let t = 0;
for (const m of parts) for (let i = 0; i < m.index.length; i += 3, t++) for (let k = 0; k < 3; k++) {
  const v = m.index[i + k];
  for (let a = 0; a < 3; a++) all[t * 9 + k * 3 + a] = m.position[v * 3 + a] + info.origin[a];
  if (!k) for (let a = 0; a < 3; a++) tint[t * 3 + a] = (m.tint[v * 4 + a] / 255) ** 2;
}
const sky = conditions(Number(value('day', '13')), Number(value('hour', '10')), value('weather', 'clear') as WeatherId);
await mkdir(`${root}assets/built/probes`, { recursive: true });
for (const { name, box: b } of probes) {
  const corners = [0, 1].flatMap((i) => [0, 1].map((j) => place.point(b[i * 3], b[2], -b[j * 3 + 1]))), xs = corners.map((c) => c[0]), zs = corners.map((c) => c[2]);
  const bounds = { min: [Math.min(...xs), info.origin[1] + b[2], Math.min(...zs)] as Vec3, max: [Math.max(...xs), info.origin[1] + b[5], Math.max(...zs)] as Vec3 };
  const near = (p: Vec3, r: number) => p.every((v, i) => v > bounds.min[i] - r && v < bounds.max[i] + r);
  const keep: number[] = [];
  for (let i = 0; i < count; i++) if (near([all[i * 9], all[i * 9 + 1], all[i * 9 + 2]], 14)) keep.push(i);
  const triangles = new Float32Array(keep.length * 9), albedo = new Float32Array(keep.length * 3);
  keep.forEach((from, to) => { triangles.set(all.subarray(from * 9, from * 9 + 9), to * 9); albedo.set(tint.subarray(from * 3, from * 3 + 3), to * 3); });
  for (const power of ['on', 'off']) {
    const started = Date.now(), lamps = power === 'off' ? [] : lights.filter((l) => near(l.position, 4)).map((l) => { const n = parseInt(l.color.slice(1), 16); return { position: l.position, color: [linear((n >> 16) / 255), linear(((n >> 8) & 255) / 255), linear((n & 255) / 255)] as Vec3, candela: l.candela, radius: l.radius }; });
    const bytes = await bakeProbes({ triangles, albedo, bounds, lights: lamps, spacing: Number(value('spacing', '1.8')), rays: Number(value('rays', '96')), ...sky });
    const file = `assets/built/probes/${slug}${name ? `-${name}` : ''}-${power}.bin`;
    await writeFile(root + file, new Uint8Array(bytes));
    console.log(`${file}: ${keep.length} triangles, ${lamps.length} lamps, ${(bytes.byteLength / 1024).toFixed(0)} KB in ${((Date.now() - started) / 1000).toFixed(1)} s`);
  }
}
