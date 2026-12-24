// Can a body get into and out of every bathroom? The door to the flat must be reachable from the floor beside each tub.
//   GAME_ROOT=/tmp/king-of-marcos-arba node --experimental-strip-types tools/city/heroes/arba/baths.ts      (after the test of the mission 1 author)
import { readFileSync } from 'node:fs';
import { heroId, loadCityTile } from '../../../../src/shared/city-load.ts';
import { loadHeight } from '../../../../src/shared/height.ts';
import { World } from '../../../../src/sim/world.ts';
const root = process.env.GAME_ROOT ?? '.', load = (p: string) => { const b = readFileSync(`${root}/assets/built/${p}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const index = JSON.parse(readFileSync(`${root}/assets/built/city/buildings/index.json`, 'utf8')), ground = loadHeight(load('city/ground/height.bin'));
let tubs = 0, bad = 0;
for (const slug of ['arba', 'arba-one', 'arba-three', 'arba-four']) {
  const id = heroId(index, slug), world = new World(loadCityTile(load(`city/buildings/tiles/${index.buildings[id].tile}.bin`)).buildings.filter((b) => b.id === id), ground) as any;
  const props = JSON.parse(readFileSync(new URL(`../${slug}/props.json`, import.meta.url), 'utf8')).props.filter((p: unknown[]) => p[0] === 'tub');
  for (const [, tx, ty, tz, turn] of props) {
    tubs++;
    const free = (x: number, z: number) => { const y = world.groundHeight(x, z, ty + 0.4); return Math.abs(y - ty) < 0.15 && !world.blocked(x, y, z, 0.32, 1.72); };
    let room = 0, far = 0;
    const seen = new Set<string>(), queue: number[][] = [];
    // In front of the tub, whose back stands against the wall
    for (const d of [0.9, 1, 1.1, 1.2]) for (const u of [0, 0.15, -0.15, 0.3, -0.3]) { const x = tx + u * Math.cos(turn) - d * Math.sin(turn), z = tz - u * Math.sin(turn) - d * Math.cos(turn); if (!queue.length && free(x, z)) { queue.push([x, z]); break; } }
    if (!queue.length) console.log('  nowhere to stand in front of the next one');
    while (queue.length && seen.size < 9000 && far < 4) { const [x, z] = queue.shift()!; for (const [a, b] of [[0.1, 0], [-0.1, 0], [0, 0.1], [0, -0.1]]) { const X = +(x + a).toFixed(2), Z = +(z + b).toFixed(2), k = `${X},${Z}`; if (seen.has(k)) continue; seen.add(k); if (!free(X, Z)) continue; const d = Math.hypot(X - tx, Z - tz); if (d < 1.4) room++; far = Math.max(far, d); queue.push([X, Z]); } }
    const ok = far >= 4;
    if (!ok) bad++;
    console.log(`${slug} tub at ${[tx, ty, tz].map((v) => v.toFixed(1))}: ${ok ? 'open' : `SHUT IN, gets ${far.toFixed(1)} m`}, ${(room / 100).toFixed(2)} m2 to stand on near it`);
  }
}
console.log(`${tubs} tubs, bad ${bad}`);
process.exit(bad ? 1 : 0);
