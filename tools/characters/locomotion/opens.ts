// Is the lens inside something, or does the picture begin behind it? Whole games without pictures, the game's own lens at 60 pictures a second, the rules of docs/CONTACT.md, kind `lens`.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/opens.ts 01 04 | all   [--seeds 1] [--minutes 25] [--out lens.json]
//   opens.ts <recording.json>...                                     the same for kept games
// The answers have the form of tools/lab/contact.ts: npm run lab -- contact --table lens.json adds them up.
//
// The picture begins on a small plane before the lens (its `near`). Asked are the lens and nine places on that plane.
//   begins inside    a part of that plane lies in it: the picture shows the inside. Severe.
//   cuts open        it is thinner and lies between the lens and a part of the plane. Severe.
//   leaves out       the same, but the lens moved the plane out on purpose (a wall between it and him, see thin() in core/camera.ts). Light, counted by itself.
//   lens inside, the picture begins after it     nobody sees it. Light.
//   not to be seen   for more than a quarter of a second nothing of him is in sight, on foot: something solid stands before him. Severe.
// Whoever goes away for the lens (core/near.ts) is asked how far he has gone, as the game asks: from nine tenths on he is no case.
// Not in it: trees, what a mission puts down without a body, the thrown body of the player (kept.ts), his own body (cuts.ts), friends.
import { readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CAMPAIGN } from '../../../content/missions/index.ts';
import { solidRay } from '../../../src/client/core/aim.ts';
import { awnings } from '../../../src/client/core/awnings.ts';
import { ChaseCamera, NEAR } from '../../../src/client/core/camera.ts';
import { drawn, leafRay } from '../../../src/client/core/leaves.ts';
import { arm, boxed, CHARGE, crosses, Gone, hides as before, HOLDS, HORSE, over, stands as reach, TAKES, touches } from '../../../src/client/core/near.ts';
import { settings } from '../../../src/client/core/settings.ts';
import { OWN } from '../../../src/client/core/strikes.ts';
import { covered, hides } from '../../../src/client/core/surface.ts';
import { stands } from '../../../src/client/stage/bowl/stands.ts';
import { loadScore } from '../../../src/client/stage/missions.ts';
import type { Note } from '../../../src/client/stage/score.ts';
import { actOf, guideOf, isComplete, isRestore, led } from '../../../src/lab/adapter.ts';
import { Player, Session, type Recording } from '../../../src/lab/session.ts';
import { ANIMS, CHARACTERS, UNITS } from '../../../src/shared/constants.ts';
import type { PlayerState, SimEvent, Snapshot, Vec3, VehicleState } from '../../../src/shared/types.ts';
import { handling, vehicleHeight } from '../../../src/shared/vehicle.ts';
import { faceCovers } from '../../../src/shared/city-load.ts';
import { isFlat } from '../../../src/shared/city.ts';
import type { Game } from '../../../src/sim/index.ts';
import type { World } from '../../../src/sim/world.ts';
import { scenes } from '../../lab/blocked.ts';
import { levelFor, simBuild } from '../../lab/level.ts';
import { person } from '../../lab/person.ts';
import { pool, worker } from '../../lab/pool.ts';
import { Stage } from '../../lab/witness.ts';

