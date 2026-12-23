// How often can nobody reach a player? Samples places a man can stand near the two scenes and asks the flow field.
import { readFileSync } from 'node:fs';
import { World } from '../../../src/sim/world.ts';
import { Flow } from '../../../src/sim/navigation.ts';
import { cutGround, INDEX_PATH, loadCityTile, tilePath } from '../../../src/shared/city-load.ts';
import { GROUND_PATH, loadHeight } from '../../../src/shared/height.ts';
import { missionTiles } from '../../../src/shared/mission-tiles.ts';
import { places, scene, groups } from './scenes.ts';
const root = 'assets/built/', bytes = (p: string) => Uint8Array.from(readFileSync(root + p)).buffer, city = JSON.parse(readFileSync(root + INDEX_PATH, 'utf8'));
for (const place of Object.keys(places) as (keyof typeof places)[]) {
  const mission = scene(place, groups.map((g) => g.units.map(() => places[place].start))), ground = loadHeight(bytes(GROUND_PATH));
  cutGround(ground, city.cuts ?? []);
  const w = new World(missionTiles(city, mission).flatMap((t) => loadCityTile(bytes(tilePath(t))).buildings), ground), [x, y, z] = places[place].start, flow = new Flow();
  let n = 0, shut = 0, ms = 0;
  const why: Record<string, number> = {};
  for (let i = 0; i < 700; i++) {
    const a = i * 2.39996, r = 1.7 * Math.sqrt(i), X = x + r * Math.cos(a), Z = z + r * Math.sin(a), Y = w.groundHeight(X, Z, y + 2);
    if (Math.abs(Y - y) > 3 || w.blocked(X, Y, Z, 0.31, 1.75)) continue;
    const t = performance.now(); flow.update(w, X, Y, Z); flow.layers?.expand(); ms += performance.now() - t;
    let reached = 0; for (const c of flow.cost) if (c >= 0) reached++;
    n++;
    if (reached < 400) {
      shut++;
      const cols = w.columns!, k = cols.get(w, Math.floor(X) + 0.5, Math.floor(Z) + 0.5), roof = w.ray(X, Y + 1.8, Z, 0, 1, 0, 30) >= 0;
      const kind = `${cols.match(k, Y, 1.1) < 0 ? 'start in a wall' : 'pocket'}, ${reached < 10 ? '<10' : reached < 60 ? '<60' : '<400'}, ${roof ? 'indoors' : 'open'}`;
      why[kind] = (why[kind] ?? 0) + 1;
      if (process.argv.includes('-v')) console.log(kind, X.toFixed(1), Y.toFixed(1), Z.toFixed(1), reached);
    }
  }
  console.log(place, { sampled: n, unreachable: shut, share: +(shut / n).toFixed(3), msPerFlood: +(ms / n).toFixed(2), why });
}
