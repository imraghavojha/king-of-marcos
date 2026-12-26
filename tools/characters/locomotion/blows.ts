// The camera and the big blow: from a second before something large comes down until two seconds after, are he and the thing both in the picture, and does nothing cover either?
// Plays a kept game of a big moment. No graphics chip.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/blows.ts <recording.json>... [--old <another tree, measured in the same game>] [--trace [--every 6] [--only 200]]
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { direction, solidRay } from '../../../src/client/core/aim.ts';
import { ChaseCamera } from '../../../src/client/core/camera.ts';
import { coming, OWN, RIDES, SCENERY } from '../../../src/client/core/strikes.ts';
import { drawn } from '../../../src/client/core/leaves.ts';
import { settings } from '../../../src/client/core/settings.ts';
import { hides } from '../../../src/client/core/surface.ts';
import { stands } from '../../../src/client/stage/bowl/stands.ts';
import { loadScore } from '../../../src/client/stage/missions.ts';
import type { Note } from '../../../src/client/stage/score.ts';
import { guideOf } from '../../../src/lab/adapter.ts';
import { Player, type Recording } from '../../../src/lab/session.ts';
import { feels, middle, type Blow } from '../../../src/shared/blow.ts';
import { ANIMS, TICK_RATE } from '../../../src/shared/constants.ts';
import { toLocal, toWorld, type Course } from '../../../src/shared/course.ts';
import type { PlayerState, SimEvent, Snapshot, Vec3 } from '../../../src/shared/types.ts';
import { levelFor } from '../../lab/level.ts';
import type { Matter } from '../../../src/lab/adapter.ts';
import { boards, oneSurface } from '../../lab/view.ts';
import { Stage } from '../../lab/witness.ts';

