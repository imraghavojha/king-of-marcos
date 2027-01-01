// Through the lens, picture by picture: is he seen, how near is the lens to him, what stands right before it, and is anything half gone? Plays a kept recording
// with everything the stage puts down (cars, bicycles, people), and the walks of inside.ts through the flat. No graphics chip.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/through.ts <run20 | recording.json | course | arba | 2 | 9 | 12>... [--from 25 --until 30] [--trace [--every 1]] [--rhythm 1,3,7,1] [--camera other/camera.ts] [--film film.json] [--keep out.json.gz]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import type { ChaseCamera as Chase } from '../../../src/client/core/camera.ts';
import { direction, solidRay } from '../../../src/client/core/aim.ts';
import { drawn } from '../../../src/client/core/leaves.ts';
import { Gone, LARGE, WITHIN } from '../../../src/client/core/near.ts';
import { settings } from '../../../src/client/core/settings.ts';
import { nearTrunks, readTrunks, type Trunks } from '../../../src/client/world/vegetation/trunks.ts';
import { loadScore } from '../../../src/client/stage/missions.ts';
import type { Note } from '../../../src/client/stage/score.ts';
import { guideOf } from '../../../src/lab/adapter.ts';
import { Player, type Recording } from '../../../src/lab/session.ts';
import { ANIMS } from '../../../src/shared/constants.ts';
import { gait } from '../../../src/shared/gait.ts';
import type { PlayerState, SimEvent, Snapshot, Vec3 } from '../../../src/shared/types.ts';
import { vehicleHeight, withinVehicle } from '../../../src/shared/vehicle.ts';
import type { World } from '../../../src/sim/world.ts';
import { levelFor, ROOT } from '../../lab/level.ts';
import { Stage } from '../../lab/witness.ts';
import { CRITIC, Walker } from './course.ts';
import { way, WAYS } from './inside.ts';

const DEATH = ANIMS.indexOf('death'), dt = 1 / 60;
/** The run of mission 1 that the third critic saw, 100 seconds from 0:28 on. */
export const RUN20 = fileURLToPath(new URL('../../../tests/characters/run20.json.gz', import.meta.url));
/** Metres from the lens at which a wall is only a smear. */
const SMEAR = 0.6;
/** Rays across and up: a picture of 512 points. */
const W = 32, H = 16, WIDE = 16 / 9;
/** Something that can stand in the way and is no wall: an upright post, or a box that is turned about its middle. */
interface Thing { key: string; at: Vec3; r: number; h: number; box?: { yaw: number; low: Vec3; high: Vec3 }; car?: Snapshot['vehicles'][number] }

export interface Picture { t: number; /** Seconds since the one before. */ took: number; /** What hides a part of him. */ by: string; /** Metres from the lens to the nearest point of him between hip and head. */ far: number; /** Metres of air behind his head or the better one of his shoulders, straight back from where the picture looks: what any lens could use there. Measured here, the lens is not asked. */ room: number; /** Firm things on both sides of him, as in a corridor: under the sky too that is no open place. */ narrow: boolean; /** Of his head, chest, shoulders and hips, how many the lens sees. */ sees: number; /** Is his head or chest in the frame? */ framed: boolean; /** While he aims: does the lens see his head where it really is, bent to the gun? */ bent: boolean; /** Where his head is across the picture, -1 to 1, and what share of its height he takes from hip to head. */ x: number; tall: number; /** Under a roof. */ inside: boolean; aims: boolean; /** Share of the picture under something that is neither there nor gone, and under something nearer than 1.2 m that is there. */ half: number; close: number; what: string; /** Metres from the lens at which the picture begins, more than usual when a wall is left out. */ near: number; lens: Vec3; /** Metres the lens and radians the picture leapt by themselves in this picture: more than he and the hand moved. */ leap: number; jerk: number; /** Share of the picture in which a wall is left out, and how much more that is than in the picture before. */ cut: number; /** Share of it under a wall, a post or a frame that is nearer to the lens than SMEAR. */ wall: number; pop: number; /** Radians the picture looks past where the hand looks. */ turn: number; step: number; /** What the lens says about itself. */ why: string }
class Glass { p: Vec3 = [0, 0, 0]; r = [0, 0]; fov = 60; near = 0.08; position = { fromArray: (a: number[]) => { this.p = [a[0], a[1], a[2]]; } }; rotation = { set: (x: number, y: number) => { this.r = [x, y]; } }; updateProjectionMatrix() {} updateMatrixWorld() {} }

let trunks: Trunks | null = null;
/** The cloud has no trees: there they are left out, and everything else is asked for all the same. */
const trees = () => { const file = `${ROOT}assets/built/vegetation/trunks.bin`; if (!trunks && !existsSync(file)) trunks = { count: 0, data: new Float32Array(0), cells: new Map() }; if (!trunks) { const d = readFileSync(file); trunks = readTrunks(d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) as ArrayBuffer); } return trunks; };
/** Low and high corner of what a note draws, from the shape itself. */
const sizes = new Map<string, { low: Vec3; high: Vec3 } | null>();
let shapes: ((n: Note) => { low: Vec3; high: Vec3 } | null) | null = null;
async function measureShapes() {
  if (shapes) return; const { isThing, shape } = await import('../../../src/client/stage/things/index.ts');
  shapes = (n) => { const had = sizes.get(n.model); if (had !== undefined) return had; let out: { low: Vec3; high: Vec3 } | null = null; try { if (isThing(n.model)) { const g = shape(n.model); g.computeBoundingBox(); const b = g.boundingBox!; out = { low: b.min.toArray() as Vec3, high: b.max.toArray() as Vec3 }; } } catch { /* Drawn by somebody else. */ } sizes.set(n.model, out); return out; };
}

