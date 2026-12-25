// Tester J, order "bad-line", part 2: the physical bodies (?body=2) over a bad line, without a browser. Run from a checkout of b6448d47, in answers/:
//   node --experimental-strip-types --no-warnings answers/bodies.ts <mission> <act> <seed> <ping 200|0> [seconds]
// Three friends from the start, a fourth at 68 s (a room holds four). On the machine of friend 2 and on the late one's, every player's body and the
// nearest soldiers' bodies are moved from what that machine has received, with the game's own Hook and ArmyBodies. Prints one RESULT line of JSON.
import { existsSync, readFileSync } from 'node:fs';
import { Object3D, PerspectiveCamera } from 'three/webgpu';
import { startAt } from '../src/lab/adapter.ts';
import { hurt } from '../src/sim/combat.ts';
import { contactPlayer } from '../src/sim/body.ts';
import { strike } from '../src/shared/movement.ts';
import { nudge } from '../src/shared/stride.ts';
import { Animator, type Shown } from '../src/client/characters/players/animator.ts';
import { grips, type Clip as PClip, type Motion } from '../src/client/characters/players/data.ts';
import { Rig } from '../src/client/characters/players/skeleton.ts';
import { engine, Hook } from '../src/client/characters/physical/hook.ts';
import { ArmyBodies } from '../src/client/characters/physical/army.ts';
import type { Crowd } from '../src/client/characters/army/crowd.ts';
import { type Clip, type MotionData } from '../src/client/characters/army/data.ts';
import { Falls } from '../src/client/characters/army/falls.ts';
import { DeathMotion } from '../src/client/characters/army/impact.ts';
import { Man, pose as march } from '../src/client/characters/army/march.ts';
import { dressUp } from '../src/client/characters/army/outfit.ts';
import { backup } from '../src/client/characters/army/standin.ts';
import { lookOf } from '../src/shared/look.ts';
import { ANIMS, TICK_RATE } from '../src/shared/constants.ts';
import { Button, type PlayerState, type SimEvent, type Vec3 } from '../src/shared/types.ts';
import { worldQuery } from '../src/client/core/level.ts';
import { Evening, type Friend } from '../tests/net/friends.ts';

const [mission, act, seedS = '1', pingS = '200', secondsS = '120'] = process.argv.slice(2), seed = +seedS, ping = +pingS, SECONDS = +secondsS, JOIN = 68;
let chance = seed * 31 + 7; Math.random = () => (chance = (chance * 16807) % 2147483647) / 2147483647;

// The players' bones, as tools/characters/physical/course.ts reads them.
const folder = 'assets/built/characters/players';
const info = JSON.parse(readFileSync(`${folder}/motion.json`, 'utf8')), bin = readFileSync(`${folder}/motion.bin`);
const motion: Motion = { frames: new Int16Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength)), clips: Object.fromEntries((info.clips as PClip[]).map((c) => [c.name, c])), parent: info.parents, rest: Float32Array.from(info.rest.flat()), tips: info.tips };
const rig = new Rig(motion, grips(JSON.parse(readFileSync(`${folder}/grips.json`, 'utf8'))));
// The army's bones, as tools/characters/physical/soldiers.ts reads them.
function army(): MotionData {
  const dir = 'assets/built/characters/army/', d = backup(); if (!existsSync(`${dir}army.json`)) throw new Error('no army pack');
  const m = JSON.parse(readFileSync(`${dir}motion.json`, 'utf8')), i = JSON.parse(readFileSync(`${dir}army.json`, 'utf8')), raw = readFileSync(`${dir}motion.bin`);
  return { ...d, clips: m.clips, frames: new Uint32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)), skeletons: m.skeletons.map((s: any) => ({ parents: s.parents, rest: Float32Array.from(s.rest.flat()) })), clip: new Map(m.clips.map((c: Clip) => [c.name, c])), part: new Map(i.parts.map((p: { name: string }, id: number) => [p.name, { ...p, id }])) } as MotionData;
}
const data = army();
while (!engine()) await new Promise((r) => setTimeout(r, 5));

