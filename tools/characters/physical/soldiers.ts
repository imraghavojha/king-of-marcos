// Four kinds of soldiers on the course: their own clips, their own size and weight, what the simulation tells about them, and today's falls beside the
// new bodies. Drawn in a player's clothes, because the army's clothes only exist on the graphics chip; bones and movement are the army's.
import { existsSync, readFileSync } from 'node:fs';
import { PerspectiveCamera } from 'three/webgpu';
import type { ClientContext } from '../../../src/client/core/context.ts';
import type { Crowd } from '../../../src/client/characters/army/crowd.ts';
import { BONES as ALL, type Clip, type MotionData } from '../../../src/client/characters/army/data.ts';
import { Falls } from '../../../src/client/characters/army/falls.ts';
import { DeathMotion, type Fatal, type Strike } from '../../../src/client/characters/army/impact.ts';
import { Man, pose as march } from '../../../src/client/characters/army/march.ts';
import { dressUp } from '../../../src/client/characters/army/outfit.ts';
import { backup } from '../../../src/client/characters/army/standin.ts';
import { ArmyBodies } from '../../../src/client/characters/physical/army.ts';
import { engine } from '../../../src/client/characters/physical/hook.ts';
import { ANIMS, UNITS } from '../../../src/shared/constants.ts';
import { lookOf } from '../../../src/shared/look.ts';
import type { BodyEvent, UnitId, Vec3 } from '../../../src/shared/types.ts';
import { ready } from './course.ts';
import { Picture, sheet, type V } from './picture.ts';