const DEATH = ANIMS.indexOf('death'), WIDE = 1.78, FREE = 15, ENGINES = [[1.5, 3, 2.5], [0.7, 1.4, 1], [1.2, 2.2, 2.6], [2.2, 11, 2.65], [1.1, 2.1, 0.3]], ENGINE = ['ram', 'cart', 'catapult', 'tower', 'shield'];
const STAYS = process.env.LENS_BEFORE ? 0 : HOLDS;
/** Steps for severe and for light, as in tools/lab/contact.ts. */
const SEVERE = 2, LIGHT = 9, /** Pictures he may be hidden wholly by an edge that goes by. */ BLIND = 15;
export interface Case { kind: 'lens'; severe: boolean; who: string; shape: 'lens'; key: string; act: string; from: number; to: number; n: number; what: string; deep: number; worst: number; at: Vec3; far: number; seen: number; first?: number; scene: boolean; /** Where he looked, how far from him the lens was, and what he did. */ how?: string }
interface Open extends Case { run: number; most: number }
export interface Played { mission: string; asides?: number[]; strikes?: string[]; struck?: { t: number; id: number; nudge?: boolean; before: number; after: number }[]; leapt?: Record<string, { n: number; most: number; at: number; act: string }>; seed: number; crew: number; ticks: number; finished: boolean; stopped?: string; acts: { id: string; from: number; to: number }[]; cases: Case[]; ways: { men: string; horses: string; cars: string }; stage: string; seconds: number }
class Glass { p: Vec3 = [0, 0, 0]; r = [0, 0]; fov = 60; near = NEAR; position = { fromArray: (a: ArrayLike<number>) => { this.p = [a[0], a[1], a[2]]; } }; rotation = { set: (x: number, y: number) => { this.r = [x, y]; } }; updateProjectionMatrix() {} updateMatrixWorld() {} }
const round = (p: Vec3) => p.map((v) => +v.toFixed(2)) as Vec3, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** What a ray meets first, by name. */
function first(w: World, o: Vec3, d: Vec3, l: number): { far: number; what: string } | null {
  const far = solidRay(w, o, d, l, true); let best = Math.min(far, covered(o, d, l)); if (best >= l - 1e-4) return null; const is = (v: number) => v <= best + 0.002;
  if (is(leafRay(o, d, l))) return { far: best, what: 'an open door' };
  const c = w.course ? w.course.ray(...o, ...d, l, true) : -1; if (c >= 0 && is(w.course!.distance)) return { far: best, what: `piece ${w.course!.def.pieces?.[c]?.id ?? c}` };
  const car = w.lot?.ray(...o, ...d, l); if (car && is(w.lot!.distance)) return { far: best, what: `parked car ${car.home.id}` };
  const i = w.ray(...o, ...d, l); if (i >= 0 && is(w.distance)) { const { panel: p, b } = w.boxes[i]; return { far: best, what: `${p.furnishing ? 'furniture' : p.kind} (${p.build}) of ${b}` }; }
  if (is(w.terrainRay(o, d, l))) return { far: best, what: 'the ground' };
  return { far: best, what: 'what is only drawn there' };
}
/** What the place itself is in. The simulation's own `blocked` asks for bodies and gives floors a step's height; here it is the drawn slab, exactly. */
function within(w: World, p: Vec3): string {
  if (awnings().at(p, 0.04, w)) return 'an awning';
  if (w.course && w.course.overlap(p[0], p[1] - 0.4, p[2], 0.01, 0.41, true) > 0.02) return `piece ${w.course.def.pieces?.[w.course.found]?.id ?? w.course.found}`;
  const car = w.lot?.overlap(p[0], p[1], p[2], 0, 0); if (car) return `parked car ${car.home.id}`;
  for (const i of (w as unknown as { underfoot(x: number, z: number): ArrayLike<number> & Iterable<number> }).underfoot(p[0], p[2])) {
    const { panel: q, b, c, s, cp, sp } = w.boxes[i], x = p[0] - q.center[0], y = p[1] - q.center[1], z = p[2] - q.center[2], v = x * s + z * c, u = x * c - z * s, up = y * cp + v * sp, along = v * cp - y * sp;
    if (Math.abs(u) < q.half[0] - 0.003 && Math.abs(up) < q.half[1] - 0.003 && Math.abs(along) < q.half[2] - 0.003 && w.active(i) && faceCovers(q, u, isFlat(q.kind) ? along : up)) return `${q.furnishing ? 'furniture' : q.kind} (${q.build}) of ${b}`;
  }
  return covered(p, [0, 1, 0], 0.11) < 0.11 ? 'what is only drawn there' : '';
}
/** Half a metre at most: how far to the first place that is free. */
function out(w: World, p: Vec3): number { for (let d = 0.04; d < 1.5; d += d < 0.4 ? 0.04 : 0.15) for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0], [0.7, 0, 0.7], [-0.7, 0, 0.7], [0.7, 0, -0.7], [-0.7, 0, -0.7]]) if (!within(w, [p[0] + x * d, p[1] + y * d, p[2] + z * d])) return d; return 1.5; }