const flat2 = (a: number, b: number) => Math.hypot(a, b);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
interface Stat { frames: number; max: number; over: number; at: string }
const stat = (): Stat => ({ frames: 0, max: 0, over: 0, at: '' });
const put = (s: Stat, v: number, bar: number, at: () => string) => { s.frames++; if (v > bar) s.over++; if (v > s.max) { s.max = v; s.at = at(); } };
const stats: Record<string, Stat> = {};
const S = (k: string) => (stats[k] ??= stat());
let nan = 0; const nans: string[] = [], frozen: string[] = [], jumps: string[] = [], offs: string[] = [], lostBodies: number[] = [], aways: string[] = [];
const clockOf = (t: number) => { const s = (t - t0) / 1000; return `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`; };
let t0 = 0;

/** What one machine draws of one player. */
interface PB { hook: Hook; a: Animator; mount: Object3D; s: Shown; last: Float32Array; older: Float32Array; raw1: Float32Array; raw2: Float32Array; n: number; prevLocal: Float32Array; still: number; lies: number; where: Vec3; calm: number; ref: Animator; world: Float32Array; head: number; p1: Vec3; p2: Vec3 }
const newPB = (p: PlayerState): PB => ({ hook: new Hook(p.id, rig), a: new Animator(rig), mount: new Object3D(), s: { state: p, position: [...p.position], yaw: p.yaw, pitch: p.pitch, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false }, last: new Float32Array(84), older: new Float32Array(84), raw1: new Float32Array(84), raw2: new Float32Array(84), n: 0, prevLocal: new Float32Array(0), still: 0, lies: 0, where: [...p.position], calm: 0, ref: new Animator(rig), world: new Float32Array(84), head: 0, p1: [...p.position], p2: [...p.position] });
interface SB { last: Float32Array; older: Float32Array; n: number; still: number; lies: number; where: Vec3 }

