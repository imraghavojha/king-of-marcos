// node --experimental-strip-types tests/missions/b-floors.ts: writes where the floors of JC Kellam can be dressed.
// A spot is standing room beside a wall that leaves at least 1.3 m to walk past. Run it again when the tower is rebuilt.
import { writeFileSync } from 'node:fs';
import { city, ground } from './b-places.ts';
import { areas, building, crossover, levels, start } from '../../content/missions/09-top-down/places.ts';
import { World } from '../../src/sim/world.ts';
const land = ground(), list = city([start], 60), w = new World(list, land), tower = list.find((b) => b.id === building)!;
const out: Record<number, { spots: number[][]; hang: number[][]; windows: number[][] }> = {};
for (let level = 2; level <= 10; level++) {
  const y = levels[level - 1], [cx, , cz] = crossover(level), free = (x: number, z: number) => { const f = w.groundHeight(x, z, y + 0.3); return Math.abs(f - y) < 0.12 && !w.blocked(x, f, z, 0.3, 1.75); };
  const spots: { x: number; z: number; yaw: number; d: number }[] = [], hang: { x: number; z: number; yaw: number; d: number }[] = [];
  const goals = Object.values(areas).map((a) => a.center).filter((c) => Math.abs(c[1] - y) < 0.4);
  for (let x = cx - 18; x <= cx + 18; x += 0.5) for (let z = cz - 18; z <= cz + 18; z += 0.5) {
    if (!free(x, z)) continue;
    const d = Math.min(...goals.map((g) => Math.hypot(g[0] - x, g[2] - z)));
    if (d > 9) continue;
    // Nothing may hide a stair landing or a mark.
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4 + 0.142, dx = Math.sin(a), dz = Math.cos(a);
      if (free(x - dx * 0.5, z - dz * 0.5)) continue;
      let room = 0;
      while (room < 4 && free(x + dx * (room + 0.4), z + dz * (room + 0.4))) room += 0.4;
      if (room >= 1.8 && d > 1.8) spots.push({ x, z, yaw: a + Math.PI, d });
    }
    let open = true;
    for (let k = 0; k < 8 && open; k++) open = free(x + Math.sin((k * Math.PI) / 4) * 0.8, z + Math.cos((k * Math.PI) / 4) * 0.8);
    if (open) hang.push({ x, z, yaw: 0.142, d });
  }
  const pick = <T extends { x: number; z: number; d: number }>(from: T[], apart: number, most: number) => { const kept: T[] = []; for (const s of from.sort((a, b) => a.d - b.d)) if (kept.length < most && kept.every((q) => Math.hypot(q.x - s.x, q.z - s.z) > apart)) kept.push(s); return kept; };
  const n = (v: number) => +v.toFixed(2);
  const windows = tower.panels.filter((p) => p.kind === 'window' && p.center[1] > y && p.center[1] < y + 3.2).map((p) => [n(p.center[0]), n(p.center[1]), n(p.center[2]), n(p.yaw), n(p.half[0])]);
  out[level] = { spots: pick(spots, 1.9, 16).map((s) => [n(s.x), y, n(s.z), n(s.yaw)]), hang: pick(hang, 2.6, 9).map((s) => [n(s.x), y, n(s.z), n(s.yaw)]), windows };
  console.log(level, 'spots', out[level].spots.length, 'hang', out[level].hang.length, 'windows', windows.length);
}
writeFileSync('src/client/stage/missions/09-floors.json', '{\n' + Object.entries(out).map(([k, v]) => `"${k}": ${JSON.stringify(v)}`).join(',\n') + '\n}\n');
