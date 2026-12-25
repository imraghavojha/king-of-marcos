// npm run lab -- blocked 01           Who stands in the picture, and where the player stands about. No picture and no GPU: runs on any machine.
//   --seeds 3 (games alone)   --crews 0 (games together, by size)   --minutes 12 (longest game)   --act truck   --out games.json
// npm run lab -- blocked <report> [...]      The same for kept recordings. A film gives its real camera along with it.
//
// Two things are counted apart. CLOSE: somebody within 2.5 m of the lens who covers more than a quarter of the picture.
// BETWEEN: somebody hides the player from the lens. Friends, and enemies in a fight hand to hand, may do either for a second.
// HIDDEN, the first table, counts everything a ray can meet and not only people: how much of the time on foot at least two of his head, chest and hip are
// behind something, the longest time in one piece, and the worst places with what stood there. Things that only the picture has (trees, wires, what a
// mission has put down without a body) are not in it.
// FILLED: something near covers more than half of the picture. Near is whatever stands nearer to the lens than the player does, or within a metre and a half
// of it; the floor under him never counts. The middle third has to be covered as well: the two
// walls of a corridor are at the sides, and he sees his way. A wall he looks at from behind his own back is a view, a wall between him and the lens is not.
// The third number is STANDING ABOUT: more than twelve seconds in which the player neither moves, shoots, is threatened, hears a line nor finds anything.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { REPORTS } from '../../server/lab.ts';
import { ANIMS, UNITS, CHARACTERS } from '../../src/shared/constants.ts';
import { Button as B, type InputFrame, type PlayerState, type SimEvent, type Snapshot, type Vec3 } from '../../src/shared/types.ts';
import type { Game, Mission, SimOptions } from '../../src/sim/index.ts';
import { actOf, guideOf, isComplete, isRestore, led } from '../../src/lab/adapter.ts';
import { otherGame } from '../../src/lab/build.ts';
import { Player, Session, Tape, type Recipe, type Recording } from '../../src/lab/session.ts';
import type { World } from '../../src/sim/world.ts';
import { vehicleHeight, withinVehicle } from '../../src/shared/vehicle.ts';
import { direction, solidRay } from '../../src/client/core/aim.ts';
import { loadScore } from '../../src/client/stage/missions.ts';
import type { Frame, Score } from '../../src/client/stage/score.ts';
import { levelFor, simBuild } from './level.ts';
import { person } from './person.ts';
import { flat } from './players.ts';
import { pool, worker } from './pool.ts';
import { Lens, WIDE, type Eye } from './view.ts';
import { Bystanders, indifferent, type Terror } from './bystanders.ts';
import { Stage, Witness, witnessed, type Seen } from './witness.ts';

const DEATH = ANIMS.indexOf('death'), FLEE = ANIMS.indexOf('flee'), RIDER = 8;
/** How often the picture is looked at, in steps. The lens itself moves at every step. */
const EVERY = 3;
/** Half width, height and half length of the engines, as in src/client/core/camera.ts. */
const ENGINES = [[1.5, 3, 2.5], [0.7, 1.4, 1], [1.2, 2.2, 2.6], [2.2, 11, 2.65], [1.1, 2.1, 0.3]];
const CLOSE = 2.5, QUARTER = 0.25, ALLOWED = 30;
/** Seconds of nothing that are too many. */
export const ABOUT = 12;

/** Upright parts of somebody: from, to (metres over his floor) and half as wide as it is. */
type Shape = readonly (readonly [from: number, to: number, r: number])[];
const STANDING: Shape = [[0, 0.85, 0.17], [0.85, 1.48, 0.25], [1.48, 1.78, 0.12]], SEATED: Shape = [[0, 0.5, 0.3], [0.5, 1.05, 0.25], [1.05, 1.34, 0.12]], LOW: Shape = [[0, 0.62, 0.32], [0.62, 0.92, 0.13]], LYING: Shape = [[0, 0.35, 0.45]];
const ARMED: Shape = [[0, 0.85, 0.2], [0.85, 1.52, 0.3], [1.52, 1.86, 0.15]], MOUNTED: Shape = [[0.6, 1.6, 0.6], [1.6, 2.3, 0.28], [2.3, 2.65, 0.15]], DOG: Shape = [[0.1, 0.7, 0.28]];
const POSES: Record<string, Shape> = { sit: SEATED, sitShake: SEATED, sitHold: SEATED, sitDuck: SEATED, sitMouth: SEATED, sitHead: SEATED, eat: SEATED, write: SEATED, wrap: SEATED, start: SEATED, hide: LOW, kerb: LOW, despair: LOW, huddle: LOW, floor: LOW, floorHug: LOW, tend: LOW, cower: LOW, asleep: LOW, vault: LOW, lie: LYING };
export interface Body { key: string; who: string; at: Vec3; shape: Shape; /** May stand there for a second. */ allowed: boolean; /** Of the crowd in armour: the game thins him where he hides the player. */ soldier?: boolean }

