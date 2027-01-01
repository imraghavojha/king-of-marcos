import { missionFor, type Campaign } from '../../../content/missions/campaign.ts';
import type { CityIndex, CompiledBuilding, GroundCut } from '../../shared/city.ts';
import { cutGround, INDEX_PATH, loadCityTile, tilePath } from '../../shared/city-load.ts';
import { missionTiles } from '../../shared/mission-tiles.ts';
import { GROUND_PATH, loadHeight } from '../../shared/height.ts';
import { Course } from '../../shared/course.ts';
import { footing, newFooting } from '../../shared/footing.ts';
import { foresee } from '../../shared/blow.ts';
import { installUnder } from '../../shared/under.ts';
import { PARKED_PATH, type ParkedFile } from '../../shared/parked.ts';
import { PROPS_PATH, TRUNKS_PATH } from '../../shared/trunks.ts';
import { ghostsOf } from '../../sim/ghost-trunks.ts';
import type { SimEvent, Vec3 } from '../../shared/types.ts';
import type { Mission } from '../../sim/mission.ts';
import { appendStructures } from '../../sim/structures.ts';
import { beginSet } from '../../sim/stage-set.ts';
import { World } from '../../sim/world.ts';
import type { AssetStore, WorldQuery } from './context.ts';
import { releaseBytes } from './bytes.ts';

export interface Level {
  mission: Mission;
  cityIndex: CityIndex | null;
  ground: ArrayBufferLike | null;
  tiles: ArrayBufferLike[];
  parked: ParkedFile | null;
  trunks: ArrayBufferLike | null;
  props: ArrayBufferLike | null;
  /** Hills lowered to make room for hero interiors. */
  cuts: GroundCut[];
  world: World;
}

const optional = async <T>(what: string, load: Promise<T>): Promise<T | null> => load.catch((error) => { console.warn(`Playing without ${what}:`, error.message); return null; });
// Four bytes per panel avoids walking up to a quarter million objects on a checkpoint reset.
const undamaged = new WeakMap<World, Float32Array>();

/** The isolated solo worker only reads these bytes. Keep scratch state and damage private. */
function shared(bytes: ArrayBuffer): ArrayBufferLike {
  if (!globalThis.crossOriginIsolated || typeof SharedArrayBuffer === 'undefined') return bytes;
  const copy = new Uint8Array(new SharedArrayBuffer(bytes.byteLength));
  copy.set(new Uint8Array(bytes));
  releaseBytes(bytes);
  return copy.buffer;
}

/** Everything the simulation and the local prediction both need to agree on. */
export async function loadLevel(id: string, assets: AssetStore, campaign?: Campaign): Promise<Level> {
  const mission = await missionFor(id, campaign);
  const [ground, index, parked, trunks, props] = await Promise.all([
    optional('terrain', assets.buffer(GROUND_PATH).then(shared)),
    optional('buildings', assets.json<CityIndex>(INDEX_PATH)),
    optional('parked cars', assets.json<ParkedFile>(PARKED_PATH)),
    // The picture reads the same bytes later, so they are copied and never handed over.
    optional('solid trees', assets.buffer(TRUNKS_PATH).then((b) => b.slice(0))),
    optional('solid posts', assets.buffer(PROPS_PATH).then((b) => b.slice(0))),
  ]);
  const tiles = await Promise.all((index ? missionTiles(index, mission) : []).map((name) => assets.buffer(tilePath(name)).then(shared)));
  const buildings: CompiledBuilding[] = tiles.flatMap((tile) => loadCityTile(tile).buildings);
  const field = ground ? loadHeight(ground) : undefined, cuts = index?.cuts ?? [];
  if (field) cutGround(field, cuts);
  const world = new World(appendStructures(buildings, mission), field, mission.ladders);
  if (parked || mission.cars) world.installParked(parked, mission);
  if (trunks) world.installTrees(trunks, props ?? undefined, ghostsOf(mission.id), mission.felled);
  if (mission.course || mission.acts?.some((a) => a.big)) {
    const course = new Course(mission.course ?? {});
    world.install(course);
    foresee(course);
  }
  installUnder(world, mission);
  undamaged.set(world, world.hp.slice());
  beginSet(world, mission);
  return { mission, cityIndex: index, ground, tiles, parked, trunks, props, cuts, world };
}

