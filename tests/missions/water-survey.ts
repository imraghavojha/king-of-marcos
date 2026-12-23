// node --experimental-strip-types tests/missions/water-survey.ts <mission> <x0> <z0> <x1> <z1> <y> <out.json> [step]
// Heights, water, walls and walkable squares of a piece of town as the simulation knows them, for map.py and for placing marks.
import { writeFileSync } from 'node:fs';
import { levelFor } from '../../tools/lab/level.ts';
import { Game } from '../../src/sim/index.ts';
const [id, x0, z0, x1, z1, y, out, step = '1'] = process.argv.slice(2);
const n = [x0, z0, x1, z1, y, step].map(Number);
const make = await levelFor(id), level = make();
const g = new Game({ mission: id, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, level);
const rows: unknown[] = [];
for (let z = n[1]; z <= n[3]; z += n[5]) for (let x = n[0]; x <= n[2]; x += n[5]) {
  const w = g.world, h = w.groundHeight(x, z, n[4]), t = w.ground!.terrainHeight(x, z), s = w.waterHeight(x, z);
  rows.push([x, z, +h.toFixed(2), +t.toFixed(2), Number.isFinite(s) ? +s.toFixed(2) : null, w.blocked(x, h, z, 0.3, 1.7) ? 1 : 0, w.ground!.surfaceAt(x, z)]);
}
writeFileSync(out, JSON.stringify({ box: n, rows }));
console.log(rows.length, 'samples');