class Watcher {
  players = new Map<number, PB>();
  men: Man[] = []; previousIndex = new Map<number, number>(); frameNo = 0; time = 3; lastT = 0;
  told = new Set<string>(); crowd: Crowd; falls: Falls; bodies: ArmyBodies; drawn = new Map<number, Float32Array>(); queue: SimEvent[] = []; sb = new Map<number, SB>(); used = new Set<number>();
  ctx: any; most = 0;
  readonly f: Friend; readonly name: string;
  constructor(f: Friend, name: string) {
    this.f = f; this.name = name;
    this.ctx = { params: new URLSearchParams('body=2'), camera: new PerspectiveCamera(), environment: { wetness: 0, snow: 0 }, tier: 'high', level: f.level, world: worldQuery(f.level.world), snapshot: null, previous: null, alpha: 0, local: null };
    this.crowd = { data, budget: { near: 240 }, commands: new Uint32Array(64), setBones: (slot: number, rows: Float32Array) => { let d = this.drawn.get(slot); if (!d) this.drawn.set(slot, d = new Float32Array(rows.length)); d.set(rows); }, redress() {}, solid: { add: () => true }, alloc: () => -1, hide() {}, outfits: [] as unknown[] } as unknown as Crowd;
    this.falls = new Falls(this.crowd); this.bodies = new ArmyBodies(this.ctx, this.crowd, this.falls, (id) => this.men[id]);
    const net = f.net as any, onEvents = net.eventListener;
    net.onEvents((events: SimEvent[]) => { onEvents(events); this.queue.push(...events); });
    const reset = f.mirror.reset.bind(f.mirror);
    f.mirror.reset = (broken) => { reset(broken); for (const b of this.players.values()) { b.a.reset(); b.ref.reset(); b.hook.rest(); b.n = 0; } this.bodies.reset(); };
  }
  events() {
    const list = this.queue.splice(0), ctx = this.ctx;
    let hit: any;
    for (const e of list as any[]) if (['brought', 'moved', 'playerRevived', 'restore', 'mission'].includes(e.type)) { this.told.add(e.type); }
    for (const e of list as any[]) {
      for (const [id, b] of this.players) {
        b.hook.event(e);
        if (e.type === 'playerHurt' && e.player === id) { const p = b.s.position; const yaw = Math.atan2(-(e.from[0] - p[0]), -(e.from[2] - p[2])); b.a.hit(yaw, e.amount); b.ref.hit(yaw, e.amount); }
      }
      if (e.type === 'body' && !e.player) this.bodies.event(e, this.men[e.who], this.time, this.frameNo - 1);
      if (e.type === 'soldierHit') hit = e;
      if (e.type === 'soldierDeath') {
        const m = this.men[e.soldier];
        if (!m || m.unit === 10 || (m.physics && !m.alive) || m.frozen || m.dying) continue;
        const impact = new DeathMotion(m, e, ctx, hit?.soldier === m.id ? hit : undefined);
        m.dying = impact;
        this.bodies.die(m, impact, e, hit?.soldier === m.id ? hit : undefined, ctx, this.time, this.frameNo - 1);
      }
    }
  }
  frame(at: Readonly<Vec3>, blend: number, now: number) {
    if (this.frameNo % 120 === 0) this.told.clear();
    const f = this.f, snap = f.snapshot!, prev = f.previous ?? snap, me = f.me!, ctx = this.ctx;
    const dt = this.lastT ? Math.min((now - this.lastT) / 1000, 0.1) : 1 / 60; this.lastT = now; this.time += dt; this.frameNo++;
    Object.assign(ctx, { snapshot: snap, previous: prev, alpha: blend, level: f.level, local: { state: me, position: at } });
    this.events();
    for (const p of snap.players) {
      const mine = p.id === f.net.playerId; let b = this.players.get(p.id);
      if (!b) this.players.set(p.id, b = newPB(mine ? me : p));
      const s = b.s;
      if (mine) { s.state = me; for (let i = 0; i < 3; i++) s.position[i] = at[i]; s.yaw = me.yaw; s.pitch = me.pitch; s.zoom += ((me.aiming ? 1 : 0) - s.zoom) * Math.min(1, dt * 14); }
      else { const old = prev.players.find((q) => q.id === p.id) ?? p, t = blend; s.state = p; for (let i = 0; i < 3; i++) s.position[i] = old.position[i] + (p.position[i] - old.position[i]) * t; s.yaw = old.yaw + wrap(p.yaw - old.yaw) * t; s.pitch = old.pitch + (p.pitch - old.pitch) * t; s.zoom += ((p.aiming ? 1 : 0) - s.zoom) * Math.min(1, dt * 14); }
      const q = s.state;
      s.helping = q.stance === 'stand' && !!((q.motion?.buttons ?? 0) & Button.use) && snap.players.some((o) => o.id !== q.id && o.stance === 'downed' && flat2(o.position[0] - q.position[0], o.position[2] - q.position[2]) < 2.2);
      this.player(p.id, b, dt, now);
    }
    this.soldiers(at, blend, dt, now);
  }
  player(id: number, b: PB, dt: number, now: number) {
    const s = b.s, p = s.state, a = b.a, ctx = this.ctx, key = `${this.name} player ${id}`;
    a.update(dt, s, ctx.level.world, null);
    b.mount.position.fromArray(a.mountPosition); b.mount.quaternion.fromArray(a.mountQuaternion);
    const world = (a: Animator, out: Float32Array) => { const q = a.pose.p, cs = Math.cos(a.yaw), sn = Math.sin(a.yaw); for (let j = 0; j < 28; j++) { out[j * 3] = s.position[0] + q[j * 3] * cs + q[j * 3 + 2] * sn; out[j * 3 + 1] = s.position[1] + q[j * 3 + 1]; out[j * 3 + 2] = s.position[2] - q[j * 3] * sn + q[j * 3 + 2] * cs; } return out; };
    // `ref` never meets a body: the same clips on their own, to tell what the body adds.
    b.ref.update(dt, s, ctx.level.world, null);
    const raw = world(b.ref, new Float32Array(84));
    b.hook.update(dt, ctx, a, s, b.mount);
    const w = world(a, b.world); b.head = a.pose.p[16];
    for (let i = 0; i < 84; i++) if (!Number.isFinite(w[i])) { nan++; if (nans.length < 8) nans.push(`${key} ${clockOf(now)}`); return; }
    if (!Number.isFinite(b.mount.position.x + b.mount.quaternion.w)) { nan++; if (nans.length < 8) nans.push(`${key} gun ${clockOf(now)}`); }
    const moved = flat2(s.position[0] - b.where[0], s.position[2] - b.where[2]) , lifted = Math.abs(s.position[1] - b.where[1]);
    b.where = [...s.position] as Vec3;
    // Put somewhere (a checkpoint, a car, the start), or in a seat: no comparison across that.
    const put_ = moved > 1 || lifted > 1 || p.vehicle !== null || now - this.f.brought < 1500;
    if (put_) { b.n = 0; b.calm = 0.3; return; }
    b.calm = Math.max(0, b.calm - dt);
    const body = b.hook.body?.body, state = body?.state ?? 'off', busy = !!b.hook.body?.busy;
    const desc = () => `${key} ${clockOf(now)} ${p.stance}${p.floored ? ' floored' : ''} body ${state}`;
    // How long he is drawn somewhere else than where the game has him.
    const gap = flat2(w[0] - s.position[0], w[2] - s.position[2]), any_ = b as any;
    if (gap > 2) { any_.away ??= { from: now, most: 0, n: 0, first: `${desc()} busy ${busy} told ${[...this.told].join(' ')}` }; any_.away.most = Math.max(any_.away.most, gap); any_.away.n++; }
    else if (any_.away) { if (aways.length < 40) aways.push(`${any_.away.first}: up to ${any_.away.most.toFixed(1)} m for ${(any_.away.n / 60).toFixed(2)} s`); any_.away = undefined; }
    const acts = p.health > 0 && !p.floored && (p.stance === 'stand' || p.stance === 'crouch');
    // Pelvis: from where the game on this machine has him, and what the body adds to the animation.
    const far = flat2(w[0] - s.position[0], w[2] - s.position[2]), added = flat2(w[0] - raw[0], w[2] - raw[2]);
    const truth = evening.game.s.players.find((x) => x.id === id);
    if (acts) {
      put(S('player far'), far, 0.25, desc); put(S('player animation alone far'), flat2(raw[0] - s.position[0], raw[2] - s.position[2]), 0.25, desc); put(S('player body adds'), added, 0.25, desc);
      if (busy && body) put(S('player body.off'), body.off, 0.25, desc);
      if (truth) put(S('player far from server'), flat2(w[0] - truth.position[0], w[2] - truth.position[2]), 0.25, desc);
      if (far > 0.25 && offs.length < 40 && (!offs.length || !offs.at(-1)!.startsWith(`${key} ${clockOf(now).slice(0, 4)}`))) offs.push(`${desc()} ${far.toFixed(2)} m (animation alone ${flat2(raw[0] - s.position[0], raw[2] - s.position[2]).toFixed(2)})`);
    }
    // Largest jump within one picture: how far a joint is from where it was going.
    if (b.n >= 2 && !b.calm) {
      let e = 0, er = 0;
      for (let i = 0; i < 84; i += 3) {
        e = Math.max(e, Math.hypot(w[i] - 2 * b.last[i] + b.older[i], w[i + 1] - 2 * b.last[i + 1] + b.older[i + 1], w[i + 2] - 2 * b.last[i + 2] + b.older[i + 2]));
        er = Math.max(er, Math.hypot(raw[i] - 2 * b.raw1[i] + b.raw2[i], raw[i + 1] - 2 * b.raw1[i + 1] + b.raw2[i + 1], raw[i + 2] - 2 * b.raw1[i + 2] + b.raw2[i + 2]));
      }
      const eg = Math.hypot(...s.position.map((v, i) => v - 2 * b.p1[i] + b.p2[i]));
      put(S('player jump, the place the machine has'), eg, 0.45, desc); put(S('player jump the body adds'), e > er + 0.2 ? e : 0, 0.45, desc);
      put(S('player jump'), e, 0.45, desc); put(S('player jump, animation alone'), er, 0.45, desc);
      if (e > 0.45 && jumps.length < 40) jumps.push(`${desc()} ${e.toFixed(2)} m (animation alone ${er.toFixed(2)}, place ${eg.toFixed(2)})`);
    }
    b.older.set(b.last); b.last.set(w); b.raw2.set(b.raw1); b.raw1.set(raw); b.p2 = b.p1; b.p1 = [...s.position] as Vec3; b.n++;
    // Stands or lies frozen while the game moves him.
    const speed = moved / Math.max(dt, 1e-3);
    let same = b.prevLocal.length > 0;
    for (let i = 0; same && i < a.pose.local.length; i++) if (Math.abs(a.pose.local[i] - b.prevLocal[i]) > 1e-4) same = false;
    b.prevLocal = Float32Array.from(a.pose.local);
    b.still = same && speed > 0.5 ? b.still + dt : 0;
    b.lies = acts && a.pose.p[16] < 0.6 && speed > 0.5 ? b.lies + dt : 0;
    if (b.still > 3 && b.still - dt <= 3) frozen.push(`${desc()} stands rigid while moved`);
    if (b.lies > 3 && b.lies - dt <= 3) frozen.push(`${desc()} lies while moved`);
  }
  soldiers(at: Readonly<Vec3>, blend: number, dt: number, now: number) {
    const f = this.f, v = f.snapshot!.soldiers, prev = (f.previous ?? f.snapshot!).soldiers, ctx = this.ctx;
    const where = new Map<number, number>(); for (let j = 0; j < prev.count; j++) where.set(prev.id[j], j);
    for (let i = 0; i < v.count; i++) {
      const id = v.id[i], d = flat2(v.x[i] - at[0], v.z[i] - at[2]);
      let m = this.men[id];
      if (!m && d > 32) continue;
      if (!m || m.seed !== v.look[i] || m.unit !== v.unit[i]) { if (m) this.bodies.leave(m); this.men[id] = m = new Man(data, dressUp(data, lookOf(v.unit[i], v.look[i])), id, v.unit[i], v.look[i]); m.slot = id + 1; this.crowd.outfits[m.slot] = m.outfit; this.sb.delete(id); }
      const fresh = m.seen !== this.frameNo - 1, j = where.get(id);
      if (j !== undefined) m.sample(v, i, prev, j, blend, dt, fresh); else m.sample(v, i, v, i, 1, dt, true);
      m.seen = this.frameNo; m.distance = d; m.drawn = this.frameNo; m.unease = 1;
      if (m.dying && !m.alive) { if (m.physics || (m.frozen && !m.dying.sleeping)) { m.position[0] = m.chest[0]; m.position[1] = m.chest[1] - 0.15; m.position[2] = m.chest[2]; } else m.dying.animate(m, dt, ctx); }
      if (d < 32 && !(!m.alive && m.frozen)) march(this.crowd as never, m, 0, ctx, dt, this.time, fresh, true, 0);
    }
    this.bodies.update(dt, ctx, this.time, this.frameNo);
    let n = 0; const seen = new Set<number>();
    for (const s of this.bodies.bodies) {
      const m = s.man; if (!m || !m.physics) continue;
      n++; seen.add(m.id); this.used.add(m.id);
      const M = s.matrices, w = new Float32Array(84), R = this.falls.rig.rest;
      for (let j = 0; j < 28; j++) for (let k = 0; k < 3; k++) { const r = R[j], o = j * 12 + k * 4; w[j * 3 + k] = M[o] * r.x + M[o + 1] * r.y + M[o + 2] * r.z + M[o + 3]; }
      const key = `${this.name} soldier ${m.id}`;
      let bad = false; for (let i = 0; i < 84; i++) if (!Number.isFinite(w[i])) bad = true;
      if (bad) { nan++; if (nans.length < 8) nans.push(`${key} ${clockOf(now)}`); continue; }
      let b = this.sb.get(m.id); if (!b) this.sb.set(m.id, b = { last: new Float32Array(84), older: new Float32Array(84), n: 0, still: 0, lies: 0, where: [...m.position] as Vec3 });
      const moved = m.alive ? flat2(m.position[0] - b.where[0], m.position[2] - b.where[2]) : 0; b.where = [...m.position] as Vec3;
      if (moved > 1) b.n = 0;
      const state = s.body.state, fallen = (s as any).fell as boolean;
      const desc = () => `${key} ${clockOf(now)} ${m.alive ? ANIMS[m.anim] : 'dead'} body ${state}`;
      if (m.alive && !fallen && ANIMS[m.anim] !== 'knockdown' && ANIMS[m.anim] !== 'getUp') { const far = flat2(w[0] - m.position[0], w[2] - m.position[2]); put(S('soldier far'), far, 0.25, desc); if (state !== 'off') put(S('soldier body.off'), s.body.off, 0.25, desc); }
      if (b.n >= 2) {
        let e = 0; for (let i = 0; i < 84; i += 3) e = Math.max(e, Math.hypot(w[i] - 2 * b.last[i] + b.older[i], w[i + 1] - 2 * b.last[i + 1] + b.older[i + 1], w[i + 2] - 2 * b.last[i + 2] + b.older[i + 2]));
        put(S('soldier jump'), e, 0.45, desc);
        if (e > 0.45 && jumps.length < 40) jumps.push(`${desc()} ${e.toFixed(2)} m`);
        let same = true; for (let i = 0; same && i < 84; i += 3) if (Math.abs(w[i] - w[0] - (b.last[i] - b.last[0])) > 1e-3 || Math.abs(w[i + 1] - b.last[i + 1]) > 1e-3) same = false;
        const speed = moved / Math.max(dt, 1e-3);
        b.still = same && m.alive && speed > 0.5 ? b.still + dt : 0;
        b.lies = m.alive && speed > 0.5 && w[16] - m.position[1] < 0.6 ? b.lies + dt : 0;
        if (b.still > 3 && b.still - dt <= 3) frozen.push(`${desc()} stands rigid while moved`);
        if (b.lies > 3 && b.lies - dt <= 3) frozen.push(`${desc()} lies while moved`);
      }
      b.older.set(b.last); b.last.set(w); b.n++;
    }
    for (const id of this.sb.keys()) if (!seen.has(id)) this.sb.delete(id);
    this.most = Math.max(this.most, n);
  }
}