/** Metres along the ray to the thing, or Infinity. */
function hits(q: Thing, o: Vec3, d: Vec3, far: number): number {
  if (q.car) { const v = q.car, top = v.position[1] + (v.kind === 'horse' ? 1.75 : vehicleHeight[v.kind]); if (Math.hypot(v.position[0] - o[0], v.position[2] - o[2]) > far + 7) return Infinity; for (let t = 0; t < far; t += 0.06) { const y = o[1] + d[1] * t; if (y < top && y > v.position[1] + 0.2 && withinVehicle(v, o[0] + d[0] * t, o[2] + d[2] * t, 0)) return t; } return Infinity; }
  if (q.box) {
    const c = Math.cos(q.box.yaw), s = Math.sin(q.box.yaw), x = o[0] - q.at[0], z = o[2] - q.at[2], O = [x * c - z * s, o[1] - q.at[1], x * s + z * c], D = [d[0] * c - d[2] * s, d[1], d[0] * s + d[2] * c]; let a = 0, b = far;
    for (let i = 0; i < 3; i++) { if (Math.abs(D[i]) < 1e-9) { if (O[i] < q.box.low[i] || O[i] > q.box.high[i]) return Infinity; continue; } const p = (q.box.low[i] - O[i]) / D[i], r = (q.box.high[i] - O[i]) / D[i]; a = Math.max(a, Math.min(p, r)); b = Math.min(b, Math.max(p, r)); } return a < b ? a : Infinity;
  }
  const x = o[0] - q.at[0], z = o[2] - q.at[2], A = d[0] * d[0] + d[2] * d[2], B = x * d[0] + z * d[2], C = x * x + z * z - q.r * q.r; if (A < 1e-9) return Infinity; if (C < 0) { const y = o[1] - q.at[1]; return y > 0 && y < q.h ? 0 : Infinity; } const D = B * B - A * C; if (D < 0) return Infinity;
  const t = (-B - Math.sqrt(D)) / A, y = o[1] + d[1] * t - q.at[1]; return t >= 0 && t < far && y > 0 && y < q.h ? t : Infinity;
}
/** Metres from the lens to the nearest side of the thing. */
export function away(q: Thing, o: Vec3): number {
  if (q.box) { const c = Math.cos(q.box.yaw), s = Math.sin(q.box.yaw), x = o[0] - q.at[0], z = o[2] - q.at[2], p = [x * c - z * s, o[1] - q.at[1], x * s + z * c]; return Math.hypot(...p.map((v, i) => Math.max(q.box!.low[i] - v, 0, v - q.box!.high[i]))); }
  const up = Math.max(q.at[1] - o[1], 0, o[1] - q.at[1] - q.h), out = q.car ? 0 : Math.hypot(o[0] - q.at[0], o[2] - q.at[2]) - q.r;
  if (q.car) { let r = 0; for (; r < 3 && !withinVehicle(q.car, o[0], o[2], r); r += 0.1); return Math.hypot(r, up); } return Math.hypot(Math.max(0, out), up);
}
/** How he stood in one step: place, velocity, stance, and 1 aiming, 2 in a car, 4 in a stunt. Kept with the recording, or the next change to the mission would send him elsewhere. */
type Way = number[];
/**
 * Everybody and everything round him at one step of a kept recording, and what else the lens asks. A mission that changes afterwards, or a simulation in which he is pushed,
 * would put people where he goes: the walk would then judge the mission and not the lens. Walls and floors still come from the current mission. Its moving pieces must follow the same walk as the camera.
 */
