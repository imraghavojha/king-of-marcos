// The game's own stage, player and lens in Node, one picture after another, with the real simulation behind them and no graphics chip.
import { Element } from './page.ts';
import { readFileSync } from 'node:fs';
import * as T from 'three/webgpu';
import type { ClientContext } from '../../src/client/core/context.ts';
import type { SimEvent, Snapshot, Vec3 } from '../../src/shared/types.ts';
import type { Game } from '../../src/sim/index.ts';

const { Session } = await import('../../src/lab/session.ts'), { levelFor } = await import('../lab/level.ts'), { place } = await import('../../src/lab/adapter.ts');
const { create } = await import('../../src/client/stage/index.ts'), { onStage } = await import('../../src/client/stage/people.ts'), { onStageLine } = await import('../../src/client/stage/lines.ts');
const players = await import('../../src/client/characters/players/index.ts'), { bodies } = await import('../../src/client/characters/players/api.ts');
const { worldQuery } = await import('../../src/client/core/level.ts'), { ChaseCamera } = await import('../../src/client/core/camera.ts');
export { bodies, onStage, place };
// The interiors of the big houses take a minute to put up, and the simulation knows their walls and furniture anyway.
const { Venues } = await import('../../src/client/stage/venues.ts'), idle = Venues.prototype as unknown as Record<string, () => unknown>;
idle.init = async () => {}; idle.update = () => {};

const ROOT = new URL('../../assets/built/', import.meta.url);
const read = async (p: string) => Uint8Array.from(readFileSync(new URL(p, ROOT))).buffer;
/** Only a level is kept from one film to the next: everything else begins anew, as the page does. */
const levels = new Map<string, Awaited<ReturnType<typeof levelFor>>>();
/** What one person or the script of a mission does while the film runs. */
export interface Hands { buttons?: number; x?: number; y?: number; yaw?: number; pitch?: number }
export interface Said { at: number; text: string; who: string; seconds: number; from: 'film' | 'mission' }

/** What the meter reads of the film. */
export interface Reel { active: boolean; time: number; shot: number; scene: unknown; holds: boolean; stop(ctx: ClientContext): void }

