// Every fall begins in the pose he is in. He is thrown while he stands, walks, runs, kneels, aims, slides, dives, rolls and jumps; how far does any joint leap in the first pictures?
//   node --experimental-strip-types tools/characters/physical/starts.ts [pose,pose] [blast,car,horse,shove]        every pose with every push
//   node --experimental-strip-types tools/characters/physical/starts.ts replay <folder of a recording> <step of the fall>   a real game, picture by picture
import { readFileSync } from 'node:fs';
import { Object3D, PerspectiveCamera } from 'three/webgpu';
import type { ClientContext } from '../../../src/client/core/context.ts';
import { Hook } from '../../../src/client/characters/physical/hook.ts';
import { J } from '../../../src/client/characters/physical/parts.ts';
import { Animator, type Shown } from '../../../src/client/characters/players/animator.ts';
import { gait } from '../../../src/shared/gait.ts';
import type { MovementWorld } from '../../../src/shared/movement.ts';
import { Button, type PlayerState, type SimEvent, type Vec3 } from '../../../src/shared/types.ts';
import { contactPlayer } from '../../../src/sim/body.ts';
import { explode } from '../../../src/sim/combat.ts';
import { fell } from '../../../src/sim/felled.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, config } from '../../../tests/sim/arenas.ts';
import { dice, ready } from './course.ts';

type Keys = { x?: number; y?: number; b?: number };
const S = Button.sprint, C = Button.crouch, D = Button.dive, A = Button.aim, U = Button.jump;
/** What he presses in tick `t`, and in which tick he is hit. */
export const POSES: Record<string, { keys: (t: number) => Keys; at: number; /** Something has blown up beside him so many ticks before, and he ducks. */ ducks?: number }> = {
  stands: { keys: () => ({}), at: 40 }, walks: { keys: () => ({ y: 0.4 }), at: 40 }, jogs: { keys: () => ({ y: 1 }), at: 40 }, sprints: { keys: () => ({ y: 1, b: S }), at: 50 }, aims: { keys: () => ({ b: A }), at: 40 },
  kneels: { keys: () => ({ b: C }), at: 40 }, sinks: { keys: (t) => ({ b: t >= 36 ? C : 0 }), at: 40 }, rises: { keys: (t) => ({ b: t < 36 ? C : 0 }), at: 40 }, sneaks: { keys: () => ({ y: 1, b: C }), at: 40 }, kneelsAiming: { keys: () => ({ b: C | A }), at: 40 },
  ducks: { keys: () => ({}), at: 40, ducks: 7 }, ducksWalking: { keys: () => ({ y: 1 }), at: 40, ducks: 7 },
  jumps: { keys: (t) => ({ y: 1, b: t >= 36 && t < 38 ? U : 0 }), at: 44 }, slides: { keys: (t) => ({ y: 1, b: S | (t >= 44 ? C : 0) }), at: 50 },
  dives: { keys: (t) => ({ y: 1, b: t >= 40 && t < 42 ? D : 0 }), at: 45 }, lands: { keys: (t) => ({ y: 1, b: t >= 40 && t < 42 ? D : 0 }), at: 54 }, afterDive: { keys: (t) => ({ y: 1, b: t >= 40 && t < 42 ? D : 0 }), at: 62 }, divesBack: { keys: (t) => ({ y: -1, b: t >= 40 && t < 42 ? D : 0 }), at: 47 },
};
export type Push = 'blast' | 'car' | 'horse' | 'shove';
export interface Start { pose: string; push: Push; from: number; stance: string; /** Did the game throw him. */ fell: boolean; /** Largest leap of a joint in one of the first pictures against where it was going, metres; which joint; that of the hips and the head. */ leap: number; joint: string; hips: number; head: number }
const NAMES = Object.entries(J) as [string, number][];
/** Watches joints in the world, picture by picture. */
class Eye {
  private a: Float32Array | null = null; private b: Float32Array | null = null; private last = 1;
  /** Metres each joint is from where it would have been, had it gone on as before. */
  see(an: Animator, at: Vec3, dt: number) {
    const w = new Float32Array(84), q = an.pose.p, c = Math.cos(an.yaw), n = Math.sin(an.yaw); for (let j = 0; j < 28; j++) { w[j * 3] = at[0] + q[j * 3] * c + q[j * 3 + 2] * n; w[j * 3 + 1] = at[1] + q[j * 3 + 1]; w[j * 3 + 2] = at[2] - q[j * 3] * n + q[j * 3 + 2] * c; }
    const off = (j: number) => { if (!this.a || !this.b) return 0; let e = 0; for (let k = j * 3; k < j * 3 + 3; k++) e += (w[k] - this.b[k] - (this.b[k] - this.a[k]) * dt / this.last) ** 2; return Math.sqrt(e); };
    const all = NAMES.map(([name, j]) => [name, off(j)] as [string, number]).sort((x, y) => y[1] - x[1])[0], out = { joint: all[0], leap: all[1], hips: off(J.pelvis), head: off(J.head), w }; this.a = this.b; this.b = w; this.last = dt; return out;
  }
}
const shown = (p: PlayerState): Shown => ({ state: p, position: [...p.position], yaw: p.yaw, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false });
async function wakes(h: Hook, an: Animator, s: Shown, world: MovementWorld, ctx: ClientContext, mount: Object3D) { for (let i = 0; i < 80 && !h.body; i++) { an.update(1 / 60, s, world as never, null); h.update(1 / 60, ctx, an, s, mount); await new Promise((r) => setTimeout(r, 5)); } if (!h.body) throw new Error('the engine never came'); }
const context = (world: unknown, level: unknown) => ({ params: new URLSearchParams('body=2'), camera: new PerspectiveCamera(), world, environment: { wetness: 0, snow: 0 }, level, snapshot: null, alpha: 1 }) as unknown as ClientContext;

