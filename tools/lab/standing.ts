// npm run lab -- standing 01          What stands in a wall, in the ground, in each other or in the air, act by act as it is set up? No picture, no game. docs/CONTACT.md.
//   --act truck   --out standing.json   all
//
// Every act is begun as the lab begins it and given three seconds. Then the stage is asked for its things, exactly as the game asks (stage/score.ts), and each
// thing is measured with its real mesh, turned and scaled as it is drawn: corners of its triangles in a panel, how far its foot is above the highest thing below
// it, and how much of it is inside another one. The parked cars of the mission are measured too. Not in here: what draws itself without a note (the bowl of
// mission 4, the siege engines, the venues, what hangs on moving pieces).
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as T from 'three/webgpu';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { faceCovers } from '../../src/shared/city-load.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { isFlat } from '../../src/shared/city.ts';
import type { SimEvent, Snapshot, Vec3 } from '../../src/shared/types.ts';
import type { World } from '../../src/sim/world.ts';
import { acts } from '../../src/lab/adapter.ts';
import { Session } from '../../src/lab/session.ts';
import { arena } from '../../src/client/stage/arena.ts';
import { business } from '../../src/client/stage/business.ts';
import { crossing } from '../../src/client/stage/crossing.ts';
import { effects } from '../../src/client/stage/effects.ts';
import { piece } from '../../src/client/stage/kit.ts';
import { loadScore } from '../../src/client/stage/missions.ts';
import { ladder, models } from '../../src/client/stage/props.ts';
import { river } from '../../src/client/stage/river.ts';
import type { Frame, Note } from '../../src/client/stage/score.ts';
import { street } from '../../src/client/stage/street.ts';
import { supplies } from '../../src/client/stage/supplies.ts';
import { isThing, shape } from '../../src/client/stage/things/index.ts';
import { workshops } from '../../src/client/stage/workshops.ts';
import { levelFor, simBuild } from './level.ts';
import { pool, worker } from './pool.ts';
import { Stage } from './witness.ts';

export const catalogue = { ...models, ...supplies, ...street, ...effects, ...business, ...crossing, ...arena, ...river, ...workshops } as Record<string, (typeof models)[keyof typeof models]>;
/** Light, fire, water and air have no body, and people are measured in the games (contact.ts). */
const AIR = new Set(['light', 'blaze', 'dust', 'sparks', 'torchFire', 'steam', 'fume', 'spume', 'silt', 'bore', 'lakeSeam', 'actor', 'spring', 'sedan', 'flame', 'smoke', 'led', 'ledRed', 'ledWhite', 'flash', 'spray', 'tollBlinker', 'rope', 'cable', 'wire']);
/** Metres a foot may be off its floor, and share of a thing that may be in something. */
const LIGHT = 0.06, SEVERE = 0.15, THIRD = 1 / 3, HALF = 0.5, POINTS = 160;

export interface Stands { act: string; key: string; model: string; at: Vec3; what: string; kind: 'in a wall' | 'in the ground' | 'in the air' | 'in another thing' | 'car in a wall' | 'car in a car' | 'car off the ground'; severe: boolean; /** Metres, or share of it. */ much: number }

