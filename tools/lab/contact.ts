// npm run lab -- contact 01           What passes through what? Whole games without pictures, the rules and the bar of docs/CONTACT.md. Runs on any machine.
//   --seeds 2 (games alone)   --crews 4 (games together, by size, 0: none)   --minutes 25 (longest game)   --act truck   --out games.json
//   --seed 2 --crew 4             One game by itself, for a cloud machine: one job for each game, all side by side.
//   --table <files>           Adds up kept answers (--out) into one table and plays nothing.
//
// At every step everybody and everything within 60 m of a player is looked at: soldiers, riders with their whole horse, dogs, engines, the people of the stage,
// players and cars, against walls, houses, furniture, parked cars, pieces of a course, each other and the floor. A case is one of them in one thing until it is
// free for half a second. Contact on purpose is left out by the STATE somebody is in (climbing, thrown, sitting, through a window, held), never by a wider limit.
//
// Two sorts of proof for a wall. A body that is long (a horse) is a line from croup to nose: what of it lies behind the first wall counts, so a fence as thin as a
// hand is found as well as a house. A body that is round (a man) has its middle in a box, or has gone from one side of a wall to the other between two steps.
// A piece that moves is asked in its own frame: whoever stands still on a load goes through nothing, however fast it flies.
//
// WHO DID IT: as soon as a case is severe, the next steps are run with the places of the army watched, and the line of code that wrote this man's place is kept.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { ANIMS, CHARACTERS, UNITS } from '../../src/shared/constants.ts';
import type { SimEvent, Snapshot, Vec3 } from '../../src/shared/types.ts';
import { isFlat } from '../../src/shared/city.ts';
import { panelCovers } from '../../src/shared/city-load.ts';
import { handling, vehicleHeight } from '../../src/shared/vehicle.ts';
import type { Game, Mission, SimOptions } from '../../src/sim/index.ts';
import type { World } from '../../src/sim/world.ts';
import { actOf, guideOf, isComplete, isRestore, led } from '../../src/lab/adapter.ts';
import { Session } from '../../src/lab/session.ts';
import { solidRay } from '../../src/client/core/aim.ts';
import { loadScore } from '../../src/client/stage/missions.ts';
import { forget } from '../../src/client/stage/meet.ts';
import type { Frame, Score } from '../../src/client/stage/score.ts';
import { isPerson } from '../../src/client/stage/folk/roles.ts';
import { scenes } from './blocked.ts';
import { houses, Posts, type Apart } from './drawn.ts';
import { levelFor, simBuild } from './level.ts';
import { person } from './person.ts';
import { pool, worker } from './pool.ts';
import { Lens, project, type Eye } from './view.ts';
import { HANDS, Stage } from './witness.ts';
import { GHOSTS } from '../../src/sim/ghost-trunks.ts';
import { TALL } from '../../src/shared/under.ts';
import { CLIMBS } from '../../content/missions/16-first-day/places.ts';

const RIDER = 8, anim = (name: (typeof ANIMS)[number]) => ANIMS.indexOf(name);
const DEATH = anim('death'), DOWN = new Set([anim('climb'), anim('knockdown'), anim('getUp'), DEATH]), GRIPS = anim('grab');
/** Metres from a player within which it counts. */
export const REACH = 60;
/** Half a man, half a horse, and where its croup and nose are, seen from the rider. */
const MAN = 0.22, TRUNK = 0.28, CROUP = 1.1, NOSE = 1.45;
/** Half width and half length of the engines, as in src/client/core/camera.ts. */
const ENGINES = [[1.5, 2.5], [0.7, 1], [1.2, 2.6], [2.2, 2.65], [1.1, 0.3]];
/** Steps without contact after which it is another case. */
const FREE = 15;

/** Metres of one step with which somebody may start at full gallop: 36 m a second. More than that is a jump even if he goes on like that. */
const START = 1.2;
/** Further than this in one step is a jump whatever he was doing. */
const LEAP = 3, /** Getting into a long lorry or out of it. */ SEAT = 7;
export type Kind = 'wall' | 'piece' | 'bodies' | 'floats' | 'sunk' | 'jump' | 'turn' | 'appears' | 'vanishes' | 'lost' | /** Written by the check of the camera, not here. */ 'lens';
/** Steps for severe and for light, by kind. docs/CONTACT.md, "Classes and the bar". */
const BAR: Record<Kind, [severe: number, light: number]> = { wall: [2, 9], piece: [3, 9], bodies: [15, 30], floats: [9, 30], sunk: [9, 30], jump: [1, 1], turn: [9999, 1], appears: [1, 1], vanishes: [1, 1], lost: [1, 1], lens: [2, 9] };

type Shape = 'man' | 'rider' | 'dog' | 'engine' | 'car' | 'person' | 'player' | 'lens';
export interface Being {
  key: string; shape: Shape; /** Group and unit, role, or kind of car. */ who: string; at: Vec3; yaw: number;
  /** Half width and half length of whatever is a box. */ box?: [number, number]; high: number;
  /** Contact on purpose: with walls, with the floor, with others. */ free: { wall?: boolean; floor?: boolean; body?: boolean; leap?: boolean; furniture?: boolean };
  slot?: number; car?: number; /** Sits in a car. */ seat?: boolean; /** What he moved in the last step. */ go?: Vec3; /** The step he has just made, whatever it was, and how long it was if it looked like a jump: the next step tells. */ last?: Vec3; leap?: number;
}
export interface Case {
  kind: Kind; severe: boolean; who: string; shape: Shape; key: string; act: string; from: number; to: number; /** Steps in it. */ n: number;
  what: string; deep: number; /** Step at which it was deepest, and where. */ worst: number; at: Vec3;
  /** Metres to the nearest player at the closest. */ far: number; /** Steps in the picture of a player and not covered. */ seen: number;
  /** The first step in which it was in sight. */ first?: number; /** In a scene with a camera of its own. */ scene: boolean; /** Lines of code that moved him. */ by?: string[];
}
export interface Played { mission: string; seed: number; crew: number; ticks: number; finished: boolean; stopped?: string; acts: { id: string; from: number; to: number }[]; cases: Case[]; /** Ways of everybody: x, y, z in metres, one a cell. */ ways: { men: string; horses: string; cars: string }; stage: string; seconds: number; /** Drawn and not solid, or the other way round. */ apart?: Apart[]; posts?: [unknown: number, known: number] }

const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const round = (p: Vec3): Vec3 => p.map((v) => +v.toFixed(2)) as Vec3;
const between = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

/** Names what blocked() met there. */
export function thing(w: World, x: number, y: number, z: number, r: number, h: number): { what: string; piece?: number; furniture?: boolean } | null {
  const course = w.course;
  if (course && course.overlap(x, y, z, r, h) > 0.03) return { what: `piece ${course.def.pieces?.[course.found]?.id ?? course.found}`, piece: course.found };
  const car = w.lot?.overlap(x, y, z, r, h);
  if (car) return { what: `parked car ${car.home.id}` };
  if (w.blocked(x, y, z, r, h, true)) {
    // Trees and posts are measured by themselves, round and to the centimetre, whether the rules know them or not: see walls(). So a count before and one after can be compared.
    if (w.post >= 0) return null;
    if (w.stopped < 0) return { what: 'kerb, wall or trunk of the ground' };
    const { panel: p, b } = w.boxes[w.stopped];
    return { what: `${p.furnishing ? 'furniture' : p.kind} (${p.build}) of ${b}`, furniture: !!p.furnishing };
  }
  return null;
}
/** blocked() calls a doorway closed when the head does not fit under its lintel. Is anything solid just where he stands, from his knee up? */
function solid(w: World, x: number, y: number, z: number, high: number): boolean {
  if (w.stopped < 0) return true;
  for (let up = 0.4; up <= high + 0.01; up += 0.1) for (const i of w.around(x, z, 0.1)) {
    if (!w.active(i)) continue;
    const o = w.boxes[i], p = o.panel, dx = x - p.center[0], dy = y + up - p.center[1], dz = z - p.center[2], v = dx * o.s + dz * o.c, side = dx * o.c - dz * o.s, tall = dy * o.cp + v * o.sp, deep = v * o.cp - dy * o.sp;
    if (Math.abs(side) <= p.half[0] + 0.02 && Math.abs(tall) <= p.half[1] && Math.abs(deep) <= p.half[2] + 0.02 && panelCovers(p, Math.max(-p.half[0], Math.min(p.half[0], side)), isFlat(p.kind) ? Math.max(-p.half[2], Math.min(p.half[2], deep)) : tall)) return true;
  }
  return false;
}
/** How far to free air, metres, up to two. */
function out(w: World, x: number, y: number, z: number, h: number): number {
  for (let d = 0.05; d < 2; d += d < 0.5 ? 0.05 : 0.15) for (let k = 0; k < 8; k++) if (!w.blocked(x + Math.sin((k * Math.PI) / 4) * d, y, z + Math.cos((k * Math.PI) / 4) * d, 0.02, h, true)) return d;
  return 2;
}
/** Metres to the first wall, piece or parked car. The ground is none. */
function free(w: World, x: number, y: number, z: number, dx: number, dz: number, limit: number, pieces = true): { far: number; what: string; piece?: number } {
  let far = limit, what = '', piece: number | undefined;
  const i = w.ray(x, y, z, dx, 0, dz, limit);
  if (i >= 0) { const { panel: p, b } = w.boxes[i]; far = w.distance; what = `${p.furnishing ? 'furniture' : p.kind} (${p.build}) of ${b}`; }
  const car = w.lot?.ray(x, y, z, dx, 0, dz, far); if (car) { far = w.lot!.distance; what = `parked car ${car.home.id}`; }
  const c = pieces && w.course ? w.course.ray(x, y, z, dx, 0, dz, far) : -1; if (c >= 0) { far = w.course!.distance; what = `piece ${w.course!.def.pieces?.[c]?.id ?? c}`; piece = c; }
  return { far, what, piece };
}
/** Whether a piece is the body of the engine that stands here: its middle goes where the engine's goes. A siege tower climbs a kerb half a second later than its axle. */
const its = (w: World, piece: number, at: Vec3) => { const { p } = w.course!.poseAt(piece, w.course!.now); return Math.hypot(p[0] - at[0], p[2] - at[2]) < 0.35 && Math.abs(p[1] - at[1]) < 0.6; };
/**
 * What stands between the place where he was and the place where he is, at height `up`. A piece that moves is asked in its own frame: the place where he was goes
 * along with it, so that both belong to the tick in which it stands where it stands now. In the frame of the world the rail of a moving load lies between the two
 * places of everybody who stands still beside it (Mission 14: 15 cm inside the rail, 0.44 m in a step, and counted as gone through it), and whoever walks through
 * that rail while it flies the other way was never found. Houses do not go along: they are asked in the world.
 */
