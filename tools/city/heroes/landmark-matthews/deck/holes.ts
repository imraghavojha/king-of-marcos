// Looks for holes in the decks: asks the game's world for the floor on a fine grid over every deck and ramp.
//   cd /tmp/stage && node --experimental-strip-types tools/city/heroes/landmark-matthews/deck/holes.ts <slug> [step 0.23]
import { readFileSync } from 'node:fs';
import { cutGround, INDEX_PATH, loadCityTile, tilePath, tilesNear } from '../../../../../src/shared/city-load.ts';
import { GROUND_PATH, loadHeight } from '../../../../../src/shared/height.ts';
import type { Vec3 } from '../../../../../src/shared/types.ts';
import { Game } from '../../../../../src/sim/index.ts';
const [slug, size = '0.23'] = process.argv.slice(2), bytes = (path: string) => { const b = readFileSync(`assets/built/${path}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const index = JSON.parse(readFileSync(`assets/built/${INDEX_PATH}`, 'utf8')), ground = loadHeight(bytes(GROUND_PATH)); cutGround(ground, index.cuts ?? []);
const here = `tools/city/heroes/${slug}`, { origin: o, yaw } = JSON.parse(readFileSync(`${here}/hero.json`, 'utf8')), c = Math.cos(yaw), s = Math.sin(yaw), step = Number(size);
const buildings = tilesNear(index, o[0], o[2], 90).flatMap((t) => loadCityTile(bytes(tilePath(t))).buildings);
const W = new Game({ mission: 'test', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { ground, buildings }).world;
const areas = JSON.parse(readFileSync(`/tmp/${slug}-decks.json`, 'utf8')) as { name: string; rect: number[]; z: number[] }[]; // z at (x0,y0), (x1,y0), (x0,y1)
let asked = 0, bad = 0; const said = new Map<string, number>();
for (const { name, rect: [x0, y0, x1, y1], z } of areas) for (let x = x0; x <= x1 + 1e-6; x += Math.min(step, (x1 - x0) / 3)) for (let y = y0; y <= y1 + 1e-6; y += Math.min(step, (y1 - y0) / 3)) {
  const want = z[0] + (z[1] - z[0]) * (x - x0) / (x1 - x0) + (z[2] - z[0]) * (y - y0) / (y1 - y0), p: Vec3 = [o[0] + x * c - y * s, o[1] + want, o[2] - x * s - y * c], got = W.groundHeight(p[0], p[2], p[1] + 0.3, true) - o[1]; asked++;
  if (got < want - 0.05) { bad++; const n = said.get(name) ?? 0; said.set(name, n + 1); if (n < 2 && said.size < 14) console.log(`${name}: ${got.toFixed(2)} instead of ${want.toFixed(2)} at ${x.toFixed(2)},${y.toFixed(2)} of ${[x0, y0, x1, y1].map((v) => v.toFixed(2))}`); }
}
console.log(`${asked} points on ${areas.length} pieces, ${bad} without their floor in ${said.size} pieces`); process.exitCode = bad || !asked ? 1 : 0;
