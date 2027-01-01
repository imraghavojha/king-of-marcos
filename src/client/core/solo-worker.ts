import { resumeSlot, writeSlot, type SoloChoice } from './solo-save.ts';
import { missionFor, record } from '../../../content/missions/campaign.ts';
import { createSim, type Game } from '../../sim/index.ts';
import { carried } from '../../shared/decisions.ts';
import { actOf, goOn } from '../../sim/start-at.ts';
import { cutGround } from '../../shared/city-load.ts';
import type { CityIndex, GroundCut } from '../../shared/city.ts';
import { loadHeight } from '../../shared/height.ts';
import type { ParkedFile } from '../../shared/parked.ts';
import type { InputFrame, SessionConfig, SoldierView } from '../../shared/types.ts';

export type ToSolo = { type: 'save' } | { type: 'again' } | { type: 'start'; save?: 'new' | 'resume'; config: SessionConfig; ground: ArrayBufferLike | null; tiles: ArrayBufferLike[]; parked: ParkedFile | null; trunks: ArrayBufferLike | null; props: ArrayBufferLike | null; cityIndex: CityIndex | null; cuts: GroundCut[] } | { type: 'input'; player: number; frame: InputFrame };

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

self.onmessage = ({ data }: MessageEvent<ToSolo>) => {
  // What an async listener throws is told to nobody, and the picture of the mission would load for ever.
  if (data.type === 'start') { start(data).catch((error) => { console.error('The mission could not begin:', error); postMessage({ type: 'failed', message: String(error?.message ?? error) }); }); return; }
  if (!sim) return;
  // Back to the last checkpoint because he wants to. The next step does it, as after a fall.
  if (data.type === 'again') { if (sim.savedCheckpoint()) sim.s.retry = true; return; }
  if (data.type === 'save') {
    const done = () => postMessage({ type: 'flushed' });
    if (!saving || !sim.s.objective || sim.s.retry || !sim.s.players.some(p => p.health > 0)) { done(); return; }
    try {
      const slot = { checkpoint: sim.copy(), retry: sim.savedCheckpoint(), choices: choices.slice() };
      void writeSlot(saving, slot, actOf(sim.mission,sim.s.step))
        .then(() => postMessage({ type: 'saved' }), cannotSave).finally(done);
    } catch (error) { cannotSave(error); done(); }
    return;
  }
  // Every step is answered. The picture waits for the answer, and one that never comes would stop it for good.
  try { step(sim, data); } catch (error) {
    if (!failed++) console.error('A step failed, the game goes on:', error);
    postMessage({ type: 'skipped' });
  }
};
// The engine takes a moment to begin, and what is sent before somebody listens is lost.
postMessage({ type: 'listening' });
let failed = 0;

async function start(data: Extract<ToSolo, { type: 'start' }>) {
  const mission = await missionFor(data.config.mission, data.config.campaign);
  const ground = data.ground ? loadHeight(data.ground) : undefined;
  // Shared height bytes already contain the cuts applied before postMessage.
  if (ground && data.ground instanceof ArrayBuffer) cutGround(ground, data.cuts);
  const make = async () => { const game = await createSim(data.config, { mission, ground, cityIndex: data.cityIndex ?? undefined, tiles: data.tiles, parked: data.parked ?? undefined, trunks: data.trunks ?? undefined, props: data.props ?? undefined }); game.forgiving = true; return game; };
  let game = await make();
  if (data.save !== 'resume') { sim = game; saving = data.save ? data.config : undefined; postMessage({ type: 'ready' }); return; }
  const saved = await resumeSlot(data.config), on = await goOn(game, make, saved);
  game = on.game;
  // In a game that begins again its clock does too, and what was decided stays decided.
  choices = on.whole ? saved.choices : carried(saved.choices);
  const { guns, slot: selected } = game.s.kit[0], me = game.s.players[0], to = on.whole ? null : game.s.objective?.target;
  if (to && Math.hypot(to[0] - me.position[0], to[2] - me.position[2]) > 3) me.yaw = Math.atan2(me.position[0] - to[0], me.position[2] - to[2]);
  sim = game;
  saving = data.config;
  postMessage({ type: 'ready', resumed: { choices, guns, selected, yaw: me.yaw } });
}

/** One step per input: the simulation and the screen can never drift apart, and pausing is just not sending. */
function step(sim: Game, data: Extract<ToSolo, { type: 'input' }>) {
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
    } else if (sim.s.acts.lastSave === sim.s.time || (sim.s.time === 90 && !sim.s.acts.lastSave && !sim.s.retry && sim.s.players.every(p => p.health > 0))) {
      void writeSlot(saving, { checkpoint: sim.copy(), retry: sim.s.acts.lastSave ? undefined : sim.savedCheckpoint(), choices: choices.slice() }, actOf(sim.mission, sim.s.step)).then(() => postMessage({ type: 'saved' }), cannotSave);
    }
  }
  let broken: Record<number, number[]> | undefined;
  // Back at a checkpoint: say which walls are down now, so the screen can put the others back.
  if (events.some((e) => e.type === 'mission' && e.phase === 'restore')) {
    broken = {};
    for (const [i, box] of sim.world.boxes.entries()) if (sim.world.broken(i)) (broken[box.b] ??= []).push(box.id);
  }
  postMessage({ type: 'tick', snapshot: { ...snapshot, soldiers: trim(snapshot.soldiers, transfer) }, events, broken }, { transfer });
}