/** Keeps the client's copy of the walls in step with the simulation. */
export function applyDamage(world: World, events: SimEvent[]) {
  for (const e of events) {
    if (e.type === 'walls') {
      const base = world.panelBase(e.building);
      if (base === undefined) continue;
      for (const [panels, up] of [[e.gone, false], [e.back, true]] as const) for (const p of panels) {
        world.hp[base + p] = up ? world.boxes[base + p].panel.health || 1 : 0;
        world.hiddenHp.delete(base + p);
      }
      world.revision++;
      continue;
    }
    if (e.type !== 'panelBreak' && e.type !== 'collapse') continue;
    const at = world.panelBase(e.building);
    if (at === undefined) continue;
    for (const panel of e.type === 'panelBreak' ? [e.panel] : e.panels) {
      world.hp[at + panel] = 0;
      if (world.hiddenHp.has(at + panel)) world.hiddenHp.set(at + panel, 0);
    }
    world.revision++;
  }
}

export function worldQuery(world: World): WorldQuery {
  const under = newFooting();
  return {
    groundHeight: (x, z) => world.groundHeight(x, z),
    floorBelow: (x, z, maxY, bare) => world.groundHeight(x, z, maxY, bare),
    drives: (x, y, z) => { const c = world.course; under.v[0] = under.v[1] = under.v[2] = 0; return c && footing(c, [x, y, z], c.now, under) && (under.v[0] || under.v[1] || under.v[2]) ? under.v : null; },
    bark: (o, d, far) => (world.trees && world.trees.ray(o[0], o[1], o[2], d[0], d[1], d[2], far) >= 0 ? world.trees.distance : far),
    raycast(origin, direction, maxDistance) {
      const hit = world.ray(...origin, ...direction, maxDistance), wall = world.distance, normal: Vec3 = [...world.normal];
      const ground = world.terrainRay(origin, direction, maxDistance), distance = Math.min(wall, ground);
      const piece = world.course?.ray(...origin, ...direction, Math.min(distance, maxDistance)) ?? -1;
      if (piece >= 0) {
        const { distance: d, normal, surface } = world.course!;
        return { point: [origin[0] + direction[0] * d, origin[1] + direction[1] * d, origin[2] + direction[2] * d], normal: [...normal] as Vec3, distance: d, surface, building: -1, panel: -1 };
      }
      const car = world.lot?.ray(...origin, ...direction, Math.min(distance, maxDistance));
      if (car) {
        const d = world.lot!.distance;
        return { point: [origin[0] + direction[0] * d, origin[1] + direction[1] * d, origin[2] + direction[2] * d], normal: [...world.lot!.normal] as Vec3, distance: d, surface: 'metal', building: -1, panel: -1 };
      }
      if (distance >= maxDistance) return null;
      const point: Vec3 = [origin[0] + direction[0] * distance, origin[1] + direction[1] * distance, origin[2] + direction[2] * distance];
      if (hit >= 0 && wall <= ground) return { point, normal, distance, surface: world.boxes[hit].panel.surface, building: world.boxes[hit].b, panel: world.boxes[hit].id };
      return { point, normal: [0, 1, 0], distance, surface: world.ground?.surfaceAt(point[0], point[2]) ?? 'asphalt', building: -1, panel: -1 };
    },
  };
}

export function resetWorld(world: World, broken: Record<number, number[]>) {
  world.hiddenHp.clear();
  const initial = undamaged.get(world);
  if (initial) world.hp.set(initial);
  else world.boxes.forEach((box, i) => { world.hp[i] = box.panel.health; });
  for (const [building, panels] of Object.entries(broken)) {
    const base = world.panelBase(Number(building));
    if (base !== undefined) for (const panel of panels) world.hp[base + panel] = 0;
  }
  world.revision++;
}
