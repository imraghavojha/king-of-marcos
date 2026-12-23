// The real level for mission 1 without a browser: terrain, buildings, parked cars.
import { readFileSync } from 'node:fs';
import { loadHeight, GROUND_PATH } from '../../../src/shared/height.ts';
import { INDEX_PATH, loadCityTile, tilePath, cutGround } from '../../../src/shared/city-load.ts';
import { missionTiles } from '../../../src/shared/mission-tiles.ts';
import { PARKED_PATH } from '../../../src/shared/parked.ts';
import type { Mission } from '../../../src/sim/mission.ts';

const read = (path: string) => readFileSync('assets/built/' + path);
export function level(mission: Pick<Mission, 'start' | 'areas'>) {
  const cityIndex = JSON.parse(read(INDEX_PATH).toString());
  const ground = loadHeight(Uint8Array.from(read(GROUND_PATH)).buffer);
  cutGround(ground, cityIndex.cuts ?? []);
  const buildings = missionTiles(cityIndex, mission).flatMap((name) => {
    const d = read(tilePath(name));
    return loadCityTile(d.buffer.slice(d.byteOffset, d.byteOffset + d.length) as ArrayBuffer).buildings;
  });
  return { cityIndex, ground, buildings, parked: JSON.parse(read(PARKED_PATH).toString()) };
}
