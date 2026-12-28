import { resumeSlot, writeSlot, type SoloChoice } from './solo-save.ts';
import { missionFor, record } from '../../../content/missions/campaign.ts';
import { createSim, type Game } from '../../sim/index.ts';
import { cutGround } from '../../shared/city-load.ts';
import type { CityIndex, GroundCut } from '../../shared/city.ts';
import { loadHeight } from '../../shared/height.ts';
import type { ParkedFile } from '../../shared/parked.ts';
import type { InputFrame, SessionConfig, SoldierView } from '../../shared/types.ts';

export type ToSolo = { type: 'start'; save?: 'new' | 'resume'; config: SessionConfig; ground: ArrayBufferLike | null; tiles: ArrayBufferLike[]; parked: ParkedFile | null; trunks: ArrayBufferLike | null; props: ArrayBufferLike | null; cityIndex: CityIndex | null; cuts: GroundCut[] } | { type: 'input'; player: number; frame: InputFrame };

let sim: Game | null = null;
let saving: SessionConfig | undefined;
let choices: SoloChoice[] = [];
const cannotSave = (error: unknown) => { console.error('Could not save solo progress', error); postMessage({ type: 'save-error' }); };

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
    saving = data.save ? data.config : undefined;
    if (data.save === 'resume') {
      const slot = await resumeSlot(data.config);
      if (!slot) throw Error('This checkpoint belongs to another version of the game.');
      sim.resumeFrom(slot.checkpoint);
      choices = slot.choices;
      const { guns, slot: selected } = sim.s.kit[0];
      postMessage({ type: 'ready', resumed: { choices, guns, selected, yaw: sim.s.players[0].yaw } });
    } else postMessage({ type: 'ready' });
    return;
  }
  if (!sim) return;
  // One step per input: the simulation and the screen can never drift apart, and pausing is just not sending.
  sim.input(data.player, data.frame);
  const { snapshot, events } = sim.tick(), transfer: ArrayBuffer[] = [];
  if (saving) {
    let finished = false;
    for (const event of events) if (event.type === 'mission') {
      if (event.phase === 'restore') choices = choices.filter(choice => choice.tick <= snapshot.tick);
      else if (event.phase === 'complete') finished = true;
      else if (Object.keys(record({}, event.phase)).length) choices.push({ signal: event.phase, tick: snapshot.tick });
    }
    if (finished) {
      void writeSlot(saving, null).catch(cannotSave);
      saving = undefined;
    } else if (sim.s.acts.lastSave === sim.s.time || (sim.s.time === 90 && !sim.s.acts.lastSave && !sim.s.retry)) {
      void writeSlot(saving, { checkpoint: sim.save(), choices: choices.slice() }).catch(cannotSave);
    }
  }
  let broken: Record<number, number[]> | undefined;
  // Back at a checkpoint: say which walls are down now, so the screen can put the others back.
  if (events.some((e) => e.type === 'mission' && e.phase === 'restore')) {
    broken = {};
    for (const [i, box] of sim.world.boxes.entries()) if (sim.world.broken(i)) (broken[box.b] ??= []).push(box.id);
  }
  postMessage({ type: 'tick', snapshot: { ...snapshot, soldiers: trim(snapshot.soldiers, transfer) }, events, broken }, { transfer });
};
