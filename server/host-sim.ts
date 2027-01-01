import { packedAssets } from './packed-assets.ts';
import { existsSync, readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import type { CityIndex } from '../src/shared/city.ts';
import { cutGround, INDEX_PATH, tilePath } from '../src/shared/city-load.ts';
import { GROUND_PATH, loadHeight } from '../src/shared/height.ts';
import { missionTiles } from '../src/shared/mission-tiles.ts';
import { PARKED_PATH, type ParkedFile } from '../src/shared/parked.ts';
import { PROPS_PATH, TRUNKS_PATH } from '../src/shared/trunks.ts';
import { createSim, type Game } from '../src/sim/index.ts';
import { actOf, resumeWhole, startSavedAct } from '../src/sim/start-at.ts';
import type { SessionConfig } from '../src/shared/types.ts';
import { missionFor } from '../content/missions/campaign.ts';
import type { HostedSim, RewindSource, SimFactory } from './sim-contract.ts';

const MISSIONS = new URL('../content/missions/', import.meta.url), BUILT = new URL('../assets/built/', import.meta.url);

/** Folder names under content/missions. */
export function listMissions(): Set<string> {
  if (!existsSync(MISSIONS)) return new Set();
  return new Set(readdirSync(MISSIONS, { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(new URL(`${d.name}/index.ts`, MISSIONS))).map((d) => d.name));
}

const packed = process.env.GAME_PACKS ? packedAssets(process.env.GAME_PACKS) : null;
async function built(path: string): Promise<ArrayBuffer | null> {
  if (packed) return packed(path);
  const data = await readFile(new URL(path, BUILT)).catch((e) => { if (e.code === 'ENOENT') return null; throw e; });
  return data && (data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer);
}

/** The one place that knows how the game's simulation is started on a server. */
export const createHostedSim: SimFactory = async (config) => hosted(await loadGame(config));

export async function loadGame(config: SessionConfig): Promise<Game> {
  const mission = await missionFor(config.mission, config.campaign);
  const [heights, indexFile, lot, trunks, props] = await Promise.all([built(GROUND_PATH), built(INDEX_PATH), built(PARKED_PATH), built(TRUNKS_PATH), built(PROPS_PATH)]);
  // Everybody's own machine knows the trees. A server that does not would pull people back at every trunk.
  if (!trunks || !props) console.warn(`The simulation runs without ${trunks ? 'posts' : 'trees'}: a file under assets/built is missing`);
  const parked = lot ? (JSON.parse(new TextDecoder().decode(lot)) as ParkedFile) : undefined;
  const index = indexFile ? (JSON.parse(new TextDecoder().decode(indexFile)) as CityIndex) : null, ground = heights ? loadHeight(heights) : undefined;
  if (ground) cutGround(ground, index?.cuts);
  const names = index ? missionTiles(index, mission) : [];
  const found = await Promise.all(names.map((name) => built(tilePath(name)))), gone = names.filter((_, i) => !found[i]);
  if (gone.length) throw new Error(`City tiles are missing from assets/built: ${gone.slice(0, 5).join(', ')}`);
  const tiles = found.filter((t) => t !== null);
  return await createSim(config, { mission, tiles, ground, parked, trunks: trunks ?? undefined, props: props ?? undefined, cityIndex: index ?? undefined });
}

/** What a room needs from a game. */
export function hosted(game: Game): HostedSim {
  // People play here: one mistake may not end the evening of four of them.
  game.forgiving = true;
  return {
    savedCheckpoint: () => game.savedCheckpoint(),
    loadCheckpoint: point => resumeWhole(game, point),
    act: () => actOf(game.mission, game.s.step),
    startAt: act => startSavedAct(game, act),
    input: (id, frame, moves) => game.input(id, frame, moves),
    join: (member) => game.join(member),
    leave: (id) => game.leave(id),
    away: (id) => game.away(id),
    comeBack: (id) => game.comeBack(id),
    tick() {
      const { snapshot, events } = game.tick();
      // The sim keeps private working values on its vehicles. They change every tick and nobody else reads them.
      const vehicles = snapshot.vehicles.map(({ tag: _, yaw: _y, speed: _s, ...v }: typeof snapshot.vehicles[number] & { tag?: string; yaw?: number; speed?: number }) => v);
      return { snapshot: { ...snapshot, vehicles }, events };
    },
    set lag(source: RewindSource | null) { game.lag = source; },
    get viewDistance() { return game.viewDistance; },
    broken() {
      const out: Record<number, number[]> = {};
      game.world.boxes.forEach((box, i) => { if (game.world.broken(i)) (out[box.b] ??= []).push(box.id); });
      return out;
    },
  };
}
