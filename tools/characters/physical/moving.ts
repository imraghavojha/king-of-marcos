// The soldiers of a real mission on floors that move, with the bodies the page gives them: the simulation tells everything by itself, nothing by hand. What is asked is whether a body ever gets lost on its feet,
// and how far it is from the place where the game has the man.
import { PerspectiveCamera } from 'three/webgpu';
import { broken } from '../../../src/client/characters/broken.ts';
import type { ClientContext } from '../../../src/client/core/context.ts';
import { worldQuery } from '../../../src/client/core/level.ts';
import type { Crowd } from '../../../src/client/characters/army/crowd.ts';
import { BONES as ALL } from '../../../src/client/characters/army/data.ts';
import { Falls } from '../../../src/client/characters/army/falls.ts';
import { Man, pose as march } from '../../../src/client/characters/army/march.ts';
import { dressUp } from '../../../src/client/characters/army/outfit.ts';
import { ArmyBodies } from '../../../src/client/characters/physical/army.ts';
import { engine } from '../../../src/client/characters/physical/hook.ts';
import { Session } from '../../../src/lab/session.ts';
import { ANIMS } from '../../../src/shared/constants.ts';
import { lookOf } from '../../../src/shared/look.ts';
import type { SimEvent } from '../../../src/shared/types.ts';
import { levelFor } from '../../lab/level.ts';
import { army } from './soldiers.ts';

export interface Moving { /** Who was lost, and when. */ lost: string[]; /** Bodies there were at all. */ bodies: number; /** Furthest that anybody on his feet was beside his place, metres, who and in which tick. */ far: number; who: number; at: number }
export interface More { seed?: number; /** Ticks in one picture, for a slow machine; otherwise there are two pictures in a tick. */ ticks?: number; /** Keys held: from tick, to tick, which. */ keys?: [number, number, number][]; /** What else happens to a body, in the tick in which it does: for a blow that only comes about in another game. */ blows?: (tick: number) => SimEvent[]; /** Every picture, for whoever wants to look closer. */ hook?: (tick: number, many: ArmyBodies, men: Map<number, Man>) => void }
export async function moving(mission: string, act: string, seconds: number, { seed = 1, ticks = 0, keys = [], blows, hook }: More = {}): Promise<Moving> {
  const level = (await levelFor(mission as never))(), S = new Session({ mission, seed, act, players: [{ id: 0, character: 'raghav', name: '' }] } as never, level), { s, world } = S.game, me = s.players[0], d = army(); S.do({ do: 'god', on: true } as never);
  const step = () => S.step([{ seq: 0, moveX: 0, moveY: 0, yaw: me.yaw, pitch: 0, buttons: keys.reduce((b, [from, to, k]) => (s.time >= from && s.time < to ? b | k : b), 0), weaponSlot: 0 }] as never), copy = () => structuredClone(s.army.view);
  let r = step(), prev = copy(), now = copy();
  const ctx = { camera: new PerspectiveCamera(), world: worldQuery(world), level: { world, mission: { id: mission } }, local: { state: me }, alpha: 1, environment: { wetness: 0 }, params: new URLSearchParams({ body: '2' }), tier: 'high', snapshot: r.snapshot } as unknown as ClientContext;
  const crowd = { data: d, budget: { near: 240 }, commands: new Uint32Array(1 << 16), setBones() {}, redress() {}, solid: { add: () => true }, alloc: () => -1, hide() {}, outfits: [] as unknown[] } as unknown as Crowd;
  const men = new Map<number, Man>(), byId = (id: number) => men.get(id); while (!engine()) await new Promise((q) => setTimeout(q, 5));
  const falls = new Falls(crowd), many = new ArmyBodies(ctx, crowd, falls, byId), out: Moving = { lost: [], bodies: 0, far: 0, who: -1, at: 0 }, had = new Set<number>(), dt = ticks ? ticks / 30 : 1 / 60; let told: SimEvent[] = []; let time = 3, frame = 0; for (let i = 0; i < 14; i++) many.update(0, ctx, time, 0);
  for (let t = 0; t < seconds * 30; t++) {
    prev = now; r = step(); now = copy(); told.push(...(r.events as SimEvent[]), ...(blows?.(s.time) ?? [])); if (ticks && t % ticks) continue; (ctx as { snapshot: unknown }).snapshot = { ...r.snapshot, soldiers: now }; const was = new Map<number, number>(); const events = told; told = []; for (let i = 0; i < prev.count; i++) was.set(prev.id[i], i);
    for (const alpha of ticks ? [1] : [0.5, 1]) {
      (ctx as { alpha: number }).alpha = alpha; frame++; const fresh = new Set<number>();
      // First what has happened, as on the page: the bodies go on from the last picture.
      if (alpha === 0.5 || ticks) for (const e of events) { if (e.type === 'body' && !e.player) many.event(e, byId(e.who), time, frame - 1); if (e.type === 'kick' || e.type === 'tumble') many.thrown(e, byId((e as { soldier?: number }).soldier ?? -1), time, frame - 1); if (e.type === 'soldierDeath') { const m = byId(e.soldier); if (m) { many.leave(m); men.delete(e.soldier); } } }
      time += dt;
      for (let i = 0; i < now.count; i++) {
        const id = now.id[i], j = was.get(id); if (j === undefined || Math.hypot(now.x[i] - me.position[0], now.z[i] - me.position[2]) > 40) continue;
        let m = men.get(id); if (!m) { men.set(id, (m = new Man(d, dressUp(d, lookOf(now.unit[i] as never, now.look[i])), id, now.unit[i], now.look[i]))); m.slot = id; (crowd.outfits as unknown[])[id] = m.outfit; fresh.add(id); }
        m.sample(now, i, prev, j, alpha, dt, fresh.has(id)); m.distance = Math.hypot(m.position[0] - me.position[0], m.position[2] - me.position[2]); m.seen = frame; m.drawn = frame - 1; march((m.physics ? many.spare : crowd) as never, m, 0, ctx, dt, time, fresh.has(id), true, 0);
      }
      const before = broken.length; many.update(dt, ctx, time, frame); for (const b of broken.slice(before)) out.lost.push(`tick ${s.time}: ${b.who}, ${b.what}`);
      for (const b of many.bodies) { const m = b.man; if (!m?.alive || b.body.state !== 'up' || b.body.losing || b.gone) continue; had.add(m.id); const p = b.body.out.p, far = Math.hypot(p[0] - b.x, p[2] - b.z); if (far > out.far) { out.far = far; out.who = m.id; out.at = s.time; } }
      hook?.(s.time, many, men);
    }
  }
  out.bodies = had.size; return out;
}