const shapes = new Map<string, Float32Array | null>();
/** Corners of the mesh in its own metres, thinned out evenly. */
function corners(n: Note): Float32Array | null {
  const name = n.model + (n.model === 'ladder' ? n.height : '');
  if (shapes.has(name)) return shapes.get(name)!;
  let g: T.BufferGeometry | null = null;
  try { g = isThing(n.model) ? shape(n.model) : n.model === 'ladder' ? piece(name, (p) => ladder(p, n.height!)).geometry : catalogue[n.model] ? piece(n.model, catalogue[n.model] as never).geometry : null; } catch { g = null; }
  const p = g?.getAttribute('position');
  if (!p?.count) { shapes.set(name, null); return null; }
  const step = Math.max(1, Math.floor(p.count / POINTS)), out: number[] = [];
  for (let i = 0; i < p.count; i += step) out.push(p.getX(i), p.getY(i), p.getZ(i));
  // Its lowest corner decides whether it stands.
  let low = 0; for (let i = 1; i < p.count; i++) if (p.getY(i) < p.getY(low)) low = i;
  out.push(p.getX(low), p.getY(low), p.getZ(low));
  const list = Float32Array.from(out);
  shapes.set(name, list);
  return list;
}
/** The panel a point is in, by at least two centimetres, or null. */
export function within(w: World, x: number, y: number, z: number, own?: (panel: World['boxes'][number]['panel']) => boolean): string | null {
  for (const i of w.around(x, z, 0.1)) {
    if (!w.active(i)) continue;
    const { panel: p, c, s, cp, sp, b } = w.boxes[i], dx = x - p.center[0], dy = y - p.center[1], dz = z - p.center[2], v = dx * s + dz * c, u = dx * c - dz * s, up = dy * cp + v * sp, deep = v * cp - dy * sp;
    if (Math.abs(u) > p.half[0] - 0.02 || Math.abs(up) > p.half[1] - 0.02 || Math.abs(deep) > p.half[2] - 0.02) continue;
    if ((p.outline || p.opening) && !faceCovers(p, u, isFlat(p.kind) ? deep : up)) continue;
    if (own?.(p)) continue;
    return `${p.furnishing ? 'furniture' : p.kind} (${p.build}) of ${b}`;
  }
  return null;
}
interface Solid { n: Note; points: Vec3[]; low: Vec3; high: Vec3; back: T.Matrix4; box: T.Box3 }
function solid(w: World, n: Note): Solid | null {
  const list = corners(n);
  if (!list || ![...n.position, n.yaw].every(Number.isFinite)) return null;
  const at: Vec3 = [...n.position];
  // As present() in stage/index.ts puts it.
  if (n.ground) { const floor = w.groundHeight(at[0], at[2], at[1] + 0.65); if (Math.abs(floor - at[1]) < 2.5) at[1] = floor + 0.015; }
  const m = new T.Matrix4().compose(new T.Vector3(...at), new T.Quaternion().setFromEuler(new T.Euler(n.pitch ?? 0, n.yaw, n.roll ?? 0, 'YXZ')), new T.Vector3().setScalar(n.size ?? 1)), points: Vec3[] = [], low: Vec3 = [1e9, 1e9, 1e9], high: Vec3 = [-1e9, -1e9, -1e9], v = new T.Vector3(), box = new T.Box3();
  for (let i = 0; i < list.length; i += 3) { v.fromArray(list, i); box.expandByPoint(v); v.applyMatrix4(m); points.push([v.x, v.y, v.z]); for (let k = 0; k < 3; k++) { const c = v.getComponent(k); low[k] = Math.min(low[k], c); high[k] = Math.max(high[k], c); } }
  return { n, points, low, high, back: m.clone().invert(), box };
}
const inside = (a: Solid, p: Vec3, gap = -0.015) => { const v = new T.Vector3(...p).applyMatrix4(a.back), { min, max } = a.box; return v.x > min.x - gap && v.x < max.x + gap && v.y > min.y - gap && v.y < max.y + gap && v.z > min.z - gap && v.z < max.z + gap; };
const meets = (a: Solid, b: Solid, gap: number) => a.low.every((v, k) => v < b.high[k] + gap && b.low[k] < a.high[k] + gap);
/** Things that belong together have the same first half of a name: a case, its lid and what lies in it. */
const root = (key: string) => key.replace(/(lid|gun|wick|fire|work|cup|lamp|top|foot|\d+)+$/i, '');