/** Metres along the ray to somebody, or Infinity. */
export function strike(o: Vec3, d: Vec3, b: Body): number {
  const x = o[0] - b.at[0], z = o[2] - b.at[2], a = d[0] * d[0] + d[2] * d[2], h = x * d[0] + z * d[2];
  let best = Infinity;
  for (const [from, to, r] of b.shape) {
    const c = x * x + z * z - r * r, q = h * h - a * c;
    if (q < 0 && c > 0) continue;
    // Between the two walls of the tube and between its floor and its lid.
    let t0 = 0, t1 = Infinity;
    if (a > 1e-9) { if (q < 0) continue; const root = Math.sqrt(q); t0 = (-h - root) / a; t1 = (-h + root) / a; }
    const low = b.at[1] + from - o[1], high = b.at[1] + to - o[1];
    if (Math.abs(d[1]) < 1e-9) { if (low > 0 || high < 0) continue; } else { const u = low / d[1], v = high / d[1]; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }
    if (t1 >= Math.max(t0, 0)) best = Math.min(best, Math.max(t0, 0));
  }
  return best;
}
/** As in between() of src/client/characters/army: 0 to 0.86, how much of a man goes so that he doesn't hide the player or fill the lens. */
export function thinned(eye: Vec3, me: PlayerState, at: Vec3, rider: boolean): number {
  const x = me.position[0] - eye[0], z = me.position[2] - eye[2], far = Math.hypot(x, z);
  if (me.vehicle !== null || far < 0.4 || far > 6) return 0;
  const dx = at[0] - eye[0], dz = at[2] - eye[2], ahead = (dx * x + dz * z) / far, aside = Math.abs(dx * z - dz * x) / far;
  const step = (v: number, none: number, all: number) => { const t = Math.max(0, Math.min(1, (v - none) / (all - none))); return t * t * (3 - 2 * t); };
  const line = eye[1] + (me.position[1] + 1.1 - eye[1]) * Math.max(0, Math.min(1, ahead / far)), top = at[1] + (rider ? 2.7 : 1.95);
  return 0.86 * Math.max(step(far - ahead, 0.35, 0.8) * step(ahead, -0.5, 0) * step(aside, 0.85, 0.45) * step(top - line, -0.05, 0.25), step(Math.hypot(dx, dz), 1.15, 0.7) * step(top - eye[1], -0.1, 0.2));
}

const COLS = 32, ROWS = 18;
type Walls = (o: Vec3, d: Vec3, limit: number) => number;
/** Share of the picture that somebody covers, 0 to 1. What is behind a wall covers nothing. */
export function covers(eye: Eye, b: Body, wall: Walls = (_, __, limit) => limit): number {
  const f = direction(eye.yaw, eye.pitch), right: Vec3 = [Math.cos(eye.yaw), 0, -Math.sin(eye.yaw)], up: Vec3 = [right[1] * f[2] - right[2] * f[1], right[2] * f[0] - right[0] * f[2], right[0] * f[1] - right[1] * f[0]], t = Math.tan(eye.fov / 2);
  let hit = 0, first = Infinity, way: Vec3 = f;
  for (let i = 0; i < COLS; i++) for (let k = 0; k < ROWS; k++) {
    const u = (((i + 0.5) / COLS) * 2 - 1) * t * WIDE, v = (((k + 0.5) / ROWS) * 2 - 1) * t, d: Vec3 = [f[0] + right[0] * u + up[0] * v, f[1] + right[1] * u + up[1] * v, f[2] + right[2] * u + up[2] * v], n = Math.hypot(...d);
    d[0] /= n; d[1] /= n; d[2] /= n;
    const far = strike(eye.at, d, b);
    if (far < Infinity) { hit++; if (far < first) { first = far; way = d; } }
  }
  if (hit && wall(eye.at, way, first) < first - 0.1) return 0;
  return hit / (COLS * ROWS);
}
/** Of the head, the chest and the hip of the player: how many of those that no wall hides are behind this body. */
export function hides(eye: Eye, me: PlayerState, b: Body, wall: Walls = (_, __, limit) => limit): number {
  const low = me.health <= 0 ? 0.25 : me.stance === 'crouch' ? 0.65 : 1;
  let open = 0, behind = 0;
  for (const up of [1.55, 1.15, 0.8]) {
    const d: Vec3 = [me.position[0] - eye.at[0], me.position[1] + up * low - eye.at[1], me.position[2] - eye.at[2]], far = Math.hypot(...d) || 1;
    d[0] /= far; d[1] /= far; d[2] /= far;
    if (wall(eye.at, d, far) < far - 0.35) continue;
    open++;
    // Whoever holds on to him or stands on the same spot is not in front of him.
    if (strike(eye.at, d, b) < far - 0.45) behind++;
  }
  return open ? behind / open : 0;
}

export interface Block { kind: 'close' | 'between'; who: string; act: string; from: number; to: number; /** Largest share of the picture. */ share: number; /** Step at which it was worst, and where the player stood. */ worst: number; at: Vec3 }
export interface Idle { act: string; from: number; to: number; at: Vec3; /** Seconds in which somebody spoke. */ talk: number }
/** Something stood between the lens and him. `at`: where he stood, `thing`: where the ray met it. */
export interface Gap { act: string; from: number; to: number; what: string; at: Vec3; thing: Vec3 }
/** Something near covered more than half of the picture. `share`: the most of it. */
export interface Fill { act: string; from: number; to: number; what: string; /** Most of it was somebody, and no thing. */ body: boolean; share: number; at: Vec3; thing: Vec3 }
export interface Found { /** Steps in which the picture was his own, and every time it was filled. */ own?: number; fills?: Fill[]; /** Who stood next to something terrible, soldiers too. */ terrors?: Terror[]; /** Who stood near an explosion or a killing, and what they did. */ seen: Seen; /** Steps on foot with his own picture, and every time he was hidden in them. */ foot: number; gaps: Gap[]; crew: number; seed: number; ticks: number; finished: boolean; acts: { id: string; from: number; to: number }[]; blocks: Block[]; idle: Idle[]; /** The people of the stage were known. */ sees: string }