const line = ping ? { ping, jitter: ping * 0.2, loss: 0.02 } : { ping: 0, jitter: 0, loss: 0 };
const evening = new Evening(line, seed), watchers: Watcher[] = [];
const watch = (f: Friend, name: string) => {
  const w = new Watcher(f, name), any = f as any, own = any.watch.bind(f);
  watchers.push(w);
  any.watch = (at: Vec3, blend: number) => { own(at, blend); if (f.snapshot && f.me && t0) w.frame(at, blend, evening.time.now); };
  return w;
};
let stopped = '';
const happened: string[] = [], late: any[] = [];
let events: string[] = [];
try {
  await evening.arrive(mission);
  await evening.arrive(); await evening.arrive();
  startAt(evening.game, act); for (const f of evening.friends) f.brought = evening.time.now + 500;
  await evening.run(3);
  t0 = evening.time.now;
  watch(evening.friends[1], 'early');
  const game = evening.game;
  const queue: (() => void)[] = []; let hold: number[] = [];
  const was = new Map<number, string>();
  const tick = game.tick.bind(game);
  game.tick = () => {
    for (const i of hold) if (game.s.kit[i]) { game.s.kit[i].rescue = 0; if (game.s.players[i]?.stance === 'downed') game.s.kit[i].bleed = 3000; }
    const out = tick(); for (const q of queue.splice(0)) q(); for (const p of game.s.players) { if (was.has(p.id) && was.get(p.id) !== p.stance && [was.get(p.id), p.stance].some((x) => x === 'dead' || x === 'downed')) say(`  server: player ${p.id} ${was.get(p.id)} -> ${p.stance}`); was.set(p.id, p.stance); } return out;
  };
  const P = (i: number) => game.s.players[i];
  const say = (what: string) => happened.push(`${clockOf(evening.time.now)} ${what}`);
  // As the game does it: sim/army.ts moves him with `strike` (a soldier's blow, speed 9) and tells it as sim/body.ts `shoved` does.
  const shove = (i: number, x: number, z: number) => queue.push(() => { const p = P(i); if (!p || p.health <= 0 || p.vehicle !== null) return say(`push of player ${i} left out: ${p?.stance}`); const d = Math.hypot(x, z), v: Vec3 = [(x / d) * 9, 0, (z / d) * 9]; strike(p, (x / d) * nudge(9), (z / d) * nudge(9)); contactPlayer(game, p, { what: 'shove', part: 'torso', cause: 'hands', push: v, metres: 9 * 0.035 }); say(`player ${i} pushed`); });
  const fall = (i: number, x: number, z: number) => queue.push(() => { const p = P(i); if (!p || p.health <= 0 || p.vehicle !== null) return say(`fall of player ${i} left out: ${p?.stance}`); const d = Math.hypot(x, z), v: Vec3 = [(x / d) * 9, 0, (z / d) * 9]; p.floored = 20; p.reloading = false; strike(p, (x / d) * nudge(9), (z / d) * nudge(9)); contactPlayer(game, p, { what: 'fall', cause: 'hands', push: v, ticks: 20, metres: 9 * 0.05 }); say(`player ${i} thrown down`); });
  const down = (i: number) => queue.push(() => { const p = P(i); if (!p || p.health <= 0) return say(`down of player ${i} left out: ${p?.stance}`); if (p.vehicle !== null) return say(`down of player ${i} left out: in a vehicle`); hurt(game, p, 1e4, [p.position[0] + 1, p.position[1] + 1, p.position[2]]); say(`player ${i} ${p.health ? 'NOT down' : 'down'}`); });
  /** If nobody has helped him up by himself, this does what sim/players.ts does when somebody has. */
  const revive = (i: number) => queue.push(() => { const p = P(i); if (!p || p.stance !== 'downed') return say(`player ${i} is ${p?.stance}, no revival forced`); p.health = 78; p.stance = 'crouch'; game.s.kit[i].rescue = 0; game.events.push({ type: 'playerRevived', player: p.id, by: null } as never); say(`player ${i} revived by the script`); });
  const plan: [number, () => void | Promise<void>][] = [
    [6, () => shove(0, 2.4, 0)], [10, () => shove(1, 0, -3)], [14, () => shove(2, -2, 1.5)], [20, () => fall(2, 0, 4.5)], [28, () => shove(0, 0, -2.4)],
    [32, () => down(1)], [46, () => revive(1)], [52, () => fall(0, -4, 0)], [58, () => { hold = [2]; down(2); }], [60, () => { hold = [2, 1]; down(1); }], [JOIN - 2, () => queue.push(() => { hold = [2]; const k = game.s.kit[1]; if (P(1)?.stance === 'downed') { k.bleed = 1; k.rescue = 0; say('player 1 bleeds out'); } })],
    [JOIN, async () => { say('the fourth comes'); const f = await evening.arrive(); watch(f, 'late'); }],
    ...[JOIN + 0.5, JOIN + 1, JOIN + 2, JOIN + 4, JOIN + 8, JOIN + 14].map((t): [number, () => void] => [t, () => compare(t)]),
    [86, () => { hold = []; }], [96, () => revive(2)], [100, () => shove(3, 2.6, 0.5)], [104, () => shove(0, -2.6, 0)], [110, () => fall(3, 0, -4.5)],
  ];
  function compare(t: number) {
    const [a, b] = watchers;
    if (!b) return;
    for (const p of game.s.players) {
      const x = a.players.get(p.id), y = b.players.get(p.id);
      if (!x || !y || p.id === b.f.net.playerId) continue;
      const dx = x.world[0] - y.world[0], dy = x.world[1] - y.world[1], dz = x.world[2] - y.world[2];
      let mean = 0, most = 0, shape = 0;
      for (let i = 0; i < 84; i += 3) { const d = Math.hypot(x.world[i] - y.world[i], x.world[i + 1] - y.world[i + 1], x.world[i + 2] - y.world[i + 2]); mean += d / 28; most = Math.max(most, d); shape += Math.hypot(x.world[i] - y.world[i] - dx, x.world[i + 1] - y.world[i + 1] - dy, x.world[i + 2] - y.world[i + 2] - dz) / 28; }
      late.push({ after: t - JOIN, player: p.id, stance: p.stance, pelvis: +Math.hypot(dx, dy, dz).toFixed(2), jointsMean: +mean.toFixed(2), jointMost: +most.toFixed(2), shape: +shape.toFixed(2), head: [+x.head.toFixed(2), +y.head.toFixed(2)], lateHasBody: !!y.hook.body?.busy });
    }
  }
  for (const [t, what] of plan) {
    if (t > SECONDS) break;
    await evening.run(Math.max(0, t - (evening.time.now - t0) / 1000));
    await what();
  }
  await evening.run(Math.max(0, SECONDS - (evening.time.now - t0) / 1000));
} catch (error) { stopped = (error as Error).stack!.split('\n').slice(0, 4).join(' '); }
evening.time.restore();
for (const w of watchers) lostBodies.push([...w.players.values()].reduce((n, b) => n + b.hook.lost, 0), w.bodies.lost);
const table = Object.fromEntries(Object.entries(stats).map(([k, s]) => [k, { frames: s.frames, max: +s.max.toFixed(2), over: s.over, at: s.at }]));
console.log('RESULT ' + JSON.stringify({ mission, act, seed, ping, seconds: SECONDS, stats: table, nan, frozen: frozen.length, lost: lostBodies, soldiers: watchers.map((w) => ({ most: w.most, different: w.used.size })), late, stopped }));
for (const x of happened) console.log('  DID ' + x);
for (const x of nans) console.log('  NAN ' + x);
for (const x of frozen.slice(0, 30)) console.log('  FROZEN ' + x);
for (const x of jumps) console.log('  JUMP ' + x);
for (const x of aways) console.log('  AWAY ' + x);
for (const x of offs.slice(0, 25)) console.log('  OFF ' + x);
process.exit(0);
