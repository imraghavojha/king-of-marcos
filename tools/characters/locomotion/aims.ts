// While he aims: does his own head, cap, shoulder, arm or weapon lie over the crosshair? Counts pictures in which any part of him is inside the circle of 6 degrees
// round it. His body is the one the game draws (its own animator), as round rods round the bones. No graphics chip.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/aims.ts <recording.json> [--from 78 --until 86] [--trace]   a game as it was played
// node --experimental-strip-types --no-warnings tools/characters/locomotion/aims.ts places [--only 7] [--list]                         200 places with a wall within 1.5 m, every direction
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { Animator, type Shown } from '../../../src/client/characters/players/animator.ts';
import { B, grips } from '../../../src/client/characters/players/data.ts';
import { Rig } from '../../../src/client/characters/players/skeleton.ts';
import { direction, solidRay } from '../../../src/client/core/aim.ts';
import { ChaseCamera } from '../../../src/client/core/camera.ts';
import { settings } from '../../../src/client/core/settings.ts';
import { guideOf } from '../../../src/lab/adapter.ts';
import { Player, type Recording } from '../../../src/lab/session.ts';
import { gait } from '../../../src/shared/gait.ts';
import { newMotion } from '../../../src/shared/movement.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import type { World } from '../../../src/sim/world.ts';
import { levelFor } from '../../lab/level.ts';
import { played as asPlayed } from './recorded.ts';

/** How solid the game draws him with the lens so near, as in players/index.ts (which needs a graphics chip): metres to the middle of his chest and of his head. */
const clear = (chest: number, head: number) => Math.max(0.12, Math.min(1, 0.45 + Math.min(chest - 0.22, head - 0.13) * 3.4));
/** Degrees round the crosshair that stay free. */
export const FREE = 6;
const deg = 180 / Math.PI, built = fileURLToPath(new URL('../../../assets/built/characters/players/', import.meta.url));
/** A rod round two points of him, metres. */
export interface Rod { name: string; a: Vec3; b: Vec3; r: number }
export class Glass { p: Vec3 = [0, 0, 0]; r = [0, 0]; fov = 56; near = 0.08; position = { fromArray: (a: number[]) => { this.p = [a[0], a[1], a[2]]; } }; rotation = { set: (x: number, y: number) => { this.r = [x, y]; } }; updateProjectionMatrix() {} updateMatrixWorld() {} }

