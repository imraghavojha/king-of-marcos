// He was shot down, crawls or lies, nobody comes, and he dies: from the picture before, whether anything of him goes up again, how far a joint leaps, and whether he comes to rest.
//   node --experimental-strip-types tools/characters/physical/dying.ts
import { Object3D, PerspectiveCamera } from 'three/webgpu';
import type { ClientContext } from '../../../src/client/core/context.ts';
import { Hook } from '../../../src/client/characters/physical/hook.ts';
import { J } from '../../../src/client/characters/physical/parts.ts';
import { Animator, type Shown } from '../../../src/client/characters/players/animator.ts';
import { gait } from '../../../src/shared/gait.ts';
import type { MovementWorld } from '../../../src/shared/movement.ts';
import type { PlayerState, SimEvent, Vec3 } from '../../../src/shared/types.ts';
import { hurt } from '../../../src/sim/combat.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, config } from '../../../tests/sim/arenas.ts';
import { dice, ready } from './course.ts';

export interface Dying { /** Metres his hips and his head rise above where they were when he died. */ hips: number; head: number; /** Largest leap of a joint against its way in one picture, metres; which. */ leap: number; joint: string; /** Deepest a joint is in the floor, metres. */ deep: number; /** Metres a joint still moves in the last second. */ stirs: number; /** Seconds from the game's word until his hips are still. */ rests: number }
/** `crawls`: he crawls until he dies. */
export async function dying(o: { crawls?: boolean; rhythm?: readonly number[]; each?: (since: number, an: Animator, at: number[], p: PlayerState) => void } = {}): Promise<Dying> {
  const was = gait.on; gait.on = true; const { rig } = await ready('assets/built/characters/players'); dice(); const g = new Game(config(3, 1), { mission: arena({}), capacity: 32 }); g.tick();
  const flat = { groundHeight: () => 0 } as unknown as MovementWorld, ctx = { params: new URLSearchParams(''), camera: new PerspectiveCamera(), world: flat, environment: { wetness: 0, snow: 0 }, level: null, snapshot: null, alpha: 1 } as unknown as ClientContext, h = new Hook(0, rig), mount = new Object3D(); let an = new Animator(rig);
  let p: PlayerState = structuredClone(g.s.players[0]), before: Vec3 = [...p.position], tick = 0, due = 0, died = -1, a: Float32Array | null = null, b: Float32Array | null = null, last = 1; const beat = o.rhythm ?? [1000 / 60], from = new Float32Array(84), out: Dying = { hips: 0, head: 0, leap: 0, joint: '', deep: 0, stirs: 0, rests: 0 };
  const s: Shown = { state: p, position: [...p.position], yaw: p.yaw, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false };
  for (let i = 0; i < 80 && !h.body; i++) { h.before(ctx, an, s); an.update(1 / 60, s, flat as never, null); h.draws(1 / 60, ctx, an, s, mount); await new Promise((r) => setTimeout(r, 5)); } dice(); an = new Animator(rig);
  for (let t = 0, n = 0; t < 12 && (died < 0 || t - died < 4); n++) {
    const dt = Math.min(0.1, beat[n % beat.length] / 1000); t += dt; for (due += dt; due > 1e-6; due -= 1 / 30) {
      tick++; before = [...p.position]; const me = g.s.players[0]; if (tick === 30) { me.health = 1; hurt(g, me, 90, [me.position[0], 1, me.position[2] - 5], true); g.s.kit[0].bleed = 90; }
      g.input(0, { seq: tick + 2, moveX: 0, moveY: o.crawls && tick > 60 ? 1 : 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }); const early = g.events.slice(), r = g.tick(), events = [...early, ...r.events.filter((e) => !early.includes(e))] as SimEvent[]; if (died < 0) { (ctx as { snapshot: unknown }).snapshot = r.snapshot; p = structuredClone(g.s.players[0]); if (p.stance === 'dead') died = t; } for (const e of events) if (died < 0 || died === t) h.event(e);
    }
    const k = 1 + due * 30; s.state = p; for (let i = 0; i < 3; i++) s.position[i] = before[i] + (p.position[i] - before[i]) * k; h.before(ctx, an, s); an.update(dt, s, flat as never, null); mount.position.fromArray(an.mountPosition); mount.quaternion.fromArray(an.mountQuaternion); h.draws(dt, ctx, an, s, mount); o.each?.(died < 0 ? -1 : t - died, an, s.position, p);
    const q = an.pose.p, w = Float32Array.from(q), c = Math.cos(an.yaw), z0 = Math.sin(an.yaw); for (let j = 0; j < 28; j++) { const x = q[j * 3], z = q[j * 3 + 2]; w[j * 3] = x * c + z * z0 + s.position[0]; w[j * 3 + 1] += s.position[1]; w[j * 3 + 2] = z * c - x * z0 + s.position[2]; }
    if (died < 0) from.set(w.subarray(0, 84)); else {
      out.hips = Math.max(out.hips, w[1] - from[1]); out.head = Math.max(out.head, w[J.head * 3 + 1] - from[J.head * 3 + 1]);
      for (const [name, j] of Object.entries(J)) { if (j >= 28) continue; out.deep = Math.max(out.deep, -w[j * 3 + 1]); if (!a || !b) continue; let e = 0, d = 0; for (let i = j * 3; i < j * 3 + 3; i++) { e += (w[i] - b[i] - (b[i] - a[i]) * dt / last) ** 2; d += (w[i] - b[i]) ** 2; } e = Math.sqrt(e); d = Math.sqrt(d); if (e > out.leap) { out.leap = e; out.joint = `${name}+${(t - died).toFixed(2)}`; } if (t - died > 3) out.stirs += d; if (name === 'pelvis' && d > 0.12 * dt) out.rests = t - died; }
    }
    a = b; b = w; last = dt;
  }
  gait.on = was; for (const k of ['hips', 'head', 'leap', 'deep', 'stirs', 'rests'] as const) out[k] = +out[k].toFixed(3); return out;
}
if (import.meta.main) for (const crawls of [false, true]) for (const [name, rhythm] of [['60', undefined], ['30', [1000 / 30]], ['20', [50]]] as const) console.log(`${crawls ? 'crawling' : 'lying'} at ${name}:`, JSON.stringify(await dying({ crawls, rhythm })));