/** A wreck, a cart or a crate that stops people does it with a panel of its own size in the same place. That is the thing itself, not a wall it stands in. */
const itself = (s: Solid) => { const size = s.low.map((v, k) => s.high[k] - v).sort((a, b) => a - b); return (p: World['boxes'][number]['panel']) => p.center.every((v, k) => v > s.low[k] - 0.3 && v < s.high[k] + 0.3) && [...p.half].map((h) => h * 2).sort((a, b) => a - b).every((v, k) => v < size[k] + 0.4); };
/** `held`: things in somebody's hand, on a vehicle, or on their way. They may be in the air. */
export function look(w: World, notes: readonly Note[], act: string, near: readonly Vec3[], held: (n: Note) => boolean = () => false): Stands[] {
  const out: Stands[] = [], all = notes.filter((n) => !AIR.has(n.model) && n.carrier === undefined && near.some((p) => Math.hypot(p[0] - n.position[0], p[2] - n.position[2]) < 260)).flatMap((n) => solid(w, n) ?? []);
  const say = (s: Solid, kind: Stands['kind'], what: string, much: number, severe: boolean) => out.push({ act, key: s.n.key, model: s.n.model, at: s.n.position.map((v) => +v.toFixed(2)) as Vec3, what, kind, severe, much: +much.toFixed(2) });
  for (const s of all) {
    const tall = s.high[1] - s.low[1], walls = new Map<string, number>(), own = itself(s);
    let wet = 0, touch = false;
    for (const [x, y, z] of s.points) {
      const hit = within(w, x, y, z, own);
      if (hit) walls.set(hit, (walls.get(hit) ?? 0) + 1);
      if (w.ground && y < w.ground.terrainHeight(x, z) - 0.03 && w.groundHeight(x, z, y + 0.5) > y + 0.03) wet++;
    }
    const share = [...walls].sort((a, b) => b[1] - a[1])[0], total = [...walls.values()].reduce((a, b) => a + b, 0) / s.points.length;
    if (share && total > THIRD) say(s, 'in a wall', share[0], total, total > HALF);
    if (wet / s.points.length > THIRD) say(s, 'in the ground', 'the ground', wet / s.points.length, wet / s.points.length > HALF);
    if (total > 0) touch = true;
    // What holds it: a floor under any part of its foot, a wall or a ceiling beside it, or another thing.
    let gap = Infinity;
    for (const [x, y, z] of s.points) if (y < s.low[1] + Math.max(0.06, tall * 0.15)) gap = Math.min(gap, y - Math.max(w.groundHeight(x, z, y + 0.3), w.waterHeight(x, z)));
    if (gap > LIGHT && held(s.n)) touch = true;
    if (gap > LIGHT && !touch) for (const [x, y, z] of s.points) { for (const [a, b, c] of [[0.12, 0, 0], [-0.12, 0, 0], [0, 0, 0.12], [0, 0, -0.12], [0, 0.12, 0], [0, -0.1, 0]]) if (within(w, x + a, y + b, z + c)) { touch = true; break; } if (touch) break; }
    if (gap > LIGHT && !touch && w.course) for (const [x, y, z] of s.points) if (w.course.overlap(x, y - 0.45, z, 0.12, 0.5) > 0) { touch = true; break; }
    if (gap > LIGHT && !touch && !all.some((o) => o !== s && meets(s, o, 0.08) && (o.points.some((p) => inside(s, p, 0.08)) || s.points.some((p) => inside(o, p, 0.08))))) say(s, 'in the air', gap > 90 ? 'nothing below' : 'over the floor', Math.min(99, gap), gap > SEVERE);
  }
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const a = all[i], b = all[j];
    if (!meets(a, b, 0) || root(a.n.key) === root(b.n.key)) continue;
    const share = (x: Solid, y: Solid) => x.points.filter((p) => inside(y, p)).length / x.points.length, p = share(a, b), q = share(b, a);
    // What lies in a crate or on a table under its roof is in its box as well: both have to be in each other.
    if (Math.min(p, q) > 0.12 && Math.max(p, q) > THIRD) say(p > q ? a : b, 'in another thing', `${(p > q ? b : a).n.model} ${(p > q ? b : a).n.key}`, Math.max(p, q), Math.max(p, q) > HALF);
  }
  return out;
}
/** The cars that stand about, once for a mission. */
export function parked(w: World, areas: readonly { center: Vec3; radius: number }[]): Stands[] {
  const out: Stands[] = [], cars = [...(w.lot?.bodies.values() ?? [])];
  for (const car of cars) {
    const { x, y, z, id } = car.state, h = car.hulls[0], at = (u: number, v: number): [number, number] => [x + u * car.c + v * car.s, z - u * car.s + v * car.c];
    if (!areas.some((a) => Math.hypot(a.center[0] - x, a.center[2] - z) < a.radius + 60)) continue;
    const say = (kind: Stands['kind'], what: string, much: number, severe: boolean) => out.push({ act: '', key: `parked car ${id}`, model: 'car', at: [+x.toFixed(2), +y.toFixed(2), +z.toFixed(2)], what, kind, severe, much });
    for (const inset of [0.25, 0.1]) {
      const spots = [-1, 0, 1].flatMap((i) => [0, 0.25, 0.5, 0.75, 1].map((k) => at(i * (h.width - inset), h.front + inset + (h.back - h.front - 2 * inset) * k))), wall = spots.map(([px, pz]) => within(w, px, y + 0.6, pz)).find(Boolean), other = spots.map(([px, pz]) => w.lot!.overlap(px, y + 0.4, pz, 0.01, 0.4, id)).find(Boolean);
      if (wall) { say('car in a wall', wall, inset, inset > 0.2); break; }
      if (other && other.state.id > id) { say('car in a car', `parked car ${other.state.id}`, inset, inset > 0.2); break; }
    }
    const feet = [[-0.8, 0.15], [0.8, 0.15], [-0.8, 0.85], [0.8, 0.85]].map(([i, k]) => { const [px, pz] = at(i * h.width, h.front + (h.back - h.front) * k); return y - w.groundHeight(px, pz, y + 0.9, true); }), off = Math.min(...feet);
    if (off > SEVERE || Math.max(...feet) < -0.12) say('car off the ground', feet.map((f) => f.toFixed(2)).join(' '), +(off > SEVERE ? off : Math.max(...feet)).toFixed(2), Math.abs(off > SEVERE ? off : Math.max(...feet)) > SEVERE);
  }
  return out;
}