let shape: ConstructorParameters<typeof Rig> | null = null;
function rig() {
  if (!shape) { const read = (n: string) => readFileSync(built + n), ints = (n: string) => { const b = read(n); return new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, json = (n: string) => JSON.parse(read(n).toString()), info = json('motion.json');
    shape = [{ ...asPlayed(), frames: ints('motion.bin'), clips: Object.fromEntries(info.clips.map((c: { name: string }) => [c.name, c])), parent: info.parents, rest: Float32Array.from(info.rest.flat()), tips: info.tips }, grips(json('grips.json'))]; }
  return new Rig(...shape);
}
/** Metres a gun reaches before and behind its grip. */
const LONG: Record<string, [number, number]> = { pistol: [0.18, 0.04], revolver: [0.2, 0.04] };
/** Him, picture by picture, as the game poses him. */
export class Him {
  readonly animator = new Animator(rig());
  private readonly shown = { state: null, position: [0, 0, 0], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false } as unknown as Shown;
  rods(dt: number, state: PlayerState, at: Vec3, yaw: number, pitch: number, zoom: number, shoulder: 1 | -1, world: World | null): Rod[] {
    const s = this.shown, a = this.animator; s.state = state; s.position = [...at]; s.yaw = yaw; s.pitch = pitch; s.zoom = zoom; s.shoulder = shoulder; a.update(dt, s, world as World, null);
    const p = a.pose.p, c = Math.cos(a.yaw), n = Math.sin(a.yaw), put = (x: number, y: number, z: number): Vec3 => [at[0] + x * c + z * n, at[1] + y, at[2] - x * n + z * c], of = (j: number, up = 0) => put(p[j * 3], p[j * 3 + 1] + up, p[j * 3 + 2]), rod = (name: string, i: number, j: number, r: number): Rod => ({ name, a: of(i), b: of(j), r });
    const m = a.mountPosition, q = a.mountQuaternion, f = [-2 * (q[0] * q[2] + q[3] * q[1]), -2 * (q[1] * q[2] - q[3] * q[0]), -(1 - 2 * (q[0] * q[0] + q[1] * q[1]))], [fore, aft] = LONG[state.weapon] ?? [0.55, 0.3], gun = (l: number) => put(m[0] + f[0] * l, m[1] + f[1] * l, m[2] + f[2] * l);
    return [{ name: 'head', a: of(B.head, 0.03), b: of(B.head, 0.11), r: 0.115 }, rod('neck', B.neck, B.head, 0.07), rod('chest', B.neck, B.spine1, 0.15), rod('shoulder', B.neck, B.upperarmL, 0.08), rod('shoulder', B.neck, B.upperarmR, 0.08), rod('arm', B.upperarmL, B.forearmL, 0.065), rod('arm', B.upperarmR, B.forearmR, 0.065), rod('arm', B.forearmL, B.handL, 0.05), rod('arm', B.forearmR, B.handR, 0.05), { name: 'hand', a: of(B.handL), b: of(B.fingAL), r: 0.045 }, { name: 'hand', a: of(B.handR), b: of(B.fingAR), r: 0.045 }, { name: 'weapon', a: gun(-aft), b: gun(fore), r: 0.035 }];
  }
}
/** The lens knows where his head is as he was drawn a picture ago, as in the game (players/index.ts). Without it this measured a blinder lens than the one he plays with. */
const knows = (cam: ChaseCamera, rods: Rod[], at: Vec3) => { const { a, b } = rods[0], n = rods[2].b; cam.down = { hips: [n[0] - at[0], n[1] - at[1] - 0.25, n[2] - at[2]], head: a.map((v, i) => (v + b[i]) / 2 - at[i]) as Vec3, falls: false }; };
/** Metres along a ray to a rod, or Infinity: where it comes nearest to it, if that is within its thickness. */
export function meets(o: Vec3, d: Vec3, q: Rod): number {
  const u = q.b.map((v, i) => v - q.a[i]), w = o.map((v, i) => v - q.a[i]), dot = (x: number[], y: number[]) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2], b = dot(d, u), c = dot(u, u), e = dot(d, w), g = dot(u, w), k = c - b * b;
  let s = k > 1e-9 ? (g - b * e) / k : 0; s = Math.max(0, Math.min(1, s)); let t = s * b - e; if (t < 0) { t = 0; s = Math.max(0, Math.min(1, g / (c || 1))); }
  return Math.hypot(...w.map((v, i) => v + d[i] * t - u[i] * s)) < q.r ? t : Infinity;
}
const SPOTS: [number, number][] = [[0, 0]]; for (const [r, n] of [[2, 6], [4, 12], [6, 18]]) for (let i = 0; i < n; i++) SPOTS.push([(Math.cos((i / n) * 2 * Math.PI) * r) / deg, (Math.sin((i / n) * 2 * Math.PI) * r) / deg]);
/** What of him lies in the circle: the share of it, whether the crosshair itself is covered, by what, and degrees from the crosshair to the nearest of him. */
export function covers(eye: { p: Vec3; r: number[] }, rods: Rod[]): { share: number; middle: boolean; by: string } {
  const [pitch, yaw] = eye.r, f = direction(yaw, pitch), right: Vec3 = [Math.cos(yaw), 0, -Math.sin(yaw)], up = direction(yaw, pitch + Math.PI / 2); let n = 0, middle = false; const by = new Map<string, number>();
  SPOTS.forEach(([x, y], i) => { const v = f.map((q, k) => q + right[k] * Math.tan(x) + up[k] * Math.tan(y)), l = Math.hypot(...v), d = v.map((q) => q / l) as Vec3; let best = Infinity, what = ''; for (const q of rods) { const t = meets(eye.p, d, q); if (t < best) { best = t; what = q.name; } } if (best === Infinity) return; n++; if (!i) middle = true; by.set(what, (by.get(what) ?? 0) + 1); });
  return { share: n / SPOTS.length, middle, by: [...by].sort((a, b) => b[1] - a[1]).map(([k]) => k).join('+') };
}
export interface Shot { t: number; share: number; middle: boolean; by: string; /** Metres from the lens to his head. */ far: number; back: number; lens: Vec3; look: number[]; fov: number; zoom: number; /** His head from the lens: right, up, ahead. */ head: number[]; /** His head from where he stands: right and ahead of the view, and up. */ leans?: number[]; low?: boolean; place?: number; /** Metres the lens moved since the picture before by itself: more than he and the turn of the view carried it. */ hop: number; /** How solid he is drawn, 0.12 to 1. */ solid: number; /** The lens stands in a wall, or a wall is between it and his head. */ wall: '' | 'in' | 'behind' }
const between = (world: World, eye: Vec3, head: Vec3): Shot['wall'] => { if (world.blocked(eye[0], eye[1] - 0.02, eye[2], 0.02, 0.04, false, true)) return 'in'; const d = eye.map((v, i) => v - head[i]) as Vec3, l = Math.hypot(...d); return solidRay(world, head, d.map((v) => v / l) as Vec3, l, true) < l - 0.03 ? 'behind' : ''; };
const picture = (t: number, eye: Glass, rods: Rod[], cam: ChaseCamera, world: World, at: Vec3, tall: number): Shot => ({ t, solid: clear(Math.hypot(eye.p[0] - at[0], eye.p[1] - at[1] - 1.3, eye.p[2] - at[2]), Math.hypot(...eye.p.map((v, i) => v - (rods[0].a[i] + rods[0].b[i]) / 2))), wall: between(world, eye.p, [at[0], at[1] + tall, at[2]]), ...covers(eye, rods), far: Math.hypot(...eye.p.map((v, i) => v - rods[0].a[i])), back: (cam as unknown as { back: number }).back, hop: 0, lens: [...eye.p], look: [...eye.r], fov: eye.fov, zoom: cam.zoom, head: ((d) => { const [pitch, yaw] = eye.r; return [[Math.cos(yaw), 0, -Math.sin(yaw)], direction(yaw, pitch + Math.PI / 2), direction(yaw, pitch)].map((a) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2]); })(rods[0].a.map((v, i) => (v + rods[0].b[i]) / 2 - eye.p[i])) });

