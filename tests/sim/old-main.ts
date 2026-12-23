// Isolate co-op contacts at the attic threshold and the windy roof. This
// fixture starts at each approach, never moving the players during the test.
import { Game } from '../../src/sim/index.ts';
import { loadMission } from '../../content/missions/index.ts';
import { pilot } from '../missions/c-pilot.ts';
import { navigator } from '../missions/c-path.ts';
import { loadCityTile, tilePath, cutGround, INDEX_PATH } from '../../src/shared/city-load.ts';
import { GROUND_PATH, loadHeight } from '../../src/shared/height.ts';
import { config } from './arenas.ts';
import { readFileSync } from 'node:fs';
const get = (p: string) => {
  const b = readFileSync('assets/built/' + p);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const ground = loadHeight(get(GROUND_PATH));
cutGround(ground, JSON.parse(readFileSync('assets/built/' + INDEX_PATH, 'utf8')).cuts);
const buildings = loadCityTile(get(tilePath('-1_-1'))).buildings;
const m = await loadMission('16-first-day');
for (const [beat, key, limit] of [
  ['Take the attic stair', 'lecture', 420],
  ['Bring the standard east', 'westRail', 2300],
] as const) {
  const goal = m.objectives.find((o) => o.id === beat)!;
  const start = m.areas[key].center;
  const mission = { ...m, start, setup: [], objectives: [goal, { id: 'Lower your weapon', kind: 'script' as const }] };
  const g = new Game(config(1, 4), { mission, ground, buildings, capacity: 64 });
  const bot = pilot(mission, 0, 1, true, g.world, navigator(g.world));
  let s = g.tick().snapshot;
  const began = performance.now();
  for (let t = 0; t < limit && s.objective?.id === beat; t++) {
    for (let i = 0; i < 4; i++) g.input(i, bot.input(s, i));
    const result = g.tick();
    s = result.snapshot;
    for (const event of result.events) if (event.type === 'mission') bot.signal(event.phase);
  }
  console.log(
    beat,
    s.tick,
    s.objective?.id,
    g.s.counters.tack,
    s.players.map((p) => p.position.map((v) => +v.toFixed(2))),
    Math.round(performance.now() - began),
  );
  if (s.objective?.id === beat) process.exitCode = 1;
}