export interface Job { mission: string; act?: string }
export interface Scan { mission: string; list: Stands[]; acts: string[]; things: number; without: string[]; broken: string[] }
export async function scan({ mission, act }: Job): Promise<Scan> {
  const load = await levelFor(mission), first = load(), names = acts(first.mission).map((a) => a.id).filter((id) => !act || id === act), out: Scan = { mission, list: [], acts: names, things: 0, without: [], broken: [] }, seen = new Set<string>(), none = new Set<string>();
  for (const id of names) try {
    const session = new Session({ mission, seed: 1, players: [{ id: 0, character: CHARACTERS[0], name: '' }], ...(id !== names[0] || act ? { act: id } : {}) }, load()), { game } = session, score = await loadScore(mission), stage = score && new Stage(score);
    let s: Snapshot | null = null, frame: Frame | null = null, before = new Map<string, Note>(); const queue: SimEvent[] = [];
    for (let t = 1; t <= 90; t++) { const p = game.s.players[0], step = session.step([{ seq: t, moveX: 0, moveY: 0, yaw: p.yaw, pitch: 0, buttons: 0, weaponSlot: 0 }], [p.yaw, 0]); s = step.snapshot; queue.push(...step.events); if (stage && t % 30 === 0) { before = new Map(frame?.notes.map((n) => [n.key, { ...n, position: [...n.position] as Vec3 }])); frame = stage.read(game, s, queue.splice(0)); } }
    if (id === names[0]) out.list.push(...parked(game.world, Object.values(game.mission.areas)));
    if (!frame) continue;
    for (const n of frame.notes) if (!AIR.has(n.model) && !corners(n)) none.add(n.model);
    out.things += frame.notes.filter((n) => !AIR.has(n.model)).length;
    const v = game.s.army.view, bodies: Vec3[] = [...frame.notes.filter((n) => n.model === 'actor').map((n) => n.position), ...game.s.players.map((p) => p.position), ...Array.from({ length: v.count }, (_, i): Vec3 => [v.x[i], v.y[i], v.z[i]])];
    const held = (n: Note) => { const was = before.get(n.key), [x, y, z] = n.position; return (!!was && (Math.hypot(x - was.position[0], y - was.position[1], z - was.position[2]) > 0.02 || Math.abs((n.roll ?? 0) - (was.roll ?? 0)) + Math.abs((n.pitch ?? 0) - (was.pitch ?? 0)) > 0.02)) || bodies.some((b) => Math.hypot(b[0] - x, b[2] - z) < 0.95 && y > b[1] - 0.2 && y < b[1] + 2.4) || game.s.vehicles.some((c) => Math.hypot(c.position[0] - x, c.position[2] - z) < 3.2 && Math.abs(c.position[1] - y) < 3); };
    const places = [...game.s.players.map((p) => p.position), ...Object.values(game.mission.areas).map((a) => a.center)];
    // What stands there in every act is one case, named by the first.
    for (const c of look(game.world, frame.notes, id, places, held)) { const k = `${c.kind} ${c.key} ${c.at.map(Math.round)}`; if (!seen.has(k)) { seen.add(k); out.list.push(c); } }
  } catch (error) { out.broken.push(`${id}: ${String((error as Error)?.stack ?? error).split('\n').slice(0, 2).join(' ')}`); }
  out.without = [...none];
  return out;
}
export function tell(scans: readonly Scan[]): string {
  const kinds = ['in a wall', 'in the ground', 'in the air', 'in another thing', 'car in a wall', 'car in a car', 'car off the ground'] as const, out = [`| Mission | things | ${kinds.join(' | ')} |`, `|---|---|${kinds.map(() => '---').join('|')}|`], detail: string[] = [];
  for (const s of scans) {
    out.push(`| ${s.mission} | ${s.things} | ${kinds.map((k) => { const l = s.list.filter((c) => c.kind === k); return `${l.filter((c) => c.severe).length} / ${l.length}`; }).join(' | ')} |`);
    detail.push(`\n### ${s.mission}`, ...(s.broken.length ? [`Acts that did not start: ${s.broken.join('; ')}`] : []), ...(s.without.length ? [`Without a mesh here: ${s.without.join(', ')}`] : []));
    for (const k of kinds) { const l = s.list.filter((c) => c.kind === k).sort((a, b) => +b.severe - +a.severe || b.much - a.much); for (const c of l.slice(0, 12)) detail.push(`- ${c.severe ? '**severe** ' : ''}${k}: ${c.model} \`${c.key}\`${c.act ? `, act ${c.act}` : ''}, ${k === 'in the air' || k.startsWith('car') ? `${c.much} m` : `${Math.round(c.much * 100)}% of it`}, ${c.what}, at ${c.at.join(' ')}`); if (l.length > 12) detail.push(`- and ${l.length - 12} more ${k}`); }
  }
  return [...out, 'severe / all', ...detail].join('\n');
}

export async function standing(args: string[]): Promise<number> {
  const option = (name: string, or = '') => { const i = args.indexOf(`--${name}`); return i < 0 ? or : args[i + 1]; }, named = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--')), missions = named[0] === 'all' ? CAMPAIGN : CAMPAIGN.filter((id) => named.some((n) => id === n || id.startsWith(`${n.padStart(2, '0')}-`))), done: Scan[] = [];
  if (!missions.length) { console.error('Which mission? npm run lab -- standing 01, or all'); return 2; }
  const act = option('act');
  if (missions.length === 1) done.push(await scan({ mission: missions[0], ...(act && { act }) }));
  else await pool<Job, Scan>(fileURLToPath(import.meta.url), missions.map((mission) => ({ mission })), simBuild(), (_, r) => done.push(r), true);
  const file = option('out') || (process.env.OUT_DIR ? join(process.env.OUT_DIR, `standing-${missions.length > 1 ? 'all' : missions[0]}.json`) : '');
  if (file) writeFileSync(file, JSON.stringify(done));
  console.log(tell(done));
  return 0;
}
worker<Job, Scan>(import.meta.url, (job) => scan(job));