/** Everybody in this step who could be in the way. `own`: whose picture it is. */
export function bodies(s: Snapshot, own: PlayerState, frame: Frame | null, floor: (x: number, z: number, y: number) => number): Body[] {
  const out: Body[] = [], v = s.soldiers, [x, , z] = own.position, near = (p: Vec3) => Math.abs(p[0] - x) < 9 && Math.abs(p[2] - z) < 9;
  for (let i = 0; i < v.count; i++) {
    const at: Vec3 = [v.x[i], v.y[i], v.z[i]];
    if (v.anim[i] === DEATH || v.engine?.[i] || !near(at)) continue;
    const unit = UNITS[v.unit[i]], rider = !!(v.flags[i] & RIDER);
    out.push({ key: `s${v.id[i]}`, who: unit, at, shape: rider ? MOUNTED : unit === 'dog' ? DOG : v.pose?.[i] === 1 ? SEATED : ARMED, allowed: !v.pose?.[i] && flat(at, own.position) < 3, soldier: true });
  }
  for (const p of s.players) if (p !== own && near(p.position) && (p.vehicle === null || p.vehicle !== own.vehicle)) out.push({ key: `p${p.id}`, who: p.character, at: p.position, shape: p.health <= 0 ? LYING : p.vehicle !== null || p.stance === 'crouch' ? SEATED : STANDING, allowed: true });
  for (const n of frame?.notes ?? []) if (n.model === 'actor' && n.carrier === undefined && near(n.position)) {
    const y = n.ground ? floor(n.position[0], n.position[2], n.position[1] + 0.65) : n.position[1], tipped = Math.abs(n.pitch ?? 0) + Math.abs(n.roll ?? 0) > 0.7 || (n.fall ?? 0) > 0.5;
    out.push({ key: n.key, who: `${n.role ?? 'somebody'} (${n.key})`, at: [n.position[0], Math.abs(y - n.position[1]) < 2.5 ? y : n.position[1], n.position[2]], shape: tipped ? LYING : POSES[n.pose ?? ''] ?? STANDING, allowed: false });
  }
  return out;
}

/** The first thing on the way from the lens to a point on him, or null. `far`: metres to look. */
export function met(world: World, s: Snapshot, me: PlayerState, o: Vec3, d: Vec3, far: number, people: readonly Body[]): { what: string; far: number; allowed: boolean; /** Somebody, and no thing. */ body: boolean } | null {
  let best = far, what = '', allowed = false, body = false;
  const take = (t: number, name: () => string, may = false, alive = false) => { if (t < best) { best = t; what = name(); allowed = may; body = alive; } };
  const wall = world.ray(...o, ...d, best);
  if (wall >= 0) { const p = world.boxes[wall].panel, t = world.distance; take(t, () => `${p.furnishing ? 'furniture' : p.kind} (${p.build})`); }
  take(world.terrainRay(o, d, best), () => 'the ground');
  const car = world.lot?.ray(...o, ...d, best); if (car) take(world.lot!.distance, () => 'a parked car');
  const course = world.course, piece = course ? course.ray(...o, ...d, best, true) : -1; if (piece >= 0) take(course!.distance, () => `piece ${course!.def.pieces?.[piece]?.id ?? piece}`);
  for (const v of s.vehicles) {
    if (v.id === me.vehicle || Math.hypot(v.position[0] - o[0], v.position[2] - o[2]) > best + 7) continue;
    const top = v.position[1] + (v.kind === 'horse' ? 1.75 : vehicleHeight[v.kind]);
    for (let t = 0; t < best; t += 0.1) { const y = o[1] + d[1] * t; if (y < top && y > v.position[1] && withinVehicle(v, o[0] + d[0] * t, o[2] + d[2] * t, 0)) { take(t, () => (v.kind === 'horse' ? 'a horse' : `vehicle ${v.kind}`)); break; } }
  }
  const a = s.soldiers;
  for (let i = 0; i < a.count; i++) {
    const kind = a.engine?.[i];
    if (!kind || a.anim[i] === DEATH || (a.x[i] - o[0]) ** 2 + (a.z[i] - o[2]) ** 2 > (best + 6) ** 2) continue;
    const [w, h, l] = ENGINES[kind - 1], c = Math.cos(a.yaw[i]), n = Math.sin(a.yaw[i]);
    for (let t = 0; t < best; t += 0.15) { const x = o[0] + d[0] * t - a.x[i], y = o[1] + d[1] * t - a.y[i], z = o[2] + d[2] * t - a.z[i]; if (y > 0.3 && y < h && Math.abs(x * c - z * n) < w && Math.abs(x * n + z * c) < l) { take(t, () => 'a siege engine'); break; } }
  }
  for (const b of people) if (!b.soldier || thinned(o, me, b.at, b.shape === MOUNTED) <= 0.5) take(strike(o, d, b), () => b.who, b.allowed, true);
  return what ? { what, far: best, allowed, body } : null;
}

const HALF = 0.5, /** Metres from the lens within which anything is in the way. */ NEARBY = 1.5;
/** How much of the picture is covered by near things, and by which most of all. First a coarse look, which is enough where nothing is near. */
export function filled(world: World, s: Snapshot, me: PlayerState, eye: Eye, people: readonly Body[]): { share: number; /** The same for the middle third of the picture. */ middle: number; what: string; body: boolean; thing: Vec3 } {
  const f = direction(eye.yaw, eye.pitch), right: Vec3 = [Math.cos(eye.yaw), 0, -Math.sin(eye.yaw)], up: Vec3 = [right[1] * f[2] - right[2] * f[1], right[2] * f[0] - right[0] * f[2], right[0] * f[1] - right[1] * f[0]], t = Math.tan(eye.fov / 2);
  const near = Math.max(NEARBY, Math.hypot(me.position[0] - eye.at[0], me.position[1] + 1.2 - eye.at[1], me.position[2] - eye.at[2]) - 0.45), foot = me.position[1] + 0.3;
  const look = (cols: number, rows: number) => {
    const kinds = new Map<string, { n: number; thing: Vec3; far: number; body: boolean }>();
    let hit = 0, inner = 0, middle = 0;
    for (let i = 0; i < cols; i++) for (let k = 0; k < rows; k++) {
      const u = (((i + 0.5) / cols) * 2 - 1) * t * WIDE, v = (((k + 0.5) / rows) * 2 - 1) * t, d: Vec3 = [f[0] + right[0] * u + up[0] * v, f[1] + right[1] * u + up[1] * v, f[2] + right[2] * u + up[2] * v], n = Math.hypot(...d);
      d[0] /= n; d[1] /= n; d[2] /= n;
      const m = met(world, s, me, eye.at, d, near, people), mid = Math.abs(u) < (t * WIDE) / 3;
      if (mid) inner++;
      if (!m || eye.at[1] + d[1] * m.far < foot) continue;
      hit++; if (mid) middle++;
      const o = kinds.get(m.what);
      if (!o) kinds.set(m.what, { n: 1, thing: eye.at.map((x, j) => x + d[j] * m.far) as Vec3, far: m.far, body: m.body });
      else { o.n++; if (m.far < o.far) { o.far = m.far; o.thing = eye.at.map((x, j) => x + d[j] * m.far) as Vec3; } }
    }
    const most = [...kinds].sort((a, b) => b[1].n - a[1].n)[0];
    return { share: hit / (cols * rows), middle: middle / inner, what: most?.[0] ?? '', body: !!most?.[1].body, thing: most?.[1].thing ?? eye.at };
  };
  const rough = look(8, 5);
  return rough.share < 0.3 ? rough : look(24, 14);
}