export async function open(mission: string, act: string | undefined, prepare?: (g: Game) => void) {
  if (!levels.has(mission)) levels.set(mission, await levelFor(mission));
  const session = new Session({ mission, act, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] } as never, levels.get(mission)!()), { game } = session;
  prepare?.(game);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(56, 16 / 9, 0.08, 900), ui = new Element(), view = new ChaseCamera();
  const row = (h: Hands = {}) => ({ seq: 0, moveX: h.x ?? 0, moveY: h.y ?? 0, yaw: h.yaw ?? view.yaw, pitch: h.pitch ?? view.pitch, buttons: h.buttons ?? 0, weaponSlot: 0 });
  view.yaw = game.s.players[0].yaw;
  const first = session.step([row()] as never);
  let snapshot: Snapshot = copy(first.snapshot), waiting: SimEvent[] = [...first.events];
  const me = () => snapshot.players[0];
  const ctx = {
    tier: 'high', scene, camera, params: new URLSearchParams('play'), ui, draw: null, usingPad: false,
    renderer: { backend: { isWebGPUBackend: true, get: () => ({}) }, compileAsync: async () => {} },
    environment: { hour: game.s.hour ?? 12, wetness: 0.3, wind: [0, 0, 0], weather: game.s.weather ?? 'clear', day: 360, snow: 0 },
    transport: { playerId: 0 }, level: { mission: session.mission, world: game.world }, world: worldQuery(game.world), snapshot, previous: snapshot, alpha: 1,
    assets: { ensure: async () => {}, buffer: read, json: async (p: string) => JSON.parse(new TextDecoder().decode(await read(p))) },
  } as unknown as ClientContext;
  const look = () => ({ state: me(), position: [...me().position] as Vec3, yaw: view.yaw, pitch: view.pitch, aim: [me().position[0], me().position[1] + 1.4, me().position[2] - 30] as Vec3, zoom: 0, shoulder: 1, depth: -Infinity, seen: [...me().position] as Vec3, shake() {}, turned: () => [0, 0] });
  ctx.local = look() as never;
  const [x, y, z] = me().position; camera.position.set(x, y + 1.6, z + 3);
  const stage = create(), crew = players.create(), warnings = new Set<string>(), warn = console.warn, error = console.error;
  const note = (text: string) => { if (!/^Stage venue|^Arba is empty/.test(text)) warnings.add(text); };
  const quietly = async <R>(f: () => R | Promise<R>) => { console.warn = console.error = (...a: unknown[]) => void note(a.map((v) => (v instanceof Error ? v.stack?.split('\n').filter((l) => !l.includes('node:')).slice(0, 6).join(' ') : String(v))).join(' ').slice(0, 400)); try { return await f(); } finally { console.warn = warn; console.error = error; } };
  const said: Said[] = []; let now = 0, pictures = 0, spoken = '';
  const stop = onStageLine((l: { text?: string; id?: string; speaker?: string; duration?: number } | null) => { if (l) said.push({ at: now, text: String(l.text ?? l.id), who: String(l.speaker ?? ''), seconds: l.duration ?? 2, from: 'mission' }); });
  let reel!: Reel, film: unknown;
  // The walk through the stadium puts itself before the film and asks it in turn: the first one is the film.
  Object.defineProperty(ctx, 'film', { enumerable: true, configurable: true, get: () => film, set: (f) => { reel ??= f; film = f; } });
  await quietly(async () => { await stage.init!(ctx); await crew.init!(ctx); });
  return {
    ctx, game, session, warnings, said, ui, stage, reel,
    get snapshot() { return snapshot; }, get now() { return now; }, get view() { return view; },
    film: (id: string) => stage.film(id),
    /** One step of the simulation and one picture of it, 30 a second. `played`: what somebody who really plays does in it, and where he looks. */
    async step(hands?: Hands, played?: { frame: unknown; look: [number, number] }) {
      if (played) [view.yaw, view.pitch] = played.look;
      const out = session.step([played?.frame ?? row(hands)] as never, ...(played ? [played.look] : []));
      ctx.previous = snapshot; ctx.snapshot = snapshot = copy(out.snapshot); now += 1 / 30; pictures++;
      const events = [...waiting, ...out.events]; waiting = [];
      await quietly(() => {
        const was = ctx.film?.facing; if (was) [view.yaw, view.pitch] = was;
        stage.events!(events, ctx, events); crew.events!(events, ctx, events);
        const p = me(), ride = p.vehicle === null ? undefined : snapshot.vehicles.find((v) => v.id === p.vehicle), course = game.world.course, gaze = course?.state.gaze;
        void gaze; view.army = snapshot.soldiers ?? null; view.others = snapshot;
        view.update(1 / 30, p, p.position as Vec3, game.world, camera, p.vehicle === null ? null : ride?.kind, false, ride?.occupants[0] === p.id ? ride : null);
        Object.assign(ctx.local!, look());
        ctx.film?.camera(1 / 30, ctx);
        camera.updateMatrixWorld();
        crew.update!(1 / 30, ctx); stage.update!(1 / 30, ctx); scene.updateMatrixWorld();
      });
      // A file that arrives, a body that is dressed: what the page does between two pictures.
      await new Promise((r) => setImmediate(r));
      const say = ui.find('say'), text = say?.names.has('on') ? say.textContent : ''; if (text && text !== spoken) said.push({ at: now, text, who: 'film', seconds: 2, from: 'film' }); spoken = text;
      return events;
    },
    /** 0 to 1: how black the picture is. */
    get dark() { return Number(ui.find('dark')?.style.opacity ?? 0); },
    close() { stop?.(); stage.reset?.({}, ctx); for (const id of [...bodies.keys()]) bodies.delete(id); },
  };
}
export type Stage = Awaited<ReturnType<typeof open>>;
/** The simulation goes on writing into the same objects, and two pictures in a row have to differ. */
function copy(s: Snapshot): Snapshot {
  const c = { ...s }; for (const k of ['players', 'vehicles', 'props', 'people', 'objective'] as const) if (c[k]) (c as Record<string, unknown>)[k] = structuredClone(c[k]);
  const army = s.soldiers as unknown as Record<string, unknown>; (c as Record<string, unknown>).soldiers = Object.fromEntries(Object.entries(army).map(([k, v]) => [k, ArrayBuffer.isView(v) ? (v as Float32Array).slice() : v]));
  return c;
}