/** Leaps of more than 0.3 m in one picture while he aims, from the first one on, of the last recording played. */
export const hops: string[] = [];
/** A kept recording, every picture in which he aims (and the lens has had `ready` of its way to it). */
export async function played(file: string, { from = 0, until = 1e9, ready = 0.8 } = {}): Promise<Shot[]> {
  gait.on = true; const raw = readFileSync(file), rec = JSON.parse((raw[0] === 0x1f ? gunzipSync(raw) : raw).toString('utf8')) as Recording & { film?: { from: number; to: number } }, player = new Player(rec, (await levelFor(rec.recipe.mission))()), { game } = player.session, { world } = game, cam = new ChaseCamera(), eye = new Glass(), him = new Him(), out: Shot[] = [], start = rec.film?.from ?? 0, dt = 1 / 60;
  let was: Vec3 | null = null, turned: readonly [number, number] = [0, 0]; let old: { p: Vec3; at: Vec3; yaw: number; pitch: number } | null = null;
  while (!player.done && player.session.tick < Math.min(rec.film?.to ?? rec.ticks, start + until * 30)) {
    const aim = player.look(), { snapshot: s, events } = player.next(), t = (player.session.tick - start) / 30, me = s.players[0]; if (t < from - 3) { was = [...me.position]; turned = [...aim]; continue; }
    const last = was ?? me.position, jump = Math.hypot(...me.position.map((v, i) => v - last[i])) > 2.5, guide = guideOf(game); cam.guide = guide && { ...guide, pull: 0 }; cam.army = s.soldiers; cam.others = s;
    for (const e of events) if (e.type === 'shot' && e.shooter === me.id) { cam.shot(e.weapon, me.aiming); him.animator.shot(0.011); } else if (e.type === 'playerHurt' && e.player === me.id) cam.shake(Math.min(0.6, 0.15 + e.amount / 60));
    for (const k of [0.5, 1]) {
      const at = me.position.map((v, i) => (jump ? v : last[i] + (v - last[i]) * k)) as Vec3; cam.yaw = turned[0] + Math.atan2(Math.sin(aim[0] - turned[0]), Math.cos(aim[0] - turned[0])) * k; cam.pitch = turned[1] + (aim[1] - turned[1]) * k;
      cam.update(dt, me, at, world, eye as never, me.vehicle === null ? null : s.vehicles.find((v) => v.id === me.vehicle)?.kind ?? null); if (me.vehicle !== null) continue; const rods = him.rods(dt, me, at, cam.yaw, cam.pitch, cam.zoom, cam.shoulder, world); knows(cam, rods, at);
      const far = Math.hypot(eye.p[0] - at[0], eye.p[1] - at[1] - 1.6, eye.p[2] - at[2]), hop = old && !jump ? Math.max(0, Math.hypot(...eye.p.map((v, i) => v - old!.p[i] - at[i] + old!.at[i])) - (Math.abs(Math.atan2(Math.sin(cam.yaw - old.yaw), Math.cos(cam.yaw - old.yaw))) + Math.abs(cam.pitch - old.pitch)) * far) : 0; old = { p: [...eye.p], at, yaw: cam.yaw, pitch: cam.pitch };
      if (t >= from && me.aiming && me.health > 0 && hop > 0.3) hops.push(`${(t - (1 - k) / 30).toFixed(2)} s ${hop.toFixed(2)} m, zoom ${cam.zoom.toFixed(2)}`);
      if (t >= from && me.aiming && me.health > 0 && cam.zoom >= ready) out.push({ ...picture(t - (1 - k) / 30, eye, rods, cam, world, at, me.stance === 'crouch' ? 1.1 : 1.6), low: me.stance === 'crouch', leans: ((d) => [d[0] * Math.cos(cam.yaw) - d[2] * Math.sin(cam.yaw), -d[0] * Math.sin(cam.yaw) - d[2] * Math.cos(cam.yaw), d[1]])(rods[0].a.map((v, i) => (v + rods[0].b[i]) / 2 - at[i])) });
    }
    was = [...me.position]; turned = [...aim];
  }
  if (player.apart !== null) console.error(`plays differently from step ${player.apart}`); return out;
}