export const KINDS: UnitId[] = ['levy', 'manAtArms', 'knight', 'crossbowman'];
type Told = Omit<BodyEvent, 'type' | 'who'>;
interface Scene { part?: 'head' | 'torso' | 'leg'; /** Knockback of the weapon that kills him. */ force?: number; seconds: number; anim: (t: number) => string; events: [t: number, e: Told | 'dies'][]; view: V }
const bullet = (part: Told['part'], z: number, more: Partial<Told> = {}): Told => ({ what: 'stagger', part, push: [0, 0, z], ticks: 9, metres: Math.abs(z) * 0.159, cause: 'bullet', ...more }), side: V = [1.2, 0.14, 4.4], front: V = [0.5, 0.14, 4.2];
// He looks towards +z (yaw half a turn): whoever shoots at him stands there, so the push goes to -z.
export const SCENES: Record<string, Scene> = {
  arm: { seconds: 3.4, view: front, anim: (t) => (t < 0.5 || t > 1.1 ? 'idle' : 'stagger'), events: [[0.5, bullet('armR', -1.6)]] },
  leg: { seconds: 4.4, view: front, anim: (t) => (t < 0.5 ? 'idle' : 'idle'), events: [[0.5, bullet('legL', -1.2)], [0.9, { what: 'kneel', part: 'legL', push: [0, 0, 0], ticks: 60, metres: 0 }], [3.2, { what: 'up', push: [0, 0, 0], ticks: 0, metres: 0 }]] },
  torso: { seconds: 3.4, view: side, anim: () => 'idle', events: [[0.5, bullet('torso', -2.4)]] },
  shoved: { seconds: 3, view: side, anim: () => 'idle', events: [[0.5, { what: 'shove', part: 'torso', push: [0, 0, -2.6], ticks: 9, metres: 0.41, cause: 'hands' }]] },
  pellets: { seconds: 3.6, view: side, anim: () => 'idle', events: [[0.5, { ...bullet('legR', -3.7), what: 'kneel', ticks: 60 }], [0.5, { ...bullet('legL', -3.7), what: 'kneel', ticks: 60 }], [0.5, bullet('legL', -10, { ticks: 6 })], [0.5, { ...bullet('legL', -3.7), what: 'kneel', ticks: 60 }], [2.6, { what: 'up', push: [0, 0, 0], ticks: 0, metres: 0 }]] },
  thrown: { seconds: 4.2, view: side, anim: (t) => (t < 0.5 ? 'idle' : t < 1.9 ? 'knockdown' : t < 3.4 ? 'getUp' : 'idle'), events: [[0.5, { what: 'fall', part: 'torso', push: [0, 1.4, -4], ticks: 42, metres: 0.9, cause: 'blast' }], [1.9, { what: 'up', push: [0, 0, 0], ticks: 0, metres: 0 }]] },
  headshot: { seconds: 3.4, part: 'head', view: side, anim: (t) => (t < 0.5 ? 'idle' : 'death'), events: [[0.5, 'dies']] },
  headRifle: { seconds: 3.4, part: 'head', force: 5.5, view: side, anim: (t) => (t < 0.5 ? 'idle' : 'death'), events: [[0.5, 'dies']] },
  diesLeg: { seconds: 4.4, part: 'leg', view: side, anim: (t) => (t < 0.5 ? 'idle' : 'death'), events: [[0.5, 'dies']] },
  dies: { seconds: 5, view: side, anim: (t) => (t < 0.5 ? 'idle' : 'death'), events: [[0.5, 'dies']] },
};
let data: MotionData | undefined;
export function army(): MotionData {
  if (data) return data; const dir = 'assets/built/characters/army/'; const d = backup(); if (!existsSync(`${dir}army.json`)) return (data = d); const motion = JSON.parse(readFileSync(`${dir}motion.json`, 'utf8')), info = JSON.parse(readFileSync(`${dir}army.json`, 'utf8')), raw = readFileSync(`${dir}motion.bin`), frames = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  return (data = { ...d, clips: motion.clips, frames: new Uint32Array(frames), skeletons: motion.skeletons.map((s: { parents: number[]; rest: number[][] }) => ({ parents: s.parents, rest: Float32Array.from(s.rest.flat()) })), clip: new Map(motion.clips.map((c: Clip) => [c.name, c])), part: new Map(info.parts.map((p: { name: string }, id: number) => [p.name, { ...p, id }])) } as MotionData);
}
/** Exactly what the army does with a hit today (army/index.ts, "soldierHit"), so that the old one is judged by its own values. */
function struck(m: Man, part: string, [x, , z]: Vec3, at: Vec3): void {
  const cs = Math.cos(m.yaw), sn = Math.sin(m.yaw), d = Math.max(Math.hypot(x, z), 0.001), lateral = x * cs - z * sn, back = x * sn + z * cs, stop = 0.082 * Math.min(1.5, d * 0.28), where = part.startsWith('leg') ? 'leg' : part === 'head' ? 'head' : 'torso';
  m.staggerX = Math.max(-0.25, Math.min(0.25, m.staggerX + (x * stop) / d)); m.staggerZ = Math.max(-0.25, Math.min(0.25, m.staggerZ + (z * stop) / d)); m.side = (0.38 * lateral) / d; m.push = (0.38 * back) / d; m.flinch = 1;
  m.recoil.kick(where as never, d, (at[0] - m.position[0]) * cs - (at[2] - m.position[2]) * sn, back); m.reaction = where === 'leg' ? 'hit_leg' : Math.abs(lateral) < 0.35 * d ? 'hit_front' : lateral > 0 ? 'hit_left' : 'hit_right';
}
export async function run(name: string, unit: UnitId, which: 'a' | 'b', o: { folder: string; size?: number; every?: number; cols?: number }) {
  const { skin, rig } = await ready(o.folder), d = army(), scene = SCENES[name], ctx = { camera: new PerspectiveCamera(), world: { groundHeight: () => 0 }, environment: { wetness: 0 }, params: new URLSearchParams({ body: process.env.BODY ?? '2' }), tier: process.env.TIER ?? 'high', snapshot: { players: [], vehicles: [], maimed: [] } } as unknown as ClientContext, drawn = new Float32Array(ALL * 12);
  const crowd = { data: d, budget: { near: 240 }, commands: new Uint32Array(64), setBones: (_: number, rows: Float32Array) => drawn.set(rows), redress() {}, solid: { add: () => true }, alloc: () => -1, hide() {}, outfits: [] as unknown[] } as unknown as Crowd;
  const m = new Man(d, dressUp(d, lookOf(unit, 33)), 5, UNITS.indexOf(unit), 33); m.position = [0, 0, 0]; m.yaw = Math.PI; m.slot = 1; m.distance = 5; crowd.outfits[1] = m.outfit; while (!engine()) await new Promise((r) => setTimeout(r, 5));
  const falls = new Falls(crowd), many = new ArmyBodies(ctx, crowd, falls, () => m), dt = 1 / 60, time0 = 3, done = new Set<unknown>(), tiles: Picture[] = [], last = new Float32Array(84), older = new Float32Array(84), matrix = new Float32Array(80 * 16);
  const body = which === 'b'; for (let i = 0; i < 12; i++) many.update(0, ctx, time0, 0); const own = many.bodies[0]; if (own) own.body.logging = true; let rx = 0, rz = 0, time = time0, was = -1, since = 0, jump = 0, jumpAt = 0, joint = 0, far = 0, steps = 0, low = 9;
  for (let f = 0; f * dt < scene.seconds; f++) {
    const t = f * dt; m.seen = f; m.drawn = f - 1; if (body) for (const x of scene.events) if (!done.has(x) && x[0] <= t + 1e-6) { done.add(x); happens(x[1]); } time += dt; m.anim = ANIMS.indexOf(scene.anim(t) as never); if (was !== m.anim) { was = m.anim; since = t; } m.phase = Math.min(1, (t - since) / 1.4); m.elapsed = t - since; if (f % 2 === 0) { m.position[0] += rx / 30; m.position[2] += rz / 30; rx *= 0.79; rz *= 0.79; } m.recoil.advance(dt); m.flinch = Math.max(0, m.flinch - dt * 3.5); const e = Math.exp(-dt * 5); m.staggerX *= e; m.staggerZ *= e;
    m.unease = 1; march(crowd as never, m, 0, ctx, dt, time, f === 0, true, 0); 
    if (!body) for (const x of scene.events) if (!done.has(x) && x[0] <= t + 1e-6) { done.add(x); happens(x[1]); }
    function happens(e: Told | 'dies') {
      if (e === 'dies') { const impulse: Vec3 = [0, 0, -(scene.force ?? 2.6)], part = scene.part ?? 'torso', at: Vec3 = [0.06, part === 'head' ? 1.65 : part === 'leg' ? 0.5 : 1.25, 0.12], hit: Strike = { type: 'soldierHit', part, armor: 'none', position: at, impulse, soldier: 5 }, end = { type: 'soldierDeath', impulse, cause: 'bullet', soldier: 5, look: 33, yaw: m.yaw, unit, position: [0, 0, 0] } as Fatal;
        m.dying = new DeathMotion(m, end, ctx, hit); if (body) many.die(m, m.dying, end, hit, ctx, time, f - 1); m.alive = false; if (!m.physics) falls.start(m, crowd, time, m.dying); return; }
      if (e.ticks) { rz = e.push[2] * (e.what === 'fall' ? 1.4 : 1); } if (e.what !== 'kneel' && e.what !== 'up' && e.what !== 'fall') struck(m, e.part ?? 'torso', e.push, [0.06, e.part?.startsWith('leg') ? 0.5 : 1.25, 0.12]); if (body) many.event({ type: 'body', who: 5, ...e }, m, time, f - 1);
    }
    if (body) { const had = m.physics; many.update(dt, ctx, time, f); if (!m.physics && !(had && m.frozen) && !(m.frozen && !m.alive)) plain(); } else if (m.physics) falls.update(dt, ctx, crowd); else if (m.alive || !m.frozen) plain();
    function plain() { falls.rig.sample(m, time); const r = falls.rig; for (let i = 0; i < ALL; i++) { const q = r.q[i], p = r.p[i], h = m.outfit.look.height, n = i * 12, R = r.rest[i], x = q.x, y = q.y, z = q.z, w = q.w, k = [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], P = [p.x, p.y, p.z]; for (let a = 0; a < 3; a++) { const A = k[a * 3] * h, B = k[a * 3 + 1] * h, C = k[a * 3 + 2] * h; drawn[n + a * 4] = A; drawn[n + a * 4 + 1] = B; drawn[n + a * 4 + 2] = C; drawn[n + a * 4 + 3] = P[a] - A * R.x - B * R.y - C * R.z; } } }
    const at = (j: number, a: number) => { const R = falls.rig.rest[j], n = j * 12 + a * 4; return drawn[n] * R.x + drawn[n + 1] * R.y + drawn[n + 2] * R.z + drawn[n + 3]; }; let jerk = 0, worst = 0; for (let j = 0; j < 28; j++) for (let a = 0; a < 3; a++) { const v = at(j, a), i = j * 3 + a, e = Math.abs(v - 2 * last[i] + older[i]); if (!Number.isFinite(v)) throw new Error(`${name} ${unit} ${which}: joint ${j} is not a number at ${t}`); if (e > jerk) { jerk = e; worst = j; } older[i] = last[i]; last[i] = v; } if (f > 5 && jerk > jump) { jump = jerk; jumpAt = t; joint = worst; } if (own && own.truth.acts && own.body.state === 'up') far = Math.max(far, own.body.off); if (own) steps = Math.max(steps, own.body.steps.count); low = Math.min(low, at(5, 1));
    if (process.env.TRACE && own && f % 20 === 0) { const up = (q: Float32Array, i: number) => { const x = q[i], y = q[i + 1], z = q[i + 2], w = q[i + 3]; return (Math.atan2(2 * (y * z + w * x), 1 - 2 * (x * x + z * z)) * 57.3).toFixed(0); }; console.log(t.toFixed(2), own.body.why(), 'GOAL', up((own.body as never as { goal: Float32Array }).goal, 0), up((own.body as never as { goal: Float32Array }).goal, 4), up((own.body as never as { goal: Float32Array }).goal, 8), 'pelvis', up(own.body.out.q, 0), 'wants', up(own.want.q, 0), 'chest', up(own.body.out.q, 12), 'wants', up(own.want.q, 12), 'head', up(own.body.out.q, 20), 'wants', up(own.want.q, 20)); }
    if (o.size && f % (o.every ?? 8) === 0 && t > 0.35) { const pic = new Picture(o.size, Math.round(o.size * 1.15), [at(0, 0), 0.85, at(0, 2)], scene.view); pic.floor(() => 0, 0, 0, 4); for (let i = 0; i < ALL; i++) { for (let a = 0; a < 3; a++) for (let c = 0; c < 4; c++) matrix[i * 16 + c * 4 + a] = drawn[i * 12 + a * 4 + c]; matrix[i * 16 + 15] = 1; } for (let i = 28; i < rig.parent.length; i++) { let b = i; while (b >= 28) b = rig.parent[b]; matrix.copyWithin(i * 16, b * 16, b * 16 + 16); } pic.skin(skin, matrix, [0, 0, 0], 0); tiles.push(pic); } }
  return { log: own?.body.log.map((l) => `${l.t.toFixed(2)} ${l.what}`) ?? [], picture: tiles.length ? sheet(tiles, o.cols ?? 14) : null, row: { scene: name, who: unit, by: which, steps, 'off cm': +(far * 100).toFixed(0), 'jump cm': +(jump * 100).toFixed(1), at: +jumpAt.toFixed(2), joint, 'head low': +low.toFixed(2) } };
}