function crossed(w: World, was: Vec3, at: Vec3, up: number): ReturnType<typeof free> {
  const none = { far: 0, what: '' } as ReturnType<typeof free>, c = w.course, between = (a: Vec3, pieces = true) => { const dx = at[0] - a[0], dz = at[2] - a[2], d = Math.hypot(dx, dz); return d > 0.02 && d < 0.7 ? free(w, a[0], up, a[2], dx / d, dz / d, d, pieces) : none; };
  const seen = between(was); if (!c || (seen.what && seen.piece === undefined)) return seen;
  // The one he stands on, and whatever lies on his way.
  const ask = [seen.piece ?? -1, Math.max(c.under(at, c.now), c.under(was, c.now - 1))];
  for (let k = 0; k < ask.length && k < 8; k++) {
    const i = ask[k]; if (i < 0 || ask.indexOf(i) < k) continue;
    const a: Vec3 = [...was]; c.carry(i, a); const m = between(a); if (m.piece === i) return m;
    if (m.piece !== undefined) ask.push(m.piece);
  }
  return between(was, false);
}
/** Is it in the picture of this lens, and does anything of it arrive there? */
export function insight(w: World, eye: Eye, b: Being): boolean {
  const s = Math.sin(b.yaw), c = Math.cos(b.yaw), long = b.shape === 'rider' ? NOSE : b.box ? b.box[1] : 0, points: Vec3[] = [];
  for (const up of b.shape === 'rider' ? [2.3, 1.2] : b.shape === 'dog' ? [0.5] : [b.high * 0.9, b.high * 0.6, b.high * 0.3]) points.push([b.at[0], b.at[1] + up, b.at[2]]);
  if (long) for (const f of [long, -long * 0.8]) points.push([b.at[0] - s * f, b.at[1] + Math.min(1.3, b.high * 0.7), b.at[2] - c * f]);
  for (const p of points) {
    const [x, y, z] = project(eye, p);
    if (z < 0.2 || Math.abs(x) > 1 || Math.abs(y) > 1) continue;
    const d: Vec3 = [p[0] - eye.at[0], p[1] - eye.at[1], p[2] - eye.at[2]], far = Math.hypot(...d);
    if (far > REACH + 8) continue;
    d[0] /= far; d[1] /= far; d[2] /= far;
    if (solidRay(w, eye.at, d, far, true) > far - 0.35) return true;
  }
  return false;
}
/** Shortest way between two lines on the ground, sampled: horses are short. */
function apart(a: Being, b: Being): number {
  const line = (e: Being) => (e.shape === 'rider' ? [-0.9, -0.45, 0, 0.45, 0.9] : [0]).map((f) => [e.at[0] - Math.sin(e.yaw) * f, e.at[2] - Math.cos(e.yaw) * f]);
  let best = Infinity;
  for (const [x, z] of line(a)) for (const [u, v] of line(b)) best = Math.min(best, Math.hypot(x - u, z - v));
  return best;
}
/** How deep a point is in a box that stands on the ground, metres, negative outside. */
function inBox(b: Being, x: number, z: number): number {
  const s = Math.sin(b.yaw), c = Math.cos(b.yaw), dx = x - b.at[0], dz = z - b.at[2];
  return Math.min(b.box![0] - Math.abs(dx * c - dz * s), b.box![1] - Math.abs(dx * s + dz * c));
}
/** Two boxes: how far one would have to move, negative when they are apart. */
function boxes(a: Being, b: Being): number {
  let best = Infinity;
  for (const yaw of [a.yaw, a.yaw + Math.PI / 2, b.yaw, b.yaw + Math.PI / 2]) {
    const x = Math.cos(yaw), z = -Math.sin(yaw), half = (e: Being) => Math.abs(Math.cos(e.yaw) * x - Math.sin(e.yaw) * z) * e.box![0] + Math.abs(Math.sin(e.yaw) * x + Math.cos(e.yaw) * z) * e.box![1];
    best = Math.min(best, half(a) + half(b) - Math.abs((a.at[0] - b.at[0]) * x + (a.at[2] - b.at[2]) * z));
  }
  return best;
}