interface Round { men: number[][]; cars: Snapshot['vehicles']; notes: Note[]; friends: PlayerState[]; guide: ReturnType<typeof guideOf>; shots: SimEvent[]; shakes: number[]; he: Partial<PlayerState> }
const COLUMNS = ['id', 'x', 'y', 'z', 'yaw', 'anim', 'phase', 'unit', 'flags', 'engine', 'pose'] as const, ASKED = ['floored', 'hooked', 'under', 'reloading', 'swimming', 'weapon'] as const;
const round = (v: unknown): never => JSON.parse(JSON.stringify(v, (_, x) => (typeof x === 'number' ? Math.round(x * 1000) / 1000 : x)) ?? 'null') as never;
function keeps(s: Snapshot, notes: readonly Note[], me: PlayerState, guide: Round['guide'], shots: SimEvent[], shakes: number[]): Round {
  const v = s.soldiers as unknown as Record<string, ArrayLike<number> | undefined>, by = (p: ArrayLike<number>, r: number) => Math.hypot(p[0] - me.position[0], p[2] - me.position[2]) < r, men: number[][] = [];
  for (let i = 0; i < s.soldiers.count; i++) if (by([v.x![i], 0, v.z![i]], v.engine?.[i] ? 60 : 12)) men.push(COLUMNS.map((c) => v[c]?.[i] ?? 0));
  return round({ men, cars: s.vehicles.filter((c) => by(c.position, 16)), notes: notes.filter((n) => by(n.position, 12)), friends: s.players.filter((p) => p.id !== me.id && by(p.position, 9)), guide, shots, shakes, he: Object.fromEntries(ASKED.filter((k) => me[k] !== undefined).map((k) => [k, me[k]])) });
}
/** The snapshot as it was round him then. */
const then = (s: Snapshot, r: Round, me: PlayerState): Snapshot => ({ ...s, vehicles: r.cars, players: [me, ...r.friends], soldiers: { count: r.men.length, ...Object.fromEntries(COLUMNS.map((c, k) => [c, Float32Array.from(r.men, (m) => m[k])])) } as never });
const STANCES: PlayerState['stance'][] = ['stand', 'crouch', 'slide', 'air', 'mantle', 'dive', 'downed', 'driving', 'dead'], short = (v: number) => Math.round(v * 1000) / 1000;
/** His height as a share. Aiming he holds his head up also when he crouches: 1.2 to 1.3 m, measured on his body with aims.ts, and not 1.04. */
const tallness = (he: PlayerState) => (he.stance === 'crouch' ? (he.aiming ? 0.78 : 0.65) : 1);
/** Where his head is while he aims: he bends it to the gun, 0.1 m to the right and 0.2 m ahead, measured on his body with aims.ts. */
const BENT = [0.1, 1.62, 0.2];
/** One picture looked at. `gone`: how far each thing has gone away, as the game would draw it. */
function look(world: World, eye: Glass, he: PlayerState, at: Vec3, things: Thing[], gone: Map<string, number>, t: number, roof: boolean): Picture {
  const [px, py] = eye.r, tan = Math.tan((eye.fov * Math.PI) / 360), f = direction(py, px), right: Vec3 = [Math.cos(py), 0, -Math.sin(py)], up: Vec3 = [right[1] * f[2] - right[2] * f[1], right[2] * f[0] - right[0] * f[2], right[0] * f[1] - right[1] * f[0]], low = tallness(he);
  const into = (p: Vec3) => { const d = [p[0] - eye.p[0], p[1] - eye.p[1], p[2] - eye.p[2]], dot = (a: Vec3) => d[0] * a[0] + d[1] * a[1] + d[2] * a[2], z = dot(f); return { z, x: dot(right) / Math.max(z, 0.02) / tan / WIDE, y: dot(up) / Math.max(z, 0.02) / tan }; };
  // Who brushes past the thin stems of a crape myrtle is seen between them: only a drum round all of them would hide him.
  const first = (d: Vec3, l: number, z: number): [number, Thing | null] => { const from = eye.near / z, o: Vec3 = [eye.p[0] + d[0] * from, eye.p[1] + d[1] * from, eye.p[2] + d[2] * from]; let best = from + solidRay(world, o, d, Math.max(0.01, l - from), true), what: Thing | null = null; for (const q of things) if ((gone.get(q.key) ?? 0) < 0.98) { const t = from + hits(q, o, d, best - from); if (t < best && !(q.r > 0.3 && t > l - 0.6)) { best = t; what = q; } } return [best, what]; };
  const flat = Math.hypot(f[0], f[2]) || 1; let sees = 0, framed = false, bent = false, by = ''; for (const [x, y, ahead = 0] of [[0, 1.6], [0, 1.25], [0.2, 1.35], [-0.2, 1.35], [0, 0.95], ...(he.aiming ? [BENT] : [])]) { const p: Vec3 = [at[0] + right[0] * x + (f[0] / flat) * ahead, at[1] + y * low, at[2] + right[2] * x + (f[2] / flat) * ahead], v = into(p), d: Vec3 = [p[0] - eye.p[0], p[1] - eye.p[1], p[2] - eye.p[2]], l = Math.hypot(...d); if (v.z < 0.1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) continue; if (!x || ahead) framed = true; for (let i = 0; i < 3; i++) d[i] /= l; const [reach, what] = first(d, l, v.z / l); if (reach > l - 0.16 || (what && (gone.get(what.key) ?? 0) > 0.5)) { if (ahead) bent = true; else sees++; } else by = what ? what.key : `wall ${reach.toFixed(2)} of ${l.toFixed(2)}`; }
  let half = 0, close = 0, what = ''; const names = new Map<string, number>();
  // Only draw the prop grid if any prop can be inside the contact band
  // or is fading. Visibility, walls and the near plane are always checked.
  // Car distance is sampled in 10 cm increments, so include the last cell.
  const contact = things.some(q => (gone.get(q.key) ?? 0) > 0 || away(q, eye.p) <= WITHIN + (q.car ? 0.1 : 0));
  if (contact) for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) { const X = (((i + 0.5) / W) * 2 - 1) * tan * WIDE, Y = (((j + 0.5) / H) * 2 - 1) * tan, l = Math.hypot(1, X, Y), d = f.map((v, k) => (v + right[k] * X + up[k] * Y) / l) as Vec3; let best = 3.2, q: Thing | null = null; for (const o of things) if ((gone.get(o.key) ?? 0) < 0.98) { const t = hits(o, eye.p, d, best); if (t < best && t / l >= eye.near) { best = t; q = o; } } if (!q) continue; if (solidRay(world, eye.p, d, best, true) < best - 0.01) continue; const g = gone.get(q.key) ?? 0; if (g > 0.02) half++; else if (best < WITHIN) close++; else continue; names.set(q.key, (names.get(q.key) ?? 0) + 1); }
  let wall = 0; for (let i = 0; i < 10; i++) for (let j = 0; j < 5; j++) { const X = (((i + 0.5) / 10) * 2 - 1) * tan * WIDE, Y = (((j + 0.5) / 5) * 2 - 1) * tan, l = Math.hypot(1, X, Y), d = f.map((v, k) => (v + right[k] * X + up[k] * Y) / l) as Vec3, o = eye.p.map((v, k) => v + d[k] * eye.near * l) as Vec3; if (solidRay(world, o, d, SMEAR, true) + eye.near * l < SMEAR) wall += 1 / 50; }
  let cut = 0; if (eye.near > 0.081) for (let i = 0; i < 12; i++) for (let j = 0; j < 7; j++) { const X = (((i + 0.5) / 12) * 2 - 1) * tan * WIDE, Y = (((j + 0.5) / 7) * 2 - 1) * tan, l = Math.hypot(1, X, Y), d = f.map((v, k) => (v + right[k] * X + up[k] * Y) / l) as Vec3; if (solidRay(world, eye.p, d, eye.near * l, true) < eye.near * l - 0.01) cut += 1 / 84; }
  let top = 0; for (const [k, n] of names) if (n > top) { top = n; what = k; }
  let far = 9; for (let y = 0.9; y <= 1.65; y += 0.15) far = Math.min(far, Math.hypot(at[0] - eye.p[0], at[1] + y * low - eye.p[1], at[2] - eye.p[2])); const head = into([at[0], at[1] + 1.6 * low, at[2]]), hip = into([at[0], at[1] + 0.95 * low, at[2]]);
  const head_: Vec3 = [at[0], at[1] + 1.56 * low, at[2]], back: Vec3 = [-f[0], -f[1], -f[2]]; const beside = (way: number) => solidRay(world, head_, [right[0] * way, 0, right[2] * way], NARROW, true) < NARROW, narrow = beside(1) && beside(-1); let room = 0; for (const side of [0, 0.5, -0.5]) { const d: Vec3 = [right[0] * Math.sign(side), 0, right[2] * Math.sign(side)]; if (side && solidRay(world, head_, d, 0.65, true) < 0.65) continue; room = Math.max(room, solidRay(world, [head_[0] + right[0] * side, head_[1], head_[2] + right[2] * side], back, 3.2, true)); }
  return { t, took: dt, far, room, narrow, sees, framed, bent, x: head.x, tall: (head.y - hip.y) / 2, inside: roof, aims: he.aiming, half: half / W / H, close: close / W / H, what, near: eye.near, lens: [...eye.p], leap: 0, jerk: 0, cut, wall, pop: 0, turn: 0, step: 0, why: '', by };
}
/** By how hard a trunk is one knows its kind: crape myrtles stand on many stems, junipers have their boughs low, see WIDE in vegetation/batch.ts. */
const BOUGHS: Record<string, (trunk: number) => number> = { '0.6': (r) => (r / 0.055) * 0.6, '0.8': () => 0.9 };
/** What stands about in this picture. */
function around(s: Snapshot, notes: readonly Note[], me: PlayerState, eye: Vec3): Thing[] {
  const out: Thing[] = [], by = (p: readonly number[], r: number) => Math.hypot(p[0] - eye[0], p[2] - eye[2]) < r, v = s.soldiers;
  for (let i = 0; i < v.count; i++) if (v.anim[i] !== DEATH && !v.engine?.[i] && by([v.x[i], 0, v.z[i]], 5)) out.push({ key: `soldier ${v.id?.[i] ?? i}`, at: [v.x[i], v.y[i], v.z[i]], r: 0.24, h: 1.8 });
  for (const n of notes) { if (!by(n.position, 7) || n.carrier !== undefined) continue; if (n.model === 'actor') { const down = ['lie', 'floor', 'floorHug', 'asleep', 'trip'].includes(n.pose ?? ''); out.push({ key: `person ${n.key}`, at: [...n.position], r: 0.24, h: down ? 0.5 : ['cower', 'hide', 'huddle', 'tend', 'despair'].includes(n.pose ?? '') ? 1.1 : 1.75 }); continue; } if (Math.abs(n.pitch ?? 0) + Math.abs(n.roll ?? 0) > 0.3) continue; const b = shapes?.(n); if (b && Math.max(b.high[0] - b.low[0], b.high[1] - b.low[1], b.high[2] - b.low[2]) > 0.25) out.push({ key: `thing ${n.key} ${n.model}`, at: [...n.position], r: 0, h: 0, box: { yaw: n.yaw, low: b.low.map((q) => q * (n.size ?? 1)) as Vec3, high: b.high.map((q) => q * (n.size ?? 1)) as Vec3 } }); }
  for (const c of s.vehicles) if (by(c.position, 9) && c.kind !== 'glassBoat' && me.vehicle !== c.id) out.push({ key: `car ${c.id} ${c.kind}`, at: [...c.position], r: 0, h: c.kind === 'horse' ? 1.75 : vehicleHeight[c.kind], car: c });
  for (const p of s.players) if (p.id !== me.id && p.vehicle === null && by(p.position, 5)) out.push({ key: `friend ${p.id}`, at: [...p.position], r: 0.24, h: 1.8 });
  if (me.motion && s.soldiers.count === 0 && !s.vehicles.length && Math.hypot(me.position[0], me.position[2]) < 100) return out;
  const t = trees();
  // Same six-metre neighbourhood, using the renderer’s index instead of
  // scanning every cell in the city for each picture of the walk.
  nearTrunks(t, eye[0], eye[2], 6, (i, distance) => {
    if (distance >= 6) return;
    const o = i * 6;
    out.push({ key: `tree ${i}`, at: [t.data[o], t.data[o + 1], t.data[o + 2]],
      r: BOUGHS[t.data[o + 5].toFixed(1)]?.(t.data[o + 3]) ?? Math.max(0.06, t.data[o + 3]), h: t.data[o + 4] * 0.6 });
  });
  return out;
}
/** Too large to go away: the lens has to keep out of it by itself. */
const huge = (q: Thing) => q.box !== undefined && Math.max(...q.box.high.map((v, i) => v - q.box!.low[i])) > LARGE;
/** Does it hide him: the line from the lens to his chest goes through it, as `boxed` asks. */
const before = (q: Thing, eye: Vec3, at: Vec3, low: number) => [1.3].every((y) => { const d: Vec3 = [at[0] - eye[0], at[1] + y * low - eye[1], at[2] - eye[2]], l = Math.hypot(...d); for (let i = 0; i < 3; i++) d[i] /= l; return hits(q, eye, d, l - 0.3) < l - 0.3; });

