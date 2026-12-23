// tools/heavy.sh node --experimental-strip-types tests/sim/campaign.ts [1,2,...] [--control]
import { readFileSync } from 'node:fs';
import { Game } from '../../src/sim/index.ts';
import { missionTiles } from '../../src/shared/mission-tiles.ts';
import { type CityIndex } from '../../src/shared/city.ts';
import { loadCityTile, cutGround, INDEX_PATH, tilePath } from '../../src/shared/city-load.ts';
import { loadHeight, GROUND_PATH } from '../../src/shared/height.ts';
import { PARKED_PATH } from '../../src/shared/parked.ts';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';
import { pilot as opening } from '../missions/opening-pilot.ts';
import { pilot as middle } from '../missions/b-pilot.ts';
import { plans } from '../missions/b-plans.ts';
import { pilot as closing } from '../missions/c-pilot.ts';
import { navigator } from '../missions/c-path.ts';
import { config } from './arenas.ts';
const bytes = (path: string) => {
  const b = readFileSync('assets/built/' + path);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer;
};
const cityIndex: CityIndex = JSON.parse(readFileSync('assets/built/' + INDEX_PATH, 'utf8'));
const parked = JSON.parse(readFileSync('assets/built/' + PARKED_PATH, 'utf8'));
const control = process.argv.includes('--control'),
  only = process.argv
    .slice(2)
    .find((arg) => /^\d+(,\d+)*$/.test(arg))
    ?.split(',')
    .map(Number);
const seed = Number(process.env.SEED ?? 1);
for (const id of CAMPAIGN) {
  const n = Number(id.slice(0, 2));
  if (only && !only.includes(n)) continue;
  const mission = await loadMission(id);
  const buildings = missionTiles(cityIndex, mission).flatMap((name) => loadCityTile(bytes(tilePath(name))).buildings);
  if (control)
    for (const b of buildings)
      for (const p of b.panels) {
        delete p.furniture;
        delete p.furnishing;
      }
  for (const skill of process.env.SKILL ? [Number(process.env.SKILL)] : [1, 0]) {
    const ground = loadHeight(bytes(GROUND_PATH));
    cutGround(ground, cityIndex.cuts);
    const g = new Game(
      { ...config(seed), mission: id },
      { mission, buildings, ground, cityIndex, parked: process.argv.includes('--no-lot') ? undefined : parked },
    );
    const bot = n > 10 ? closing(mission, skill, seed, true, g.world, navigator(g.world)) : undefined;
    const drive = bot
      ? bot.input
      : n < 6
        ? opening(mission, skill, seed, g.world)
        : middle(mission, plans[n], skill, seed, g.world);
    let s = g.tick().snapshot,
      last = '',
      since = 0,
      t = 1,
      downs = 0,
      retries = 0,
      shots = 0;
    const began = performance.now();
    for (; t < 1650 * 30 && s.objective && retries < 4; t++) {
      if (s.objective.id !== last) {
        since = t;
        last = s.objective.id;
      }
      if (t - since > 30 * 240 || (t % 300 === 0 && performance.now() - began > 45000)) break;
      g.input(0, drive(s, 0));
      const step = g.tick();
      s = step.snapshot;
      for (const e of step.events) {
        if (e.type === 'playerDowned') downs++;
        if (e.type === 'shot') shots++;
        if (e.type === 'mission') {
          bot?.signal(e.phase);
          if (e.phase === 'restore') retries++;
        }
      }
    }
    console.log(
      JSON.stringify({
        n,
        skill,
        sec: Math.round(t / 30),
        downs,
        retries,
        shots,
        stopped: s.objective?.id ?? null,
        at: s.players[0].position.map((v) => +v.toFixed(1)),
      }),
    );
  }
}