interface Open extends Case { last: number; run: number; most: number; light: number }
/** Who has a seat in which car. Whoever has sat in it or gone along with it keeps his seat while it stands, until he leaves that place in it. */
export class Seats {
  private taken = new Map<string, { car: string; u: number; v: number }>();
  rides(b: Being, car: Being): boolean {
    const s = Math.sin(car.yaw), c = Math.cos(car.yaw), dx = b.at[0] - car.at[0], dz = b.at[2] - car.at[2], u = dx * c - dz * s, v = dx * s + dz * c, own = this.taken.get(b.key);
    const inside = inBox(car, b.at[0], b.at[2]) > 0 && b.at[1] > car.at[1] - 0.45 && b.at[1] < car.at[1] + car.high;
    if (inside && (aboard(b, car) || /\(sit/.test(b.who))) { this.taken.set(b.key, { car: car.key, u, v }); return true; }
    if (!own || own.car !== car.key) return false;
    if (inside && Math.hypot(u - own.u, v - own.v) < 0.15) return true;
    this.taken.delete(b.key); return false;
  }
}
/** Somebody came or went and no player had him in sight. No case, but the other half of one who was handed over. */
export type Unseen = { kind: 'appears' | 'vanishes'; worst: number; at: Vec3 };
/** One who goes and one who comes on the same spot within a fifth of a second are the same man, handed from the army to the stage or back. One for one. */
export function handed(cases: Case[], unseen: Unseen[] = []): Case[] {
  type One = Pick<Case, 'worst' | 'at'>;
  const gone = cases.filter((c) => c.kind === 'vanishes'), same = new Set<One>(), fits = (o: One, c: One) => !same.has(o) && Math.abs(o.worst - c.worst) <= 6 && Math.abs(o.at[1] - c.at[1]) < 2 && flat(o.at, c.at) < 2;
  for (const c of cases) if (c.kind === 'appears') {
    const was = gone.find((o) => fits(o, c));
    if (was) same.add(was).add(c);
  }
  // Behind a counter only one half of it is in sight: he is seen standing and not seen sitting, or the other way round.
  for (const c of cases) if (!same.has(c) && (c.kind === 'appears' || c.kind === 'vanishes')) {
    const other = unseen.find((o) => o.kind !== c.kind && fits(o, c));
    if (other) same.add(other).add(c);
  }
  return cases.filter((c) => !same.has(c));
}
/** Whether somebody without a floor is in deep water, or on something that swims on it: a pontoon, a boat or the roof of a bus that only the picture knows. */
export const afloat = (level: number, floor: number, y: number) => y - 0.3 <= level || (level - floor > 0.6 && y < level + 2.5);
/** How far along its way each bridge of the siege towers of mission 16 ends. Only the picture draws them, so the simulation knows no floor there. */
const ENDS = CLIMBS.map(({ run, top, land, bridge }) => (bridge ? [...run, top, land].reduce((sum, p, n, all) => sum + (n ? Math.hypot(...p.map((x, k) => x - all[n - 1][k])) : 0), 0) : -Infinity));
/** Whether a man is on one of them now: the mission counts which way he goes and how far he has come (ladders.ts there). */
export const bridged = (counters: Record<string, number>, id: number) => (counters[`up/${id}`] ?? Infinity) <= (ENDS[counters[`up/${id}/w`]] ?? -Infinity);
/** Whether somebody of the stage rides in this vehicle: he stands in the aisle of a bus, or he goes along with it and keeps his place in it. His step is that of three. */
export function aboard(b: Being, car: Being): boolean {
  if (inBox(car, b.at[0], b.at[2]) <= 0 || b.at[1] < car.at[1] - 0.45 || b.at[1] > car.at[1] + car.high) return false;
  if (/bus$/.test(car.who)) return true;
  const go = car.go, own = b.go;
  return !!go && !!own && Math.hypot(go[0], go[2]) > 0.05 && Math.hypot(own[0] - 3 * go[0], own[2] - 3 * go[2]) < 0.3 * Math.hypot(3 * go[0], 3 * go[2]);
}
export class Contact {
  readonly cases: Case[] = [];
  readonly unseen: Unseen[] = [];
  readonly ways = { men: new Set<string>(), horses: new Set<string>(), cars: new Set<string>() };
  readonly acts: Played['acts'] = [];
  finished = false; stage = 'yes';
  private readonly g: Game;
  private readonly lenses: Lens[];
  private readonly scenes: Record<string, number>;
  private readonly set: Stage | null;
  private frame: Frame | null = null;
  private queue: SimEvent[] = [];
  private open = new Map<string, Open>();
  private before = new Map<string, Being>();
  private cast = new Map<string, Being>();
  private readonly seats = new Seats();
  private scene = -1; private rest = 0; private eyes: Eye[] = [];
  private act = { id: '', from: 0 };
  /** Who is new in this step and who is gone: a rider who falls off leaves his place to a man and a horse. */
  private fresh: Being[] = []; private left: Being[] = [];
  /** Things that throw people about: where, how far, until when. */
  private blasts: { at: Vec3; r: number; until: number }[] = [];
  private died = new Set<number>(); private put = new Map<number, number>();
  private readonly tracer: Tracer;
  readonly posts: Posts;
  constructor(g: Game, score: Score | null, known: Record<string, number>, tracer: Tracer) {
    this.g = g; this.set = score && new Stage(score); this.scenes = known; this.lenses = g.s.players.map(() => new Lens(g.world)); this.tracer = tracer; this.posts = new Posts(g.world);
    if (!score) this.stage = 'no script';
  }
  after(t: number, s: Snapshot, events: readonly SimEvent[], looks: readonly (readonly [number, number])[]) {
    const { g } = this, w = g.world, act = actOf(s) || this.act.id;
    if (act !== this.act.id) { if (this.act.id) this.acts.push({ ...this.act, to: t }); this.act = { id: act, from: t }; }
    if (isComplete(events)) this.finished = true;
    this.eyes = s.players.map((p, i) => this.lenses[i].step(s, p, looks[i], events, guideOf(g)));
    this.queue.push(...events);
    this.died.clear();
    for (const e of events) {
      if (e.type === 'mission' && e.phase.startsWith('film/')) this.scene = t + Math.min(20, this.scenes[e.phase.slice(5)] ?? 12) * 30;
      if (e.type === 'explosion') this.blasts.push({ at: e.position, r: e.radius * 2 + 2, until: t + 45 });
      if (e.type === 'soldierDeath') this.died.add(e.soldier);
      // Only what the mission announces. 'moved' is the simulation's own word for a jump nobody announced (unsaid() in src/sim/index.ts): that is a case, not an excuse.
      if (e.type === 'brought') this.put.set(e.player, t + 3);
    }
    this.blasts = this.blasts.filter((b) => b.until > t);
    // The world jumps back: nothing before it says anything about what comes.
    if (isRestore(events)) { this.rest = t + 10; this.before.clear(); this.cast.clear(); for (const k of [...this.open.keys()]) this.close(k); }
    const staged = t % 3 === 0;
    if (staged) {
      if (this.set) try { this.frame = this.set.read(g, s, this.queue, t < this.scene || t < this.rest, { eyes: this.eyes.map((e) => e.at), sees: (at) => this.watched(t, { shape: 'man', at, yaw: 0, high: 1.8 } as Being) }); } catch (error) { this.stage = String(error).split('\n')[0]; this.frame = null; }
      this.queue = [];
    }
    const all = this.everybody(s), near = all.filter((b) => s.players.some((p) => flat(p.position, b.at) < REACH)), now = new Map(all.map((b) => [b.key, b]));
    this.fresh = all.filter((b) => !this.before.has(b.key)); this.left = [...this.before.values()].filter((b) => !now.has(b.key));
    for (const b of near) { this.moved(t, b); this.floor(t, w, b); this.walls(t, w, b); this.track(b); }
    this.together(t, near);
    if (staged) this.actors(t, w, s);
    this.gone(t, now);
    this.before = now;
    for (const [k, o] of this.open) if (t - o.last > FREE) this.close(k);
  }
  end(t: number) { if (this.act.id) this.acts.push({ ...this.act, to: t }); for (const k of [...this.open.keys()]) this.close(k); }