export async function through(name: string, { Camera, from = 0, until = 1e9, kept, rhythm = [1] }: { /** Sixtieths of a second from one picture to the next, over and over: [2] is a machine that draws 30 a second. */ rhythm?: number[]; Camera?: new () => Chase; from?: number; until?: number; /** His way and who was round him are written into this. */ kept?: { way: Way[]; round: Round[] } } = {}): Promise<Picture[]> {
  settings.fov ||= 60; gait.on = true; const C = Camera ?? (await import('../../../src/client/core/camera.ts')).ChaseCamera, cam = new C(), eye = new Glass(), out: Picture[] = [], gone = new Gone<string>(); await measureShapes(); let size = 0, put: { cut: number; lens: Vec3; r: number[]; at: Vec3; hand: number[] } | null = null;
  let beat = 0, waits = 0; const due = () => ++waits >= rhythm[beat % rhythm.length], draws = () => { const n = waits; waits = 0; beat++; return n * dt; };
  const see = (world: World, he: PlayerState, at: Vec3, things: Thing[], t: number, dt: number) => {
    const low = tallness(he), now = new Map<string, number>(); for (const q of things) now.set(q.key, gone.ask(q.key, huge(q) ? 9 : away(q, eye.p), dt));
    const p = look(world, eye, he, at, things, now, t, (cam as unknown as { open: number }).open < 0.5); p.took = dt; const large = 1 / (Math.max(0.08, p.far) * Math.tan((eye.fov * Math.PI) / 360)); p.step = size ? Math.abs(large / size - 1) : 0; size = large; const c = cam as unknown as { round?: number; raise?: number; going?: number[] | null; back: number; cut: string }; if (put) { p.pop = p.cut - put.cut; const wrap = (a: number) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a))), turn = wrap(cam.yaw - put.hand[0]), r = Math.hypot(eye.p[0] - at[0], eye.p[2] - at[2]); p.leap = Math.max(0, Math.hypot(...eye.p.map((v, i) => v - put!.lens[i] - at[i] + put!.at[i])) - turn * r - Math.abs(cam.pitch - put.hand[1]) * r); p.jerk = Math.max(wrap(eye.r[1] - put.r[1] - cam.yaw + put.hand[0]), Math.abs(eye.r[0] - put.r[0] - cam.pitch + put.hand[1])); } put = { cut: p.cut, lens: [...eye.p], r: [...eye.r], at: [...at], hand: [cam.yaw, cam.pitch] }; p.turn = Math.abs(Math.atan2(Math.sin(eye.r[1] - cam.yaw), Math.cos(eye.r[1] - cam.yaw))); p.why = `back ${c.back.toFixed(2)} round ${c.round?.toFixed(2)} raise ${c.raise?.toFixed(2)} to ${c.going?.map((v) => v.toFixed(2)).join()} ${c.cut}`; if (t >= from) out.push(p);
  };
  if (name in WAYS || name === 'course') {
    const { world, at, legs } = name === 'course' ? course() : await way(name), w = new Walker([...at], 'raghav', 'carbine', legs, world as never); drawn([]);
    while (!w.done && w.seen.time < Math.min(150, until)) { const s = w.step(dt); if (!due()) continue; const took = draws(); cam.yaw = s.yaw; cam.pitch = s.pitch; cam.update(took, s.state, s.position, world, eye as never); if (s.time > 0.7) see(world, s.state, s.position, around({ vehicles: [], players: [], soldiers: { count: 0 } } as never, [], s.state, eye.p), s.time, took); } return out;
  }
  const file = readFileSync(name === 'run20' ? RUN20 : name), rec = JSON.parse((file[0] === 0x1f ? gunzipSync(file) : file).toString('utf8')) as Recording & { film?: { from: number; to: number }; way?: Way[]; round?: Round[] }, player = new Player(rec, (await levelFor(rec.recipe.mission))()), { game } = player.session, { world } = game, score = await loadScore(rec.recipe.mission), stage = score && new Stage(score), start = rec.film?.from ?? 0, to = Math.min(rec.film?.to ?? rec.ticks, start + until * 30);
  let was: Vec3 | null = null, turned: readonly [number, number] = [0, 0], notes: readonly Note[] = [], queue: SimEvent[] = [];
  while (!player.done && player.session.tick < to) {
    const aim = player.look(), { snapshot: played, events } = player.next(), tick = player.session.tick, real = played.players[0], old = rec.way?.[tick - 1 - start], about = rec.round?.[tick - 1 - start], t = (tick - start) / 30, me: PlayerState = !old ? real : { ...real, position: old.slice(0, 3) as Vec3, velocity: old.slice(3, 6) as Vec3, stance: STANCES[old[6]], aiming: !!(old[7] & 1), vehicle: old[7] & 2 ? real.vehicle ?? -1 : null, health: 100, ...(!(old[7] & 4) && { stunt: undefined }), ...(about && { ...Object.fromEntries(ASKED.map((k) => [k, undefined])), ...about.he }) }, s = about ? then(played, about, me) : played; queue.push(...events);
    // The next tick decides when to drop a wall or open a shutter from the player's position.
    // A second walk driven by the old inputs can miss that trigger and leave a wall across the recorded route.
    if (old && about) {
      const walker = game.s.players[0];
      walker.position = [...me.position];
      walker.velocity = [...me.velocity];
    }
    // The stage remembers what it has said, so it is asked from the beginning, but only now and then as long as nobody looks.
    const watched = t > from - 4; if (about) { notes = about.notes; drawn(notes); } else if (stage && (watched || tick % 6 === 0)) { try { notes = stage.read(game, s, queue).notes; } catch { notes = []; } drawn(notes); queue = []; }
    if (!watched) { was = [...me.position]; turned = [...aim]; continue; }
    // Another build may play it differently. He goes his old way all the same.
    if (tick > start) kept?.way.push([...me.position.map(short), ...me.velocity.map(short), STANCES.indexOf(me.stance), +me.aiming | (me.vehicle !== null ? 2 : 0) | (me.stunt ? 4 : 0)] as Way);
    const spot = me.position, last: Vec3 = was ?? [...spot] as Vec3, jump = Math.hypot(...spot.map((v, i) => v - last[i])) > 2.5;
    const guide = about ? about.guide : guideOf(game), shots: SimEvent[] = about?.shots ?? [], shakes = about?.shakes ?? []; cam.guide = guide && { ...guide, pull: 0 }; cam.army = s.soldiers; cam.others = s;
    if (!about) for (const e of events) if (e.type === 'shot' && e.shooter === me.id) shots.push(e); else if (e.type === 'playerHurt' && e.player === me.id) shakes.push(Math.min(0.6, 0.15 + e.amount / 60)); else if (e.type === 'explosion') shakes.push(Math.max(0, 0.9 - Math.hypot(...e.position.map((v, i) => v - me.position[i])) / (e.radius * 5)));
    if (tick > start) kept?.round.push(keeps(s, notes, me, guide, shots, shakes)); for (const e of shots) if (e.type === 'shot') cam.shot(e.weapon, me.aiming); for (const much of shakes) cam.shake(much);
    for (const k of [0.5, 1]) { if (!due()) continue; const took = draws(), at = spot.map((v, i) => (jump ? v : last[i] + (v - last[i]) * k)) as Vec3; cam.yaw = turned[0] + Math.atan2(Math.sin(aim[0] - turned[0]), Math.cos(aim[0] - turned[0])) * k; cam.pitch = turned[1] + (aim[1] - turned[1]) * k; cam.update(took, me, at, world, eye as never); if (me.vehicle === null && me.health > 0 && !me.stunt) see(world, me, at, around(s, notes, me, eye.p), t - (1 - k) / 30, took); }
    was = [...spot] as Vec3; turned = [...aim];
  }
  if (player.apart !== null) console.error(`plays differently from step ${player.apart}${rec.round ? ', but everybody round him is as recorded' : ''}`); return out;
}
/** The course of the films, with walls a lens can meet. */
export function course(): { world: World; at: Vec3; legs: typeof CRITIC } {
  const at: Vec3 = [0, 0, 0], { world } = new Walker(at), all = world.blocked!.bind(world), floor = world.groundHeight.bind(world), hit = (x: number, y: number, z: number) => all(x, y - 0.05, z, 0.005, 0.1) || floor(x, z, y + 1.2) > y;
  return { at, legs: CRITIC, world: { distance: Infinity, blocked: all, groundHeight: floor, terrainRay: () => Infinity, ray(this: { distance: number }, x: number, y: number, z: number, dx: number, dy: number, dz: number, limit: number) { this.distance = Infinity; for (let t = 0; t < limit; t += 0.06) if (hit(x + dx * t, y + dy * t, z + dz * t)) { let a = Math.max(0, t - 0.06), b = t; for (let i = 0; i < 5; i++) { const m = (a + b) / 2; if (hit(x + dx * m, y + dy * m, z + dz * m)) b = m; else a = m; } this.distance = b; return; } } } as unknown as World };
}
/**
 * How near the lens may be to him. Until 31 December: never nearer than 1.8 m outside and 1 m inside, wherever he stands. With his back to a wall no lens can keep that without leaving the direction of the hand, and the one
 * that kept it turned the view and cut (docs/evidence/review-camera-1.md). Written anew by the reviewer and not by the maker of the lens, from films (review-camera-2.md, second half). What one sees is asked:
 * 1. Where there is room behind him it is used: nearer than OPEN under the sky, or ROOM under a roof, between two walls and while he aims, although SPARE more is free there, only for the moment in which the lens comes past something.
 * 2. Without room it may stand at his head, but never in him: there he is not drawn.
 * 3. And there he is not cut in two by the edge of the picture: a face without its other half is all one sees.
 */