/** A place from a recording with a wall within a metre and a half behind him or beside him: mission, where, and whether he crouched. */
export interface Place { mission: string; at: Vec3; low: boolean }
/** From now on the dice fall the same way for the same number. For counting only: the game throws real ones. */
export function chance(seed: number) { let s = Math.imul(seed, 0x9e3779b1) | 0; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }
export const PLACES = fileURLToPath(new URL('../../../tests/characters/aims.json', import.meta.url));
const man = (q: Place, aiming = true): PlayerState => ({ id: 0, character: 'raghav', position: [...q.at], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: q.low ? 'crouch' : 'stand', health: 100, weapon: 'carbine', ammo: 9, reserve: 9, reloading: false, aiming, vehicle: null, ackSeq: 0, motion: newMotion() }) as unknown as PlayerState;
/** Metres to the nearest wall round him at the height of his chest. */
export function nearest(world: World, at: Vec3): number { let near = 9; for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * Math.PI; near = Math.min(near, solidRay(world, [at[0], at[1] + 1.3, at[2]], [Math.sin(a), 0, Math.cos(a)], 3, true)); } return near; }
/**
 * At one place: he looks in sixteen directions, slightly up, level and down, one after the other, and stands still for half a second in each; then he turns once round in
 * four seconds. Both shoulders. Pictures while he turns from one to the next count as well.
 */