  /** The raw numbers of one of them in this step, worked out apart from the checks above: to see by hand whether a case is real. */
  raw(t: number, key: string): string {
    const b = this.before.get(key) ?? this.cast.get(key.slice(1)), w = this.g.world, a = this.g.s.army, out: string[] = [], f = (v: number) => (Math.abs(v) > 1e4 ? '-' : v.toFixed(2));
    if (!b) return `${t} ${key}: not there`;
    const [x, y, z] = b.at, s = Math.sin(b.yaw), c = Math.cos(b.yaw), i = b.slot;
    out.push(`${t} ${b.who} at ${b.at.map(f).join(' ')} yaw ${f(b.yaw)}, moved ${b.go ? f(Math.hypot(...b.go)) : '?'}${i === undefined ? '' : `, anim ${a.view.anim[i]} pose ${a.view.pose?.[i] ?? 0} hp ${f(a.hp[i])} climb ${a.climb[i]} thrown ${a.thrown[i]} gap ${a.gap[i]} vy ${f(a.vy[i])}`}, on purpose: ${Object.entries(b.free).filter(([, v]) => v).map(([k]) => k).join(' ') || 'no'}`);
    out.push(`  floors: solid under y+0.42 ${f(w.groundHeight(x, z, y + 0.42))}, y+1 ${f(w.groundHeight(x, z, y + 1))}, y+3 ${f(w.groundHeight(x, z, y + 3))}, built only y+1 ${f(w.groundHeight(x, z, y + 1, true, 0))}, terrain ${w.ground ? f(w.ground.terrainHeight(x, z)) : '-'}, pieces ${f(w.course?.top(x, z, y + 1) ?? -1e9)}, parked ${f(w.lot?.top(x, z, y + 1) ?? -1e9)}`);
    // Every five centimetres along his body, or round the outline of a car, at several heights: which panel is solid just there, holes in it left out.
    const line: [number, number][] = b.box ? [-1, 1].flatMap((i) => Array.from({ length: 41 }, (_, n): [number, number] => [i * (b.box![0] - 0.1), (n / 20 - 1) * (b.box![1] - 0.1)])).concat([-1, 1].flatMap((i) => Array.from({ length: 21 }, (_, n): [number, number] => [(n / 10 - 1) * (b.box![0] - 0.1), i * (b.box![1] - 0.1)]))) : b.shape === 'rider' ? Array.from({ length: Math.round((NOSE + CROUP) / 0.05) + 1 }, (_, n): [number, number] => [0, NOSE - n * 0.05]) : [[0, 0]];
    const hits = new Map<string, number[]>(), add = (k: string, v: number) => { const l = hits.get(k); if (l) l.push(v); else hits.set(k, [v]); };
    for (const [i, k] of line) for (const up of b.shape === 'dog' ? [0.2, 0.45] : b.shape === 'rider' ? [1.05, 1.45] : [0.45, 0.8, 1.15, 1.5]) {
      const px = x - s * k + c * i, py = y + up, pz = z - c * k - s * i;
      for (const n of w.around(px, pz, 0.1)) {
        const o = w.boxes[n], p = o.panel, dx = px - p.center[0], dy = py - p.center[1], dz = pz - p.center[2], v = dx * o.s + dz * o.c, side = dx * o.c - dz * o.s, high = dy * o.cp + v * o.sp, deep = v * o.cp - dy * o.sp;
        if (Math.abs(side) > p.half[0] || Math.abs(high) > p.half[1] || Math.abs(deep) > p.half[2]) continue;
        add(`${!w.active(n) ? 'GONE ' : !panelCovers(p, side, isFlat(p.kind) ? deep : high) ? 'THE HOLE IN ' : ''}panel ${n} ${p.kind} ${p.build} of ${o.b}, half ${p.half.map(f).join(' ')}, at height +${up}`, k);
      }
      const car = w.lot?.overlap(px, py, pz, 0.01, 0.02); if (car) add(`parked car ${car.home.id}, at height +${up}`, k);
      if (w.course && w.course.overlap(px, py, pz, 0.01, 0.02) > 0) add(`piece ${w.course.def.pieces?.[w.course.found]?.id ?? w.course.found}, at height +${up}`, k);
    }
    for (const [k, l] of hits) out.push(`  in ${k}${line.length > 1 ? `, from ${f(Math.min(...l))} to ${f(Math.max(...l))} m before his middle` : ''}`);
    // Whoever has his middle on the face of a wall has half of himself in it.
    if (!b.box && b.shape !== 'rider' && !hits.size) for (const n of w.around(x, z, 0.4)) {
      const o = w.boxes[n], p = o.panel; if (!w.active(n) || isFlat(p.kind)) continue;
      const dx = x - p.center[0], dy = y + 1 - p.center[1], dz = z - p.center[2], v = dx * o.s + dz * o.c, side = dx * o.c - dz * o.s, high = dy * o.cp + v * o.sp, off = Math.abs(v * o.cp - dy * o.sp) - p.half[2];
      if (Math.abs(side) < p.half[0] && off < 0.25) out.push(`  his middle is ${f(off)} m from the face of panel ${n} ${p.kind} ${p.build} of ${o.b}, half ${p.half.map(f).join(' ')}, ${panelCovers(p, side, high) ? 'solid at the height of his chest' : 'open at the height of his chest'}`);
    }
    const under = w.groundHeight(x, z, y + 0.42); if (!b.box && y - under > 0.1) { let near = 0; for (let d = 0.1; d < 2 && !near; d += 0.1) for (let k = 0; k < 16; k++) if (Math.abs(w.groundHeight(x + Math.sin((k * Math.PI) / 8) * d, z + Math.cos((k * Math.PI) / 8) * d, y + 0.42) - y) < 0.1) { near = d; break; } out.push(near ? `  a floor at the height of his soles begins ${f(near)} m beside him` : '  no floor at the height of his soles within two metres'); }
    const beside = [...this.before.values(), ...this.cast.values()].filter((o) => o !== b && flat(o.at, b.at) < (o.box ? 4 : 1.2)).slice(0, 5); if (beside.length) out.push(`  beside: ${beside.map((o) => `${o.who} ${f(flat(o.at, b.at))} m${o.box ? ` (${o.at.map(f).join(' ')})` : ''}`).join('; ')}`);
    out.push(`  players: ${this.g.s.players.map((p, n) => `${p.character} ${f(flat(p.position, b.at))} m ${p.stance}${p.vehicle !== null ? ' in a car' : ''}, ${insight(w, this.eyes[n], b) ? 'sees it' : 'does not see it'}`).join('; ')}`);
    return out.join('\n');
  }
  /** Everybody of the simulation in this step. */
  private everybody(s: Snapshot): Being[] {
    const out: Being[] = [], a = this.g.s.army, v = a.view, guards = this.g.s.guards;
    for (let i = 0; i < v.count; i++) {
      if (!(a.hp[i] > 0)) continue;
      const engine = v.engine?.[i] ?? 0, unit = UNITS[v.unit[i]], rider = !!(v.flags[i] & RIDER), pose = v.pose?.[i] ?? 0, wet = v.water?.[i] ?? 0, drop = Math.abs(a.vy[i]) > 0.01;
      const air = !!(a.climb[i] || a.thrown[i] || a.slid[i] || a.cling[i] || a.falling[i]), low = DOWN.has(v.anim[i]);
      out.push({ key: `s${v.id[i]}`, slot: i, shape: engine ? 'engine' : rider ? 'rider' : unit === 'dog' ? 'dog' : 'man', who: `${a.groups[a.group[i]] ?? '?'}/${engine ? ['trebuchet', 'ballista', 'ram', 'siege tower', 'mantlet'][engine - 1] : unit}`,
        at: [v.x[i], v.y[i], v.z[i]], yaw: v.yaw[i], high: engine ? 2.4 : rider ? 2.6 : unit === 'dog' ? 0.7 : pose === 1 ? 1.3 : 1.8, ...(engine && { box: ENGINES[engine - 1] as [number, number] }),
        free: { wall: air || low || !!a.gap[i], floor: air || low || wet > 0 || drop || !!a.gap[i] || bridged(this.g.s.counters, v.id[i]), body: air || low || pose === 1 || v.anim[i] === GRIPS || !!a.drag[i], leap: air || low || drop, furniture: pose > 0 } });
    }
    for (const p of s.players) {
      if (p.stance === 'dead') continue;
      const stunt = !!p.stunt || p.stance === 'mantle' || p.stance === 'air' || p.stance === 'dive' || p.vehicle !== null, held = !!guards?.[p.id]?.held || p.hooked !== undefined || !!p.netTicks || p.draggedBy !== undefined || p.dragging !== undefined || !!p.carrying || !!p.swept;
      out.push({ key: `p${p.id}`, seat: p.vehicle !== null, shape: 'player', who: `player ${p.character}`, at: [...p.position], yaw: p.yaw, high: p.under ? TALL : p.stance === 'crouch' ? 1.2 : 1.75, free: { wall: stunt || p.health <= 0, floor: stunt || !!p.swimming || p.deck !== undefined || Math.abs(p.velocity[1]) > 0.1 || p.health <= 0, body: stunt || held || p.health <= 0 || !!p.floored, leap: stunt } });
    }
    for (const v of s.vehicles) {
      // A groom holds the reins. Mounts draws the same horse before and after release.
      // The wash uses -1 only after the rider has taken her back.
      if ((v.held !== undefined && (v.kind !== 'horse' || v.held === -1)) || v.kind === 'glassBoat') continue;
      const yaw = 2 * Math.atan2(v.rotation[1], v.rotation[3]), h = handling[v.kind], fast = Math.hypot(v.velocity[0], v.velocity[2]);
      if (v.kind === 'horse') out.push({ key: `v${v.id}`, shape: 'rider', who: 'a horse to ride', at: [...v.position], yaw, high: 1.75, car: v.id, free: { floor: fast > 3 || Math.abs(v.velocity[1]) > 0.1 } });
      else out.push({ key: `v${v.id}`, shape: 'car', who: `${v.occupants.length ? 'driven ' : ''}${v.kind}`, at: [...v.position], yaw, high: vehicleHeight[v.kind], box: [h.width, h.length], car: v.id, free: { floor: fast > 3 || Math.abs(v.velocity[1]) > 0.1 } });
    }
    return out;
  }
  private note(kind: Kind, t: number, b: Being, what: string, deep: number, severe: boolean, step = 1) {
    if (t < this.rest) return;
    const key = `${kind} ${b.key}${kind === 'bodies' ? ` ${what}` : ''}`, scene = t < this.scene, seen = !scene && ((kind === 'jump' && b.shape === 'player') || this.watched(t, b));
    let o = this.open.get(key);
    if (!o) this.open.set(key, (o = { kind, severe: false, who: b.who, shape: b.shape, key: b.key, act: this.act.id, from: t, to: t, n: 0, what, deep: -1, worst: t, at: round(b.at), far: Infinity, seen: 0, scene, last: t - step, run: 0, most: 0, light: 0 }));
    o.run = severe ? (t - o.last <= step ? o.run : 0) + step : 0;
    o.most = Math.max(o.most, o.run); o.light += step; o.n += step; o.last = o.to = t; o.scene &&= scene;
    if (seen) { o.seen += step; o.first ??= t; }
    if (deep > o.deep) { o.deep = +deep.toFixed(2); o.worst = t; o.at = round(b.at); o.what = what; }
    o.far = Math.min(o.far, ...this.g.s.players.map((p) => +flat(p.position, b.at).toFixed(1)));
    if (o.most >= BAR[kind][0] && b.slot !== undefined && !o.by) { const by = this.tracer.said(b.slot, `${kind} ${b.who.replace(/\d+/g, '#')}`); if (by) o.by = by; }
  }
  private close(key: string) {
    const { last: _, run: __, most, light, ...c } = this.open.get(key)!, [severe, slight] = BAR[c.kind];
    this.open.delete(key);
    c.severe = most >= severe;
    if (c.severe || light >= slight) this.cases.push(c);
  }
  /** Of a man: his middle in a wall, or a wall between where he was and where he is. Of a horse: what lies behind the first wall. */
  private walls(t: number, w: World, b: Being) {
    const [x, y, z] = b.at;
    if (b.free.wall || !Number.isFinite(y)) return;
    const s = Math.sin(b.yaw), c = Math.cos(b.yaw), was = this.before.get(b.key);
    const tell = (what: string, piece: number | undefined, deep: number, severe: boolean) => this.note(piece !== undefined && w.course!.moving(piece) ? 'piece' : 'wall', t, b, what, deep, severe);
    // What only the picture has: trees, poles, lamps.
    const line = b.box ? [-0.9, -0.45, 0, 0.45, 0.9].map((k) => k * b.box![1]) : b.shape === 'rider' ? [-1, -0.6, -0.2, 0.2, 0.6, 1, 1.4] : [0];
    let post: ReturnType<Posts['at']> = null;
    for (const f of line) { const p = this.posts.at(x - s * f, y, z - c * f); if (p && (!post || p.deep > post.deep)) post = p; }
    if (b.box && post) {
      // Of a vehicle: its own box, to the centimetre. As a row of circles it was half its width longer at each end, and a nose that stops at the bark counted as 0.8 m deep.
      const dx = post.post.x - x, dz = post.post.z - z, over = Math.abs(dx * c - dz * s) - b.box[0], far = Math.abs(dx * s + dz * c) - b.box[1], deep = post.post.r - (Math.hypot(Math.max(0, over), Math.max(0, far)) || Math.max(over, far));
      if (deep > 0.1) this.note('wall', t, b, `${post.post.what}, only drawn`, deep, deep > 0.25);
      post = null;
    }
    const half = b.shape === 'rider' ? TRUNK : MAN;
    if (post && post.deep + half > 0.1) this.note('wall', t, b, `${post.post.what}, only drawn`, post.deep + half, b.shape === 'rider' ? post.deep + half > 0.25 : post.deep > 0);
    if (b.box) {
      // Its own body is in the list of cars, so only what stands is asked.
      let deep = 0, name = '', part: number | undefined;
      const [u, l] = b.box, on = w.course ? w.course.under(b.at, w.course.now) : -1;
      for (const inset of [0.25, 0.1]) for (const [i, k] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1], [1, 0], [-1, 0], [0, 0]]) {
        if (deep >= inset) continue;
        const px = x + i * (u - inset) * c - k * (l - inset) * s, pz = z - i * (u - inset) * s - k * (l - inset) * c;
        const m = w.blocked(px, y + 0.45, pz, 0.02, 0.7, true) || w.lot?.overlap(px, y + 0.45, pz, 0.02, 0.7) || (w.course && on < 0 && w.course.overlap(px, y + 0.45, pz, 0.05, 0.7) > 0.03) ? thing(w, px, y + 0.45, pz, 0.02, 0.7) : null;
        if (m && !(b.shape === 'engine' && (m.furniture || (m.piece !== undefined && its(w, m.piece, b.at))))) { deep = inset; name = m.what; part = m.piece; }
      }
      if (deep) tell(name, part, deep, deep >= 0.25);
      return;
    }
    if (b.shape === 'rider') {
      let deep = 0, name = '', part: number | undefined;
      for (const [d, long] of [[-1, NOSE], [1, CROUP]]) for (const up of [1.05, 1.45]) {
        const m = free(w, x, y + up, z, d * s, d * c, long);
        if (m.what && long - m.far > deep) { deep = long - m.far; name = m.what; part = m.piece; }
      }
      // Its flank along a wall, and the rider under a lintel.
      if (deep < 0.1) for (const f of [-0.8, 0, 0.8]) if (w.blocked(x - s * f, y + 0.55, z - c * f, TRUNK - 0.1, 0.9)) { const m = thing(w, x - s * f, y + 0.55, z - c * f, TRUNK - 0.1, 0.9); if (m) { deep = 0.1; name = m.what; part = m.piece; if (w.blocked(x - s * f, y + 0.55, z - c * f, 0.02, 0.9)) deep = TRUNK; } }
      if (deep < 0.25 && b.slot !== undefined && w.blocked(x, y + 1.5, z, 0.12, 0.95)) { const m = thing(w, x, y + 1.5, z, 0.12, 0.95); if (m) { name = `${m.what}, the rider`; part = m.piece; deep = w.blocked(x, y + 1.5, z, 0.02, 0.95) ? 0.26 : 0.12; } }
      if (deep >= 0.1) tell(name, part, deep, deep > 0.25);
      return;
    }
    // blocked() passes over whatever ends less than 39 cm above the height it is asked at: a kerb or a step is one, a counter at his hip is not.
    const low = 0.15, high = b.shape === 'dog' ? 0.4 : Math.max(0.3, Math.min(1.25, b.high - 0.3));
    if (w.blocked(x, y + low, z, 0.12, high)) {
      const m = thing(w, x, y + low, z, 0.12, high);
      if (m && !(m.furniture && b.free.furniture)) { const middle = w.blocked(x, y + low, z, 0.02, high) && solid(w, x, y, z, low + high); tell(m.what, m.piece, middle ? MAN + out(w, x, y + low, z, high) : 0.11, middle); if (middle) return; }
    }
    if (was && !b.free.leap) { const m = crossed(w, was.at, b.at, y + Math.min(1.1, b.high * 0.6)); if (m.what && m.far > 0.001 && !(b.free.furniture && m.what.startsWith('furniture'))) this.note('wall', t, b, `${m.what}, from one side to the other`, MAN * 2, true, 2); }
  }
  private floor(t: number, w: World, b: Being) {
    const [x, y, z] = b.at;
    if (!Number.isFinite(x + y + z) || Math.abs(y) > 900) { this.note('lost', t, b, `height ${y}`, 0, true); return; }
    if (b.free.floor || b.shape === 'engine') return;
    // On a car that drives or stands about: those are in no list of the ground.
    if (!b.box && this.g.s.vehicles.some((c) => { const m = handling[c.kind], dx = x - c.position[0], dz = z - c.position[2], yaw = 2 * Math.atan2(c.rotation[1], c.rotation[3]), s = Math.sin(yaw), k = Math.cos(yaw); return m && Math.abs(dx * k - dz * s) < m.width + 0.35 && Math.abs(dx * s + dz * k) < m.length + 0.35 && y > c.position[1] - 0.1 && y < c.position[1] + vehicleHeight[c.kind] + 0.4; })) return;
    // Somebody whom a script lets fall or leap over a ditch is on his way, not standing in the air. On a boat or a lift he stands on that.
    if (b.go && Math.abs(b.go[1]) > 0.06) return;
    const lift = b.box ? -Infinity : (w.course?.top(x, z, y + 1) ?? -Infinity);
    if (lift - y > 0.06 && lift - y < 1 && !w.course!.overlap(x, y + 1.1, z, 0.05, 0.4)) { this.note('sunk', t, b, 'the floor of a piece', lift - y, lift - y > 0.15); return; }
    let h = w.groundHeight(x, z, y + 0.42);
    // A car stands on four wheels, and one at the edge of a kerb holds it.
    if (b.box) { const s = Math.sin(b.yaw), c = Math.cos(b.yaw), [u, l] = b.box; for (const [i, k] of [[-0.8, -0.65], [0.8, -0.65], [-0.8, 0.65], [0.8, 0.65]]) h = Math.max(h, w.groundHeight(x + i * u * c - k * l * s, z - i * u * s - k * l * c, y + 0.42, true)); }
    else if (y - h > 0.06) for (let k = 0; k < 8; k++) h = Math.max(h, w.groundHeight(x + Math.sin((k * Math.PI) / 4) * 0.18, z + Math.cos((k * Math.PI) / 4) * 0.18, y + 0.42));
    if (y - h > 0.06) { if (!afloat(w.waterHeight?.(x, z) ?? -Infinity, h, y)) this.note('floats', t, b, h < -500 ? 'nothing' : 'the floor', Math.min(99, y - h), y - h > 0.15); return; }
    if (b.box) return;
    const top = Math.max(w.groundHeight(x, z, y + 1, true, 0), w.course?.top(x, z, y + 1) ?? -Infinity);
    if (top - y > 0.06 && !b.free.furniture) this.note('sunk', t, b, 'the floor', top - y, top - y > 0.15);
  }
  /** A cavalryman and his horse share one id until he falls. Follow her
   * only if that very rider is now on foot and she is still under him. */
  private leftSaddle(b: Being) {
    if (b.car === undefined || b.shape !== 'rider') return false;
    const { vehicles, counters, army: { view: v } } = this.g.s, tag = vehicles[b.car]?.tag;
    if (!tag) return false;
    const i = tag === 'orsola/horse' ? counters['boss/rider/slot'] : v.id.indexOf(counters[tag + '/rider'] ?? -1);
    if (i === undefined || i < 0 || i >= v.count || v.flags[i] & RIDER) return false;
    const old = this.before.get('s' + v.id[i]);
    return old?.shape === 'rider' && Math.hypot(old.at[0] - b.at[0], old.at[1] - b.at[1], old.at[2] - b.at[2]) < 0.7;
  }
  private moved(t: number, b: Being) {
    const was = this.before.get(b.key);
    if (!was) { if (t > 30 && b.shape !== 'player' && b.shape !== 'car' && !this.leftSaddle(b) && ![...this.cast.values(), ...this.left].some((c) => flat(c.at, b.at) < 2)) this.sighted('appears', t, b); return; }
    const d = Math.hypot(...b.at.map((v, i) => v - was.at[i])), v = b.car !== undefined ? this.g.s.vehicles.find((c) => c.id === b.car) : undefined, own = v ? Math.hypot(...v.velocity) / 30 : 0;
    // In the air, on a stunt, thrown, or getting into a car he may go further in a step, but nobody flies three metres in a thirtieth of a second.
    const announced = b.shape === 'player' && (this.put.get(Number(b.key.slice(1))) ?? -1) >= t, caused = d < (b.seat || was.seat ? SEAT : LEAP) && (b.free.leap || was.free.leap || this.blasts.some((e) => flat(e.at, b.at) < e.r));
    if (announced) { if (d > 0.7) this.note('jump', t, b, 'put in place by the mission, picture black', d, false); return; }
    // Whoever gallops beside a lorry goes 0.8 m in every step. A jump is a step unlike the one before it.
    // Unlike the one after it too: who starts at full gallop and goes on like that has not jumped.
    const go = b.at.map((v, i) => v - was.at[i]) as Vec3, unlike = (a?: Vec3) => (a ? Math.hypot(...go.map((v, i) => v - a[i])) : Infinity), jumps = d > 0.7 + own * 1.3 && Math.min(was.go ? unlike(was.go) : d, unlike(was.last)) > 0.7;
    if (was.leap && (was.leap > START || unlike(was.last) > 0.7)) this.note('jump', t, was, was.leap < 3 ? 'under three metres' : 'three metres and more', was.leap, true);
    b.go = jumps ? was.go : go; b.last = go;
    if (jumps && !caused) { b.leap = d; if (b.slot !== undefined) this.tracer.want(b.slot, `jump ${b.who.replace(/\d+/g, '#')}`); }
    if (between(b.yaw, was.yaw) > Math.PI / 2 && b.shape !== 'player' && !caused) this.note('turn', t, b, 'in one step', between(b.yaw, was.yaw), false);
  }
  /** Whether any player sees him now. Whoever is being put somewhere by the mission has a black picture and sees nothing. */
  private watched(t: number, b: Being) { return this.eyes.some((e, i) => (this.put.get(this.g.s.players[i]?.id) ?? -1) < t && insight(this.g.world, e, b)); }
  private sighted(kind: 'appears' | 'vanishes', t: number, b: Being) {
    if (t < this.scene || t < this.rest) return;
    if (this.watched(t, b)) this.note(kind, t, b, kind === 'appears' ? 'out of nothing' : 'into nothing', 0, true);
    else this.unseen.push({ kind, worst: t, at: round(b.at) });
  }
  private gone(t: number, now: Map<string, Being>) {
    if (t < this.rest) return;
    for (const [k, b] of this.before) {
      if (now.has(k) || b.shape === 'player' || (b.key[0] === 's' && this.died.has(Number(k.slice(1))))) continue;
      if (!this.g.s.players.some((p) => flat(p.position, b.at) < REACH)) continue;
      // Handed over to the stage or to a piece of the course.
      if ([...this.cast.values(), ...this.fresh].some((c) => flat(c.at, b.at) < 2) || (b.car !== undefined && this.g.s.vehicles.some((v) => v.id === b.car))) continue;
      this.sighted('vanishes', t, b);
    }
  }
  /** Bodies in each other. */
  private together(t: number, near: Being[]) {
    const cells = new Map<number, Being[]>(), id = (x: number, z: number) => Math.floor(x / 4) + 65536 * Math.floor(z / 4);
    for (const b of near) { if (b.free.body || !Number.isFinite(b.at[1])) continue; const k = id(b.at[0], b.at[2]), l = cells.get(k); if (l) l.push(b); else cells.set(k, [b]); }
    for (const [k, list] of cells) for (const a of list) for (const off of [0, 1, 65535, 65536, 65537]) for (const b of cells.get(k + off) ?? []) if (off || a.key < b.key) this.pair(t, a, b);
    // Big things reach further than a cell.
    const cars = near.filter((b) => b.box);
    for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) if (flat(cars[i].at, cars[j].at) > 4) this.pair(t, cars[i], cars[j]);
  }
  private pair(t: number, a: Being, b: Being) {
    if (Math.abs(a.at[1] - b.at[1]) > 1) return;
    if (a.box && b.box) { const d = boxes(a, b); if (d > 0.1) this.note('bodies', t, a, `${b.shape} ${b.who}`, d, d > 0.25); return; }
    if (a.box || b.box) {
      const [box, one] = a.box ? [a, b] : [b, a];
      // Last Mile seats the driver below the windows. Only the wheel of
      // his assigned car is his seat. Keep checking him against other cars
      // and the men on the bed against the cab, including during dismounts.
      if (box.car !== undefined && one.slot !== undefined) {
        const { army, counters } = this.g.s, key = 'on/' + army.view.id[one.slot];
        if (army.deck[one.slot] === box.car + 1 && counters[key] === box.car + 1 &&
            counters[key + '/s'] === 0 && counters[key + '/off'] === undefined) {
          const dx = one.at[0] - box.at[0], dz = one.at[2] - box.at[2], sin = Math.sin(box.yaw), cos = Math.cos(box.yaw);
          // The two wheel positions in bed.ts are (-0.46, 0.40) and (-0.42, 0.25).
          if (Math.hypot(dx * cos - dz * sin + 0.44, -dx * sin - dz * cos - 0.325) < 0.15) return;
        }
      }
      // Men at a ram or a trebuchet have their hands on it.
      if ((box.shape === 'engine' && one.shape !== 'player') || one.at[1] > box.at[1] + (box.shape === 'car' ? 0.45 : box.high * 0.5)) return;
      const s = Math.sin(one.yaw), c = Math.cos(one.yaw), deep = Math.max(...(one.shape === 'rider' ? [-0.8, 0, 0.8] : [0]).map((f) => inBox(box, one.at[0] - s * f, one.at[2] - c * f)));
      if (deep > 0) this.note('bodies', t, one, `${box.shape} ${box.who}`, deep, deep > 0.1);
      return;
    }
    if (flat(a.at, b.at) > 2.6) return;
    const d = apart(a, b), wide = a.shape === 'rider' && b.shape === 'rider' ? 0.45 : a.shape === 'rider' || b.shape === 'rider' ? 0.42 : a.shape === 'dog' || b.shape === 'dog' ? 0.25 : 0.38;
    if (d < wide) { const [one, two] = a.shape === 'rider' || b.shape !== 'rider' ? [a, b] : [b, a]; this.note('bodies', t, one, `${two.shape} ${two.who}`, wide - d, d < (one.shape === 'dog' || two.shape === 'dog' ? 0.12 : 0.25)); }
  }
  /** The people of the stage, every third step. */
  private actors(t: number, w: World, s: Snapshot) {
    const now = new Map<string, Being>(), hurt = new Set((s.people ?? []).filter((p) => p.kind === 'wounded' || p.hang).map((p) => `person:${p.id}`));
    for (const n of this.frame?.notes ?? []) {
      if (n.model !== 'actor' || n.carrier !== undefined || !n.role) continue;
      const floor = n.ground ? w.groundHeight(n.position[0], n.position[2], n.position[1] + 0.65) : n.position[1], pose = n.pose ?? 'wait', tipped = Math.abs(n.pitch ?? 0) + Math.abs(n.roll ?? 0) > 0.7 || (n.fall ?? 0) > 0;
      const low = tipped || hurt.has(n.key) || /^(asleep|lie|hauled|haul|swim|afloat|sit|vault|floor|hide|kerb|cower|huddle|trip|against|carry|led|lead|climb|hang|eat|write|wrap|start|push)/.test(pose);
      now.set(n.key, { key: `a${n.key}`, shape: 'person', who: `${isPerson(n.role) ? 'somebody of the stage' : 'one of the army on the stage'} ${n.key.replace(/\d+/g, '#')} (${pose})`, at: [n.position[0], Math.abs(floor - n.position[1]) < 2.5 ? floor : n.position[1], n.position[2]], yaw: n.yaw, high: low ? 1.1 : 1.7, free: { wall: tipped || /^(asleep|lie|sit|climb|hang|vault|against)/.test(pose), floor: low, body: low || HANDS.has(pose) || !!n.leftHand || !!n.rightHand, leap: false, furniture: true } });
    }
    const near = [...now.values()].filter((b) => s.players.some((p) => flat(p.position, b.at) < REACH));
    if (t >= this.rest && this.cast.size) {
      for (const [k, b] of now) {
        const was = this.cast.get(k), close = near.includes(b);
        if (!close) continue;
        if (!was) { if (![...this.before.values()].some((o) => flat(o.at, b.at) < 1.5) && ![...this.cast.values()].some((o) => flat(o.at, b.at) < 1.5)) this.sighted('appears', t, b); continue; }
        const d = Math.hypot(...b.at.map((v, i) => v - was.at[i]));
        // The picture walks them over a gap of up to 1.6 m and turns them with their feet (settle() in stage/people.ts). Only what is further is a jump.
        // Who sits in a bus goes further than that in three steps, but every time the same.
        const go = b.at.map((v, i) => v - was.at[i]) as Vec3, odd = was.go ? Math.hypot(...go.map((v, i) => v - was.go![i])) : d, jumps = d > 1.6 && odd > 1.6;
        b.go = jumps ? was.go : go;
        if (jumps) this.note('jump', t, b, d < 3 ? 'under three metres' : 'three metres and more', d, true);
      }
      for (const [k, b] of this.cast) if (!now.has(k) && s.players.some((p) => flat(p.position, b.at) < REACH) && ![...now.values()].some((o) => flat(o.at, b.at) < 1.5) && ![...this.before.values()].some((o) => o.key[0] !== 'v' && flat(o.at, b.at) < 1.5)) this.sighted('vanishes', t, b);
    }
    for (const b of near) {
      const [x, y, z] = b.at;
      if (!b.free.wall && w.blocked(x, y + 0.15, z, 0.12, 0.9)) { const m = thing(w, x, y + 0.15, z, 0.12, 0.9); if (m && !m.furniture) { const middle = w.blocked(x, y + 0.15, z, 0.02, 0.9) && solid(w, x, y, z, 1.05); this.note(m.piece !== undefined && w.course!.moving(m.piece) ? 'piece' : 'wall', t, b, m.what, middle ? MAN + out(w, x, y + 0.15, z, 0.9) : 0.11, middle, 3); } }
      const riding = [...this.before.values()].filter((o) => o.shape === 'car' && this.seats.rides(b, o));
      if (!b.free.floor && !riding.length) { const h = w.groundHeight(x, z, y + 0.42), top = Math.max(w.groundHeight(x, z, y + 1, true, 0), w.course?.top(x, z, y + 1) ?? -Infinity); if (y - h > 0.06) { if (!afloat(w.waterHeight?.(x, z) ?? -Infinity, h, y)) this.note('floats', t, b, 'the floor', Math.min(99, y - h), y - h > 0.15, 3); } else if (top - y > 0.06 && top - y < 0.42) this.note('sunk', t, b, 'the floor', top - y, top - y > 0.15, 3); }
      if (!b.free.body) for (const o of near) if (o.key > b.key && !o.free.body && Math.abs(o.at[1] - y) < 1) { const d = flat(o.at, b.at); if (d < 0.38) this.note('bodies', t, b, `${o.shape} ${o.who}`, 0.38 - d, d < 0.25, 3); }
      if (!b.free.body) for (const o of this.before.values()) if (!o.free.body && Math.abs(o.at[1] - y) < 1 && flat(o.at, b.at) < 5) {
        // The picture lets them step aside for a player who runs (giveWay() in stage/people.ts).
        if (o.shape === 'player' && !b.free.wall && o.go && Math.hypot(o.go[0], o.go[2]) > 2.2 / 30) continue;
        if (riding.includes(o)) continue;
        if (o.box) { const d = o.shape === 'car' ? inBox(o, x, z) : 0; if (d > 0) this.note('bodies', t, b, `${o.shape} ${o.who}`, d, d > 0.1, 3); continue; }
        const d = apart(o, b); if (d < 0.38) this.note('bodies', t, b, `${o.shape} ${o.who}`, 0.38 - d, d < 0.25, 3);
      }
    }
    this.cast = now;
  }
  private track(b: Being) {
    const list = b.shape === 'rider' ? this.ways.horses : b.shape === 'car' ? this.ways.cars : this.ways.men;
    if (list.size < 60_000 && Math.abs(b.at[1]) < 900) list.add(b.at.map(Math.round).join());
  }
}