export const OPEN = 1.5, ROOM = 1, SPARE = 0.5, NARROW = 1.2, IN_HIM = 0.36, AT_HIM = 1, EDGE = 0.9;
const asked = (p: Picture) => (p.inside || p.narrow || p.aims ? ROOM : OPEN);
export interface Sum { seconds: number; hidden: number; longest: number; near: number; /** The longest time it was nearer than asked although there was room, in him, and at his head with him cut by the edge of the picture. */ wasted: number; inHim: number; edged: number; half: number; halfest: number; /** The longest time one and the same thing was half gone. */ halves: number; close: number; cut: number; /** Seconds his back stood in the middle of the picture, large. */ middle: number; /** Seconds the picture looked more than 30 degrees past his hand. */ turned: number; /** Seconds a wall right before the lens covered more than a quarter of the picture. */ smear: number; /** How often a wall was cut away, and how often the lens or the picture leapt. */ cuts: number; /** How often one vanished from one picture to the next. */ pops: number; leaps: number; worst: number; least: [number, number]; list: string[] }
/** Seconds of each fault, and where. */
export function sum(all: Picture[]): Sum {
  const out: Sum = { seconds: all.reduce((n, p) => n + p.took, 0), hidden: 0, longest: 0, near: 0, wasted: 0, inHim: 0, edged: 0, half: 0, halfest: 0, halves: 0, close: 0, cut: 0, cuts: 0, pops: 0, middle: 0, turned: 0, smear: 0, leaps: 0, worst: 0, least: [9, 9], list: [] }, faults: [string, (p: Picture) => boolean][] = [['hidden', (p) => p.sees < 2 && !p.bent], ['too near', (p) => p.far < asked(p) - 0.01 && p.room > asked(p) + SPARE], ['in him', (p) => p.far < IN_HIM], ['cut by the edge', (p) => p.far < AT_HIM && Math.abs(p.x) > EDGE], ['half', (p) => p.half > 0.05], ['close', (p) => p.close > 0.05], ['cut', (p) => p.cut > 0.05], ['middle', (p) => Math.abs(p.x) < 0.12 && p.far < 1.6 && !p.aims], ['smear', (p) => p.wall > 0.25], ['turned', (p) => p.turn > 0.52], ['leap', (p) => p.leap > 0.35 * p.took * 60 + 1e-6 || p.jerk > 0.12 * p.took * 60 + 1e-6]];
  for (const [name, is] of faults) { let from: Picture | null = null, last: Picture | null = null, bad: Picture | null = null, sees = 5; const close = () => { if (from && last) { const l = last.t - from.t + last.took; if (name === 'hidden') out.longest = Math.max(out.longest, l); else if (name === 'too near') out.wasted = Math.max(out.wasted, l); else if (name === 'in him') out.inHim = Math.max(out.inHim, l); else if (name === 'cut by the edge') out.edged = Math.max(out.edged, l); if (l > 0.02 || name !== 'cut') out.list.push(`${from.t.toFixed(2)} ${name} for ${l.toFixed(2)} s,${name === 'turned' ? ` ${from.turn.toFixed(2)} rad` : ''}${name === 'leap' ? ` ${from.leap.toFixed(2)} m ${from.jerk.toFixed(2)} rad ${from.why}` : ''} lens ${bad!.far.toFixed(2)} m ${bad!.inside ? 'inside' : 'outside'}${bad!.aims ? ', aims' : ''}, sees ${sees} of 5${name === 'hidden' && bad!.by ? ` (${bad!.by})` : ''}${bad!.framed ? '' : ', out of the frame'}, half ${(bad!.half * 100).toFixed(0)} %, close ${(bad!.close * 100).toFixed(0)} % ${bad!.what}`); } from = null; }; for (const p of all) { if (is(p)) { if (!from) { from = bad = p; sees = p.sees; } last = p; sees = Math.min(sees, p.sees); if (p.far < bad!.far || p.half + p.close > bad!.half + bad!.close) bad = p; if (name === 'leap') { out.leaps++; continue; } if (name === 'cut' && from === p) out.cuts++; const k = ({ hidden: 'hidden', 'too near': 'near', half: 'half', close: 'close', cut: 'cut', middle: 'middle', turned: 'turned', smear: 'smear' } as const)[name as 'half']; if (k) out[k] += p.took; } else close(); } close(); }
  let run = 0, key = ''; for (const p of all) { run = p.half > 0.05 ? (p.what === key ? run + p.took : p.took) : 0; key = p.what; out.halves = Math.max(out.halves, run); }
  for (const p of all) { out.worst = Math.max(out.worst, p.step / Math.max(1, p.took * 60)); if (p.pop > 0.25) out.pops++; out.halfest = Math.max(out.halfest, p.half); const i = p.inside ? 1 : 0; out.least[i] = Math.min(out.least[i], p.far); } return out;
}
/**
 * The same way on a slow machine beside the same way at 60 pictures a second: does the lens swing past or stay behind? `half` and `most`: metres between the two lenses at the same
 * moment, `off` the share of the pictures over half a metre apart. `leaps`: pictures in which the slow lens went over 0.35 m further than the fast one went in the same time.
 */
