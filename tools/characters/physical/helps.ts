// His health is gone, nobody is there, and he helps himself up: on one knee first, slowly, a hand at his side. How long that takes from the first press of the key (he is seen getting up as long as it is held), how long he kneels, where his left hand is, and the largest leap of a joint.
//   node --experimental-strip-types tools/characters/physical/helps.ts     every push he may have gone down by, in 60, 30 and 20 pictures a second
import { Object3D, PerspectiveCamera } from 'three/webgpu';
import type { ClientContext } from '../../../src/client/core/context.ts';
import { Hook } from '../../../src/client/characters/physical/hook.ts';
import { J } from '../../../src/client/characters/physical/parts.ts';
import { Animator, type Shown } from '../../../src/client/characters/players/animator.ts';
import { gait } from '../../../src/shared/gait.ts';
import type { MovementWorld } from '../../../src/shared/movement.ts';
import { Button, type PlayerState, type SimEvent, type Vec3 } from '../../../src/shared/types.ts';
import { hurt } from '../../../src/sim/combat.ts';
import { fell } from '../../../src/sim/felled.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, config } from '../../../tests/sim/arenas.ts';
import { dice, ready } from './course.ts';

export interface Help { how: string; /** Seconds from the key until his hips are at standing height. */ takes: number; /** Of them with the hips between a kneeling man's and a half standing one's height, one foot flat. */ kneels: number; /** Seconds his left hand is at his side. */ side: number; /** Largest leap of any joint from one picture to the next against its way, and of hips and head, metres. */ leap: number; joint: string; hips: number; head: number }
/** `crawls`: seconds he crawls before he helps himself. */
export async function helps(how: 'shot' | 'car', o: { rhythm?: readonly number[]; crawls?: number; /** Ticks after the blow with the key held; without it he lies first. */ after?: number; /** Pictures he has stood there before. */ idle?: number; say?: boolean; /** Every picture: seconds since he is helped (before it: none), the animator, where he is. */ each?: (since: number, an: Animator, at: number[], p: PlayerState) => void } = {}): Promise<Help> {
  const was = gait.on; gait.on = true; const { rig } = await ready('assets/built/characters/players'); dice(); const g = new Game(config(3, 1), { mission: arena({}), capacity: 32 }); g.tick(); g.s.kit[0].self = true;
  const flat = { groundHeight: () => 0 } as unknown as MovementWorld, ctx = { params: new URLSearchParams(''), camera: new PerspectiveCamera(), world: flat, environment: { wetness: 0, snow: 0 }, level: null, snapshot: null, alpha: 1 } as unknown as ClientContext, h = new Hook(0, rig), mount = new Object3D(); let an = new Animator(rig);
  let asks = -1; /* he begins with the key, not when it has done its work */ let p: PlayerState = structuredClone(g.s.players[0]), before: Vec3 = [...p.position], tick = 0, due = 0, n = 0, up = -1, a: Float32Array | null = null, b: Float32Array | null = null, last = 1; const beat = o.rhythm ?? [1000 / 60], crawls = Math.round((o.crawls ?? 0) * 30), begins = o.after === undefined ? 104 + crawls : 40 + o.after, out: Help = { how, takes: 0, kneels: 0, side: 0, leap: 0, joint: '', hips: 0, head: 0 };
  const s: Shown = { state: p, position: [...p.position], yaw: p.yaw, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false };
  for (let i = 0; i < 80 && !h.body; i++) { h.before(ctx, an, s); an.update(1 / 60, s, flat as never, null); h.draws(1 / 60, ctx, an, s, mount); await new Promise((r) => setTimeout(r, 5)); }
  // The engine loads as fast as this Mac lets it: he begins to stand only after that, or every run would knock him down in another breath.
  dice(); an = new Animator(rig); for (let i = 0; i < (o.idle ?? 0); i++) an.update(1 / 60, s, flat as never, null);
  for (let t = 0; t < 12; n++) {
    const dt = Math.min(0.1, beat[n % beat.length] / 1000); t += dt; for (due += dt; due > 1e-6; due -= 1 / 30) {
      tick++; before = [...p.position]; const me = g.s.players[0]; if (tick > begins && asks < 0) asks = t; if (tick === 40) { me.health = 1; if (how === 'car') fell(g, me, { x: 0, z: -7, up: 3, cause: 'vehicle' }, 'car' as never); hurt(g, me, 90, [me.position[0], 1, me.position[2] - 5], true); }
      const crawling = tick > 100 && tick <= 100 + crawls; g.input(0, { seq: tick + 2, moveX: 0, moveY: crawling ? 1 : 0, yaw: 0, pitch: 0, buttons: tick > begins && up < 0 ? Button.use : 0, weaponSlot: 0 }); const early = g.events.slice(), r = g.tick(), events = [...early, ...r.events.filter((e) => !early.includes(e))] as SimEvent[]; (ctx as { snapshot: unknown }).snapshot = r.snapshot; p = structuredClone(g.s.players[0]); for (const e of events) { h.event(e); if (e.type === 'playerRevived' && up < 0) up = t; }
    }
    const k = 1 + due * 30; s.state = p; for (let i = 0; i < 3; i++) s.position[i] = before[i] + (p.position[i] - before[i]) * k; h.before(ctx, an, s); an.update(dt, s, flat as never, null); mount.position.fromArray(an.mountPosition); mount.quaternion.fromArray(an.mountQuaternion); h.draws(dt, ctx, an, s, mount); o.each?.(up < 0 ? -1 : t - up, an, s.position, p);
    const q = an.pose.p, w = Float32Array.from(q), c0 = Math.cos(an.yaw), s0 = Math.sin(an.yaw); /* In the world: he gets up the way he lies and turns afterwards. */ for (let j = 0; j < 28; j++) { const x = q[j * 3], z = q[j * 3 + 2]; w[j * 3] = x * c0 + z * s0; w[j * 3 + 1] += s.position[1]; w[j * 3 + 2] = z * c0 - x * s0; }
    if (asks >= 0 && t - asks < 7) {
      if (a && b) for (const [name, j] of Object.entries(J)) { let e = 0; for (let i = j * 3; i < j * 3 + 3; i++) e += (w[i] - b[i] - (b[i] - a[i]) * dt / last) ** 2; e = Math.sqrt(e); if (e > out.leap) { out.leap = e; out.joint = `${name}+${(t - asks).toFixed(2)}`; } if (name === 'pelvis') out.hips = Math.max(out.hips, e); if (name === 'head') out.head = Math.max(out.head, e); }
      const hips = w[1]; if (hips < 0.86) out.takes = t - asks; if (hips > 0.4 && hips < 0.72) out.kneels += dt; { const c = J.spine2 * 3, H = J.handL * 3, d = Math.hypot(q[H] - q[c], q[H + 1] - q[c + 1], q[H + 2] - q[c + 2]); if (d < 0.27) out.side += dt; if (o.say) console.log((t - up).toFixed(2), p.stance, h.body?.body.state, h.body?.rising.toFixed(2), 'hips', hips.toFixed(2), 'head', w[J.head * 3 + 1].toFixed(2), 'hand', d.toFixed(2), 'feet', w[J.footL * 3 + 1].toFixed(2), w[J.footR * 3 + 1].toFixed(2)); }
    }
    a = b; b = w; last = dt;
  }
  gait.on = was; for (const k of ['takes', 'kneels', 'side', 'leap', 'hips', 'head'] as const) out[k] = +out[k].toFixed(3); return out;
}
if (import.meta.main) for (const how of ['shot', 'car'] as const) for (const crawls of [0, 1.5]) for (const [name, rhythm] of [['60', undefined], ['30', [1000 / 30]], ['20', [50]]] as const) { const r = await helps(how, { crawls, rhythm, say: !!process.env.SAY }); console.log(`${how} crawls ${crawls} at ${name}: up in ${r.takes} s, on a knee ${r.kneels}, hand at his side ${r.side}, leap ${r.leap} ${r.joint} hips ${r.hips} head ${r.head}`); }