/** Watches who writes into the places of the army, for a few steps at a time: the lines are worth more than another number. */
export class Tracer {
  private wanted = new Map<number, string>(); private heard = new Map<number, string[]>(); private asked = new Map<string, number>();
  private readonly g: Game;
  constructor(g: Game) { this.g = g; }
  want(slot: number, cause: string) { const n = this.asked.get(cause) ?? 0; if (n < 6 && !this.wanted.has(slot)) { this.asked.set(cause, n + 1); this.wanted.set(slot, cause); } }
  /** What was heard about him in the last step, or it is asked for in the next one. */
  said(slot: number, cause: string): string[] | undefined { const by = this.heard.get(slot); if (by?.length) return by; this.want(slot, cause); return undefined; }
  /** One step of the game. Every line that writes the place of one of them is kept. A copy of the state is made of the real arrays. */
  during<T>(step: () => T): T {
    this.heard.clear();
    if (!this.wanted.size) return step();
    const v = this.g.s.army.view, { x, z } = v, { wanted, heard } = this, clone = globalThis.structuredClone, limit = Error.stackTraceLimit;
    const spy = (raw: Float32Array) => new Proxy(raw, { get(o, k) { const value = Reflect.get(o, k, o); return typeof value === 'function' ? value.bind(o) : value; }, set(o, k, value) {
      const i = Number(k);
      if (wanted.has(i) && Math.abs(o[i] - value) > 1e-4) { const at = (new Error().stack ?? '').split('\n').slice(2).map((l) => l.match(/((?:src|content)\/[^)\s]+?:\d+):\d+/)?.[1]).filter((l): l is string => !!l).slice(0, 3).join(' < '), list = heard.get(i) ?? []; if (at && !list.includes(at) && list.length < 4) list.push(at); heard.set(i, list); }
      o[i] = value; return true;
    } });
    const own = v as { x: Float32Array; z: Float32Array }, real = () => { own.x = x; own.z = z; }, watch = () => { own.x = spy(x); own.z = spy(z); };
    globalThis.structuredClone = ((o: unknown, how?: never) => { real(); try { return clone(o, how); } finally { watch(); } }) as typeof clone;
    Error.stackTraceLimit = 12; watch();
    try { return step(); } finally { real(); globalThis.structuredClone = clone; Error.stackTraceLimit = limit; wanted.clear(); }
  }
}