export class Opens {
  readonly cases: Case[] = []; readonly acts: Played['acts'] = []; stage = 'yes'; finished = false; /** Seconds of pictures looked at. */ looked = 0;
  private readonly cam = new ChaseCamera(); private readonly eye = new Glass(); private readonly set: Stage | null; private readonly known: Record<string, number>; private readonly g: Game;
  private was: Vec3 | null = null; private turned: readonly [number, number] = [0, 0]; private notes: readonly Note[] = []; private queue: SimEvent[] = []; private scene = -1; private rest = 0; private aside = false; readonly asides: number[] = []; private met_ = ''; readonly strikes: string[] = []; /** How far each rider had gone in the last pictures, and those who struck him: pictures of the last half second in which one saw through them, and of the 0.3 s after it. */ private readonly shares = new Map<number, [step: number, share: number][]>(); readonly struck: { t: number; id: number; /** Seen coming by nobody: the horse only walked into him. */ nudge?: boolean; before: number; after: number; left: number }[] = []; private act = { id: '', from: 0 }; private readonly open = new Map<string, Open>();
  private readonly gone = { army: new Gone<number>(), cars: new Gone<string>(), people: new Gone<string>() }; private hits: { car: boolean; id: number } | null = null; private men = new Map<number, Vec3>(); private met = new Map<string, { what: string; deep: number; severe: boolean }>();
  constructor(g: Game, stage: Stage | null, known: Record<string, number>, mission: string) { this.g = g; this.set = stage; this.known = known; if (!stage) this.stage = 'no script'; settings.fov ||= 60; (this.cam as { cleans?: boolean }).cleans = !process.env.LENS_BEFORE; this.cam.own = OWN.has(mission); this.cam.finds.mission = mission; if (mission.startsWith('04')) hides(stands); }
  after(t: number, s: Snapshot, events: readonly SimEvent[], look: readonly [number, number]) {
    this.tick = t; const { cam, eye, g } = this, w = g.world, me = s.players[0], act = actOf(s) || this.act.id; if (act !== this.act.id) { if (this.act.id) this.acts.push({ ...this.act, to: t }); this.act = { id: act, from: t }; } if (isComplete(events)) this.finished = true; this.queue.push(...events);
    for (const e of events) {
      if (e.type === 'mission' && e.phase.startsWith('film/')) this.scene = t + Math.min(20, this.known[e.phase.slice(5)] ?? 12) * 30;
      if (e.type === 'brought' && e.player === me.id) look = [e.yaw, 0]; else if (e.type === 'shot' && e.shooter === me.id) cam.shot(e.weapon, me.aiming); else if (e.type === 'playerHurt' && e.player === me.id) cam.shake(Math.min(0.6, 0.15 + e.amount / 60)); else if (e.type === 'explosion') cam.shake(Math.max(0, 0.9 - Math.hypot(...e.position.map((v, i) => v - me.position[i])) / (e.radius * 5)));
      if (e.type === 'body' && e.player && e.who === me.id) { const knew = !!cam.culprit?.whole && cam.culprit.id === e.by; cam.touched(e); const was = e.by === undefined ? null : this.shares.get(e.by); if (was && ['fall', 'shove', 'stagger'].includes(e.what)) this.struck.push({ t, id: e.by!, ...(e.what === 'stagger' && !knew && { nudge: true }), before: was.filter(([at, s]) => at > t - 15 && s > 0.02).length, after: 0, left: 18 }); }
    }
    if (isRestore(events)) { this.rest = t + 6; for (const k of [...this.open.keys()]) this.close(k); }
    if (this.set && t % 2 === 0) { try { this.notes = this.set.read(g, s, this.queue, t < this.scene).notes; } catch (error) { this.stage = String(error).split('\n')[0]; this.notes = []; } drawn(this.notes); this.queue = []; }
    const guide = guideOf(g); cam.guide = guide && { ...guide, pull: 0 }; cam.army = s.soldiers; cam.others = s; /* With LENS_DOWN=1 the lens for somebody who lies there plays too, his body only roughly: this tool has no bodies. Not in the usual count. */ if (process.env.LENS_DOWN) { const low = !!me.floored || me.stance === 'downed' || me.stance === 'dead'; cam.down = { hips: [0, low ? 0.35 : 1, 0], head: [0, low ? 0.45 : 1.6, 0], falls: low }; const c = cam as unknown as { steps?: boolean; fallen: { much: number } }; if (c.steps && !this.aside) this.asides.push(t); this.aside = !!c.steps; const it = cam.culprit as { id: number; car: boolean; whole?: boolean } | null, now = `${it ? `${it.car ? 'car' : 'horse'} ${it.id}${low ? ' down' : it.whole ? ' comes' : ''}` : ''}`; if (now && now !== this.met_) this.strikes.push(`${t} ${now}${me.aiming ? ' aiming' : ''}`); this.met_ = now; }
    const last = this.was ?? [...me.position] as Vec3, jump = Math.hypot(...me.position.map((v, i) => v - last[i])) > 2.5, own = me.vehicle === null ? null : s.vehicles.find((v) => v.id === me.vehicle), [a, b] = this.was ? this.turned : look; this.met.clear();
    for (const k of [0.5, 1]) {
      const at = me.position.map((v, i) => (jump ? v : last[i] + (v - last[i]) * k)) as Vec3; cam.yaw = a + wrap(look[0] - a) * k; cam.pitch = b + (look[1] - b) * k; cam.strikes(w.course, t - 1 + k, at, 1 / 60); cam.update(1 / 60, me, at, w, eye as never, own?.kind);
      const off = eye.p.map((v, i) => v - at[i]) as Vec3; if (this.off && !jump && t >= this.scene && t >= this.rest) { const d = Math.hypot(...off.map((v, i) => v - this.off![i])); if (d > 0.3) this.leaps.push(+d.toFixed(2)); this.leapt(t, off, cam.yaw, cam.pitch, me); const n = (cam as unknown as { nudge?: number[] }).nudge ?? [0, 0, 0], l = Math.hypot(...off); if (d > 0.9 && process.env.LENS_TELL) console.log(`leap ${d.toFixed(2)} at step ${t} ${k}: from ${this.off.map((v) => v.toFixed(2)).join(' ')} to ${off.map((v) => v.toFixed(2)).join(' ')} (${l.toFixed(2)}), aside ${n.map((v) => v.toFixed(2)).join(' ')} before ${this.aside.map((v) => v.toFixed(2)).join(' ')}, cut ${(cam as unknown as { cut: string }).cut}, near ${eye.near.toFixed(2)}, ${me.stance}, sum ${(cam as unknown as { cleaned: number[] }).cleaned?.join(' ')}`); this.aside = [...n]; } this.off = off; this.hand = [cam.yaw, cam.pitch];
      if (t >= this.scene && t >= this.rest && !jump) { this.looked += 1 / 60; this.ask(s, me, at, own ?? null); }
    }
    this.men.clear(); const v = s.soldiers; for (let i = 0; i < v.count; i++) this.men.set(v.id[i], [v.x[i], v.y[i], v.z[i]]);
    this.was = [...me.position]; this.turned = [look[0], look[1]]; for (const [k, m] of this.met) this.note(t, k, m, me); for (const [k, o] of this.open) if (t - o.to > FREE) this.close(k);
  }
  /** Pictures in one go in which somebody was neither there nor gone. Going takes nine, coming back nine more. */ private readonly grain = new Map<string, number>(); readonly half_ = { times: 0, pictures: 0, most: 0, who: '' };
  private half(key: string, share: number) { const n = this.grain.get(key) ?? 0; if (share > 0.05 && share < 0.95) { this.grain.set(key, n + 1); return; } if (n > 12) { this.half_.times++; this.half_.pictures += n; if (n > this.half_.most) { this.half_.most = n; this.half_.who = `${key} until step ${this.tick}`; } } if (n) this.grain.delete(key); }
  private tick = 0; /** Pictures in one go in which nothing of him was to be seen. */ private blind = 0;
  /** Leaps that the player's own hand did not make: metres left when the lens is turned back with the view, and why. */ readonly leapt_ = new Map<string, { n: number; most: number; at: number; act: string }>(); private hand: [number, number] = [0, 0]; private rode = -99;
  private leapt(t: number, off: Vec3, yaw: number, pitch: number, me: PlayerState) {
    const c = this.cam as unknown as { cut: string; apart: number; nudge?: number[]; fallen: { much: number }; zoom: number; back: number }, [y0, p0] = this.hand, turn = wrap(yaw - y0), old = this.off!, ca = Math.cos(turn), sa = Math.sin(turn); if (me.vehicle !== null) this.rode = t;
    // Turned with the view, and up or down as far as the hand went.
    const x = old[0] * ca + old[2] * sa, z = old[2] * ca - old[0] * sa, d = Math.hypot(off[0] - x, off[1] - old[1], off[2] - z) - Math.abs(pitch - p0) * Math.hypot(...old), n = c.nudge ?? [0, 0, 0], shift = Math.hypot(...n.map((v, i) => v - (this.aside[i] ?? 0)));
    if (d < 0.3) return; const far = Math.hypot(...off) - Math.hypot(...old);
    const why = me.vehicle !== null ? 'driving' : t - this.rode < 45 ? 'out of a car' : c.cut ? `cut ${/hidden|in a wall|cut to/.exec(c.cut)?.[0] ?? c.cut.slice(0, 12)}` : shift > d * 0.6 ? 'put aside' : c.fallen.much > 0 ? 'he lies' : c.apart > 0 ? 'a scene' : me.stunt ? `stunt` : `${me.aiming || c.zoom > 0.4 ? 'aiming' : me.stance}, ${far < -0.15 ? 'in' : far > 0.15 ? 'out' : 'over'}`;
    const e = this.leapt_.get(why); if (!e) this.leapt_.set(why, { n: 1, most: +d.toFixed(2), at: t, act: this.act.id }); else { e.n++; if (d > e.most) { e.most = +d.toFixed(2); e.at = t; e.act = this.act.id; } }
  }
  /** Metres the lens moved against him from one picture to the next, where it is more than 0.3. */ readonly leaps: number[] = []; private off: Vec3 | null = null; private aside: number[] = [0, 0, 0];
  private saw(key: string, what: string, deep: number, severe = true) { const o = this.met.get(key); if (!o) this.met.set(key, { what, deep, severe }); else { o.deep = Math.max(o.deep, deep); o.severe ||= severe; } }
  private ask(s: Snapshot, me: PlayerState, him: Vec3, own: VehicleState | null) {
    const { eye, g } = this, w = g.world, { p } = eye, [P, Y] = eye.r, tan = Math.tan((eye.fov * Math.PI) / 360), cy = Math.cos(Y), sy = Math.sin(Y), cp = Math.cos(P), sp = Math.sin(P), f: Vec3 = [-sy * cp, sp, -cy * cp], dt = 1 / 60, foot = me.vehicle === null;
    const plane: Vec3[] = []; for (const x of [0, -1, 1]) for (const y of [0, -1, 1]) { const X = x * tan * WIDE * eye.near, U = y * tan * eye.near; plane.push([p[0] + f[0] * eye.near + cy * X + sy * sp * U, p[1] + f[1] * eye.near + cp * U, p[2] + f[2] * eye.near - sy * X + cy * sp * U]); }
    const all = [p, ...plane], seen: Vec3 = [him[0], him[1] + (me.stance === 'crouch' ? 0.75 : 1.1), him[2]], parts = [[him[0], him[1], him[2]] as Vec3]; void seen;
    // An empty car that stands, parked or left, goes away for him who is on foot.
    const tall = me.stance === 'crouch' ? 0.65 : 1, car = (key: string, yaw: number, kind: VehicleState['kind'], at: Vec3, fades: boolean) => {
      const h = handling[kind], e = [Math.cos(yaw), 0, -Math.sin(yaw), 0, 0, 1, 0, 0, Math.sin(yaw), 0, Math.cos(yaw), 0, ...at, 1], low: Vec3 = [-h.width, 0.25, -h.length], high: Vec3 = [h.width, vehicleHeight[kind], h.length], { far, hides: hidden } = boxed(e, low, high, p, him, tall), share = fades && foot ? this.gone.cars.ask(key, far, dt, hidden) : 0; if (share >= 0.9) return true;
      // Bonnet and boot are lower than the roof.
      const box: [Vec3, Vec3][] = kind === 'dirtBike' || kind === 'horse' ? [[[low[0] * 0.6, 0.3, low[2] * 0.9], [high[0] * 0.6, high[1] * 0.85, high[2] * 0.9]]] : kind === 'bus' ? [[low, high]] : [[low, [high[0], 0.25 + (high[1] - 0.25) * 0.55, high[2]]], [[low[0] * 0.8, 0.25, low[2] * 0.3], [high[0] * 0.8, high[1], high[2] * 0.7]]];
      const deep = Math.max(...all.map((q) => { const x = q[0] - at[0], y = q[1] - at[1], z = q[2] - at[2], l = [x * e[0] + z * e[2], y, x * e[8] + z * e[10]]; return Math.max(...box.map(([a, b]) => Math.min(...l.map((v, i) => Math.min(v - a[i], b[i] - v))))); })); if (deep > 0) this.saw(`car ${key}`, `${kind}${fades ? '' : ' with somebody in it'}`, deep); return false; };
    for (const v of s.vehicles) if (v.kind !== 'glassBoat' && Math.abs(v.position[0] - p[0]) + Math.abs(v.position[2] - p[2]) < 16) car(`${v.id}`, Math.atan2(2 * v.rotation[1] * v.rotation[3], 1 - 2 * v.rotation[1] ** 2), v.kind, v.position, v !== own && !v.occupants.some((o) => o !== null && o >= 0) && Math.hypot(...v.velocity) < 3);
    // Walls, houses, pieces, ground, doors. What one sees begins at the plane: a part of it in something shows the inside of that, and is the case. The lens in a wall that lies wholly before the plane is seen by nobody.
    const meant = eye.near > NEAR + 0.02, parked = (what: string) => foot && what.startsWith('parked car'), inside = within(w, p), into = new Map<string, number>();
    const under = (q: Vec3) => { if ((w.ground?.terrainHeight(q[0], q[2]) ?? -1e9) < q[1] + 0.01) return false; const d: Vec3 = [q[0] - him[0], q[1] - him[1] - 1.1, q[2] - him[2]], l = Math.hypot(...d); return w.terrainRay([him[0], him[1] + 1.1, him[2]], [d[0] / l, d[1] / l, d[2] / l], l) < l - 0.03; };
    for (const q of plane) { let what = within(w, q); if (!what && under(q)) what = 'the ground'; if (!what || parked(what)) continue; into.set(what, (into.get(what) ?? 0) + 1); this.saw(`in ${what}`, `begins inside ${what}`, what === 'the ground' ? 0.05 : out(w, q)); }
    if (inside && !parked(inside) && !into.has(inside)) this.saw(`eye ${inside}`, `the lens is inside ${inside}, the picture begins after it`, out(w, p), false);
    // It stands between the lens and a part of the plane: a thin one that is cut open, or one left out on purpose.
    const cut = new Map<string, { deep: number; n: number }>(); for (const q of plane) { const d: Vec3 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d); for (let i = 0; i < 3; i++) d[i] /= l; const hit = first(w, p, d, l); if (!hit || parked(hit.what) || hit.what === inside || into.has(hit.what)) continue; const o = cut.get(hit.what) ?? { deep: 0, n: 0 }; o.n++; o.deep = Math.max(o.deep, l - hit.far); cut.set(hit.what, o); }
    // All nine behind it: a whole thing left out. Some of them: its edge is in the picture.
    for (const [what, o] of cut) this.saw(`${meant ? 'behind' : 'open'} ${what}`, `${meant ? (o.n === plane.length ? 'leaves out' : 'leaves out a part of') : 'cuts open'} ${what}`, o.deep, !meant);
    // Nothing of him is to be seen: something stands before his head, his chest, his hips and his knees, and is not left out. An edge that goes by does not count.
    let before_ = ''; if (foot) for (const up of [1.65, 1.2, 0.9, 0.45]) { const to: Vec3 = [him[0] - p[0], him[1] + up * tall - p[1], him[2] - p[2]], deep = to[0] * f[0] + to[1] * f[1] + to[2] * f[2], l = Math.hypot(...to), skip = deep > 0 ? Math.min(1, eye.near / deep) : 1; if (skip === 1) { before_ = ''; break; } const o: Vec3 = [p[0] + to[0] * skip, p[1] + to[1] * skip, p[2] + to[2] * skip], hit = first(w, o, [to[0] / l, to[1] / l, to[2] / l], l * (1 - skip) - 0.15); if (!hit || parked(hit.what)) { before_ = ''; break; } before_ ||= hit.what; }
    this.blind = before_ ? this.blind + 1 : 0; if (this.blind > BLIND) this.saw('blind', `he is not to be seen behind ${before_}`, 0.01 * this.blind / 60);
    // People, soldiers, horses, dogs and engines.
    const v = s.soldiers; for (let i = 0; i < v.count; i++) {
      const at: Vec3 = [v.x[i], v.y[i], v.z[i]]; if (Math.abs(at[0] - p[0]) + Math.abs(at[2] - p[2]) > 14) continue; const kind = v.engine?.[i] ?? 0, id = v.id[i], yaw = v.yaw[i];
      if (kind) { if (v.anim[i] === DEATH || kind > ENGINES.length) continue; const [W, H, L] = ENGINES[kind - 1], c = Math.cos(yaw), n = Math.sin(yaw), deep = Math.max(...all.map((q) => { const x = q[0] - at[0], y = q[1] - at[1], z = q[2] - at[2]; return Math.min(W - Math.abs(x * c - z * n), L - Math.abs(x * n + z * c), y, H - y); })); if (deep > 0) this.saw(`engine ${id}`, `an engine (${ENGINE[kind - 1] ?? kind})`, deep); continue; }
      if (v.anim[i] === DEATH) continue; const who = v.unit[i] === 10 ? 'dog' : v.flags[i] & 8 ? 'rider' : 'man', from = this.men.get(id) ?? at, vx = (at[0] - from[0]) * 30, vz = (at[2] - from[2]) * 30, { far, hides: hidden, now } = crosses(p, parts, at, yaw, who, false, vx, vz);
      const share = !foot ? this.gone.army.ask(id, process.env.LENS_BEFORE ? 9 : far - TAKES * Math.hypot(me.velocity[0] - vx, me.velocity[2] - vz), dt) : who === 'rider' && ((this.cam.culprit?.whole && !this.cam.culprit.car && this.cam.culprit.id === id) || touches(at, yaw, HORSE, [vx, 0, vz], him, me.velocity, arm(v.anim[i])) < CHARGE) ? this.gone.army.ask(id, this.cam.culprit?.met && this.cam.culprit.id === id && over(p, at, yaw, vx - me.velocity[0], vz - me.velocity[2]) ? 0 : 9, dt) : this.gone.army.ask(id, far, dt, hidden, STAYS); this.half(`${who} ${id}`, share); if (who === 'rider' && process.env.LENS_DOWN) { const l = this.shares.get(id) ?? []; l.push([this.tick, share]); if (l.length > 30) l.shift(); this.shares.set(id, l); for (const h of this.struck) if (h.id === id && h.left > 0) { h.left--; if (share > 0.02) h.after++; } } if (share >= 0.9 || far > 0.4) continue;
      const deep = Math.max(...all.map((q) => skin(q, at, yaw, who))); if (deep > 0) this.saw(`${who} ${id}`, `${who === 'man' ? 'a soldier' : who === 'rider' ? 'a horse or its rider' : 'a dog'} (${UNITS[v.unit[i]] ?? v.unit[i]})`, deep);
    }
    for (const n of this.notes) { if (n.model !== 'actor' || Math.abs(n.position[0] - p[0]) + Math.abs(n.position[2] - p[2]) > 8) continue; const lying = Math.abs(n.pitch ?? 0) + Math.abs(n.roll ?? 0) > 0.7 || n.pose === 'lie' || n.pose === 'asleep', far = Math.hypot(Math.max(0, Math.hypot(n.position[0] - p[0], n.position[2] - p[2]) - 0.24), Math.max(n.position[1] - p[1], p[1] - n.position[1] - 1.75, 0)), share = this.gone.people.ask(n.key, foot ? far : process.env.LENS_BEFORE ? 9 : far - TAKES * Math.hypot(me.velocity[0], me.velocity[2]), dt, foot && before(p, him, n.position, 1.75), STAYS); this.half(n.key, share); if (share >= 0.9) continue; const deep = Math.max(...all.map((q) => Math.min(0.2 - Math.hypot(q[0] - n.position[0], q[2] - n.position[2]), q[1] - n.position[1], n.position[1] + (lying ? 0.3 : 1.7) - q[1]))); if (deep > 0) this.saw(`person ${n.key}`, `a person (${n.role ?? '?'})`, deep); }
  }
  private note(t: number, key: string, m: { what: string; deep: number; severe: boolean }, me: PlayerState) {
    let o = this.open.get(key); const { p, r } = this.eye; if (!o) this.open.set(key, (o = { kind: 'lens', severe: false, who: `the lens of ${me.character}`, shape: 'lens', key, act: this.act.id, from: t, to: t, n: 0, what: m.what, deep: -1, worst: t, at: round(p), far: 0, seen: 0, first: t, scene: false, run: 0, most: 0 }));
    o.run = t - o.to <= 1 ? o.run + 1 : 1; o.most = Math.max(o.most, o.run); o.n++; o.seen = o.n; o.to = t; if (m.severe && o.most >= SEVERE) o.severe = true;
    if (m.deep > o.deep) { o.deep = +m.deep.toFixed(3); o.worst = t; o.at = round(p); o.far = +Math.hypot(p[0] - me.position[0], p[1] - me.position[1] - 1.2, p[2] - me.position[2]).toFixed(2); o.how = `looks ${r[1].toFixed(2)} ${r[0].toFixed(2)}, he at ${round(me.position).join(' ')}, ${me.vehicle !== null ? 'drives' : me.stance}${me.aiming ? ', aims' : ''}, begins at ${this.eye.near.toFixed(2)}`; }
  }
  private close(key: string) { const o = this.open.get(key); this.open.delete(key); if (!o || (!o.severe && o.n < LIGHT)) return; const { run: _, most: __, ...c } = o; this.cases.push(c); }
  end(t: number) { const c = this.cam as unknown as { cleaned?: number[] }; if (process.env.LENS_TELL) console.log(`   half gone for more than 0.2 s: ${this.half_.times} times, ${(this.half_.pictures / 60).toFixed(1)} s, longest ${(this.half_.most / 60).toFixed(2)} s (${this.half_.who})`); if (process.env.LENS_TELL) console.log(`   leaps over 0.3 m: ${this.leaps.length}, largest ${[...this.leaps].sort((a, b) => b - a).slice(0, 10).join(' ')}`); if (process.env.LENS_TELL && c.cleaned) console.log(`   pictures clean ${c.cleaned[0]}, plane moved ${c.cleaned[1]}, lens moved ${c.cleaned[2]}, neither ${c.cleaned[3]}`); for (const k of [...this.open.keys()]) this.close(k); if (this.act.id) this.acts.push({ ...this.act, to: t }); }
}
/** Metres a place lies under the skin of a man (trunk and head), a horse with its rider or a dog. */
function skin(q: Vec3, at: Vec3, yaw: number, who: 'man' | 'rider' | 'dog'): number {
  const y = q[1] - at[1], tube = (along: number, r: number, low: number, high: number) => Math.min(r - Math.hypot(q[0] - at[0] + Math.sin(yaw) * along, q[2] - at[2] + Math.cos(yaw) * along), y - low, high - y);
  return who === 'man' ? Math.max(tube(0, 0.24, 0.8, 1.5), tube(0, 0.15, 0, 1.8)) : who === 'dog' ? Math.max(tube(0, 0.16, 0.2, 0.7), tube(0.35, 0.14, 0.3, 0.8)) : Math.max(...[-0.8, -0.4, 0, 0.4, 0.8].map((a) => tube(a, 0.28, 0.75, 1.55)), tube(1.2, 0.18, 1.1, 2), tube(0, 0.24, 1.4, 2.3), tube(0, 0.14, 2, 2.65));
}
void reach;

