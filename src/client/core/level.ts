import { loadMission } from '../../../content/missions/index.ts';
import type { CityIndex, CompiledBuilding } from '../../shared/city.ts';
import { INDEX_PATH, loadCityIndex, loadCityTile, tilePath, tilesNear } from '../../shared/city-load.ts';
import { GROUND_PATH, loadHeight } from '../../shared/height.ts';
import type { SimEvent, Vec3 } from '../../shared/types.ts';
import type { Mission } from '../../sim/mission.ts';
import { World } from '../../sim/world.ts';
import type { AssetStore, WorldQuery } from './context.ts';

export interface Level {
  mission: Mission;
  ground: ArrayBuffer | null;
  tiles: ArrayBuffer[];
  world: World;
}

const optional = async <T>(what: string, load: Promise<T>): Promise<T | null> => load.catch((error) => { console.warn(`Playing without ${what}:`, error.message); return null; });

/** Everything the simulation and the local prediction both need to agree on. */
export async function loadLevel(id: string, assets: AssetStore): Promise<Level> {
  const mission = await loadMission(id);
  const [ground, index] = await Promise.all([
    optional('terrain', assets.buffer(GROUND_PATH)),
    optional('buildings', assets.json<CityIndex>(INDEX_PATH)),
  ]);
  const names = new Set<string>();
  if (index) {
    const city = loadCityIndex(index), near = (at: Vec3, r: number) => { for (const t of tilesNear(city, at[0], at[2], r)) names.add(t); };
    near(mission.start, 160);
    for (const area of Object.values(mission.areas)) near(area.center, area.radius + 120);
  }
  const tiles = await Promise.all([...names].sort().map((name) => assets.buffer(tilePath(name))));
  const buildings: CompiledBuilding[] = tiles.flatMap((tile) => loadCityTile(tile).buildings);
  return { mission, ground, tiles, world: new World(buildings, ground ? loadHeight(ground) : undefined, mission.ladders) };
}

/** Keeps the client's copy of the walls in step with the simulation. */
export function applyDamage(world: World, events: SimEvent[]) {
  const base = (building: number) => world.boxes.find((box) => box.b === building)?.base;
  for (const e of events) {
    if (e.type !== 'panelBreak' && e.type !== 'collapse') continue;
    const at = base(e.building);
    if (at === undefined) continue;
    for (const panel of e.type === 'panelBreak' ? [e.panel] : e.panels) world.hp[at + panel] = 0;
    world.revision++;
  }
}

export function worldQuery(world: World): WorldQuery {
  return {
    groundHeight: (x, z) => world.groundHeight(x, z),
    raycast(origin, direction, maxDistance) {
      const hit = world.ray(...origin, ...direction, maxDistance), wall = world.distance, normal: Vec3 = [...world.normal];
      const ground = world.terrainRay(origin, direction, maxDistance), distance = Math.min(wall, ground);
      if (distance >= maxDistance) return null;
      const point: Vec3 = [origin[0] + direction[0] * distance, origin[1] + direction[1] * distance, origin[2] + direction[2] * distance];
      if (hit >= 0 && wall <= ground) return { point, normal, distance, surface: world.boxes[hit].panel.surface, building: world.boxes[hit].b, panel: world.boxes[hit].id };
      return { point, normal: [0, 1, 0], distance, surface: world.ground?.surfaceAt(point[0], point[2]) ?? 'asphalt', building: -1, panel: -1 };
    },
  };
}

export function resetWorld(world: World, broken: Record<number, number[]>) {
  const bases = new Map(world.boxes.map((box) => [box.b, box.base]));
  world.boxes.forEach((box, i) => { world.hp[i] = box.panel.health; });
  for (const [building, panels] of Object.entries(broken)) {
    const base = bases.get(Number(building));
    if (base !== undefined) for (const panel of panels) world.hp[base + panel] = 0;
  }
  world.revision++;
}
