// Writes relief.json: heights of the town and of the hills round it, for the relief models in Derrick. Taken from the game's own ground,
// which was made from the public survey. Run it again only if the ground changes: node --experimental-strip-types tools/city/heroes/quad-derrick/relief.ts
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { GROUND_PATH, loadHeight } from '../../../../src/shared/height.ts';
import { cutGround } from '../../../../src/shared/city-load.ts';
const root = new URL('../../../../', import.meta.url), raw = readFileSync(new URL('assets/built/' + GROUND_PATH, root));
const g = loadHeight(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer); void cutGround;
const grid = (x0: number, z0: number, x1: number, z1: number, nx: number, nz: number) => ({
  box: [x0, z0, x1, z1], rows: Array.from({ length: nz + 1 }, (_, j) => Array.from({ length: nx + 1 }, (_, i) => {
    // The middle of nine points, so that a wall or a culvert does not stand up as a needle.
    const x = x0 + ((x1 - x0) * i) / nx, z = z0 + ((z1 - z0) * j) / nz, d = Math.min((x1 - x0) / nx, 60) / 3;
    const v = [-d, 0, d].flatMap((a) => [-d, 0, d].map((b) => g.terrainHeight(x + a, z + b))).sort((a, b) => a - b); return Math.round(v[4]);
  })),
});
const water = JSON.parse(readFileSync(new URL('data/geo/water.json', root), 'utf8'));
const sk = g.skirt, reach = [sk.x, sk.z, sk.x + (sk.width - 1) * sk.step, sk.z + (sk.height - 1) * sk.step];
console.log('fine', g.fine.x, g.fine.z, g.fine.width, g.fine.height, g.fine.step, 'skirt', reach, sk.step, Object.keys(water));
const town = grid(-1500, -1000, 1300, 1000, 42, 30), k = 0.8, mx = (reach[0] + reach[2]) / 2, mz = (reach[1] + reach[3]) / 2;
const hills = grid(mx + (reach[0] - mx) * k, mz + (reach[1] - mz) * k, mx + (reach[2] - mx) * k, mz + (reach[3] - mz) * k, 32, 24);
// The rivers, a point every hundred metres or so.
const thin = (r: { points: number[][] }) => r.points.filter((p, i, a) => i === 0 || i === a.length - 1 || i % 12 === 0).map((p) => [Math.round(p[0]), Math.round(p[2])]);
const rivers = (water.lines as { name?: string; kind: string; points: number[][] }[]).filter((r) => /San Marcos River|Blanco River|Purgatory/.test(r.name ?? '') && r.points.length > 60).map(thin);
writeFileSync(new URL('./relief.json', import.meta.url), JSON.stringify({ town, hills, rivers }).replaceAll('],[', '],\n[') + '\n');
for (const r of [town, hills]) { const v = r.rows.flat(); console.log(r.box, Math.min(...v), Math.max(...v)); }

// The great houses of the university on the town relief: middle, width, depth, height and turn, out of every hero.json.
const [gx0, gz0, gx1, gz1] = town.box, houses: number[][] = [];
for (const name of readdirSync(new URL('../', import.meta.url)).sort()) {
  const file = new URL(`../${name}/hero.json`, import.meta.url); if (!existsSync(file)) continue;
  const h = JSON.parse(readFileSync(file, 'utf8')) as { footprints: [number, number][][]; origin: number[]; yaw: number; ridge: number }, ring = h.footprints[0]; if (!ring?.length) continue;
  const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, c = Math.cos(h.yaw), s = Math.sin(h.yaw);
  const x = h.origin[0] + cx * c - cy * s, z = h.origin[2] - cx * s - cy * c;
  if (x > gx0 + 20 && x < gx1 - 20 && z > gz0 + 20 && z < gz1 - 20) houses.push([Math.round(x), Math.round(z), Math.round(x1 - x0), Math.round(y1 - y0), Math.round(h.ridge), Math.round(h.yaw * 100) / 100]);
}
writeFileSync(new URL('./houses.json', import.meta.url), '[' + houses.map((r) => JSON.stringify(r)).join(',\n') + ']\n');
console.log(houses.length, 'houses');