/** Signals of the engine that nobody notices, as in curve.ts. */
const SILENT = /^(director|habits|answer\/.*\/over|encounter|goal\/.*\/gone|restore)/;
/** Seconds a line takes, as src/client/stage/lines.ts gives it. */
const spoken = (line: string) => Math.min(7, 0.52 + line.split(/\s+/).length * 0.35);

/** Watches one game on the screen of its first player. */
export class Watch {
  readonly out: Found;
  readonly eyes: Eye[] = [];
  private readonly g: Game;
  private readonly stage: Stage | null;
  private readonly scenes: Record<string, number>;
  private readonly lens: Lens;
  private readonly witness: Witness;
  private frame: Frame | null = null;
  private queue: SimEvent[] = [];
  private open = new Map<string, Block & { last: number; allowed: boolean }>();
  private scene = -1;
  private gap: (Gap & { last: number; whats: Map<string, { n: number; allowed: number; thing: Vec3; at: Vec3 }> }) | null = null;
  private fill: (Fill & { last: number; whats: Map<string, { n: number; thing: Vec3; body: boolean }> }) | null = null;
  private readonly bystanders: Bystanders;
  private act = { id: '', from: 0 };
  private rest: { at: Vec3; from: number; talk: number };
  private speaks = -1;
  constructor(g: Game, seed: number, score: Score | null, scenes: Record<string, number> = {}) {
    this.g = g; this.stage = score && new Stage(score); this.scenes = scenes; this.lens = new Lens(g.world); this.witness = new Witness(g, score); this.bystanders = new Bystanders(g);
    this.rest = { at: [...g.s.players[0].position], from: 0, talk: 0 };
    this.out = { own: 0, fills: [], terrors: this.bystanders.out, seen: this.witness.out, foot: 0, gaps: [], crew: g.s.players.length, seed, ticks: 0, finished: false, acts: [], blocks: [], idle: [], sees: score ? 'yes' : 'no' };
  }
  /** `t`: the step of the recording. `real`: where the camera of a film was, if it is known. */
  after(t: number, s: Snapshot, events: readonly SimEvent[], frame: InputFrame, look: readonly [number, number], real?: { eye: Eye | null; scene: boolean }) {
    const { out, g } = this, me = s.players[0], act = actOf(s) || this.act.id;
    if (act !== this.act.id) { this.leave(t); this.act = { id: act, from: t }; this.still(t, me); }
    const mine = this.lens.step(s, me, look, events, guideOf(g)), eye = real?.eye ?? mine;
    this.eyes[0] = mine;
    this.queue.push(...events);
    for (const e of events) if (e.type === 'mission' && e.phase.startsWith('film/')) this.scene = t + Math.min(20, this.scenes[e.phase.slice(5)] ?? 12) * 30;
    const scene = real ? real.scene : t < this.scene;
    this.idle(t, s, events, frame, scene);
    if (isComplete(events)) out.finished = true;
    out.ticks = t;
    if (t % EVERY) { this.witness.after(t, s, events, this.frame); return; }
    if (this.stage) try { this.frame = this.stage.read(g, s, this.queue, scene); } catch (error) { out.sees = `no: ${String(error).split('\n')[0]}`; }
    this.bystanders.after(t, s, this.queue, this.frame);
    this.queue = [];
    this.witness.after(t, s, events, this.frame);
    // While a scene plays the picture is not his own.
    if (scene) return;
    const wall: Walls = (o, d, limit) => solidRay(g.world, o, d, limit), people = bodies(s, me, this.frame, (x, z, y) => g.world.groundHeight(x, z, y));
    if (me.vehicle === null && me.health > 0) this.sees(t, s, me, eye, people);
    this.fills(t, s, me, eye, people);
    for (const b of people) {
      const far = Math.hypot(b.at[0] - eye.at[0], b.at[2] - eye.at[2]);
      if (far > 8 || (b.soldier && thinned(eye.at, me, b.at, b.shape === MOUNTED) > 0.5)) continue;
      const between = me.vehicle === null && hides(eye, me, b, wall) > 0.5, near = far < CLOSE;
      if (!between && !near) continue;
      const share = covers(eye, b, wall);
      if (near && share > QUARTER) this.note('close', b, t, share, me);
      if (between) this.note('between', b, t, share, me);
    }
    for (const [key, o] of this.open) if (t - o.last > 2 * EVERY) this.close(key);
  }
  end(): Found {
    this.leave(this.out.ticks);
    for (const key of [...this.open.keys()]) this.close(key);
    if (this.gap) this.shut();
    if (this.fill) this.empty();
    this.bystanders.end();
    this.witness.end();
    this.still(this.out.ticks);
    this.out.blocks.sort((a, b) => a.from - b.from);
    return this.out;
  }
  /** Is he in sight? Two of his head, chest and hip behind something, whatever it is, and he is not. */
  private sees(t: number, s: Snapshot, me: PlayerState, eye: Eye, people: readonly Body[]) {
    this.out.foot += EVERY;
    const low = me.stance === 'crouch' ? 0.65 : 1, hits: NonNullable<ReturnType<typeof met>>[] = [], ways: Vec3[] = [];
    for (const up of [1.55, 1.15, 0.8]) {
      const d: Vec3 = [me.position[0] - eye.at[0], me.position[1] + up * low - eye.at[1], me.position[2] - eye.at[2]], far = Math.hypot(...d) || 1;
      d[0] /= far; d[1] /= far; d[2] /= far;
      const hit = far > 0.6 ? met(this.g.world, s, me, eye.at, d, far - 0.4, people) : null;
      if (hit) { hits.push(hit); ways.push(d); }
    }
    if (this.gap && t - this.gap.last > 2 * EVERY) this.shut();
    if (hits.length < 2) return;
    const o = (this.gap ??= { act: this.act.id, from: t, to: t, what: '', at: [...me.position], thing: [0, 0, 0], last: t, whats: new Map() });
    o.last = t; o.to = t + EVERY;
    const { what, far, allowed } = hits[0], w = o.whats.get(what);
    if (w) { w.n++; if (allowed) w.allowed++; } else o.whats.set(what, { n: 1, allowed: allowed ? 1 : 0, at: [...me.position], thing: eye.at.map((v, k) => v + ways[0][k] * far) as Vec3 });
  }
  private fills(t: number, s: Snapshot, me: PlayerState, eye: Eye, people: readonly Body[]) {
    this.out.own! += EVERY;
    if (this.fill && t - this.fill.last > 2 * EVERY) this.empty();
    const { share, middle, what, body, thing } = filled(this.g.world, s, me, eye, people);
    if (share <= HALF || middle <= HALF) return;
    const o = (this.fill ??= { act: this.act.id, from: t, to: t, what, body, share, at: [...me.position], thing, last: t, whats: new Map() }), w = o.whats.get(what);
    o.last = t; o.to = t + EVERY;
    if (share > o.share) { o.share = share; o.at = [...me.position]; if (w) w.thing = thing; }
    if (w) w.n++; else o.whats.set(what, { n: 1, thing, body });
  }
  private empty() {
    const { last: _, whats, ...fill } = this.fill!, [what, most] = [...whats].sort((a, b) => b[1].n - a[1].n)[0];
    this.fill = null;
    this.out.fills!.push({ ...fill, what, body: most.body, thing: most.thing });
  }
  private shut() {
    const { last: _, whats, ...gap } = this.gap!;
    this.gap = null;
    const [what, most] = [...whats].sort((a, b) => b[1].n - a[1].n)[0];
    // A friend or somebody he fights hand to hand may cross for a second.
    if (most.allowed * 2 > most.n && gap.to - gap.from <= ALLOWED) return;
    this.out.gaps.push({ ...gap, what, at: most.at, thing: most.thing });
  }
  private leave(t: number) { if (this.act.id && t > this.act.from) this.out.acts.push({ id: this.act.id, from: this.act.from, to: t }); }
  private note(kind: Block['kind'], b: Body, t: number, share: number, me: PlayerState) {
    const key = `${kind} ${b.key}`, o = this.open.get(key);
    if (!o) { this.open.set(key, { kind, who: b.who, act: this.act.id, from: t, to: t + EVERY, last: t, share, worst: t, at: [...me.position], allowed: b.allowed }); return; }
    o.last = t; o.to = t + EVERY; o.allowed &&= b.allowed;
    if (share > o.share) { o.share = share; o.worst = t; o.at = [...me.position]; }
  }
  private close(key: string) {
    const { last: _, allowed, ...block } = this.open.get(key)!;
    this.open.delete(key);
    if (!allowed || block.to - block.from > ALLOWED) this.out.blocks.push(block);
  }