export interface Turn { mission: string; seed: number; minutes: number; file?: string }
export async function play(turn: Turn, enough = Number(process.env.LENS_SECONDS) || 1500): Promise<Played> {
  const began = Date.now(), rec = turn.file ? (JSON.parse(readFileSync(turn.file, 'utf8')) as Recording) : null, mission = rec?.recipe.mission ?? turn.mission, level = await levelFor(mission), player = rec && new Player(rec, level()), session = player?.session ?? new Session({ mission, seed: turn.seed, players: [{ id: 0, character: CHARACTERS[0], name: '' }] }, level()), { game } = session, g = game.s, score = await loadScore(mission);
  const look = new Opens(game, score && new Stage(score), await scenes(), mission), one = rec ? null : person(game, turn.seed, 0); let stopped = '', s: Snapshot = { tick: 0, players: g.players, soldiers: g.army.view, vehicles: g.vehicles, objective: g.objective, props: g.props, people: g.people, pickups: g.pickups }, events: SimEvent[] = [];
  while (rec ? !player!.done : session.tick < turn.minutes * 1800 && !look.finished) {
    if (session.tick % 300 === 0 && (Date.now() - began) / 1000 > enough) { stopped = `not finished after ${enough} s`; break; }
    try {
      let to: readonly [number, number];
      if (player) { to = [...player.look()] as [number, number]; const n = player.next(); s = n.snapshot; events = n.events as SimEvent[]; }
      else { const frame = one!.play(led(game, s)); to = [...one!.look] as [number, number]; ({ snapshot: s, events } = session.step([frame], [...to] as [number, number])); for (const e of events) if (e.type === 'brought' && e.player === s.players[0].id) one!.brought(e.yaw); }
      look.after(session.tick, s, events, to);
    } catch (error) { stopped = String((error as Error)?.stack ?? error).split('\n').slice(0, 3).join(' '); break; }
  }
  look.end(session.tick); if (player && player.apart !== null) stopped ||= `plays differently from step ${player.apart}`;
  return { mission, seed: rec?.recipe.seed ?? turn.seed, crew: 1, ticks: session.tick, finished: look.finished, ...(stopped && { stopped }), acts: look.acts, cases: look.cases, ...(look.strikes.length && { asides: look.asides, strikes: look.strikes, struck: look.struck }), leapt: Object.fromEntries(look.leapt_), ways: { men: '', horses: '', cars: '' }, stage: look.stage, seconds: Math.round((Date.now() - began) / 1000) };
}
/** In words: one line for a mission, and the longest of each cause. */
export function told(games: readonly Played[], most = 12): string {
  const lines: string[] = [], s = (n: number) => (n / 30).toFixed(1), clock = (t: number) => `${Math.floor(t / 1800)}:${((t / 30) % 60).toFixed(1).padStart(4, '0')}`;
  for (const g of games) {
    const hard = g.cases.filter((c) => c.severe), soft = g.cases.filter((c) => !c.severe); lines.push(`${g.mission} seed ${g.seed}: ${(g.ticks / 1800).toFixed(1)} min${g.finished ? '' : ', not to the end'}${g.stopped ? ` (${g.stopped})` : ''}${g.stage === 'yes' ? '' : `, stage: ${g.stage}`}; ${hard.length} severe ${s(hard.reduce((a, c) => a + c.n, 0))} s, ${soft.length} light ${s(soft.reduce((a, c) => a + c.n, 0))} s; played in ${g.seconds} s`);
    const by = new Map<string, Case[]>(); for (const c of g.cases) { const k = `${c.severe ? '!' : ' '} ${c.what}`; by.set(k, [...(by.get(k) ?? []), c]); }
    for (const [k, list] of [...by].sort((a, b) => Number(b[0][0] === '!') - Number(a[0][0] === '!') || b[1].reduce((n, c) => n + c.n, 0) - a[1].reduce((n, c) => n + c.n, 0)).slice(0, most)) { const w = list.reduce((a, c) => (c.n * (1 + c.deep) > a.n * (1 + a.deep) ? c : a)); lines.push(`  ${k}: ${list.length} times, ${s(list.reduce((a, c) => a + c.n, 0))} s, ${(w.deep * 100).toFixed(0)} cm; ${clock(w.worst)} (step ${w.worst}) in ${w.act}, lens ${w.at.join(' ')}, ${w.far} m from him, ${w.how}`); }
  }
  return lines.join('\n');
}
worker<Turn, Played>(import.meta.url, (turn) => play(turn));
if (process.argv[2] !== '--worker' && process.argv[1]?.endsWith('opens.ts')) {
  const args = process.argv.slice(2), opt = (k: string, or = '') => { const i = args.indexOf(`--${k}`); return i < 0 ? or : args[i + 1]; }, named = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--')), files = named.filter((n) => n.endsWith('.json')), missions = named[0] === 'all' ? [...CAMPAIGN] : CAMPAIGN.filter((id) => named.some((n) => id === n || id.startsWith(`${n.padStart(2, '0')}-`))), minutes = Number(opt('minutes', '25')), done: Played[] = [];
  const turns: Turn[] = [...files.map((file) => ({ mission: basename(file), seed: 0, minutes, file })), ...missions.flatMap((mission) => Array.from({ length: Number(opt('seeds', '1')) }, (_, i) => ({ mission, seed: Number(opt('seed', '1')) + i, minutes })))]; if (!turns.length) { console.error('Which mission, or which recording?'); process.exit(2); }
  const tell = (r: Played) => { done.push(r); console.log(told([r])); };
  if (turns.length === 1) tell(await play(turns[0])); else await pool<Turn, Played>(fileURLToPath(import.meta.url), turns, simBuild(), (_, r) => tell(r), true);
  const file = opt('out') || (process.env.OUT_DIR ? `${process.env.OUT_DIR}/lens.json` : ''); if (file) writeFileSync(file, JSON.stringify(done)); process.exit(0);
}
