// Every fall begins in the pose he is in. He is thrown while he stands, walks, runs, kneels, aims, slides, dives, rolls and jumps; how far does any joint leap in the first pictures?
//   node --experimental-strip-types tools/characters/physical/starts.ts [pose,pose] [blast,car,horse,shove]        every pose with every push; LATER=6 so many ticks later, BEAT=33.3 milliseconds between two pictures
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
import { arena, building, config, wall } from '../../../tests/sim/arenas.ts';
import { dice, ready } from './course.ts';

type Keys = { x?: number; y?: number; b?: number };
const S = Button.sprint, C = Button.crouch, D = Button.dive, A = Button.aim, U = Button.jump;
/** What he presses in tick `t`, and in which tick he is hit. */
export const POSES: Record<string, { keys: (t: number) => Keys; at: number; /** Something has blown up beside him so many ticks before, and he ducks. */ ducks?: number; /** On a stair that goes up or down before him. */ stair?: 1 | -1 }> = {
  stands: { keys: () => ({}), at: 40 }, walks: { keys: () => ({ y: 0.4 }), at: 40 }, jogs: { keys: () => ({ y: 1 }), at: 40 }, sprints: { keys: () => ({ y: 1, b: S }), at: 50 }, aims: { keys: () => ({ b: A }), at: 40 },
  kneels: { keys: () => ({ b: C }), at: 40 }, sinks: { keys: (t) => ({ b: t >= 36 ? C : 0 }), at: 40 }, rises: { keys: (t) => ({ b: t < 36 ? C : 0 }), at: 40 }, sneaks: { keys: () => ({ y: 1, b: C }), at: 40 }, kneelsAiming: { keys: () => ({ b: C | A }), at: 40 },
  ducks: { keys: () => ({}), at: 40, ducks: 7 }, ducksWalking: { keys: () => ({ y: 1 }), at: 40, ducks: 7 },
  jumps: { keys: (t) => ({ y: 1, b: t >= 36 && t < 38 ? U : 0 }), at: 44 }, slides: { keys: (t) => ({ y: 1, b: S | (t >= 44 ? C : 0) }), at: 50 },
  dives: { keys: (t) => ({ y: 1, b: t >= 40 && t < 42 ? D : 0 }), at: 45 }, lands: { keys: (t) => ({ y: 1, b: t >= 40 && t < 42 ? D : 0 }), at: 54 }, afterDive: { keys: (t) => ({ y: 1, b: t >= 40 && t < 42 ? D : 0 }), at: 62 }, divesBack: { keys: (t) => ({ y: -1, b: t >= 40 && t < 42 ? D : 0 }), at: 47 },
  climbs: { keys: () => ({ y: 1 }), at: 40, stair: 1 }, descends: { keys: () => ({ y: 1 }), at: 40, stair: -1 }, standsOnStairs: { keys: (t) => ({ y: t < 34 ? 1 : 0 }), at: 60, stair: 1 },
};
/** Steps of 17 centimetres, from 1.5 metres before him on. */ const STEPS = 34, HIGH = 0.17, DEEP = 0.3;
const stair = (way: 1 | -1) => { const top = STEPS * HIGH, tall = (n: number) => (way > 0 ? n + 1 : STEPS - n) * HIGH / 2, all = Array.from({ length: STEPS }, (_, n) => wall([0, tall(n), -1.5 - DEEP * (n + 0.5)], [2, tall(n), DEEP / 2], { health: 1e9, kind: 'stair' })); if (way < 0) all.push(wall([0, top / 2 + HIGH / 2, 1], [2, top / 2 + HIGH / 2, 2.5], { health: 1e9, kind: 'floor' })); return { mission: arena({ start: [0, way < 0 ? top + HIGH : 0, 0] }), buildings: [building(...all)] }; };
export type Push = 'far' | 'blast' | 'car' | 'horse' | 'shove';
export interface Start { pose: string; push: Push; from: number; stance: string; /** Did the game throw him. */ fell: boolean; /** Largest leap of a joint in one of the first pictures against where it was going, metres; which joint; that of the hips and the head. */ leap: number; joint: string; hips: number; head: number; /** Degrees a joint turns at most against its parent in the first picture of the fall, which, and in the picture before it. */ turn: number; turns: string; usual: number }
const NAMES = Object.entries(J) as [string, number][];
const TURNED = new Set(NAMES.filter(([n]) => /pelvis|spine|chest|thigh|calf|neck|head|upper|fore|arm/i.test(n)).map(([, j]) => j));
/** Watches joints in the world, picture by picture. */
class Eye {
  private was: Float32Array | null = null;
  /** Degrees by which each joint has turned against its parent since the last picture, and the hips in the world, the largest first. Not the hands and feet: they are loose. */
  turns(an: Animator) { const q = new Float32Array(an.pose.local), w = this.was, c = Math.cos(an.yaw / 2), n = Math.sin(an.yaw / 2), [x, y, z, v] = q; /* the hips in the world: a fall also turns what they are drawn in */ q[0] = c * x + n * z; q[1] = c * y + n * v; q[2] = c * z - n * x; q[3] = c * v - n * y; this.was = q; if (!w) return ['', 0] as [string, number]; return NAMES.filter(([, j]) => TURNED.has(j)).map(([name, j]) => { let d = 0; for (let k = j * 4; k < j * 4 + 4; k++) d += q[k] * w[k]; return [name, 2 * Math.acos(Math.min(1, Math.abs(d))) * 180 / Math.PI] as [string, number]; }).sort((x, y) => y[1] - x[1])[0]; }
  private a: Float32Array | null = null; private b: Float32Array | null = null; private last = 1;
  /** Metres each joint is from where it would have been, had it gone on as before. */
  see(an: Animator, at: Vec3, dt: number) {
    const w = new Float32Array(84), q = an.pose.p, c = Math.cos(an.yaw), n = Math.sin(an.yaw); for (let j = 0; j < 28; j++) { w[j * 3] = at[0] + q[j * 3] * c + q[j * 3 + 2] * n; w[j * 3 + 1] = at[1] + q[j * 3 + 1]; w[j * 3 + 2] = at[2] - q[j * 3] * n + q[j * 3 + 2] * c; }
    const off = (j: number) => { if (!this.a || !this.b) return 0; let e = 0; for (let k = j * 3; k < j * 3 + 3; k++) e += (w[k] - this.b[k] - (this.b[k] - this.a[k]) * dt / this.last) ** 2; return Math.sqrt(e); };
    const all = NAMES.map(([name, j]) => [name, off(j)] as [string, number]).sort((x, y) => y[1] - x[1])[0], out = { joint: all[0], leap: all[1], hips: off(J.pelvis), head: off(J.head), w }; this.a = this.b; this.b = w; this.last = dt; return out;
  }
}
const shown = (p: PlayerState): Shown => ({ state: p, position: [...p.position], yaw: p.yaw, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false });
async function wakes(h: Hook, an: Animator, s: Shown, world: MovementWorld, ctx: ClientContext, mount: Object3D) { for (let i = 0; i < 80 && !h.body; i++) { h.before(ctx, an, s); an.update(1 / 60, s, world as never, null); h.draws(1 / 60, ctx, an, s, mount); await new Promise((r) => setTimeout(r, 5)); } if (!h.body) throw new Error('the engine never came'); }
const context = (world: unknown, level: unknown) => ({ params: new URLSearchParams(process.env.BODY ? `body=${process.env.BODY}` : ''), camera: new PerspectiveCamera(), world, environment: { wetness: 0, snow: 0 }, level, snapshot: null, alpha: 1 }) as unknown as ClientContext;