const DEATH = ANIMS.indexOf('death'), WIDE = 16 / 9;
/** Seconds before and after it strikes, and what counts: shares of his points and of its points, and how large each has to be, as shares of the picture's height. */
export const BEFORE = 1, AFTER = 2, HIS = 0.5, ITS = 0.55, TALL = 0.08, LARGE = 0.1;
/** Large, and it comes down: 1.2 is a truck, a floor, a mast; a plank, a stone or a shutter is less. Kept apart from the lens' own `large`, or the measure would follow every change of the lens. */
const grave = (b: Blow) => b.kind === 'above' && b.force >= 0.3 && b.radius * b.force >= 1.2;
/** When he last stood on each piece. */
const stood = new Map<number, number>();
/** Milliseconds the lens takes per picture while something comes down, by lens. */
const spent: number[][] = [];
/** Two pieces that move as one body, a floor and the desks on it: seen from the one the other stands still. */
const one = (course: Course, b: Blow, on: number) => { if (b.piece < 0) return false; const from = b.hit - 2 * TICK_RATE, a = course.poseAt(on, from), p = middle(course, b, from), q = middle(course, b, b.hit), r = toWorld(course.poseAt(on, b.hit), toLocal(a, p)); return Math.hypot(r[0] - q[0], r[1] - q[1], r[2] - q[2]) < 0.3 && Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > 0.3; };
/** Something large, for him and near enough: not under his own feet, and no smaller than a fist at arm's length. */
export function counts(course: Course, b: Blow, me: PlayerState, tick: number): boolean {
  if (!grave(b) || me.vehicle !== null) return false; const on = course.under(me.position, tick), at = middle(course, b, tick), d = Math.hypot(...at.map((v, i) => v - me.position[i]));
  // Seen from above it is one all the same: only what carries him is no thing that falls before his eyes.
  if (on >= 0) stood.set(on, tick); const rode = [...stood].some(([p, t]) => tick >= t && tick - t < RIDES * TICK_RATE && (p === b.piece || rides(course, p, b.piece) || one(course, b, p)));
  return !rode && feels(b, me.position, tick).d < b.reach && b.radius / Math.max(1, d) > 0.08;
}
/** Places on its skin, in the metres of its piece: of all its blocks near what comes down. */
const skins = new Map<string, Vec3[]>();
function skin(course: Course, b: Blow): Vec3[] {
  const key = `${b.piece} ${b.id}`, had = skins.get(key); if (had) return had; const out: Vec3[] = [];
  if (b.piece < 0) for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) out.push([x * b.radius * 0.7, y * b.radius * 0.7, z * b.radius * 0.7]);
  else for (const q of course.def.pieces![b.piece].blocks) {
    const c = Math.cos(q.yaw ?? 0), s = Math.sin(q.yaw ?? 0), p = Math.cos(q.pitch ?? 0), r = Math.sin(q.pitch ?? 0), h = q.half; if (!(h[0] + h[1] + h[2] > 0)) continue;
    for (const [u, v, w] of [[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const) { const x = u * h[0], y_ = v * h[1], z_ = w * h[2], y = y_ * p - z_ * r, z = y_ * r + z_ * p; const at: Vec3 = [q.at[0] + x * c + z * s, q.at[1] + y, q.at[2] - x * s + z * c]; if (Math.hypot(at[0] - b.own[0], at[1] - b.own[1], at[2] - b.own[2]) < b.radius + 1.5) out.push(at); }
  }
  // No more than 90 of them, evenly.
  const step = Math.max(1, out.length / 90), few: Vec3[] = []; for (let i = 0; i < out.length; i += step) few.push(out[Math.floor(i)]); skins.set(key, few); return few;
}
/** What comes down as a box, with all the blocks of its piece, for the lab's own questions. */
function matter(course: Course, b: Blow, tick: number): Matter {
  if (b.piece < 0) return { step: 'called', middle: middle(course, b, tick), half: [b.radius, b.radius, b.radius], r: [1, 0, 0, 0, 1, 0, 0, 0, 1] };
  const low: Vec3 = [9e9, 9e9, 9e9], high: Vec3 = [-9e9, -9e9, -9e9], pose = course.poseAt(b.piece, tick); for (const q of skin(course, b)) for (let k = 0; k < 3; k++) { low[k] = Math.min(low[k], q[k] - 0.05); high[k] = Math.max(high[k], q[k] + 0.05); }
  const mid = low.map((v, k) => (v + high[k]) / 2) as Vec3; return { step: 'blow', middle: toWorld(pose, mid), half: low.map((v, k) => (high[k] - v) / 2) as Vec3, r: pose.r, rest: course.def.pieces![b.piece].blocks.map((q): [Vec3, Vec3] => { const c = Math.abs(Math.cos(q.yaw ?? 0)), s = Math.abs(Math.sin(q.yaw ?? 0)), e = [q.half[0] * c + q.half[2] * s, q.half[1] + Math.abs(Math.sin(q.pitch ?? 0)) * q.half[2], q.half[0] * s + q.half[2] * c]; return [q.at.map((v, k) => v - e[k] - mid[k]) as Vec3, q.at.map((v, k) => v + e[k] - mid[k]) as Vec3]; }) };
}
class Glass { p: Vec3 = [0, 0, 0]; r = [0, 0]; fov = 60; near = 0.08; position = { fromArray: (a: ArrayLike<number>) => { this.p = [a[0], a[1], a[2]]; } }; rotation = { set: (x: number, y: number) => { this.r = [x, y]; } }; updateProjectionMatrix() {} updateMatrixWorld() {} }
export interface Shot { t: number; him: number; it: number; tall: number; large: number; good: boolean; /** How much of the picture's height he fills from his cap to his soles, and whether his soles are in it. */ high: number; soles: boolean; /** The mission has a lens of its own: he is in the picture, and with him it or what the mission wants to be seen. */ wish: boolean; why: string; far: number; /** What the lens says about itself. */ says: string; turn: number; yaw: number; pitch: number }
interface Man { at: Vec3; r: number; h: number; key: string }
/** One picture. Men and what the stage puts down within a metre and a half of the lens, or right before him, go away in the game, so only what stays counts. */
function look(course: Course, eye: Glass, me: PlayerState, at: Vec3, b: Blow, tick: number, men: Man[], army: Snapshot['soldiers'], asked: Vec3 | null = null): Omit<Shot, 't' | 'far' | 'turn' | 'says'> {
  const world = worldOf!, [px, py] = eye.r, tan = Math.tan((eye.fov * Math.PI) / 360), f = direction(py, px), right: Vec3 = [Math.cos(py), 0, -Math.sin(py)], up: Vec3 = [right[1] * f[2] - right[2] * f[1], right[2] * f[0] - right[0] * f[2], right[0] * f[1] - right[1] * f[0]];
  const box = matter(course, b, tick); const into = (p: Vec3) => { const d = [p[0] - eye.p[0], p[1] - eye.p[1], p[2] - eye.p[2]], dot = (a: Vec3) => d[0] * a[0] + d[1] * a[1] + d[2] * a[2], z = dot(f); return { z, x: dot(right) / Math.max(z, 0.02) / tan / WIDE, y: dot(up) / Math.max(z, 0.02) / tan }; };
  const free = (p: Vec3, own: boolean): string => { const d: Vec3 = [p[0] - eye.p[0], p[1] - eye.p[1], p[2] - eye.p[2]], l = Math.hypot(...d); for (let i = 0; i < 3; i++) d[i] /= l; const z = d[0] * f[0] + d[1] * f[1] + d[2] * f[2], skip = eye.near / Math.max(0.1, z), o: Vec3 = [eye.p[0] + d[0] * skip, eye.p[1] + d[1] * skip, eye.p[2] + d[2] * skip], far = l - skip - (own ? 0.35 : 0.16);
    if (far <= 0) return ''; const hit = solidRay(world, o, d, far, true); if (hit < far - 0.01) { if (own && b.piece >= 0) { const c = course.ray(...o, ...d, far, true); if (course.distance <= hit + 0.05 && (c === b.piece || (c >= 0 && rides(course, c, b.piece)))) return ''; } const c = course.ray(...o, ...d, far, true); return c >= 0 && course.distance < hit + 0.05 ? `piece ${course.def.pieces![c].id}` : `wall at ${(hit + skip).toFixed(1)} m`; }
    if (boards(army, o, d, far, box) < far - 0.35) return 'the boards of an engine';
    for (const m of men) { const x = o[0] - m.at[0], z_ = o[2] - m.at[2], A = d[0] ** 2 + d[2] ** 2, B = x * d[0] + z_ * d[2], C = x * x + z_ * z_ - m.r * m.r, D = B * B - A * C; if (A < 1e-9 || D < 0) continue; const t = (-B - Math.sqrt(D)) / A, y = o[1] + d[1] * t - m.at[1]; if (t > 0 && t < far - 0.3 && y > 0 && y < m.h) return m.key; } return ''; };
  const low = me.health <= 0 || me.stance === 'downed' ? 0.3 : me.stance === 'crouch' ? 0.65 : 1, why: Record<string, number> = {}, note = (w: string) => { why[w] = (why[w] ?? 0) + 1; }; let him = 0, n = 0, y0 = 9, y1 = -9;
  for (const [x, y] of [[0, 1.6], [0, 1.25], [0.2, 1.35], [-0.2, 1.35], [0, 0.95], [0, 0.5]]) { const p: Vec3 = [at[0] + right[0] * x, at[1] + y * low, at[2] + right[2] * x], v = into(p); n++; if (v.z < 0.1 || Math.abs(v.x) > 0.97 || Math.abs(v.y) > 0.97) { note('he is out of the picture'); continue; } y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); const by = free(p, false); if (by) note(`he behind ${by}`); else him++; }
  let its = 0, all = 0, seen = 0, h0 = 9, h1 = -9; const pose = b.piece >= 0 ? course.poseAt(b.piece, tick) : null, mid = middle(course, b, tick);
  for (const q of skin(course, b)) { const p = pose ? toWorld(pose, q) : ([mid[0] + q[0], mid[1] + q[1], mid[2] + q[2]] as Vec3), v = into(p); all++; if (v.z < 0.1 || Math.abs(v.x) > 0.97 || Math.abs(v.y) > 0.97) continue; its++; h0 = Math.min(h0, v.y); h1 = Math.max(h1, v.y); const by = free(p, true); if (by) note(`it behind ${by}`); else seen++; }
  // In the picture: its middle, or a third of it. Not covered: of what is in the picture more than half is seen.
  const m = into(mid), framed = (m.z > 0.1 && Math.abs(m.x) < 0.95 && Math.abs(m.y) < 0.95 && its > all * 0.15) || its > all / 3, him_ = him / n, it = framed && its ? seen / its : 0; if (!framed) note('it is out of the picture');
  const flat = oneSurface(world, { at: eye.p, yaw: py, pitch: px, fov: (eye.fov * Math.PI) / 180 }, me, box, army), tall = y1 > y0 ? (y1 - y0) / 2 : 0, large = h1 > h0 ? (h1 - h0) / 2 : 0, good = him_ >= HIS && it >= ITS && tall >= TALL && large >= LARGE && !flat;
  const cap = into([at[0], at[1] + 1.75 * low, at[2]]), sole = into([at[0], at[1] + 0.05, at[2]]), high = cap.z > 0.1 && sole.z > 0.1 ? Math.max(0, Math.min(1, cap.y) - Math.max(-1, sole.y)) / 2 : 0, soles = sole.z > 0.1 && Math.abs(sole.y) < 1;
  return { him: him_, it, tall, large, good, high, soles, wish: good || (asked !== null && him_ >= HIS && tall >= TALL && (() => { const v = into(asked); return v.z > 0.1 && Math.abs(v.x) < 0.97 && Math.abs(v.y) < 0.97; })()), yaw: py, pitch: px, why: good ? '' : [him_ < HIS ? 'he' : '', it < ITS ? 'it' : '', large < LARGE ? 'small' : '', flat ? 'one surface' : ''].filter(Boolean).join('+') + ': ' + Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, v]) => `${k} (${v})`).join(', ') };
}
const rides = (course: Course, i: number, on: number): boolean => { const p = course.def.pieces![i]; return p.on !== undefined && (course.piece(p.on) === on || rides(course, course.piece(p.on), on)); };
let worldOf: Player['session']['game']['world'] | null = null;
export interface Told { name: string; id: number; piece: number; hit: number; force: number; radius: number; d: number; /** By lens. */ shots: Shot[][]; /** Of the pictures looked at, how many any place could show, see `could`. */ could: [number, number]; spin: number[] }
/** A lens to be measured, with what it knows of leaves and benches: another build has its own list of them. */
interface Lens { cam: ChaseCamera; eye: Glass; hand: number[]; was: number[] | null; drawn: typeof drawn; hides: typeof hides }
async function lens(root: string | null): Promise<Lens> {
  const from = async (f: string) => (root ? import(pathToFileURL(`${root}/src/client/core/${f}`).href) : import(`../../../src/client/core/${f}`)); const [c, l, s, t] = await Promise.all(['camera.ts', 'leaves.ts', 'surface.ts', 'settings.ts'].map(from)); t.settings.fov ||= 60;
  return { cam: new c.ChaseCamera(), eye: new Glass(), hand: [0, 0], was: null, drawn: l.drawn, hides: s.hides };
}
/** `old`: another tree whose lens is measured in the same game. */
export async function watch(file: string, old: string | null = null, bound = false): Promise<Told[]> {
  const lenses = [...(old ? [await lens(old)] : []), await lens(null)]; const rec = JSON.parse(readFileSync(file, 'utf8')) as Recording & { film?: { from: number; to: number } }, { mission } = rec.recipe, player = new Player(rec, (await levelFor(mission))()), { game } = player.session, { world } = game, course = world.course!; worldOf = world; skins.clear(); stood.clear(); if (mission.startsWith('04')) for (const l of lenses) l.hides(stands); for (const l of lenses) { (l.cam as { own?: boolean }).own = OWN.has(mission); const f = (l.cam as { finds?: { mission?: string } }).finds; if (f) f.mission = mission; }
  const score = await loadScore(mission), stage = score && new Stage(score), from = rec.film?.from ?? 0, to = Math.min(rec.film?.to ?? rec.ticks, rec.ticks), told = new Map<number, Told>(); let was: Vec3 | null = null, turned: readonly [number, number] = [0, 0], notes: readonly Note[] = [], queue: SimEvent[] = [];
  while (!player.done && player.session.tick < to) {
    const aim = player.look(), { snapshot: s, events } = player.next(), tick = player.session.tick, me = s.players[0]; queue.push(...events); const soon = tick > from - 60, all = soon ? coming(course, tick) : [];
    // The stage remembers what it has said, so it is asked from the beginning, but only now and then as long as nothing comes.
    if (stage && tick % (all.length ? 2 : 10) === 0) { try { notes = stage.read(game, s, queue).notes; } catch { notes = []; } for (const l of lenses) l.drawn(notes); queue = []; } if (!soon) { was = [...me.position]; turned = [...aim]; continue; }
    const last: Vec3 = was ?? [...me.position], jump = Math.hypot(...me.position.map((v, i) => v - last[i])) > 2.5, guide = guideOf(game), shakes: number[] = [];
    for (const e of events) if (e.type === 'playerHurt' && e.player === me.id) shakes.push(Math.min(0.6, 0.15 + e.amount / 60)); else if (e.type === 'explosion') shakes.push(Math.max(0, 0.9 - Math.hypot(...e.position.map((v, i) => v - me.position[i])) / (e.radius * 5)));
    for (const { cam } of lenses) { cam.guide = guide && { ...guide, pull: 0 }; cam.army = s.soldiers; cam.others = s; for (const much of shakes) cam.shake(much); for (const e of events) if (e.type === 'shot' && e.shooter === me.id) cam.shot(e.weapon, me.aiming); }
    // What the picture is about: the largest and nearest of all that are in their three seconds. A smaller one beside it is not asked for.
    const near = all.filter((b) => { const t = (tick - b.hit) / TICK_RATE; return t >= -BEFORE && t <= AFTER && !(b.piece >= 0 && SCENERY.has(`${mission}/${course.def.pieces![b.piece].id}`)) && counts(course, b, me, tick); }).sort((a, b) => much(course, b, me, tick) - much(course, a, me, tick)), b = near[0], men: Man[] = [];
    if (b) { const v = s.soldiers; for (let i = 0; i < v.count; i++) if (v.anim[i] !== DEATH && !v.engine?.[i]) men.push({ at: [v.x[i], v.y[i], v.z[i]], r: 0.24, h: 1.8, key: 'a soldier' }); for (const n of notes) if (n.model === 'actor') men.push({ at: [...n.position], r: 0.24, h: 1.7, key: 'a person' }); }
    let o = b && told.get(b.id); if (b && !o) told.set(b.id, (o = { name: b.piece < 0 ? 'called' : course.def.pieces![b.piece].id, id: b.id, piece: b.piece, hit: (b.hit - from) / TICK_RATE, force: b.force, radius: b.radius, d: feels(b, me.position, tick).d, shots: lenses.map(() => []), could: [0, 0], spin: lenses.map(() => 0) }));
    for (const k of [0.5, 1]) {
      const at = me.position.map((v, i) => (jump ? v : last[i] + (v - last[i]) * k)) as Vec3, when = tick - 1 + k;
      for (const [n, l] of lenses.entries()) {
        const { cam, eye, hand } = l; cam.yaw = turned[0] + Math.atan2(Math.sin(aim[0] - turned[0]), Math.cos(aim[0] - turned[0])) * k; cam.pitch = turned[1] + (aim[1] - turned[1]) * k; (cam as { strikes?: ChaseCamera['strikes'] }).strikes?.(course, when, at, 1 / 60); const t0 = performance.now(); cam.update(1 / 60, me, at, world, eye as never, me.vehicle === null ? null : s.vehicles.find((v) => v.id === me.vehicle)?.kind); if (all.length) (spent[n] ??= []).push(performance.now() - t0);
        const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), spin = l.was && !jump ? Math.min(Math.hypot(wrap(eye.r[1] - l.was[1]), eye.r[0] - l.was[0]), Math.hypot(wrap(eye.r[1] - l.was[1] - wrap(cam.yaw - hand[0])), eye.r[0] - l.was[0] - (cam.pitch - hand[1]))) * 60 : 0; l.was = [...eye.r]; l.hand = [cam.yaw, cam.pitch]; if (!o) continue; o.spin[n] = Math.max(o.spin[n], spin); if (k < 1) continue;
        // Whoever stands at the lens, between it and him or before the thing close by goes away in the game, see near.ts. The old one knows only the first two.
        const mid = middle(course, b, when), before = (m: Man, to: ArrayLike<number>, reach: number) => { const x = to[0] - eye.p[0], z = to[2] - eye.p[2], far = Math.hypot(x, z) || 1, a = ((m.at[0] - eye.p[0]) * x + (m.at[2] - eye.p[2]) * z) / far, side = Math.abs((m.at[0] - eye.p[0]) * z - (m.at[2] - eye.p[2]) * x) / far; return a > 0 && a < Math.min(far, reach) && side < 0.42; };
        const stay = men.filter((m) => { const far = Math.hypot(m.at[0] - eye.p[0], m.at[2] - eye.p[2]); return far > 1.4 && far < 60 && !(before(m, at, 6) && Math.hypot(at[0] - eye.p[0], at[2] - eye.p[2]) < 6) && !((cam as { strikes?: unknown }).strikes && before(m, mid, 6)); });
        o.shots[n].push({ t: (when - b.hit) / TICK_RATE, ...look(course, eye, me, at, b, when, stay, s.soldiers, OWN.has(mission) && guide ? guide.at as Vec3 : null), far: Math.hypot(...eye.p.map((v, i) => v - at[i] - (i === 1 ? 1.2 : 0))), turn: spin, says: says(cam, eye, at) });
      }
    }
    if (bound && o && o.shots[0].length % 9 === 4) { o.could[1]++; if (could(course, me, [...me.position], b, tick, s.soldiers, settings.fov + 12, lenses.at(-1)!.cam)) o.could[0]++; }
    was = [...me.position]; turned = [...aim];
  }
  if (player.apart !== null) console.error(`${file}: plays differently from step ${player.apart}`); return [...told.values()].filter((o) => o.shots[0].length > 8).sort((a, b) => a.hit - b.hit);
}
/** Is there any place within ten metres of him from which one would see both? The most the lens could reach. */
function could(course: Course, me: PlayerState, at: Vec3, b: Blow, tick: number, army: Snapshot['soldiers'], fov: number, cam: ChaseCamera): boolean {
  const { glass } = cam as unknown as { glass: { room(p: Vec3): boolean; ground(p: Vec3): number } };
  const chest: Vec3 = [at[0], at[1] + 1.2, at[2]], m = middle(course, b, tick), eye = new Glass(); eye.fov = fov; const to = (p: Vec3, q: Vec3) => [Math.atan2(p[0] - q[0], p[2] - q[2]), Math.atan2(q[1] - p[1], Math.hypot(q[0] - p[0], q[2] - p[2]))];
  for (const far of [3.4, 5, 7, 10]) for (const steep of [0.12, 0.4, -0.12, 0.75, 1.1]) for (let i = 0; i < 16; i++) { const yaw = (i / 16) * Math.PI * 2, d: Vec3 = [Math.sin(yaw) * Math.cos(steep), Math.sin(steep), Math.cos(yaw) * Math.cos(steep)], free = Math.min(far, solidRay(worldOf!, chest, d, far + 0.3, true) - 0.3); if (free < 1.4) continue;
    eye.p = [chest[0] + d[0] * free, chest[1] + d[1] * free, chest[2] + d[2] * free]; eye.p[1] = Math.max(eye.p[1], glass.ground(eye.p) + 0.35); if (!glass.room(eye.p)) continue; const he = to(eye.p, chest), it = to(eye.p, m), s = Math.atan2(Math.sin(it[0] - he[0]), Math.cos(it[0] - he[0])); if (Math.abs(s) > 1.7) continue; for (const k of [0.5, 0.35]) { eye.r = [he[1] + (it[1] - he[1]) * k, he[0] + s * k]; if (look(course, eye, me, at, b, tick, [], army).good) return true; } }
  return false;
}
const says = (cam: ChaseCamera, eye: Glass, at: Vec3) => { const l = (cam as unknown as { blowLens?: { much: number; round: number; steep: number; far: number; best: number; to: { yaw: number; steep: number; far: number } | null } }).blowLens; return `lens ${eye.p.map((v, i) => (v - at[i]).toFixed(1)).join(' ')} ${l?.to ? ` much ${l.much.toFixed(1)} round ${l.round.toFixed(2)} steep ${l.steep.toFixed(2)} far ${l.far.toFixed(1)} to ${(l.to.yaw).toFixed(2)} ${l.to.steep.toFixed(2)} ${l.to.far.toFixed(1)} best ${l.best.toFixed(1)}` : ''}`; };
const much = (course: Course, b: Blow, me: PlayerState, tick: number) => b.force * Math.min(1, b.radius / Math.max(2, 0.4 * Math.hypot(...middle(course, b, tick).map((v, i) => v - me.position[i])))) * Math.min(1, b.radius / 4 + 0.3);
void toLocal;
if (process.argv[1]?.endsWith('blows.ts')) {
  const args = process.argv.slice(2), opt = (k: string, or: number) => { const i = args.indexOf(`--${k}`); return i < 0 ? or : Number(args[i + 1]); }, i = args.indexOf('--old'), old = i < 0 ? null : args[i + 1], files = args.filter((a) => a.endsWith('.json')); let out = '';
  for (const file of files) {
    const all = await watch(file, old, args.includes('--could')), name = file.split('/').pop()!.slice(0, -5), lenses = old ? 2 : 1, pc = (l: Shot[], f: (s: Shot) => boolean) => ((l.filter(f).length / Math.max(1, l.length)) * 100).toFixed(0).padStart(3), sum = Array.from({ length: lenses }, (_, n) => all.flatMap((o) => o.shots[n]));
    out += `${name}: ${sum.map((l) => pc(l, (s) => s.good)).join(' ->')} % of ${(sum[0].length / 30).toFixed(1)} s${sum.some((l) => l.some((s) => s.wish !== s.good)) ? `; with what the mission itself wants to be seen ${sum.map((l) => pc(l, (s) => s.wish)).join(' ->')} %` : ''}\n`;
    for (const o of all) { out += `   ${o.name.padEnd(8)} ${o.id} at ${o.hit.toFixed(1)} s, ${o.radius.toFixed(0)} m large, ${o.d.toFixed(0)} m off, ${(o.shots[0].length / 30).toFixed(1)} s: ${o.shots.map((l) => `both ${pc(l, (s) => s.good)}, he ${pc(l, (s) => s.him >= HIS)}, it ${pc(l, (s) => s.it >= ITS)}, large ${pc(l, (s) => s.large >= LARGE)}, a fifth high ${pc(l, (s) => s.high >= 0.2)}, feet in ${pc(l, (s) => s.soles)}`).join('  ->  ')}; turns ${o.spin.map((v) => v.toFixed(1)).join(' -> ')} rad/s${o.could[1] ? `; possible ${Math.round((o.could[0] / o.could[1]) * 100)} %` : ''}\n`;
      const l = o.shots[lenses - 1], why = new Map<string, number>(); for (const s of l) if (!s.good) { const w = s.why.replace(/ ?\(\d+\)/g, '').replace(/ at [\d.]+ m/g, ''); why.set(w, (why.get(w) ?? 0) + 1); } for (const [w, k] of [...why].sort((a, b) => b[1] - a[1]).slice(0, 3)) out += `        ${((k / l.length) * 100).toFixed(0)} % ${w}\n`;
      if (args.includes('--trace') && opt('only', o.id) === o.id) for (const [i, s] of l.entries()) if (i % opt('every', 6) === 0) out += `     ${s.t.toFixed(2)} he ${s.him.toFixed(2)} it ${s.it.toFixed(2)} tall ${s.tall.toFixed(2)} large ${s.large.toFixed(2)} high ${s.high.toFixed(2)} ${s.soles ? 'feet' : 'NOFEET'} far ${s.far.toFixed(1)} yaw ${s.yaw.toFixed(2)} pitch ${s.pitch.toFixed(2)} turns ${s.turn.toFixed(1)} ${s.says} ${s.why}\n`;
    }
  }
  out += spent.map((l, n) => { l.sort((a, b) => a - b); const at = (k: number) => l[Math.floor(l.length * k)].toFixed(2); return `lens ${n + 1}: ${at(0.5)} ms per picture in the middle, ${at(0.95)} in the dearest twentieth, ${at(0.99)} in the dearest hundredth\n`; }).join('');
  process.stdout.write(out, () => process.exit(0));
}
