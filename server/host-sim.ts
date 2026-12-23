import { existsSync, readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import type { CityIndex } from '../src/shared/city.ts';
import { INDEX_PATH, tilePath } from '../src/shared/city-load.ts';
import { GROUND_PATH } from '../src/shared/height.ts';
import { createSim, registerMission, type Mission } from '../src/sim/index.ts';
import type { RewindSource, SimFactory } from './sim-contract.ts';

const MISSIONS = new URL('../content/missions/', import.meta.url), BUILT = new URL('../assets/built/', import.meta.url);

/** Folder names under content/missions. */
export function listMissions(): Set<string> {
  if (!existsSync(MISSIONS)) return new Set();
  return new Set(readdirSync(MISSIONS, { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(new URL(`${d.name}/index.ts`, MISSIONS))).map((d) => d.name));
}

async function built(path: string): Promise<ArrayBuffer | null> {
  const data = await readFile(new URL(path, BUILT)).catch((e) => { if (e.code === 'ENOENT') return null; throw e; });
  return data && (data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer);
}

/** The one place that knows how the game's simulation is started on a server. */
export const createHostedSim: SimFactory = async (config) => {
  if (listMissions().has(config.mission)) registerMission((await import(new URL(`${config.mission}/index.ts`, MISSIONS).href)).default as Mission);
  const [ground, index] = await Promise.all([built(GROUND_PATH), built(INDEX_PATH)]);
  const names = index ? [...new Set((JSON.parse(new TextDecoder().decode(index)) as CityIndex).buildings.map((b) => b.tile))] : [];
  const tiles = (await Promise.all(names.map((name) => built(tilePath(name))))).filter((t) => t !== null);
  if (tiles.length !== names.length) throw new Error('City tiles are missing from assets/built');
  const game = await createSim(config, { tiles, ground: ground ?? undefined });

  return {
    input: (id, frame) => game.input(id, frame),
    join: (member) => game.join(member),
    leave: (id) => game.leave(id),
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
      game.world.boxes.forEach((box, i) => { if (game.world.hp[i] <= 0) (out[box.b] ??= []).push(box.id); });
      return out;
    },
  };
};
