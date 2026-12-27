import { missionFor } from '../../../content/missions/campaign.ts';
import { createSim, type Game } from '../../sim/index.ts';
import { cutGround } from '../../shared/city-load.ts';
import type { CityIndex, GroundCut } from '../../shared/city.ts';
import { loadHeight } from '../../shared/height.ts';
import type { ParkedFile } from '../../shared/parked.ts';
import type { InputFrame, SessionConfig, SoldierView } from '../../shared/types.ts';

export type ToSolo = { type: 'start'; config: SessionConfig; ground: ArrayBufferLike | null; tiles: ArrayBufferLike[]; parked: ParkedFile | null; trunks: ArrayBufferLike | null; props: ArrayBufferLike | null; cityIndex: CityIndex | null; cuts: GroundCut[] } | { type: 'input'; player: number; frame: InputFrame };

let sim: Game | null = null;

/** Copies only the soldiers that exist, and hands the memory over instead of copying it twice. */
function trim(view: SoldierView, transfer: ArrayBuffer[]): SoldierView {
  const out: Record<string, unknown> = { count: view.count };
  for (const [key, value] of Object.entries(view)) if (ArrayBuffer.isView(value)) {
    const part = (value as Uint8Array).slice(0, view.count);
    out[key] = part;
    transfer.push(part.buffer);
  }
  return out as unknown as SoldierView;
}

self.onmessage = async ({ data }: MessageEvent<ToSolo>) => {
  if (data.type === 'start') {
    const mission = await missionFor(data.config.mission, data.config.campaign);
    const ground = data.ground ? loadHeight(data.ground) : undefined;
    // Shared height bytes already contain the cuts applied before postMessage.
    if (ground && data.ground instanceof ArrayBuffer) cutGround(ground, data.cuts);
    sim = await createSim(data.config, { mission, ground, cityIndex: data.cityIndex ?? undefined, tiles: data.tiles, parked: data.parked ?? undefined, trunks: data.trunks ?? undefined, props: data.props ?? undefined });
    postMessage({ type: 'ready' });
    return;
  }
  if (!sim) return;
  // One step per input: the simulation and the screen can never drift apart, and pausing is just not sending.
  sim.input(data.player, data.frame);
  const { snapshot, events } = sim.tick(), transfer: ArrayBuffer[] = [];
  let broken: Record<number, number[]> | undefined;
  // Back at a checkpoint: say which walls are down now, so the screen can put the others back.
  if (events.some((e) => e.type === 'mission' && e.phase === 'restore')) {
    broken = {};
    for (const [i, box] of sim.world.boxes.entries()) if (sim.world.broken(i)) (broken[box.b] ??= []).push(box.id);
  }
  postMessage({ type: 'tick', snapshot: { ...snapshot, soldiers: trim(snapshot.soldiers, transfer) }, events, broken }, { transfer });
};
