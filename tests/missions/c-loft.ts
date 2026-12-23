// Regression for the upper ring around the northwest spiral. A shove here
// used to strand the pilot one level above the only way to the steel walk.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Game } from '../../src/sim/index.ts';
import { loadCityTile } from '../../src/shared/city-load.ts';
import { loadHeight } from '../../src/shared/height.ts';
import main from '../../content/missions/16-first-day/index.ts';
import { pilot } from './c-pilot.ts';
import { navigator } from './c-path.ts';
import type { Vec3 } from '../../src/shared/types.ts';

const file = (p: string) => readFileSync('assets/built/city/' + p).buffer;
const ground = loadHeight(file('ground/height.bin'));
const buildings = loadCityTile(file('buildings/tiles/-1_-1.bin')).buildings;
const locations: Vec3[] = [
  [-21.77013095504114, 14.41015625, -15.231165744888587],
  [-25.95, 15.14, -17.8],
  main.areas.riserThree.center,
  main.areas.returnCord.center,
];
for (const location of locations) {
  const g = new Game(
    { mission: main.id, seed: 3, players: [{ id: 0, character: 'raghav', name: '' }] },
    { mission: main, ground, buildings, capacity: 3000 },
  );
  g.runtime.begin(main.objectives.findIndex((o) => o.id === 'Cross the catwalk'));
  const p = g.s.players[0];
  p.position = [...location];
  p.position[1] = g.world.groundHeight(location[0], location[2], location[1] + 0.46);
  const bot = pilot(main, 1, 3, true, g.world, navigator(g.world));
  let s = g.tick().snapshot;
  for (let i = 0; i < 1200 && s.objective?.id === 'Cross the catwalk'; i++) {
    if (process.argv.includes('trace') && i % 50 === 0) console.log(i, p.position.map((n) => n.toFixed(2)).join(' '));
    g.input(0, bot.input(s, 0));
    s = g.tick().snapshot;
  }
  console.log(location, s.objective?.id, s.tick);
  assert.equal(s.objective?.id, 'Loose the southeast line');
}