  private idle(t: number, s: Snapshot, events: readonly SimEvent[], f: InputFrame, scene: boolean) {
    const me = s.players[0], v = s.soldiers;
    for (const e of events) if (e.type === 'line') this.speaks = Math.max(this.speaks, t) + spoken(e.id) * 30;
    if (t < this.speaks) this.rest.talk++;
    const busy = scene || isRestore(events) || me.health <= 0 || !!me.stunt || !!me.play || !!(f.buttons & (B.fire | B.melee)) || (me.use === 'work' && !!(f.buttons & B.use)) || flat(me.position, this.rest.at) > 2
      || events.some((e) => (e.type === 'shot' && e.shooter === me.id) || ((e.type === 'playerHurt' || e.type === 'rangedWarning' || e.type === 'pickup' || e.type === 'supply' || e.type === 'pocket') && e.player === me.id)
        || (e.type === 'explosion' && flat(e.position, me.position) < 40) || (e.type === 'mission' && !SILENT.test(e.phase)))
      || (t % 5 === 0 && this.threat(v, me));
    if (busy) this.still(t, me);
  }
  /** Somebody awake who could come for him: within 30 m. */
  private threat(v: Snapshot['soldiers'], me: PlayerState): boolean {
    for (let j = 0; j < v.count; j++) if (v.anim[j] !== DEATH && v.anim[j] !== FLEE && !v.pose?.[j] && (v.x[j] - me.position[0]) ** 2 + (v.z[j] - me.position[2]) ** 2 < 900) return true;
    return false;
  }
  private still(t: number, me?: PlayerState) {
    const { from, at, talk } = this.rest;
    if (t - from > ABOUT * 30) this.out.idle.push({ act: this.act.id, from, to: t, at, talk: talk / 30 });
    this.rest = { at: [...(me ?? this.g.s.players[0]).position], from: t, talk: 0 };
  }
}

// ---- One game, played or kept ----

let known: Promise<Record<string, number>> | undefined;
/** Seconds of each scene until the player has control. */
export const scenes = () => (known ??= import('../../src/client/stage/film/index.ts').then(({ SCENES }) => Object.fromEntries(Object.entries(SCENES).map(([id, s]) => [id, s.control])), () => ({})));

export interface Turn { mission: string; seed: number; crew: number; minutes: number; act?: string; /** A kept recording instead. */ report?: string }
export interface Result extends Found { mission: string; /** From here on the recording no longer shows the game that was played. */ lost: number | null; /** Why the recording belongs to another build, if it does. */ other?: string; /** First step of the film and the seconds of its rows. */ film?: { from: number; rows: [second: number, tick: number][] } }

