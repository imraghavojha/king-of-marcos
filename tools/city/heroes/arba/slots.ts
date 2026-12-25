// Looks for cracks in the stairs of the Arba blocks: places no wider than 12 cm where the floor under a man's centre is missing although it goes on
// on both sides. Soldiers and players stand on what is under their centre, so they drop through such a crack into the room below the stairs.
//   [GAME_ROOT=/tmp/king-of-marcos-arba] node --experimental-strip-types --no-warnings tools/city/heroes/arba/slots.ts [arba arba-one ...]
import { readFileSync } from 'node:fs';
import type { CityIndex } from '../../../../src/shared/city.ts';
import { heroId, loadCityTile } from '../../../../src/shared/city-load.ts';
import { loadHeight } from '../../../../src/shared/height.ts';
import { World } from '../../../../src/sim/world.ts';
const root = process.env.GAME_ROOT ?? '.', load = (p: string) => { const b = readFileSync(`${root}/assets/built/${p}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const index = JSON.parse(readFileSync(`${root}/assets/built/city/buildings/index.json`, 'utf8')) as CityIndex, ground = loadHeight(load('city/ground/height.bin'));
const slugs = process.argv.length > 2 ? process.argv.slice(2) : ['arba', 'arba-one', 'arba-three', 'arba-four'], G = 0.01;
let bad = 0;
for (const slug of slugs) {
  const id = heroId(index, slug), b = loadCityTile(load(`city/buildings/tiles/${index.buildings[id].tile}.bin`)).buildings.find((x) => x.id === id)!, world = new World([b], ground);
  const { origin: [ox, oy, oz], yaw } = JSON.parse(readFileSync(new URL(`../${slug}/hero.json`, import.meta.url), 'utf8')) as { origin: number[]; yaw: number }, c = Math.cos(yaw), q = Math.sin(yaw);
  const names = Object.keys(JSON.parse(readFileSync(new URL(`../${slug}/names.json`, import.meta.url), 'utf8')));
  if (names.length !== b.panels.length) throw new Error(`${slug}: names.json has ${names.length} panels, the city ${b.panels.length}. It belongs to another build.`);
  const local = (name: string) => { const p = b.panels[names.indexOf(name)] as { center: number[]; half: number[] }, dx = p.center[0] - ox, dz = p.center[2] - oz; return { x: dx * c - dz * q, y: -dx * q - dz * c, half: p.half }; };
  for (const k of [0, 1]) for (let s = 0; names.includes(`s${k}.${s}l`); s++) {
    // From the corridor side of the landing to the far end of the half landing, along both flights and the passage beside them
    const l = local(`s${k}.${s}l`), a = local(`s${k}.${s}a`), sign = Math.sign(l.y), y0 = l.y - sign * (l.half[2] - 0.1), lines = [-0.75, -0.5, -0.25, 0.25, 0.5, 0.75].map((u) => l.x + u * l.half[0]);
    for (const x of [...lines, a.x]) for (const eye of x === a.x ? [0.3] : [0.3, 1.9, 3.3]) {
      // Follow the surface a man would walk on, never more than a step up or down
      const h: number[] = [], n = Math.round(7.1 / G);
      let level = oy + s * 3.25 + eye;
      for (let i = 0; i <= n; i++) { const y = y0 + sign * i * G, X = ox + x * c - y * q, Z = oz - x * q - y * c, g = world.groundHeight(X, Z, level + 0.25); h.push(g); if (level - g < 0.6) level = g; }
      for (let i = 1; i < n; i++) if (h[i - 1] - h[i] > 0.6) { let j = i; while (j < n && h[i - 1] - h[j] > 0.6) j++; if (j - i <= 12 && j < n) {
        const y = y0 + sign * ((i + j - 1) / 2) * G;
        bad++; console.log(`${slug} stair ${k}, floor ${s + 1}: crack of ${j - i} cm at ${(ox + x * c - y * q).toFixed(2)}, ${h[i - 1].toFixed(2)}, ${(oz - x * q - y * c).toFixed(2)}, drop ${(h[i - 1] - h[i]).toFixed(2)} m`);
      } i = j; }
    }
    // Across both flights: from the higher one a man steps down onto the lower one, never through between them to the floor below
    const m = s && !names.includes(`s${k}.${s}m`) ? null : local(`s${k}.${s}m`);
    if (m) for (let v = 0.15; v < 3.2; v += 0.05) {
      const y = m.y - sign * (m.half[2] + v), g = (x: number, top: number) => world.groundHeight(ox + x * c - y * q, oz - x * q - y * c, top), low = 1.625 * (1 - v / 3.3) + s * 3.25 + oy;
      for (const eye of [3.3]) { let gap = 0, at = 0; for (let x = m.x - 0.15; x <= m.x + 0.15; x += G) if (g(x, low + eye) < low - 0.35) { gap++; at = x; } if (gap) { bad++; console.log(`${slug} stair ${k}, floor ${s + 1}: gap of ${gap} cm between the flights at ${(ox + at * c - y * q).toFixed(2)}, ${low.toFixed(2)}, ${(oz - at * q - y * c).toFixed(2)}`); } }
    }
  }
}
console.log(`${bad} cracks`);
process.exitCode = bad ? 1 : 0;