export interface Turn { mission: string; seed: number; crew: number; minutes: number; act?: string; /** Compare the drawn houses beside the ways as well. */ houses?: boolean; /** key@step: raw numbers of him there. */ look?: string[] }
export async function play(turn: Turn, level: () => SimOptions & { mission: Mission }, enough: number): Promise<Played> {
  forget();   // Who met whom in the game before this one would otherwise stand in each other's arms from its first second.
  const who = CHARACTERS.slice(0, turn.crew).map((character, id) => ({ id, character, name: '' })), session = new Session({ mission: turn.mission, seed: turn.seed, players: who, ...(turn.act && { act: turn.act }) }, level()), { game } = session, g = game.s;
  const people = who.map((_, i) => person(game, turn.seed + i * 31, i)), tracer = new Tracer(game), look = new Contact(game, await loadScore(turn.mission), await scenes(), tracer), began = Date.now();
  let s: Snapshot = { tick: 0, players: g.players, soldiers: g.army.view, vehicles: g.vehicles, objective: g.objective, props: g.props, people: g.people, pickups: g.pickups }, events: SimEvent[] = [], stopped = ''; const looked: string[] = [];
  const capture = process.env.KOM_ENTRIES && !turn.act && turn.crew === 1 && turn.seed === 1
    ? (await import('./start-at.ts')).capture(game, process.env.KOM_ENTRIES) : undefined;
  capture?.();
  while (session.tick < turn.minutes * 1800 && !look.finished) {
    if (session.tick % 300 === 0 && (Date.now() - began) / 1000 > enough) { stopped = `not finished after ${enough} s`; break; }
    try {
      const to = led(game, s), frames = people.map((p) => p.play(to)), looks = people.map((p) => [...p.look] as [number, number]);
      ({ snapshot: s, events } = tracer.during(() => session.step(frames, ...looks)));
      for (const e of events) if (e.type === 'brought') people[s.players.findIndex((p) => p.id === e.player)]?.brought(e.yaw);
      capture?.();
      look.after(session.tick, s, events, looks);
      for (const l of turn.look ?? []) { const [key, at] = l.split('@'), off = session.tick - Number(at); if (Math.abs(off) <= 4 && (key[0] !== 'a' || off % 3 === 0)) looked.push(look.raw(session.tick, key)); }
      if (turn.look && session.tick > Math.max(...turn.look.map((l) => Number(l.split('@')[1]))) + 6) break;
    } catch (error) { stopped = String((error as Error)?.stack ?? error).split('\n').slice(0, 3).join(' '); break; }
  }
  look.end(session.tick);
  if (turn.look) console.log(looked.join('\n'));
  let apart: Apart[] = [], note = '';
  if (turn.houses) try { const h = houses(game.world, look.ways); apart = h.list; note = `, ${h.houses} houses compared${h.skipped ? `, ${h.skipped} not` : ''}`; } catch (error) { note = `, houses: ${String((error as Error)?.stack ?? error).split('\n').slice(0, 3).join(' ')}`; }
  const ways = (list: Set<string>) => [...list].join(' ');
  return { mission: turn.mission, seed: turn.seed, crew: turn.crew, ticks: session.tick, finished: look.finished, ...(stopped && { stopped }), acts: look.acts, cases: handed(look.cases, look.unseen), ways: { men: ways(look.ways.men), horses: ways(look.ways.horses), cars: ways(look.ways.cars) }, stage: look.stage + note, apart, posts: [look.posts.count, look.posts.known], seconds: Math.round((Date.now() - began) / 1000) };
}