export async function starts(pose: string, push: Push, from: number, o: { rhythm?: readonly number[]; say?: boolean; /** Ticks later than usual: the other foot. */ later?: number } = {}): Promise<Start> {
  const was = gait.on; gait.on = true; const { rig } = await ready('assets/built/characters/players'); dice(); const { keys, at: usual, ducks, stair: way } = POSES[pose], at = usual + (o.later ?? 0), a = from * Math.PI / 180, dx = Math.sin(a), dz = -Math.cos(a);
  const g = new Game(config(3, 1), { ...(way ? stair(way) : { mission: arena({}) }), capacity: 32 }); g.tick(); const h = new Hook(0, rig), an = new Animator(rig), mount = new Object3D(), flat = (way ? g.world : { groundHeight: () => 0 }) as unknown as MovementWorld, ctx = context(flat, way ? { world: g.world } : null), eye = new Eye();
  let p: PlayerState = structuredClone(g.s.players[0]), before: Vec3 = [...p.position], hit = -1, tick = 0, due = 0, n = 0; const s = shown(p), beat = o.rhythm ?? [1000 / 60], out: Start = { pose, push, from, stance: '', fell: false, leap: 0, joint: '', hips: 0, head: 0, turn: 0, turns: '', usual: 0 };
  await wakes(h, an, s, flat, ctx, mount);
  for (let t = 0; t < 6 && (hit < 0 || n < hit + (o.say ? 8 : 4)); n++) {
    const dt = Math.min(0.1, beat[n % beat.length] / 1000); t += dt; for (due += dt; due > 1e-6; due -= 1 / 30) {
      tick++; before = [...p.position]; const k = keys(tick), me = g.s.players[0]; if (ducks && tick === at - ducks) an.blast(me.position[0] + 3, 0, me.position[2] - 3, 6);
      if (tick === at) { out.stance = `${me.stance}${me.motion?.ticks ? `/${me.motion.ticks}` : ''}`; const [x, y, z] = me.position; if (push === 'blast' || push === 'far') explode(g, [x + dx * (push === 'far' ? 5 : 2.4), y + 0.1, z + dz * (push === 'far' ? 5 : 2.4)], 6, 'grenade' as never, 60, false, -1); else if (push === 'shove') contactPlayer(g, me, { what: 'shove', part: 'torso', cause: 'hands', push: [-dx * 3, 0, -dz * 3], ticks: 6, metres: 0.3 }); else fell(g, me, push === 'car' ? { x: -dx * 7, z: -dz * 7, up: 3, cause: 'vehicle' } : { x: -dx * 5, z: -dz * 5, up: 2.3, cause: 'body' }, push); }
      g.input(0, { seq: tick + 2, moveX: k.x ?? 0, moveY: k.y ?? 0, yaw: 0, pitch: 0, buttons: k.b ?? 0, weaponSlot: 0 }); const early = g.events.slice(), r = g.tick(), events = [...early, ...r.events.filter((e) => !early.includes(e))] as SimEvent[]; (ctx as { snapshot: unknown }).snapshot = r.snapshot; p = structuredClone(g.s.players[0]);
      for (const e of events) { h.event(e); if (e.type === 'explosion') an.blast(e.position[0], e.position[1], e.position[2], e.radius); if (e.type === 'body' && e.player && hit < 0 && tick >= at) { hit = n; out.fell = e.what === 'fall'; } }
    }
    const k = 1 + due * 30; s.state = p; for (let i = 0; i < 3; i++) s.position[i] = before[i] + (p.position[i] - before[i]) * k;
    h.before(ctx, an, s); an.update(dt, s, flat as never, null); mount.position.fromArray(an.mountPosition); mount.quaternion.fromArray(an.mountQuaternion); if (!process.env.BARE || hit < 0) h.draws(dt, ctx, an, s, mount); /* BARE=1: the animator alone, from the hit on */ const e = eye.see(an, s.position, dt), turn = eye.turns(an); if (hit < 0) out.usual = turn[1]; else if (n - hit < 2 && turn[1] > out.turn) { out.turn = turn[1]; out.turns = `${turn[0]}+${n - hit}`; }
    if (hit >= 0) { if (e.leap > out.leap) { out.leap = e.leap; out.joint = `${e.joint}+${n - hit}`; } out.hips = Math.max(out.hips, e.hips); out.head = Math.max(out.head, e.head); }
    if (o.say && tick > at - 3) console.log(n - hit, p.stance, p.motion?.ticks ?? 0, 'floored', p.floored ?? 0, 'goes', p.velocity.map((v) => v.toFixed(1)).join(), 'at', s.position.map((v) => v.toFixed(2)).join(), h.body?.body.state, 'turns', turn[0], turn[1].toFixed(0), 'hips', e.w[1].toFixed(2), 'head', e.w[J.head * 3 + 1].toFixed(2), 'feet', e.w[J.footL * 3 + 1].toFixed(2), e.w[J.footR * 3 + 1].toFixed(2), 'toes', [J.toeL, J.toeR].map((j) => [0, 1, 2].map((k) => (e.w[j * 3 + k] - e.w[k]).toFixed(2)).join()).join(' '), 'leap', e.joint, e.leap.toFixed(2), 'hips', e.hips.toFixed(2), 'head', e.head.toFixed(3));
  }
  gait.on = was; for (const k of ['leap', 'hips', 'head', 'turn', 'usual'] as const) out[k] = +out[k].toFixed(3); return out;
}
/** A recorded game: he is looked at from a second before the step to half a second after it. */
export async function replay(folder: string, step: number) {
  gait.on = true; const { Player } = await import('../../../src/lab/session.ts'), { levelFor } = await import('../../lab/level.ts'), rec = JSON.parse(readFileSync(`${folder}/recording.json`, 'utf8')), film = new Player(rec, (await levelFor(rec.recipe.mission, rec.recipe.campaign))!()), { rig } = await ready('assets/built/characters/players'); dice();
  const g = film.session.game, /* asked as the game asks: the floor under a height, not the highest thing over the place */ world = Object.assign(Object.create(g.world), { floorBelow: (x: number, z: number, m: number, b?: boolean) => g.world.groundHeight(x, z, m, b) }) as unknown as MovementWorld, ctx = context(world, { world: g.world }), h = new Hook(0, rig), an = new Animator(rig), mount = new Object3D(), eye = new Eye(); while (film.session.tick < step - 60 && !film.done) film.next();
  let p = structuredClone(g.s.players[0]); const s = shown(p); await wakes(h, an, s, world, ctx, mount);
  while (film.session.tick < step + 15 && !film.done) { const before: Vec3 = [...p.position], r = film.next(), look = film.look(film.session.tick) as { yaw?: number; pitch?: number } | undefined; (ctx as { snapshot: unknown }).snapshot = r.snapshot; p = structuredClone(g.s.players[0]); for (const e of r.events) { h.event(e); if (e.type === 'explosion') an.blast(e.position[0], e.position[1], e.position[2], e.radius); if (e.type === 'body' && e.player || e.type === 'explosion') console.log(film.session.tick, JSON.stringify(e).slice(0, 200)); }
    for (let k = 1; k <= 2; k++) { s.state = p; Object.assign(ctx, { local: { state: p }, alpha: k / 2 }); for (let i = 0; i < 3; i++) s.position[i] = before[i] + (p.position[i] - before[i]) * k / 2; s.yaw = look?.yaw ?? p.yaw; s.pitch = look?.pitch ?? 0; s.zoom = p.aiming ? 1 : 0; h.before(ctx, an, s); an.update(1 / 60, s, world as never, null); mount.position.fromArray(an.mountPosition); mount.quaternion.fromArray(an.mountQuaternion); h.draws(1 / 60, ctx, an, s, mount); const e = eye.see(an, s.position, 1 / 60), y = s.position[1], turn = eye.turns(an);
      if (film.session.tick > step - 14) console.log(film.session.tick, k, p.stance, JSON.stringify({ m: p.motion?.ticks, a: (p.motion as { action?: string } | undefined)?.action, s: p.stunt?.kind, f: p.floored, b: p.motion?.buttons }), (an as unknown as { mode: string }).mode, h.body?.body.state, 'busy', h.body?.busy, 'hips', (e.w[1] - y).toFixed(2), 'head', (e.w[J.head * 3 + 1] - y).toFixed(2), 'leap', e.joint, e.leap.toFixed(2), 'turns', turn[0], turn[1].toFixed(0)); } }
  console.log('apart', film.apart);
}
if (import.meta.main) { const [a, b, c] = process.argv.slice(2); if (a === 'replay') await replay(b, +c); else for (const pose of (a || Object.keys(POSES).join()).split(',')) for (const push of (b || 'blast,car,horse,shove').split(',') as Push[]) { const r: Start[] = []; for (const from of [0, 90, 180, 270]) r.push(await starts(pose, push, from, { say: !!process.env.SAY, later: +(process.env.LATER ?? 0), rhythm: process.env.BEAT ? [+process.env.BEAT] : undefined })); console.log(pose.padEnd(13), push.padEnd(6), r[0].stance.padEnd(10), r.map((x) => `${x.from}: ${x.fell ? '' : 'up '}${(x.leap * 100).toFixed(0)} ${x.joint} hips ${(x.hips * 100).toFixed(0)} head ${(x.head * 100).toFixed(0)} turn ${x.turn.toFixed(0)} ${x.turns} (${x.usual.toFixed(0)})`).join(' | ')); } }
