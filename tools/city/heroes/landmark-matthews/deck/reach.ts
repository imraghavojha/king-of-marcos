// Walks a car park with the simulation's own collision, on foot, from one point, and says which of its places can be reached. Unlike science-kit/flood.ts it lowers the ground where hero.json says so.
//   cd /tmp/stage && node --experimental-strip-types tools/city/heroes/landmark-matthews/deck/reach.ts <slug> x,y,z [--without occupied]      x,y,z in the model's axes
import { readFileSync } from 'node:fs';
import { cutGround, INDEX_PATH, loadCityTile, setPanels, tilePath, tilesNear } from '../../../../../src/shared/city-load.ts';
import { GROUND_PATH, loadHeight } from '../../../../../src/shared/height.ts';
import { World } from '../../../../../src/sim/world.ts';
const args = process.argv.slice(2), slug = args[0], from = args[1].split(',').map(Number), without = args.includes('--without') ? args[args.indexOf('--without') + 1] : '', bytes = (path: string) => { const b = readFileSync(`assets/built/${path}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const index = JSON.parse(readFileSync(`assets/built/${INDEX_PATH}`, 'utf8')), ground = loadHeight(bytes(GROUND_PATH)); cutGround(ground, index.cuts ?? []);
const { origin: o, yaw } = JSON.parse(readFileSync(`tools/city/heroes/${slug}/hero.json`, 'utf8')), c = Math.cos(yaw), s = Math.sin(yaw), world = new World(tilesNear(index, o[0], o[2], 90).flatMap((t) => loadCityTile(bytes(tilePath(t))).buildings), ground);
const out = (x: number, y: number) => [o[0] + x * c - y * s, o[2] - x * s - y * c], places = JSON.parse(readFileSync(`/tmp/${slug}-places.json`, 'utf8')) as [string, string, number[], string][], levels = JSON.parse(readFileSync(`/tmp/${slug}-levels.json`, 'utf8')) as number[];
if (without) { const id = index.buildings.findIndex((b: { source: string }) => index.heroes[b.source] === slug), base = world.boxes.find((b) => b.b === id)?.base; if (base === undefined) throw new Error('the building is not on the stage'); for (const p of setPanels(index, slug, without)) world.hp[base + p] = 0; world.revision++; }
world.boxes.forEach((b, i) => { if (b.panel.kind === 'door') world.hp[i] = 0; });
const R = 0.33, STEP = 0.3, H = 62, W = Math.ceil((2 * H) / STEP), seen = new Map<number, number[]>(), nodes: [number, number, number][] = [];
const put = (i: number, j: number, y: number) => { const key = i + j * W, list = seen.get(key); if (list?.some((h) => Math.abs(h - y) < 0.6)) return; nodes.push([i, j, y]); if (list) list.push(y); else seen.set(key, [y]); };
{ const [x, z] = out(from[0], from[1]); put(Math.round((from[0] + H) / STEP), Math.round((from[1] + H) / STEP), world.groundHeight(x, z, o[1] + from[2] + 0.5)); }
for (let n = 0; n < nodes.length; n++) {
  const [i, j, y] = nodes[n];
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= W || v >= W) continue; const [x, z] = out(u * STEP - H, v * STEP - H), g = world.groundHeight(x, z, y + 0.39); if (g < y - 0.8 || world.blocked(x, g, z, R, 1.74)) continue; put(u, v, g); }
}
let bad = 0;
for (const [group, name, p] of places) { const dx = p[0] - o[0], dz = p[2] - o[2], u = Math.round((dx * c - dz * s + H) / STEP), v = Math.round((-(dx * s + dz * c) + H) / STEP); let near = false; for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) if (seen.get(u + a + (v + b) * W)?.some((h) => Math.abs(h - p[1]) < 0.9)) near = true; if (!near) { bad++; console.log(`NOT REACHED  ${group}: ${name}`); } }
// How much of every level somebody gets to, and whether anybody falls under the lowest deck.
const count = levels.map((z) => nodes.filter((n) => Math.abs(n[2] - o[1] - z) < 0.05).length * STEP * STEP);
console.log(`${nodes.length} standing places, ${places.length} places asked, ${bad} not reached; square metres by level: ${count.map((v) => v.toFixed(0)).join(' ')}`); if (bad || nodes.length < 1000) process.exitCode = 1;
