// How the fallen lie: people play a mission, and of every soldier who has lain for two and a half seconds near the first lens the skin that is drawn is asked how deep it is under the floor.
// No browser, no graphics chip. It does not see what is only drawn and has no body in the game (tools/clip does).
// node --experimental-strip-types --no-warnings tools/characters/contact/dead.ts 04-new-year [--seconds 60] [--act id] [--seed 1]
import './asked.ts';
import * as THREE from 'three/webgpu';
import { ChaseCamera } from '../../../src/client/core/camera.ts';
import type { ClientContext } from '../../../src/client/core/context.ts';
import type { Man } from '../../../src/client/characters/army/march.ts';
import { PartFlag } from '../../../src/client/characters/army/outfit.ts';
import { readyEngine } from '../../../src/client/characters/physical/hook.ts';
import { led } from '../../../src/lab/adapter.ts';
import { Session } from '../../../src/lab/session.ts';
import { CHARACTERS } from '../../../src/shared/constants.ts';
import type { Snapshot } from '../../../src/shared/types.ts';
import { levelFor } from '../../lab/level.ts';
import { person } from '../../lab/person.ts';
import { Troop } from './troop.ts';

/** Which part of him a bone belongs to. */
const PART = ['hips', 'trunk', 'trunk', 'trunk', 'head', 'head'], part = (b: number) => PART[b] ?? (b < 20 ? 'arm' : b === 20 || b === 24 ? 'thigh' : b === 21 || b === 25 ? 'shin' : b < 28 ? 'foot' : 'gear');
export interface Lies { id: number; tick: number; lain: number; by: 'physical' | 'fall' | 'clip'; unit: string; at: number[]; /** The garment that is deepest. */ what: string; /** Centimetres each part is under the floor, and how far the lowest of him is over it. */ deep: Record<string, number>; hangs: number }
export async function dead(mission: string, { seconds = 60, act, seed = 1, after = 2.5 }: { seconds?: number; act?: string; seed?: number; after?: number } = {}): Promise<Lies[]> {
  await readyEngine(); const list = CHARACTERS.slice(0, 2).map((character, id) => ({ id, character, name: '' })), session = new Session({ mission, seed, players: list, difficulty: 'regular', ...(act ? { act } : {}) } as never, (await levelFor(mission))()), { game } = session, { world } = game, people = list.map((_, i) => person(game, seed + i * 31, i)), out: Lies[] = [], fell = new Map<number, number>(), told = new Set<number>();
  const copy = (s: Snapshot): Snapshot => ({ ...s, players: structuredClone(s.players), vehicles: structuredClone(s.vehicles), soldiers: Object.fromEntries(Object.entries(s.soldiers).map(([k, a]) => [k, ArrayBuffer.isView(a) ? (a as Uint8Array).slice(0, s.soldiers.count) : a])) }) as Snapshot;
  let snap = { tick: 0, players: game.s.players, soldiers: game.s.army.view, vehicles: game.s.vehicles, objective: game.s.objective, props: game.s.props, people: game.s.people, pickups: game.s.pickups } as unknown as Snapshot;
  const chase = new ChaseCamera(), camera = new THREE.PerspectiveCamera(56, 16 / 9, 0.05, 900), local = { state: null, position: [0, 0, 0], yaw: 0, pitch: 0, aim: [0, 0, 0], zoom: 0, shoulder: 1, depth: -Infinity, seen: [0, 0, 0], shake() {} };
  const ctx = { renderer: { backend: {} }, scene: new THREE.Scene(), camera, tier: 'high', environment: { weather: 'clear', hour: 12, day: 363, wetness: 0, snow: 0, wind: [1.5, 0, 0.6] }, assets: {}, transport: { playerId: 0 }, params: new URLSearchParams(''), alpha: 1, snapshot: null, previous: null, local, level: { world, mission: game.mission },
    world: { groundHeight: (x: number, z: number) => world.groundHeight(x, z), floorBelow: (x: number, z: number, y: number) => world.groundHeight(x, z, y), raycast: () => null } } as unknown as ClientContext, troop = new Troop(ctx);
  const until = session.tick + seconds * 30; while (session.tick < until && game.s.objective) {
    const old = copy(snap), step = session.step(people.map((p) => p.play(led(game, snap))), ...people.map((p) => p.look)); snap = step.snapshot; const me = snap.players[0], t = session.tick;
    for (const p of game.s.players) if (p.health > 0 && p.stance !== 'downed') p.health = 100; // it is about those who fall to them
    [chase.yaw, chase.pitch] = people[0].look; chase.update(1 / 30, me, me.position, world, camera, null); camera.updateMatrixWorld(); Object.assign(local, { state: me, position: [...me.position], yaw: chase.yaw, pitch: chase.pitch, seen: [...me.position] }); Object.assign(ctx, { snapshot: snap, previous: old });
    for (const e of step.events) (troop.army as unknown as { event?: (e: unknown, c: ClientContext) => void }).event?.(e, ctx);
    troop.army.update(1 / 30, ctx);
    // Not `troop.men`: whoever has come to rest is frozen, his bones stay in his slot and nobody writes them again.
    for (let i = 0; i < snap.soldiers.count; i++) { const m = troop.army.men[snap.soldiers.id[i]]; if (!m || m.slot < 0 || m.seen !== troop.army.frame || m.distance > 28) continue;
      if (m.alive || m.beast?.riding) { fell.delete(m.id); continue; } if (!fell.has(m.id)) fell.set(m.id, t); const lain = (t - fell.get(m.id)!) / 30; if (lain < after || told.has(m.id)) continue; told.add(m.id); out.push(look(troop, m, world, t, lain));
    }
  }
  if (process.env.SAY) console.log(`${session.tick} ticks, ${game.s.objective?.id}, soldiers ${snap.soldiers.count}, drawn ${troop.drawn.size}, dead seen ${fell.size}, dead by anim ${Array.from(snap.soldiers.hp ?? []).slice(0, snap.soldiers.count).filter((h) => h <= 0).length}`);
  return out;
}
function look(troop: Troop, m: Man, world: Game['world'], tick: number, lain: number): Lies {
  const deep: Record<string, number> = {}, { vertices: w } = troop.data; let hangs = 1e9, most = 0, what = ''; m.outfit.parts.forEach((p, i) => {
    const f = m.outfit.dress[i]; if (f & (PartFlag.hidden | PartFlag.held | PartFlag.shield | PartFlag.drape)) return; const each = Math.max(1, Math.floor(p.vertexCount / 90)); for (let v = 0; v < p.vertexCount; v += each) {
      const q = troop.skin(m.slot, p, v); if (!Number.isFinite(q[0])) continue; const floor = world.groundHeight(q[0], q[2], Math.max(q[1], m.position[1]) + 0.35), d = (floor - q[1]) * 100; hangs = Math.min(hangs, -d); const k = part(w[(p.vertexBase + v) * 6 + 3] & 255); if (d > (deep[k] ?? 0)) { deep[k] = +d.toFixed(1); if (d > most) { most = d; what = p.name; } } }
  });
  const a = m as unknown as { frozen?: boolean; physics?: boolean; dying?: unknown }; return { id: m.id, tick, lain, by: a.frozen ? 'physical' : a.physics ? 'fall' : 'clip', unit: m.outfit.look.unit as unknown as string, at: m.position.map((x) => +x.toFixed(2)), what, deep, hangs: +hangs.toFixed(1) };
}
type Game = import('../../../src/sim/index.ts').Game;
if (import.meta.main) {
  const arg = process.argv.slice(2), opt = (k: string) => { const i = arg.indexOf(`--${k}`); return i < 0 ? undefined : arg[i + 1]; }, all = await dead(arg[0], { seconds: +(opt('seconds') ?? 60), act: opt('act'), seed: +(opt('seed') ?? 1) }), worst = (l: Lies) => Math.max(0, ...Object.entries(l.deep).filter(([k]) => k !== 'gear').map(([, v]) => v));
  for (const l of all.sort((a, b) => worst(b) - worst(a)).slice(0, 14)) console.log(l.by.padEnd(8), String(l.unit).padEnd(12), `#${l.id}`, `t${l.tick}`, l.at.join(','), l.what, JSON.stringify(l.deep), l.hangs > 3 ? `HANGS ${l.hangs}` : '');
  for (const by of ['physical', 'fall', 'clip'] as const) { const s = all.filter((l) => l.by === by); if (s.length) console.log(`${by}: ${s.length} fallen, over 5 cm ${s.filter((l) => worst(l) > 5).length}, over 10 cm ${s.filter((l) => worst(l) > 10).length}, hanging ${s.filter((l) => l.hangs > 3).length}`); } process.exit();
}