export async function play(turn: Turn, level: () => SimOptions & { mission: Mission }, enough: number): Promise<Result> {
  const who = CHARACTERS.slice(0, turn.crew).map((character, id) => ({ id, character, name: '' })), recipe: Recipe = { mission: turn.mission, seed: turn.seed, players: who, ...(turn.act && { act: turn.act }) };
  const session = new Session(recipe, level()), { game } = session, g = game.s, people = who.map((_, i) => person(game, turn.seed + i * 31, i)), watch = new Watch(game, turn.seed, await loadScore(turn.mission), await scenes()), cpu = process.cpuUsage();
  let s: Snapshot = { tick: 0, players: g.players, soldiers: g.army.view, vehicles: g.vehicles, objective: g.objective, props: g.props, people: g.people, pickups: g.pickups }, events: SimEvent[] = [];
  while (session.tick < turn.minutes * 1800 && !watch.out.finished) {
    if (session.tick % 300 === 0) { const c = process.cpuUsage(cpu); if ((c.user + c.system) / 1e6 > enough) break; }
    const to = led(game, s), frames = people.map((p) => p.play(to)), look: [number, number] = [...people[0].look];
    ({ snapshot: s, events } = session.step(frames, ...people.map((p) => p.look)));
    for (const e of events) if (e.type === 'brought') people[s.players.findIndex((p) => p.id === e.player)]?.brought(e.yaw);
    watch.after(session.tick, s, events, frames[0], look);
  }
  return { ...watch.end(), mission: turn.mission, lost: null };
}

type FilmRow = [second: number, tick: number, x: number, y: number, z: number, yaw: number, pitch: number, scene: number];
/** The film made from a report, if it is still there. */
function filmOf(report: string): { from: number; rows: FilmRow[] } | null {
  const at = report.match(/^film-(.+)-(\d{8}-\d{6})$/), file = at && join(REPORTS, 'films', at[1], at[2], 'film.json');
  if (!file || !existsSync(file)) return null;
  const film = JSON.parse(readFileSync(file, 'utf8'));
  return film.rows?.length ? film : null;
}
/** Goes through a kept recording. With the film beside it the real camera is used, and it shows from when on today's game is another one. */
export async function replay(report: string): Promise<Result> {
  const rec = JSON.parse(readFileSync(join(REPORTS, report, 'recording.json'), 'utf8')) as Recording, film = filmOf(report), rows = new Map(film?.rows.map((r) => [r[1], r]));
  const player = new Player(rec, (await levelFor(rec.recipe.mission, rec.recipe.campaign))()), { session } = player, watch = new Watch(session.game, rec.recipe.seed, await loadScore(rec.recipe.mission), await scenes());
  const tape = Tape.unpack(rec.inputs, rec.recipe.players.length);
  let off = 0, lost: number | null = null, scene = false;
  while (!player.done && lost === null) {
    const look = player.look(), { snapshot, events } = player.next(), t = session.tick, r = rows.get(t);
    if (r) scene = r[7] === 1;
    const inside = film && t >= film.rows[0][1];
    watch.after(t, snapshot, events, tape.frame(t - 1, 0), look, inside ? { eye: r ? { at: [r[2], r[3], r[4]], yaw: r[5], pitch: r[6], fov: watch.eyes[0]?.fov ?? 1 } : null, scene } : undefined);
    // Two metres beside the real camera for two seconds is no longer the same game. A shake or a jump is over sooner.
    if (r && !scene) off = Math.hypot(...watch.eyes[0].at.map((x, i) => x - r[2 + i])) > 2 ? off + 1 : 0;
    if (off > 90) lost = t;
  }
  return { ...watch.end(), mission: rec.recipe.mission, lost, other: otherGame(rec.build, simBuild()) ?? undefined, ...(film && { film: { from: film.from, rows: film.rows.map((r) => [r[0], r[1]]) } }) };
}

// ---- In words ----