export async function starts(pose: string, push: Push, from: number, o: { rhythm?: readonly number[]; say?: boolean } = {}): Promise<Start> {
  const was = gait.on; gait.on = true; const { rig } = await ready('assets/built/characters/players'); dice(); const { keys, at, ducks } = POSES[pose], a = from * Math.PI / 180, dx = Math.sin(a), dz = -Math.cos(a);
  const g = new Game(config(3, 1), { mission: arena({}), capacity: 32 }); g.tick(); const h = new Hook(0, rig), an = new Animator(rig), mount = new Object3D(), flat = { groundHeight: () => 0 } as unknown as MovementWorld, ctx = context(flat, null), eye = new Eye();
  let p: PlayerState = structuredClone(g.s.players[0]), before: Vec3 = [...p.position], hit = -1, tick = 0, due = 0, n = 0; const s = shown(p), beat = o.rhythm ?? [1000 / 60], out: Start = { pose, push, from, stance: '', fell: false, leap: 0, joint: '', hips: 0, head: 0 };
  await wakes(h, an, s, flat, ctx, mount);
  for (let t = 0; t < 6 && (hit < 0 || n < hit + 4); n++) {
    const dt = Math.min(0.1, beat[n % beat.length] / 1000); t += dt; for (due += dt; due > 1e-6; due -= 1 / 30) {
      tick++; before = [...p.position]; const k = keys(tick), me = g.s.players[0]; if (ducks && tick === at - ducks) an.blast(me.position[0] + 3, 0, me.position[2] - 3, 6);
      if (tick === at) { out.stance = `${me.stance}${me.motion?.ticks ? `/${me.motion.ticks}` : ''}`; const [x, y, z] = me.position; if (push === 'blast') explode(g, [x + dx * 2.4, y + 0.1, z + dz * 2.4], 6, 'grenade' as never, 60, false, -1); else if (push === 'shove') contactPlayer(g, me, { what: 'shove', part: 'torso', cause: 'hands', push: [-dx * 3, 0, -dz * 3], ticks: 6, metres: 0.3 }); else fell(g, me, push === 'car' ? { x: -dx * 7, z: -dz * 7, up: 3, cause: 'vehicle' } : { x: -dx * 5, z: -dz * 5, up: 2.3, cause: 'body' }, push); }
      g.input(0, { seq: tick + 2, moveX: k.x ?? 0, moveY: k.y ?? 0, yaw: 0, pitch: 0, buttons: k.b ?? 0, weaponSlot: 0 }); const early = g.events.slice(), r = g.tick(), events = [...early, ...r.events.filter((e) => !early.includes(e))] as SimEvent[]; (ctx as { snapshot: unknown }).snapshot = r.snapshot; p = structuredClone(g.s.players[0]);
      for (const e of events) { h.event(e); if (e.type === 'explosion') an.blast(e.position[0], e.position[1], e.position[2], e.radius); if (e.type === 'body' && e.player && hit < 0 && tick >= at) { hit = n; out.fell = e.what === 'fall'; } }
    }
    const k = 1 + due * 30; s.state = p; for (let i = 0; i < 3; i++) s.position[i] = before[i] + (p.position[i] - before[i]) * k;
    an.update(dt, s, flat as never, null); mount.position.fromArray(an.mountPosition); mount.quaternion.fromArray(an.mountQuaternion); h.update(dt, ctx, an, s, mount); const e = eye.see(an, s.position, dt);
    if (hit >= 0) { if (e.leap > out.leap) { out.leap = e.leap; out.joint = `${e.joint}+${n - hit}`; } out.hips = Math.max(out.hips, e.hips); out.head = Math.max(out.head, e.head); }
    if (o.say && tick > at - 3) console.log(n - hit, p.stance, p.motion?.ticks ?? 0, 'floored', p.floored ?? 0, h.body?.body.state, 'hips', e.w[1].toFixed(2), 'head', e.w[J.head * 3 + 1].toFixed(2), 'feet', e.w[J.footL * 3 + 1].toFixed(2), e.w[J.footR * 3 + 1].toFixed(2), 'leap', e.joint, e.leap.toFixed(2), 'hips', e.hips.toFixed(2), 'head', e.head.toFixed(2));
  }
  gait.on = was; for (const k of ['leap', 'hips', 'head'] as const) out[k] = +out[k].toFixed(3); return out;
}
/** A recorded game: he is looked at from a second before the step to half a second after it. */
export async function replay(folder: string, step: number) {
  gait.on = true; const { Player } = await import('../../../src/lab/session.ts'), { levelFor } = await import('../../lab/level.ts'), rec = JSON.parse(readFileSync(`${folder}/recording.json`, 'utf8')), film = new Player(rec, (await levelFor(rec.recipe.mission, rec.recipe.campaign))!()), { rig } = await ready('assets/built/characters/players'); dice();
  const g = film.session.game, world = g.world as unknown as MovementWorld, ctx = context(world, { world: g.world }), h = new Hook(0, rig), an = new Animator(rig), mount = new Object3D(), eye = new Eye(); while (film.session.tick < step - 60 && !film.done) film.next();
  let p = structuredClone(g.s.players[0]); const s = shown(p); await wakes(h, an, s, world, ctx, mount);
  while (film.session.tick < step + 15 && !film.done) { const before: Vec3 = [...p.position], r = film.next(), look = film.look(film.session.tick) as { yaw?: number; pitch?: number } | undefined; (ctx as { snapshot: unknown }).snapshot = r.snapshot; p = structuredClone(g.s.players[0]); for (const e of r.events) { h.event(e); if (e.type === 'explosion') an.blast(e.position[0], e.position[1], e.position[2], e.radius); if (e.type === 'body' && e.player || e.type === 'explosion') console.log(film.session.tick, JSON.stringify(e).slice(0, 200)); }
    for (let k = 1; k <= 2; k++) { s.state = p; for (let i = 0; i < 3; i++) s.position[i] = before[i] + (p.position[i] - before[i]) * k / 2; s.yaw = look?.yaw ?? p.yaw; s.pitch = look?.pitch ?? 0; s.zoom = p.aiming ? 1 : 0; an.update(1 / 60, s, world as never, null); mount.position.fromArray(an.mountPosition); mount.quaternion.fromArray(an.mountQuaternion); h.update(1 / 60, ctx, an, s, mount); const e = eye.see(an, s.position, 1 / 60), y = s.position[1];
      if (film.session.tick > step - 14) console.log(film.session.tick, k, p.stance, JSON.stringify({ m: p.motion?.ticks, a: (p.motion as { action?: string } | undefined)?.action, s: p.stunt?.kind, f: p.floored, b: p.motion?.buttons }), (an as unknown as { mode: string }).mode, h.body?.body.state, 'busy', h.body?.busy, 'hips', (e.w[1] - y).toFixed(2), 'head', (e.w[J.head * 3 + 1] - y).toFixed(2), 'leap', e.joint, e.leap.toFixed(2)); } }
  console.log('apart', film.apart);
}
if (import.meta.main) { const [a, b, c] = process.argv.slice(2); if (a === 'replay') await replay(b, +c); else for (const pose of (a || Object.keys(POSES).join()).split(',')) for (const push of (b || 'blast,car,horse,shove').split(',') as Push[]) { const r: Start[] = []; for (const from of [0, 90, 180, 270]) r.push(await starts(pose, push, from, { say: !!process.env.SAY })); console.log(pose.padEnd(13), push.padEnd(6), r[0].stance.padEnd(10), r.map((x) => `${x.from}: ${x.fell ? '' : 'up '}${(x.leap * 100).toFixed(0)} ${x.joint} hips ${(x.hips * 100).toFixed(0)} head ${(x.head * 100).toFixed(0)}`).join(' | ')); } }
