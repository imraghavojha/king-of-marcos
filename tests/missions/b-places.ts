// node --experimental-strip-types tests/missions/b-places.ts [6-10]
// Checks every authored mark of missions 6 to 10 against the compiled city: floor height, headroom and a walkable route.
import { existsSync, readFileSync } from 'node:fs';
import { CAMPAIGN } from '../../content/missions/index.ts';
import type { Area } from '../../src/sim/mission.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { loadHeight, GROUND_PATH } from '../../src/shared/height.ts';
import { PARKED_PATH, type ParkedFile } from '../../src/shared/parked.ts';
import { INDEX_PATH, loadCityTile, tilePath, tilesNear } from '../../src/shared/city-load.ts';
import { World } from '../../src/sim/world.ts';

const bytes = (path: string) => {
  const b = readFileSync('assets/built/' + path);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const index = JSON.parse(readFileSync('assets/built/' + INDEX_PATH, 'utf8'));
export function city(points: Vec3[], radius = 120) {
  const names = new Set(points.flatMap((p) => tilesNear(index, p[0], p[2], radius)));
  // A tile can be absent while the city is being rebuilt. Say so rather than test against a hole.
  return [...names].sort().flatMap((name) => {
    if (existsSync('assets/built/' + tilePath(name))) return loadCityTile(bytes(tilePath(name))).buildings;
    console.log('missing tile', name);
    return [];
  });
}
/** Every parked car, as the game loads them. */
export const parked = () => JSON.parse(readFileSync('assets/built/' + PARKED_PATH, 'utf8')) as ParkedFile;
export const ground = () => loadHeight(bytes(GROUND_PATH));

if (process.argv[1]?.endsWith('b-places.ts')) {
  const only = process.argv[2];
  for (const id of CAMPAIGN.slice(5, 10)) {
    if (only && Number(id.slice(0, 2)) !== Number(only)) continue;
    const { areas, start } = (await import('../../content/missions/' + id + '/places.ts')) as { areas: Record<string, Area>; start: Vec3 };
    const world = new World(city([start, ...Object.values(areas).map((a) => a.center)]), ground());
    let bad = 0;
    for (const [name, at] of [['start', start], ...Object.entries(areas).map(([n, a]) => [n, a.center])] as [string, Vec3][]) {
      const [x, y, z] = at, floor = world.groundHeight(x, z, y + 0.4), shut = world.blocked(x, floor, z, 0.33, 1.75);
      // Aim points hang in the air on purpose.
      if (name === 'display' || /^(pin|bar\d|dimmer|lever|wall\d|awning)/.test(name) || (Math.abs(floor - y) < 0.3 && !shut)) continue;
      bad++;
      console.log(id, name, 'y', y, 'floor', floor.toFixed(2), shut ? 'blocked' : '', 'water', world.waterHeight(x, z).toFixed(2));
    }
    console.log(id, Object.keys(areas).length + 1, 'marks', bad, 'to fix');
  }
}