const clock = (tick: number) => `${Math.floor(tick / 1800)}:${String(Math.floor(tick / 30) % 60).padStart(2, '0')}`, spot = (p: Vec3) => p.map((v) => v.toFixed(0)).join(' ');
/** Seconds with at least one of them. Two men at once are one blocked picture. */
export function seconds(list: { from: number; to: number }[]): number {
  let sum = 0, end = -1;
  for (const b of [...list].sort((a, b) => a.from - b.from)) { sum += Math.max(0, b.to - Math.max(end, b.from)); end = Math.max(end, b.to); }
  return sum / 30;
}
export interface Line { act: string; games: number; minutes: number; close: number; between: number; about: number; worst: { close?: string; between?: string; about?: string } }
/** Act by act over all games: how many seconds, and the worst place of each. */
export function lines(games: Result[]): Line[] {
  const names = [...new Set(games.flatMap((g) => g.acts.map((a) => a.id)))];
  return names.map((act) => {
    const with_ = games.filter((g) => g.acts.some((a) => a.id === act)), pick = (kind: Block['kind']) => with_.flatMap((g) => g.blocks.filter((b) => b.act === act && b.kind === kind).map((b) => ({ b, g })));
    const about = with_.flatMap((g) => g.idle.filter((i) => i.act === act).map((i) => ({ i, g })));
    const where = (g: Result, t: number) => {
      const row = g.film?.rows.find((r) => r[1] >= t);
      return `${row && t >= g.film!.from ? `${Math.floor(row[0] / 60)}:${(row[0] % 60).toFixed(1).padStart(4, '0')} of the film, ` : ''}${clock(t)} of the game${g.film ? '' : ` (${g.crew > 1 ? `${g.crew} players, ` : ''}seed ${g.seed})`}`;
    };
    // A picture that is all man for a second is worse than a quarter of one for two.
    const worst = (list: { b: Block; g: Result }[]) => { const x = [...list].sort((a, b) => (b.b.to - b.b.from) * (0.2 + b.b.share) - (a.b.to - a.b.from) * (0.2 + a.b.share))[0]; return x && `${x.b.who} for ${((x.b.to - x.b.from) / 30).toFixed(1)} s, up to ${Math.round(x.b.share * 100)}% of the picture, worst at ${where(x.g, x.b.worst)}, player at ${spot(x.b.at)}`; };
    const longest = [...about].sort((a, b) => b.i.to - b.i.from - (a.i.to - a.i.from))[0];
    return {
      act, games: with_.length, minutes: with_.reduce((n, g) => n + g.acts.filter((a) => a.id === act).reduce((m, a) => m + a.to - a.from, 0), 0) / 1800,
      close: with_.reduce((n, g) => n + seconds(g.blocks.filter((b) => b.act === act && b.kind === 'close')), 0), between: with_.reduce((n, g) => n + seconds(g.blocks.filter((b) => b.act === act && b.kind === 'between')), 0), about: with_.reduce((n, g) => n + seconds(g.idle.filter((i) => i.act === act)), 0),
      worst: { close: worst(pick('close')), between: worst(pick('between')), ...(longest && { about: `${((longest.i.to - longest.i.from) / 30).toFixed(0)} s from ${where(longest.g, longest.i.from)}, at ${spot(longest.i.at)}${longest.i.talk > 0.5 ? `, somebody speaks for ${longest.i.talk.toFixed(0)} s of it` : ''}` }) },
    };
  });
}
export interface Place { what: string; at: Vec3; thing: Vec3; seconds: number; longest: number; games: number; act: string; when: string }
/** Of all games of a mission: the share of the time on foot in which he is hidden, the longest time in one piece, and the worst places. */
export function hidden(games: Result[], most = 3): { share: number; minutes: number; longest: Gap | null; places: Place[]; kinds: [string, number][] } {
  const all = games.flatMap((g) => g.gaps.map((gap) => ({ gap, g }))), size = (x: Gap) => (x.to - x.from) / 30, places: (Place & { seen: Set<Result>; long: number })[] = [], foot = games.reduce((n, g) => n + g.foot, 0) / 30, kinds = new Map<string, number>();
  // The same kind of thing within five metres is one place.
  for (const { gap, g } of all.sort((a, b) => size(b.gap) - size(a.gap))) {
    // Who it was matters for a place. For the sum it is only what.
    const kind = gap.what.replace(/ \(.*/, ''); kinds.set(kind, (kinds.get(kind) ?? 0) + size(gap));
    const p = places.find((x) => x.what === gap.what && flat(x.at, gap.at) < 5 && Math.abs(x.at[1] - gap.at[1]) < 3);
    if (p) { p.seconds += size(gap); p.seen.add(g); p.games = p.seen.size; } else places.push({ what: gap.what, at: gap.at, thing: gap.thing, seconds: size(gap), longest: size(gap), long: size(gap), games: 1, seen: new Set([g]), act: gap.act, when: `${clock(gap.from)}, seed ${g.seed}` });
  }
  return { share: foot ? all.reduce((n, x) => n + size(x.gap), 0) / foot : 0, minutes: foot / 60, longest: all[0]?.gap ?? null, places: places.sort((a, b) => b.seconds - a.seconds).slice(0, most).map(({ seen: _, long: __, ...p }) => p), kinds: [...kinds].sort((a, b) => b[1] - a[1]) };
}
export function hiddenText(games: Result[]): string {
  const h = hidden(games), exact = (p: Vec3) => p.map((v) => v.toFixed(1)).join(' ');
  return [`hidden for ${(h.share * 100).toFixed(1)}% of ${h.minutes.toFixed(0)} min on foot, longest ${h.longest ? `${((h.longest.to - h.longest.from) / 30).toFixed(1)} s behind ${h.longest.what}` : 'never'}${h.kinds.length ? `; by ${h.kinds.slice(0, 5).map(([k, n]) => `${k} ${n.toFixed(0)} s`).join(', ')}` : ''}`,
    ...h.places.map((p, i) => `  ${i + 1}. ${p.what}, ${p.seconds.toFixed(1)} s in ${p.games} of ${games.length} games, longest ${p.longest.toFixed(1)} s (${p.when}), act ${p.act}: player at ${exact(p.at)}, thing at ${exact(p.thing)}`)].join('\n');
}
export interface Full { mission: string; act: string; what: string; at: Vec3; thing: Vec3; seconds: number; longest: number; share: number; games: number; when: string }
/** Of any games: seconds in which something near filled more than half of the picture, minutes of play, and the worst places. The same kind of thing within five metres is one place. */
export function full(games: Result[], most = 3): { seconds: number; minutes: number; people: number; places: Full[] } {
  const all = games.flatMap((g) => (g.fills ?? []).map((f) => ({ f, g }))), size = (f: Fill) => (f.to - f.from) / 30, places: (Full & { seen: Set<Result> })[] = [];
  for (const { f, g } of all.sort((a, b) => size(b.f) - size(a.f))) {
    const p = places.find((x) => x.mission === g.mission && x.act === f.act && x.what === f.what && flat(x.at, f.at) < 5 && Math.abs(x.at[1] - f.at[1]) < 3);
    if (p) { p.seconds += size(f); p.seen.add(g); p.games = p.seen.size; p.share = Math.max(p.share, f.share); } else places.push({ mission: g.mission, act: f.act, what: f.what, at: f.at, thing: f.thing, seconds: size(f), longest: size(f), share: f.share, games: 1, when: `${clock(f.from)}, seed ${g.seed}`, seen: new Set([g]) });
  }
  return { seconds: all.reduce((n, x) => n + size(x.f), 0), minutes: games.reduce((n, g) => n + (g.own ?? 0), 0) / 1800, people: all.reduce((n, x) => n + (x.f.body ? size(x.f) : 0), 0), places: places.sort((a, b) => b.seconds - a.seconds).slice(0, most).map(({ seen: _, ...p }) => p) };
}
export function fullText(games: Result[]): string {
  const h = full(games), exact = (p: Vec3) => p.map((v) => v.toFixed(1)).join(' ');
  return [`more than half of the picture filled by something near for ${h.seconds.toFixed(1)} s of ${h.minutes.toFixed(0)} min (${h.people.toFixed(1)} s by somebody)`, ...h.places.map((p, i) => `  ${i + 1}. ${p.what}, ${p.seconds.toFixed(1)} s in ${p.games} of ${games.length} games, longest ${p.longest.toFixed(1)} s, up to ${Math.round(p.share * 100)}% (${p.when}), act ${p.act}: player at ${exact(p.at)}, thing at ${exact(p.thing)}`)].join('\n');
}
const others = (games: Result[]) => indifferent(games.map((g) => ({ terrors: g.terrors ?? [], mission: g.mission, seed: g.seed }))).join('\n');
const crowds = (games: Result[]) => witnessed(games.map((g) => ({ seen: g.seen, name: g.crew > 1 ? `${g.crew} players, seed ${g.seed}` : `seed ${g.seed}` }))).join('\n');
export function report(games: Result[]): string {
  const list = lines(games), wide = Math.max(6, ...list.map((l) => l.act.length)) + 2, out = [`${'act'.padEnd(wide)}${'minutes'.padStart(8)}${'close'.padStart(8)}${'between'.padStart(9)}${'about'.padStart(7)}   (seconds)`];
  for (const l of list) {
    out.push(`${l.act.padEnd(wide)}${l.minutes.toFixed(1).padStart(8)}${l.close.toFixed(1).padStart(8)}${l.between.toFixed(1).padStart(9)}${l.about.toFixed(0).padStart(7)}`);
    for (const [k, v] of Object.entries(l.worst)) if (v) out.push(`${' '.repeat(wide)}${k}: ${v}`);
  }
  for (const g of games) { if (g.other) out.push(`${g.other} ${g.film ? 'It was counted for as long as the camera went the same way as in the film.' : 'There is no film beside it, so nobody knows whether it still shows the same game.'}`); if (g.sees !== 'yes') out.push(`seed ${g.seed}: the people of the stage are missing (${g.sees})`); if (g.lost !== null) out.push(`Today's game is another one from ${clock(g.lost)} on. Nothing after that was counted.`); }
  return out.join('\n');
}

/** The places by themselves, the worst first, for a film or a critic. */
export function spots(g: Result, most = 6): string[] {
  const list = [...g.blocks.filter((b) => b.to - b.from >= 6 || b.share > 0.5).map((b) => ({ from: b.from, weight: ((b.to - b.from) / 30) * (0.2 + b.share) * 4, text: `**${b.kind === 'close' ? 'somebody fills the picture' : 'somebody hides the player'}**: ${b.who} for ${((b.to - b.from) / 30).toFixed(1)} s, up to ${Math.round(b.share * 100)}% of the picture, player at ${spot(b.at)}` })),
    ...g.idle.map((i) => ({ from: i.from, weight: (i.to - i.from) / 30 / 6, text: `**standing about** for ${((i.to - i.from) / 30).toFixed(0)} s at ${spot(i.at)}${i.talk > 0.5 ? `, somebody speaks for ${i.talk.toFixed(0)} s of it` : ''}` }))];
  const at = (t: number) => { const row = g.film?.rows.find((r) => r[1] >= t); return row ? `${Math.floor(row[0] / 60)}:${(row[0] % 60).toFixed(1).padStart(4, '0')}` : `${clock(t)} of the game`; };
  return list.sort((a, b) => b.weight - a.weight).slice(0, most).map((x) => `${at(x.from)} ${x.text}`);
}

export async function blocked(args: string[]): Promise<number> {
  const option = (name: string, or = '') => { const i = args.indexOf(`--${name}`); return i < 0 ? or : args[i + 1]; }, named = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--')), reports = named.filter((n) => existsSync(join(REPORTS, n, 'recording.json')));
  const missions = named[0] === 'all' ? CAMPAIGN : CAMPAIGN.filter((id) => named.some((n) => id === n || id.startsWith(`${n.padStart(2, '0')}-`)));
  if (!missions.length && !reports.length) { console.error(`Which mission or report? npm run lab -- blocked 01\n${CAMPAIGN.join('\n')}\n${readdirSync(REPORTS).filter((r) => r.startsWith('film-')).join('\n')}`); return 2; }
  const minutes = Number(option('minutes', '12')), crews = option('crews', '0').split(',').map(Number).filter((n) => n > 1), act = option('act');
  const turns: Turn[] = [...reports.map((report) => ({ mission: '', seed: 0, crew: 1, minutes, report })), ...missions.flatMap((mission) => [...Array.from({ length: Number(option('seeds', '3')) }, (_, i) => ({ mission, seed: i + 1, crew: 1, minutes })), ...crews.map((crew, i) => ({ mission, seed: i + 1, crew, minutes }))].map((t) => ({ ...t, ...(act && { act }) })))];
  const done = new Map<Turn, Result>();
  await pool<Turn, Result>(fileURLToPath(import.meta.url), turns, simBuild(), (t, r) => done.set(t, r), true);
  for (const r of reports) { const g = [...done].find(([t]) => t.report === r)?.[1]; console.log(`\n${r}\n${g ? `${hiddenText([g])}\n${fullText([g])}\n${crowds([g])}\n${others([g])}\n${report([g])}` : 'did not run'}`); }
  for (const m of missions) { const games = [...done].filter(([t]) => !t.report && t.mission === m).map(([, r]) => r); console.log(`\n${m}, ${games.length} games\n${games.length ? `${hiddenText(games)}\n${fullText(games)}\n${crowds(games)}\n${others(games)}\n${report(games)}` : 'did not run'}`); }
  if (option('out')) writeFileSync(option('out'), JSON.stringify([...done.values()]));
  return 0;
}

let level: { id: string; load: ReturnType<typeof levelFor> } | undefined;
worker<Turn, Result>(import.meta.url, async (t) => { if (t.report) return replay(t.report); if (level?.id !== t.mission) level = { id: t.mission, load: levelFor(t.mission) }; return play(t, await level.load, 900); });