export function slower(fast: Picture[], slow: Picture[]): { half: number; most: number; off: number; longest: number; leaps: number; list: string[] } {
  const at = new Map(fast.map((p, i) => [Math.round(p.t * 60), i])), apart: number[] = [], list: string[] = []; let leaps = 0, run = 0, longest = 0;
  for (const p of slow) { const i = at.get(Math.round(p.t * 60)); if (i === undefined) continue; const d = Math.hypot(...p.lens.map((v, k) => v - fast[i].lens[k])); apart.push(d); run = d > 0.5 ? run + p.took : 0; longest = Math.max(longest, run); let went = 0; for (let k = 0; k < Math.round(p.took * 60) && i >= k; k++) went += fast[i - k].leap; if (p.leap > went + 0.35) { leaps++; list.push(`${p.t.toFixed(2)} leaps ${p.leap.toFixed(2)} m, the fast one ${went.toFixed(2)}, ${d.toFixed(2)} m apart, ${p.why}`); } }
  apart.sort((a, b) => a - b); return { half: apart[apart.length >> 1] ?? 0, most: apart.at(-1) ?? 0, off: apart.filter((d) => d > 0.5).length / Math.max(1, apart.length), longest, leaps, list };
}
export const told = (n: string, s: Sum) => `${n}: ${s.seconds.toFixed(0)} s. Hidden ${s.hidden.toFixed(2)} s (longest ${s.longest.toFixed(2)}), nearer than ${OPEN} m outside or ${ROOM} inside with room behind him ${s.near.toFixed(2)} s (longest ${s.wasted.toFixed(2)}), in him ${s.inHim.toFixed(2)}, at his head and cut by the edge ${s.edged.toFixed(2)} s at most (least ${s.least.map((v) => v.toFixed(2)).join(' and ')}), half gone on more than 5 % ${s.half.toFixed(2)} s, something within ${WITHIN} m on more than 5 % ${s.close.toFixed(2)} s, a wall cut away ${s.cuts} times (${s.pops} at once), ${s.cut.toFixed(2)} s, his back in the middle ${s.middle.toFixed(2)} s, turned aside ${s.turned.toFixed(2)} s, a wall smears past ${s.smear.toFixed(2)} s, leaps ${s.leaps}, largest step in size ${(s.worst * 100).toFixed(0)} %`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = (k: string, or = '') => { const i = args.indexOf(`--${k}`); return i < 0 ? or : args[i + 1]; }, names = args.filter((a, i) => !a.startsWith('--') && !(args[i - 1]?.startsWith('--') && args[i - 1] !== '--trace')), Camera = opt('camera') ? ((await import(pathToFileURL(opt('camera')).href)) as { ChaseCamera: new () => Chase }).ChaseCamera : undefined;
  for (const name of names) {
    const kept: { way: Way[]; round: Round[] } | undefined = opt('keep') ? { way: [], round: [] } : undefined, all = await through(name, { Camera, kept, rhythm: opt('rhythm', '1').split(',').map(Number), from: +opt('from', '0'), until: +opt('until', '1e9') }); if (args.includes('--trace')) for (const p of all.filter((_, i) => i % +opt('every', '4') === 0)) console.log(p.t.toFixed(2), 'far', p.far.toFixed(2), p.inside ? 'in ' : 'out', 'x', p.x.toFixed(2), 'sees', p.sees, p.aims ? 'aims' : '', 'half', (p.half * 100).toFixed(0), 'close', (p.close * 100).toFixed(0), p.what, 'near', p.near.toFixed(2), 'lens', p.lens.map((v) => v.toFixed(2)).join(' '), 'step', (p.step * 100).toFixed(0), p.why);
    if (opt('film')) { const rows = (JSON.parse(readFileSync(opt('film'), 'utf8')) as { rows: number[][] }).rows; let n = 0, off = 0, most = 0; for (const p of all) { const r = rows.find((q) => Math.abs(q[0] - p.t) < 0.012); if (!r) continue; const d = Math.hypot(r[2] - p.lens[0], r[3] - p.lens[1], r[4] - p.lens[2]); n++; off += d; most = Math.max(most, d); } console.log(`against the film: ${n} pictures, ${(off / n).toFixed(3)} m apart, most ${most.toFixed(2)}`); }
    if (kept) { const f = readFileSync(name === 'run20' ? RUN20 : name), rec = JSON.parse((f[0] === 0x1f ? gunzipSync(f) : f).toString('utf8')); writeFileSync(opt('keep'), gzipSync(JSON.stringify({ ...rec, ...kept }), { level: 9 })); }
    const s = sum(all); console.log(told(name, s)); console.log('   ' + s.list.join('\n   '));
  }
  process.exit(0);
}
