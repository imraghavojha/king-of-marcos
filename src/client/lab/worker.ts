import { missionFor } from '../../../content/missions/campaign.ts';
import { cutGround } from '../../shared/city-load.ts';
import type { CityIndex, GroundCut } from '../../shared/city.ts';
import { loadHeight } from '../../shared/height.ts';
import type { ParkedFile } from '../../shared/parked.ts';
import type { InputFrame, SimEvent, Snapshot, SoldierView } from '../../shared/types.ts';
import type { Mission, SimOptions } from '../../sim/index.ts';
import { inside, type Inside } from '../../lab/adapter.ts';
import { steadyMath } from '../../lab/math.ts';
import { Player, Session, type Command, type Recipe, type Recording } from '../../lab/session.ts';

export type ToLab =
  | { type: 'start'; recipe: Recipe; replay: Recording | null; from: number; ground: ArrayBufferLike | null; tiles: ArrayBufferLike[]; parked: ParkedFile | null; trunks: ArrayBufferLike | null; props: ArrayBufferLike | null; cityIndex: CityIndex | null; cuts: GroundCut[] }
  | { type: 'input'; frame: InputFrame; look: [number, number] }
  | { type: 'command'; command: Command }
  | { type: 'again'; recipe: Recipe }
  | { type: 'live' }
  | { type: 'watch'; on: boolean }
  | { type: 'report'; build: string };
export type FromLab =
  | { type: 'listening' }
  | { type: 'ready' }
  | { type: 'failed'; message: string }
  | { type: 'loading'; done: number }
  | { type: 'tick'; snapshot: Snapshot; events: SimEvent[]; broken?: Record<number, number[]>; tick: number; apart: number | null }
  | { type: 'inside'; inside: Inside }
  | { type: 'report'; recording: Recording; snapshot: Snapshot };

steadyMath();
const say = (message: FromLab, transfer: ArrayBuffer[] = []) => postMessage(message, { transfer });
let build: (recipe: Recipe) => SimOptions & { mission: Mission };
let session: Session, player: Player | null = null, fresh = false, watching = false;
let last: Snapshot;

function trim(view: SoldierView, transfer: ArrayBuffer[]): SoldierView {
  const out: Record<string, unknown> = { count: view.count };
  for (const [key, value] of Object.entries(view)) if (ArrayBuffer.isView(value)) {
    const part = (value as Uint8Array).slice(0, view.count);
    out[key] = part;
    transfer.push(part.buffer);
  }
  return out as unknown as SoldierView;
}
const broken = () => {
  const out: Record<number, number[]> = {};
  for (const [i, box] of session.game.world.boxes.entries()) if (session.game.world.broken(i)) (out[box.b] ??= []).push(box.id);
  return out;
};

self.onmessage = async ({ data }: MessageEvent<ToLab>) => {
  try { await handle(data); } catch (error) { say({ type: 'failed', message: error instanceof Error ? error.stack ?? error.message : String(error) }); }
};

// Rapier initializes asynchronously before this module installs its message handler.
say({ type: 'listening' });

async function handle(data: ToLab) {
  if (data.type === 'start') {
    const mission = await missionFor(data.recipe.mission, data.recipe.campaign);
    if (data.ground instanceof ArrayBuffer) cutGround(loadHeight(data.ground), data.cuts);
    build = () => ({ mission, ground: data.ground ? loadHeight(data.ground) : undefined, tiles: data.tiles, parked: data.parked ?? undefined, trunks: data.trunks ?? undefined, props: data.props ?? undefined, cityIndex: data.cityIndex ?? undefined });
    if (data.replay) {
      player = new Player(data.replay, build(data.recipe));
      session = player.session;
      // Run ahead without drawing, then watch the last stretch at normal speed.
      while (session.tick < data.from && !player.done) { player.next(); if (session.tick % 900 === 0) say({ type: 'loading', done: session.tick / data.from }); }
    } else session = new Session(data.recipe, build(data.recipe));
    fresh = true;
    say({ type: 'ready' });
  } else if (data.type === 'input') {
    // The recording is over and nobody has taken over yet. A step that was already on its way must not move the moment.
    if (player?.done) { const transfer: ArrayBuffer[] = []; say({ type: 'tick', snapshot: { ...last, players: last.players.map((p) => ({ ...p, ackSeq: data.frame.seq })), soldiers: trim(last.soldiers, transfer) }, events: [], tick: session.tick, apart: player.apart }, transfer); return; }
    const { snapshot, events } = player ? player.next() : session.step([data.frame, ...session.recipe.players.slice(1).map(() => ({ ...data.frame, moveX: 0, moveY: 0, buttons: 0 }))], data.look);
    const transfer: ArrayBuffer[] = [], again = fresh || events.some((e) => e.type === 'mission' && e.phase === 'restore');
    fresh = false;
    last = snapshot;
    // The tape counts from the start of the act, the screen from when the page opened.
    const players = snapshot.players.map((p) => ({ ...p, ackSeq: data.frame.seq }));
    say({ type: 'tick', snapshot: { ...snapshot, players, soldiers: trim(snapshot.soldiers, transfer) }, events, broken: again ? broken() : undefined, tick: session.tick, apart: player?.apart ?? null }, transfer);
    if (watching && session.tick % 6 === 0) say({ type: 'inside', inside: inside(session.game) });
  } else if (data.type === 'command') { if (!player) session.do(data.command); }
  else if (data.type === 'again') { player = null; session = new Session(data.recipe, build(data.recipe)); fresh = true; }
  else if (data.type === 'live') player = null;
  else if (data.type === 'watch') { watching = data.on; if (watching) say({ type: 'inside', inside: inside(session.game) }); }
  else if (data.type === 'report') { const transfer: ArrayBuffer[] = []; say({ type: 'report', recording: session.recording(data.build), snapshot: { ...last, soldiers: trim(last.soldiers, transfer) } }, transfer); }
}