export function round(world: World, q: Place, n = 0): Shot[] {
  /* Each place has its own luck, the same in every run and however the work is shared out: he sways and blinks by dice, and without this the count is another one in every run. */ chance(Math.round(q.at[0] * 1000) * 31 + Math.round(q.at[2] * 1000));
  const out: Shot[] = [], dt = 1 / 30;
  for (const shoulder of [1, -1] as const) {
    const cam = new ChaseCamera(), eye = new Glass(), him = new Him(), me = man(q); cam.shoulder = shoulder; let t = 0; const see = (yaw: number, pitch: number, counts: boolean) => { cam.yaw = yaw; cam.pitch = pitch; me.yaw = yaw; me.pitch = pitch; cam.update(dt, me, q.at, world, eye as never); const rods = him.rods(dt, me, q.at, yaw, pitch, cam.zoom, shoulder, world); knows(cam, rods, q.at); t += dt; if (counts) out.push({ ...picture(t, eye, rods, cam, world, q.at, q.low ? 1.1 : 1.6), place: n }); };
    for (let i = 0; i < 30; i++) see(0, 0, false);
    for (let i = 0; i < 16; i++) { const yaw = (i / 16) * 2 * Math.PI, pitch = [0, -0.2, 0.12][i % 3]; for (let k = 0; k < 15; k++) see(yaw - Math.max(0, 1 - k / 6) * (Math.PI / 8), pitch, k >= 6); }
    for (let i = 0; i < 120; i++) see((i / 120) * 2 * Math.PI, 0, true);
  }
  return out;
}
export async function places(list: Place[]): Promise<Shot[]> {
  gait.on = true;
  const out: Shot[] = [];
  for (const mission of new Set(list.map(q => q.mission))) {
    const world = new Player({ version: 1, ticks: 0, inputs: [], recipe: { mission, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, commands: [], marks: [] } as never, (await levelFor(mission))()).session.game.world;
    try {
      for (const [n,q] of list.entries()) if (q.mission === mission) {
        // A geometry change must not silently turn the survey into an
        // inside-wall camera test or cause the place to be skipped.
        const [x,y,z] = q.at;
        if (world.walk(man(q)).blocked!(x, y, z, 0.31, q.low ? 1.29 : 1.75) || nearest(world, q.at) <= 0.3) {
          throw new Error(`Blocked aiming stance in ${mission} at ${q.at.join(',')}`);
        }
        out.push(...round(world, q, n));
      }
    } finally { world.rest(); }
  }
  return out;
}
export function told(name: string, all: Shot[]) {
  const n = all.length, share = (is: (p: Shot) => boolean) => { const k = all.filter(is).length; return `${k} (${((k / Math.max(1, n)) * 100).toFixed(1)} %)`; }, by = new Map<string, number>(); for (const p of all) if (p.share) by.set(p.by.split('+')[0], (by.get(p.by.split('+')[0]) ?? 0) + 1);
  // Leaps: from one picture to the next he moves across the picture by more than an eighth of a metre. Sides: the lens went from one shoulder to the other.
  let leaps = 0, sides = 0; for (let i = 1; i < n; i++) { const a = all[i - 1], b = all[i]; if (b.t - a.t > 0.035 || b.t < a.t) continue; if (Math.hypot(a.head[0] - b.head[0], a.head[1] - b.head[1]) > 7.5 * (b.t - a.t)) leaps++; if (a.head[0] * b.head[0] < 0) sides++; }
  return `${name}: ${n} pictures aiming, ${leaps} leaps, ${sides} times to the other side. He is inside the circle in ${share((p) => p.share > 0)}, over more than a tenth of it in ${share((p) => p.share > 0.1)}, over the crosshair itself in ${share((p) => p.middle)}. Mostly: ${[...by].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${k} ${v}`).join(', ')}. Lens to head, least ${all.reduce((m, p) => Math.min(m, p.far), 9).toFixed(2)} m. Drawn half see-through ${share((p) => p.solid < 0.95)}, lens in a wall ${share((p) => p.wall === 'in')}, a wall before his head ${share((p) => p.wall === 'behind')}`;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = (k: string, or: string) => { const i = args.indexOf(`--${k}`); return i < 0 ? or : args[i + 1]; }; settings.fov ||= 56;
  const line = (p: Shot) => console.log(p.t.toFixed(2), 'covers', (p.share * 100).toFixed(0).padStart(3), p.middle ? 'MIDDLE' : '      ', 'head', p.far.toFixed(2), 'back', p.back.toFixed(2), 'head at', p.head.map((v) => v.toFixed(2)).join(' '), 'pitch', p.look[0].toFixed(2), 'fov', p.fov.toFixed(0), 'lens', p.lens.map((v) => v.toFixed(2)).join(' '), p.by);
  if (args[0] === 'places') { let list = JSON.parse(readFileSync(PLACES, 'utf8')) as Place[]; const [part, of] = opt('part', '0/1').split('/').map(Number); if (of > 1) list = list.filter((_, i) => i % of === part); if (opt('out', '')) { const all = await places(list); writeFileSync(opt('out', ''), JSON.stringify(all.map((p) => ({ ...p, place: p.place! * of + part })))); process.exit(0); } if (opt('only', '')) list = opt('only', '').split(',').map((i) => list[+i]); const all = await places(list); console.log(told('places', all)); if (args.includes('--list')) for (let i = 0; i < list.length; i++) { const own = all.filter((p) => p.place === i); console.log(i, list[i].mission, list[i].at.map((v) => v.toFixed(1)).join(), list[i].low ? 'low' : '', own.filter((p) => p.share > 0).length, own.filter((p) => p.middle).length); } if (args.includes('--trace')) all.forEach(line); }
  else if (args[0] === 'gather') {
    // gather <recording> <out.json>: every place in it where he stands on the ground and a wall is near, a metre and a half apart.
    const rec = JSON.parse(readFileSync(args[1], 'utf8')) as Recording, level = await levelFor(rec.recipe.mission), player = new Player(rec, level()), still = new Player({ ...rec, ticks: 0 } as never, level()).session.game.world, mine: Place[] = [];
    while (!player.done) { const me = player.next().snapshot.players[0]; if (player.session.tick % 10 || me.vehicle !== null || me.stunt || me.swimming || (me.stance !== 'stand' && me.stance !== 'crouch') || Math.abs(still.groundHeight(me.position[0], me.position[2], me.position[1] + 0.5) - me.position[1]) > 0.1 || mine.some((q) => Math.hypot(...q.at.map((v, i) => v - me.position[i])) < 1.5)) continue; const near = nearest(still, me.position); if (near < 1.5 && near > 0.3) mine.push({ mission: rec.recipe.mission, at: me.position.map((v) => Math.round(v * 1000) / 1000) as Vec3, low: me.stance === 'crouch' }); }
    writeFileSync(args[2], JSON.stringify(mine)); console.log(args[1].split('/').at(-2), mine.length);
  } else { const all = await played(args[0], { from: +opt('from', '0'), until: +opt('until', '1e9') }); if (args.includes('--trace')) all.filter((_, i) => i % +opt('every', '6') === 0).forEach(line); console.log(told(args[0].split('/').at(-2) ?? args[0], all), `\n   the lens leaps ${hops.length} times: ${hops.slice(0, 12).join('; ')}`); if (args.includes('--leans')) for (const low of [false, true]) for (const [i, k] of ['right', 'ahead', 'up'].entries()) { const v = all.filter((p) => p.low === low).map((p) => p.leans![i]).sort((a, b) => a - b); if (v.length) console.log(low ? 'crouched' : 'standing', k, [0, 0.05, 0.5, 0.95, 1].map((q) => v[Math.min(v.length - 1, Math.floor(q * v.length))].toFixed(2)).join(' ')); } }
}