/** Many at once, through the same door as the game: `n` men in rows, all shot within `over` seconds. Who ends how, and what it costs. */
export async function many(n: number, over = 0.4, seconds = 9, act?: (f: number, men: Man[], bodies: ArmyBodies, crowd: Crowd, ctx: ClientContext, time: number) => void, clip = 'idle', rate = 60) {
  const d = army(), men: Man[] = [], wrote = new Set<number>(), ctx = { camera: new PerspectiveCamera(), world: { groundHeight: () => 0 }, environment: { wetness: 0 }, params: new URLSearchParams({ body: process.env.BODY ?? '2' }), tier: process.env.TIER ?? 'high', snapshot: { players: [], vehicles: [], maimed: [] } } as unknown as ClientContext;
  const crowd = { data: d, budget: { near: 240 }, commands: new Uint32Array(64), setBones: (slot: number, rows: Float32Array) => { for (const v of rows) if (!Number.isFinite(v)) throw new Error('not a number in slot ' + slot); wrote.add(slot); }, redress() {}, solid: { add: () => true }, alloc: () => -1, hide() {}, outfits: [] as unknown[] } as unknown as Crowd;
  for (let i = 0; i < n; i++) { const unit = KINDS[i % 4], m = new Man(d, dressUp(d, lookOf(unit, 33 + i)), i + 1, UNITS.indexOf(unit), 33 + i); m.position = [(i % 5) * 1.1, 0, Math.floor(i / 5) * 1.3]; m.yaw = Math.PI; m.slot = i + 1; m.distance = 4 + i * 0.4; crowd.outfits[i + 1] = m.outfit; men.push(m); }
  const falls = new Falls(crowd), bodies = new ArmyBodies(ctx, crowd, falls, (id) => men[id - 1]); while (!engine()) await new Promise((r) => setTimeout(r, 5));
  let time = 3, most = 0, cost = 0, worst = 0; const dt = 1 / rate, gaps: string[] = [];
  for (let f = 0; f * dt < seconds; f++) {
    const at = (i: number) => Math.round(30 + i / n * over * 60);
    for (const [i, m] of men.entries()) { m.seen = f; m.drawn = f - 1; if (f === at(i) && m.alive) { const impulse: Vec3 = [0.4, 0, -2.6], p = m.position, hit: Strike = { type: 'soldierHit', part: 'torso', armor: 'none', position: [p[0], 1.25, p[2] + 0.1], impulse, soldier: m.id }, end = { type: 'soldierDeath', impulse, cause: 'bullet', soldier: m.id, look: m.seed, yaw: m.yaw, unit: KINDS[i % 4], position: p } as Fatal; m.dying = new DeathMotion(m, end, ctx, hit); m.fall = m.dying.clip; bodies.die(m, m.dying, end, hit, ctx, time, f - 1); m.alive = false; falls.queue(m); } }
    time += dt; wrote.clear(); falls.launch(crowd, time); falls.update(dt, ctx, crowd); for (const m of men) { m.anim = ANIMS.indexOf((m.alive ? clip : 'death') as never); if (!m.physics && !m.frozen) march(crowd as never, m, 0, ctx, dt, time, f === 0, true, 0); }
    act?.(f, men, bodies, crowd, ctx, time); const own = men.filter((m) => m.physics); const t = performance.now(); bodies.update(dt, ctx, time, f); const c = performance.now() - t; cost += c; worst = Math.max(worst, c); most = Math.max(most, bodies.bodies.filter((s) => s.man).length);
    for (const m of own) if (!wrote.has(m.slot) && m.physics) gaps.push(`${m.id} at ${f}`);
  }
  return { most, busy: bodies.bodies.filter((s) => s.man).length, stuck: men.filter((m) => m.physics).length, resting: men.filter((m) => m.frozen).length, gaps, lost: bodies.lost, ms: cost / (seconds * 60), worst, low: Math.min(...men.map((m) => m.chest[1])), high: Math.max(...men.filter((m) => m.frozen && m.physics === false).map((m) => m.chest[1])) };
}