// ---- In words ----

const clock = (tick: number) => `${Math.floor(tick / 1800)}:${String(Math.floor(tick / 30) % 60).padStart(2, '0')}`;
const NAMES: Record<string, string> = { man: 'soldiers', rider: 'horses', dog: 'dogs', engine: 'engines', car: 'cars', person: 'people of the stage', player: 'players', lens: 'the lens' };
const KINDS: Record<Kind, string> = { wall: 'in a wall, house or prop', piece: 'in a moving piece', bodies: 'in another body', floats: 'above the floor', sunk: 'in the floor', jump: 'jumps', turn: 'turns at once', appears: 'appears in sight', vanishes: 'vanishes in sight', lost: 'at no height', lens: 'inside something' };
export const insightOf = (c: Case) => c.seen > 0 && !c.scene;
/** Whom one repairs together: a group of soldiers whatever they carry, somebody of the stage whatever he does at the moment. */
const crew = (who: string) => who.startsWith('player ') ? 'players' : who.replace(/\d+/g, '#').replace(/^((?:driven )?)(.*)$/, (_, d: string, w: string) => (w.includes(' of the stage') || w.startsWith('one of the army') ? w.replace(/ \([^)]*\)$/, '') : d || !w.includes('/') ? d + w : w.slice(0, w.lastIndexOf('/'))));
/** What a case has in common with others: the same people with the same trouble. In which act and with which weapon does not make it another cause. */
export function cause(c: Case): string {
  const what = c.kind === 'bodies' ? c.what.split(' ')[0] : c.kind === 'jump' ? (c.what.startsWith('put') ? 'put' : '') : c.kind === 'wall' || c.kind === 'piece' ? c.what.replace(/\d+/g, '#').replace(/ of #.*| \(.*/, '') : '';
  return [c.kind, crew(c.who), what].join(' | ');
}
export interface Cause { key: string; kind: Kind; severe: number; seen: number; all: number; games: Set<string>; acts: Set<string>; who: string; what: string; by: string; places: string[]; worst: Case; when: string; weight: number }
export function causes(games: readonly Played[]): Cause[] {
  const out = new Map<string, Cause>();
  for (const g of games) for (const c of g.cases) {
    if (c.kind === 'lost') continue;
    const key = cause(c), o = out.get(key), weight = (c.severe ? 5 : 1) * (insightOf(c) ? 4 : 0.2) * (1 + Math.min(4, c.n / 30)), name = `${g.crew > 1 ? `${g.crew} players` : 'alone'}, seed ${g.seed}`, when = `${clock(c.first ?? c.worst)} (step ${c.first ?? c.worst}), ${name}`;
    const place = `${c.at.map((v) => v.toFixed(1)).join(' ')}`;
    if (!o) { out.set(key, { key, kind: c.kind, severe: +c.severe, seen: +(c.severe && insightOf(c)), all: 1, games: new Set([name]), acts: new Set([c.act]), who: crew(c.who), what: c.what, by: c.by?.join('; ') ?? '', places: [place], worst: c, when, weight }); continue; }
    o.all++; o.severe += +c.severe; o.seen += +(c.severe && insightOf(c)); o.games.add(name); o.acts.add(c.act); o.weight += weight; o.by ||= c.by?.join('; ') ?? '';
    if (o.places.length < 4 && !o.places.some((p) => { const [x, , z] = p.split(' ').map(Number); return Math.hypot(x - c.at[0], z - c.at[2]) < 8; })) o.places.push(place);
    const rank = (k: Case) => (insightOf(k) ? 100 : 0) + (k.severe ? 50 : 0) + Math.min(40, k.n / 10) - k.far / 10;
    if (rank(c) > rank(o.worst)) { o.worst = c; o.when = when; o.what = c.what; }
  }
  return [...out.values()].sort((a, b) => b.seen - a.seen || b.weight - a.weight);
}
export function table(games: readonly Played[], most = 10): string {
  const out = ['| Mission | Class | severe, in sight | severe | light, in sight | light | at height 1000000 | games |', '|---|---|---|---|---|---|---|---|'], missions = CAMPAIGN.filter((m) => games.some((g) => g.mission === m)), detail: string[] = [];
  for (const m of missions) {
    const own = games.filter((g) => g.mission === m), all = own.flatMap((g) => g.cases.filter((c) => c.kind !== 'lost')), rows = new Map<string, Case[]>(), minutes = own.reduce((n, g) => n + g.ticks / 1800, 0);
    for (const c of all) { const k = `${NAMES[c.shape]} ${KINDS[c.kind]}`; rows.set(k, [...(rows.get(k) ?? []), c]); }
    const count = (l: Case[], severe: boolean, sight: boolean) => l.filter((c) => c.severe === severe && (!sight || insightOf(c))).length;
    const lost = new Set(own.flatMap((g) => g.cases.filter((c) => c.kind === 'lost').map((c) => `${g.crew} ${g.seed} ${c.key}`))).size;
    out.push(`| **${m}** | **all** | **${count(all, true, true)}** | ${count(all, true, false)} | ${count(all, false, true)} | ${count(all, false, false)} | ${lost} | ${own.length}, ${minutes.toFixed(0)} min${own.some((g) => !g.finished) ? `, ${own.filter((g) => !g.finished).length} not to the end` : ''} |`);
    for (const [k, l] of [...rows].sort((a, b) => count(b[1], true, true) - count(a[1], true, true) || b[1].length - a[1].length)) out.push(`| ${m.slice(0, 2)} | ${k} | ${count(l, true, true)} | ${count(l, true, false)} | ${count(l, false, true)} | ${count(l, false, false)} | | |`);
    detail.push(`\n### ${m}`, ...own.filter((g) => g.stopped).map((g) => `Stopped (${g.crew} players, seed ${g.seed}, at ${clock(g.ticks)}): ${g.stopped}`), ...causes(own).slice(0, most).map((c, i) => `${i + 1}. **${c.who}** ${KINDS[c.kind]}, act ${[...c.acts].join(', ')}: ${c.all} cases, ${c.severe} severe, ${c.seen} of them in sight, in ${c.games.size} of ${own.length} games. ${c.kind === 'jump' || c.kind === 'turn' || c.kind === 'appears' || c.kind === 'vanishes' || c.kind === 'floats' ? '' : `In ${c.what}, `}${c.kind === 'appears' || c.kind === 'vanishes' ? '' : `${c.worst.deep} ${c.kind === 'turn' ? 'radians' : c.kind === 'floats' ? 'm above it' : 'm'} `}for ${(c.worst.n / 30).toFixed(1)} s, ${c.worst.far} m from a player at ${c.when}. At ${c.places.join('; ')}.${c.by ? ` Moved by \`${c.by.split('; ')[0].split(' < ').slice(0, 2).join(' < ')}\`` : ''}`));
    const odd = new Map<string, Apart>(); for (const a of own.flatMap((g) => g.apart ?? [])) { const k = `${a.kind} ${a.building} ${a.what}`, o = odd.get(k); if (!o || a.size > o.size) odd.set(k, a); }
    for (const kind of ['drawn, not solid', 'solid, not drawn'] as const) { const l = [...odd.values()].filter((a) => a.kind === kind).sort((a, b) => b.size - a.size); if (l.length) detail.push(`${kind} beside the ways, ${l.length} kinds of place: ${l.slice(0, 8).map((a) => `${a.hero || `house ${a.building}`} ${a.what} at ${a.at.join(' ')} (${a.who})`).join('; ')}`); }
  }
  return [...out, ...detail].join('\n');
}

export async function contact(args: string[]): Promise<number> {
  const option = (name: string, or = '') => { const i = args.indexOf(`--${name}`); return i < 0 ? or : args[i + 1]; }, at = args.indexOf('--table');
  const named = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
  // Trunks that a scripted vehicle may still pass. Empty by Sunday 27 December, 09:00.
  const ghosts = () => { const list = GHOSTS.filter((g) => !named.length || named.includes('all') || named.some((n) => g.mission.startsWith(n.padStart(2, '0').slice(0, 2)))); console.log(`\nGhost trunks left: ${list.length}${list.map((g) => `\n- ${g.mission}: trunk ${g.trunk}, ${g.what} (${g.owner})`).join('')}`); };
  if (at >= 0) { console.log(table(args.slice(at + 1).filter((f) => !f.startsWith('--')).flatMap((f) => JSON.parse(readFileSync(f, 'utf8')) as Played[]).map((g) => ({ ...g, cases: handed(g.cases) })))); ghosts(); return 0; }
  const missions = named[0] === 'all' ? CAMPAIGN : CAMPAIGN.filter((id) => named.some((n) => id === n || id.startsWith(`${n.padStart(2, '0')}-`)));
  if (!missions.length) { console.error(`Which mission? npm run lab -- contact 01\n${CAMPAIGN.join('\n')}`); return 2; }
  const minutes = Number(option('minutes', '25')), act = option('act'), write = (games: Played[]) => { const file = option('out') || (process.env.OUT_DIR ? join(process.env.OUT_DIR, `contact-${missions.length > 1 ? 'all' : missions[0]}-${games.length > 1 ? 'games' : `${games[0]?.crew}-${games[0]?.seed}`}.json`) : ''); if (file) writeFileSync(file, JSON.stringify(games)); };
  if (option('seed')) {
    const one = await play({ mission: missions[0], seed: Number(option('seed')), crew: Number(option('crew', '1')), minutes, houses: !args.includes('--no-houses') && !args.includes('--look'), ...(args.includes('--look') && { look: option('look').split(',') }), ...(act && { act }) }, await levelFor(missions[0]), Number(process.env.CONTACT_SECONDS) || 2000);
    write([one]);
    console.log(`${(one.ticks / 1800).toFixed(1)} min in ${one.seconds} s\n${table([one])}`);
    ghosts();
    return 0;
  }
  const crews = option('crews', '4').split(',').map(Number).filter((n) => n > 1);
  const turns: Turn[] = missions.flatMap((mission) => [...Array.from({ length: Number(option('seeds', '2')) }, (_, i) => ({ mission, seed: i + 1, crew: 1, minutes })), ...crews.map((crew, i) => ({ mission, seed: i + 1, crew, minutes }))].map((t) => ({ ...t, ...(act && { act }) }))), done: Played[] = [];
  await pool<Turn, Played>(fileURLToPath(import.meta.url), turns, simBuild(), (t, r) => { done.push(r); console.error(`${t.mission} ${t.crew} seed ${t.seed}: ${(r.ticks / 1800).toFixed(1)} min in ${r.seconds} s, ${r.cases.length} cases${r.stopped ? `, stopped: ${r.stopped}` : ''}${!r.stage.startsWith('yes') ? `, stage: ${r.stage}` : ''}`); }, true);
  write(done);
  console.log(table(done));
  ghosts();
  return 0;
}

let level: { id: string; load: ReturnType<typeof levelFor> } | undefined;
worker<Turn, Played>(import.meta.url, async (t) => { if (level?.id !== t.mission) level = { id: t.mission, load: levelFor(t.mission) }; return play(t, await level.load, Number(process.env.CONTACT_SECONDS) || 2000); });
