// The course for bodies: the same shoves, shots, blasts, cars, kerbs, stairs and slopes every time, from numbers. Runs without a browser.
// What the simulation would do to him (how far it moves him, when it says he falls) is written here once and is the same for every candidate.
import RAPIER from '@dimforge/rapier3d-compat';
import { readFileSync } from 'node:fs';
import { newMotion, stepMovement, type MovementWorld } from '../../../src/shared/movement.ts';
import { Button as K, type PlayerState } from '../../../src/shared/types.ts';
import { Animator, type Shown } from '../../../src/client/characters/players/animator.ts';
import { BONES as ALL, grips, type Clip, type Motion } from '../../../src/client/characters/players/data.ts';
import { Pose, Rig } from '../../../src/client/characters/players/skeleton.ts';
import type { Ground, Thing } from '../../../src/client/characters/physical/ground.ts';
import { closest } from '../../../src/client/characters/physical/ground.ts';
import { J, type Place } from '../../../src/client/characters/physical/parts.ts';
import { Follow } from '../../../src/client/characters/physical/follow.ts';
import { Physics } from '../../../src/client/characters/physical/physics.ts';
import { PlayerBody, struggle } from '../../../src/client/characters/physical/player.ts';
import { load, Picture, sheet, type Skin, type V } from './picture.ts';

type Blow = { kind: 'shove' | 'shot' | 'blast'; part: Place; push: V; /** Height and side of the place he is met, from his middle. */ at?: [side: number, up: number, front: number]; hard?: number };
export interface Scene {
  /** For the sheet of films. */ title: string; seconds: number; view: V;
  floor?: (x: number, z: number) => number; grip?: number; slides?: true; /** The game takes him over a wall as long as he is on the floor, until he is behind this z. */ over?: number; /** Speed of the floor. */ drift?: (t: number) => V; things?: (t: number) => Thing[];
  /** Move and buttons from a time on. */ go?: [t: number, x: number, y: number, buttons?: number][]; start?: V; yaw?: number;
  /** Seconds, a blow, and what the game makes of it: staggered so and so fast, or on the floor for so many ticks. */
  blows?: [t: number, blow: Blow, game?: { /** What the event says, when it is not what follows from `reel`. */ metres?: number; reel?: number; floored?: number; dead?: boolean }][]; colour?: V;
}
const thing = (kind: Thing['kind'], x: number, y: number, z: number, hx: number, hy: number, hz: number, vx = 0, vz = 0, yaw = 0): Thing => ({ kind, x, y, z, hx, hy, hz, yaw, vx, vz });
const shove = (x: number, z: number, part: Place = 'torso', at?: Blow['at']): Blow => ({ kind: 'shove', part, push: [x, 0, z], at });
const side: V = [1.35, 0.14, 4.4], front: V = [Math.PI + 0.5, 0.14, 4.4], behind: V = [0.45, 0.2, 4.4];
/** What the simulation does with a shove, after sim/body.ts: slow ones move nobody, faster ones move him, the hardest take him off his feet. */
const game = (v: number) => (v < 1.4 ? {} : v < 3.4 ? { reel: v } : { reel: v, floored: 30 });
const S: Record<string, Scene> = {};
for (const [name, x, z, view] of [['back', 0, -1, side], ['front', 0, 1, side], ['left', 1, 0, front], ['right', -1, 0, front]] as const) for (const v of [1, 2, 3, 4.5]) S[`shove-${name}-${v}`] = { title: `shoved from ${name === 'back' ? 'behind' : name}, ${v} m/s`, seconds: v > 4 ? 4.4 : 2.6, view, blows: [[0.5, shove(x * v, z * v), game(v)]] };
for (const [part, at] of [['armL', [-0.24, 1.3, 0]], ['armR', [0.24, 1.3, 0]], ['legL', [-0.1, 0.7, -0.05]], ['legR', [0.1, 0.7, -0.05]], ['torso', [0.05, 1.1, -0.1]], ['head', [0, 1.62, -0.1]]] as const) S[`shot-${part}`] = { title: `shot in the ${part}`, seconds: 3.2, view: [Math.PI - 0.7, 0.12, 4], blows: [[0.5, { kind: 'shot', part, push: [0, 0, 0.9], at: at as unknown as V, hard: 0.8 }]] };
for (const [d, v] of [[3, 5.5], [6, 2.6], [10, 1.2]] as const) S[`blast-${d}`] = { title: `blast at ${d} m`, seconds: 3.2, view: side, blows: [[0.5, { kind: 'blast', part: 'torso', push: [0, d === 3 ? 2.2 : 0.3, v] }, d === 3 ? { reel: v, floored: 34 } : d === 6 ? { reel: v } : {}]] };
S['car-brush'] = { title: 'brushed by a car', seconds: 2.8, view: [0.4, 0.3, 5], things: (t) => [thing('car', 1.18, 0.72, 9 - t * 9, 0.88, 0.72, 2.2, 0, -9)], blows: [[0.86, shove(-1.3, -1.9, 'torso', [0.2, 1.05, 0]), { reel: 2.3 }]] };
S['car-slow'] = { title: 'pushed by a car at walking pace', seconds: 4, view: [1.2, 0.2, 5], yaw: Math.PI, things: (t) => { const v = t < 2.4 ? 1.1 : 0; return [thing('car', 0, 0.5, 3.0 - 1.1 * Math.min(t, 2.4), 0.88, 0.5, 2.2, 0, -v)]; } };
S['car-hit'] = { title: 'hit by a car', seconds: 3, view: [1.2, 0.2, 5.5], things: (t) => [thing('car', 0, 0.5, 9 - Math.min(9 * t, 7.6 + 2.2 * (1 - Math.exp(-(Math.max(0, t - 0.845)) * 4))), 0.88, 0.5, 2.2, 0, t < 0.85 ? -9 : 0)], blows: [[0.72, shove(0, -5.5, 'legL', [0, 0.6, 0.1]), { reel: 5.5, floored: 36 }]] };
// The same with the box as tall as the game makes a car, once from behind and once from the side; the one from the side kills.
S['car-tall'] = { ...S['car-hit'], title: 'hit by a tall car', things: (t) => [{ ...S['car-hit'].things!(t)[0], y: 0.74, hy: 0.74 }] };
S['car-dead'] = { ...S['car-tall'], title: 'killed by a car from the side', yaw: Math.PI / 2, seconds: 3.6, blows: [[0.72, shove(0, -5.5, 'legL', [0, 0.6, 0.1]), { reel: 5.5, dead: true, floored: 9999 }]] };
S.kerb = { title: 'kerb at a run', seconds: 2.4, view: side, start: [0, 0, 4], floor: (_x, z) => (z < 0 ? 0.16 : 0), go: [[0, 0, 1, K.sprint]] };
S['kerb-push'] = { title: 'shoved over a kerb', seconds: 2.8, view: side, floor: (_x, z) => (z < -0.42 ? 0.16 : 0), blows: [[0.5, shove(0, -2.6), { reel: 2.6 }]] };
S['wall-low'] = { title: 'shoved against a low wall', seconds: 3, view: side, things: () => [thing('wall', 0, 0.42, -0.85, 2, 0.42, 0.15)], blows: [[0.5, shove(0, -2.6), { reel: 1.8 }]] };
S.stairs = { title: 'falls down stairs', seconds: 4.2, view: [1.45, 0.2, 7], start: [0, 1.7, 0.45], floor: (_x, z) => (z > 0.1 ? 1.7 : Math.max(0, 1.7 - 0.17 * Math.ceil((0.1 - z) / 0.29))), blows: [[0.5, shove(0, -3), { reel: 3, floored: 70 }]] };
// As the simulation is going to do it: on the floor he slides down whatever is steeper than a quarter, at 2.5 m/s, until it is level.
S['stairs-slide'] = { ...S.stairs, title: 'falls down stairs, slides to the foot', seconds: 5, view: [0.5, 0.45, 6.5], slides: true };
S.slope = { title: 'shoved on a slope', seconds: 3, view: side, floor: (_x, z) => z * 0.32, blows: [[0.5, shove(0, -2.2), { reel: 2.2 }]] };
S.ice = { title: 'shoved on ice', seconds: 3, view: front, grip: 0.1, colour: [170, 190, 205], blows: [[0.5, shove(1.8, 0), { reel: 1.8 }]] };
S.mud = { title: 'shoved in mud', seconds: 3, view: front, grip: 0.4, colour: [96, 78, 58], blows: [[0.5, shove(2, 0), { reel: 2 }]] };
S['floor-moves'] = { title: 'shoved on a floor that slides', seconds: 3.4, view: front, drift: () => [0.9, 0, 0], blows: [[0.5, shove(1.8, 0), { reel: 1.8 }]] };
S['floor-stops'] = { title: 'the floor stops dead', seconds: 3, view: front, drift: (t) => [t < 0.5 ? 1.7 : 0, 0, 0], blows: [[0.5, shove(1.7, 0)]] };
S['floor-swings'] = { title: 'shoved on a floor that swings', seconds: 4, view: front, drift: (t) => [0.8 * Math.cos(t * 2.6), 0, 0], blows: [[0.5, shove(0, -2), { reel: 1.6 }]] };
S.crowd = { title: 'a pressing crowd', seconds: 4, view: front, blows: [0.5, 1.1, 1.5, 2.2, 2.7].map((t, i) => [t, shove([1.1, -1.3, 0.4, 1.2, -0.9][i], [0.3, 0.2, -1, 0.5, 0.6][i], i % 2 ? 'armR' : 'armL')] as [number, Blow]) };
S['wall-near'] = { title: 'a wall within reach', seconds: 3, view: front, things: () => [thing('wall', 0.75, 1.3, 0, 0.12, 1.3, 2)], blows: [[0.5, shove(2, 0), { reel: 0.9 }]] };
S['rail-near'] = { title: 'a rail within reach', seconds: 3.4, view: side, things: () => [thing('rail', 0, 0.98, -0.62, 1.6, 0.035, 0.035)], blows: [[0.5, shove(0, 2.2), { reel: 0.9 }]] };
S.aiming = { title: 'shoved while aiming', seconds: 2.6, view: side, go: [[0, 0, 0, K.aim]], blows: [[0.7, shove(0, 1.6)]] };
S['run-shove'] = { title: 'shoved from the side at a run', seconds: 2.8, view: [Math.PI - 0.4, 0.15, 5], start: [0, 0, 5], go: [[0, 0, 1]], blows: [[1, shove(1.8, 0), { reel: 1 }]] };
S['run-shot'] = { title: 'shot in the leg at a run', seconds: 3.2, view: side, start: [0, 0, 5], go: [[0, 0, 1]], blows: [[1, { kind: 'shot', part: 'legL', push: [0, 0, 0.8], at: [-0.1, 0.7, 0], hard: 0.9 }]] };
S.dead = { title: 'shot dead', seconds: 3.4, view: side, blows: [[0.5, { kind: 'shot', part: 'torso', push: [0, 0, 1.8], at: [0.05, 1.25, -0.1], hard: 1 }, { reel: 1.5, dead: true, floored: 9999 }]] };
S['run-wall'] = { title: 'runs into a wall', seconds: 2.8, view: [1.2, 0.15, 4.6], start: [0, 0, 5], things: () => [thing('wall', 0, 1.3, -0.5, 3, 1.3, 0.12)], go: [[0, 0, 1], [1.6, 0, 0]] };
S['run-wall-shoulder'] = { title: 'runs into a wall with the shoulder', seconds: 2.8, view: [0.3, 0.2, 4.6], start: [0, 0, 5], things: () => [thing('wall', 0, 1.3, -0.5, 4, 1.3, 0.12, 0, 0, 0.75)], go: [[0, 0, 1], [1.9, 0, 0]] };
S['sprint-wall'] = { title: 'sprints into a wall', seconds: 2.8, view: [1.2, 0.15, 4.6], start: [0, 0, 7], things: () => [thing('wall', 0, 1.3, -0.5, 3, 1.3, 0.12)], go: [[0, 0, 1, K.sprint], [1.5, 0, 0]] };
S['run-man'] = { title: 'runs into a man', seconds: 2.8, view: [Math.PI - 0.5, 0.15, 4.6], start: [0, 0, 5], things: (t) => [thing('man', 0.24 + Math.max(0, t - 1.12) * 1.2 * Math.exp(-(t - 1.12) * 2.5), 0.85, 0, 0.22, 0.85, 0.22)], go: [[0, 0, 1]] };
S['run-low-wall'] = { title: 'runs into a low wall', seconds: 2.8, view: [1.2, 0.15, 4.6], start: [0, 0, 5], things: () => [thing('wall', 0, 0.42, -0.5, 3, 0.42, 0.15)], go: [[0, 0, 1], [1.5, 0, 0]] };
// As a hand in the game does it: the simulation tells 3.5 cm for every metre a second.
S['hand-1.7'] = { title: 'a hand, 1.7 m/s', seconds: 2.4, view: behind, blows: [[0.5, shove(0.35, -1.7), { metres: 0.06 }]] };
S['hand-side'] = { title: 'a hand from the side, 1.8 m/s', seconds: 2.4, view: behind, blows: [[0.5, shove(1.8, 0.3), { metres: 0.063 }]] };
S['hand-3'] = { title: 'a hand, 3 m/s', seconds: 2.6, view: behind, blows: [[0.5, shove(-0.4, -3), { metres: 0.105 }]] };
S['hand-run'] = { title: 'a hand at a run', seconds: 2.8, view: behind, start: [0, 0, 5], go: [[0, 0, 1]], blows: [[1, shove(2.6, 0.3), { metres: 0.09 }]] };
S['hand-run-back'] = { title: 'a hand from behind at a run', seconds: 2.8, view: side, start: [0, 0, 5], go: [[0, 0, 1]], blows: [[1, shove(-0.4, -2.6), { metres: 0.09 }]] };
S['hand-walk'] = { title: 'a hand while walking', seconds: 2.8, view: behind, start: [0, 0, 3], go: [[0, 0, 1, K.walk]], blows: [[1, shove(1.8, 0), { metres: 0.063 }]] };
// The grenade of critic.mjs: five metres in front of him, and one behind him.
S['blast-front'] = { title: 'a grenade in front, 5 m', seconds: 3.2, view: [0.35, 0.5, 4], blows: [[0.5, { kind: 'blast', part: 'torso', push: [-0.78, 2.02, 4.3] }, {}]] };
S['blast-back'] = { title: 'a grenade behind, 5 m', seconds: 3.2, view: [0.35, 0.5, 4], blows: [[0.5, { kind: 'blast', part: 'torso', push: [0.6, 2.02, -4.3] }, {}]] };
// Goes down against the front of a parked car, with a foot under the bumper: nobody may be thrown into the air by where he stood.
for (const [n, d, x, z] of [[1, 0.25, 3, -2.5], [2, 0.12, -2.5, -3], [3, 0.4, 0.5, -4], [4, 0.05, 2, 2]] as const) S[`car-front-${n}`] = { title: `goes down at a parked car ${n}`, seconds: 3.2, view: [0.5, 0.3, 5], things: () => [thing('car', 0.3, 0.7, -2.2 - d, 0.88, 0.7, 2.2)], blows: [[0.5, shove(x, z), { metres: 0.21 }], [0.9, shove(-x, z), { metres: 0.21, floored: 90 }]] };
S['over-wall'] = { title: 'thrown over a low wall', seconds: 5, view: [1.9, 0.3, 4.6], things: () => [thing('rail', 0, 0.38, -0.95, 3, 0.38, 0.16)], blows: [[0.5, { kind: 'shove', part: 'torso', push: [0.3, 0.3, -3.4] }, { floored: 48, metres: 0.5 }]] };
// As the simulation could do it: whoever is thrown at a wall below his hips comes down behind it.
S['over-wall-led'] = { ...S['over-wall'], title: 'thrown over a low wall, and the game takes him over', over: -1.75 };
export const SCENES = S;

export type Which = 'a' | 'b' | 'c';
interface Made { rig: Rig; skin: Skin[] }
let made: Made | undefined;
export async function ready(folder: string) {
  if (made) return made; await RAPIER.init(); const info = JSON.parse(readFileSync(`${folder}/motion.json`, 'utf8')), bin = readFileSync(`${folder}/motion.bin`), motion: Motion = { frames: new Int16Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength)), clips: Object.fromEntries((info.clips as Clip[]).map((c) => [c.name, c])), parent: info.parents, rest: Float32Array.from(info.rest.flat()), tips: info.tips };
  return (made = { rig: new Rig(motion, grips(JSON.parse(readFileSync(`${folder}/grips.json`, 'utf8')))), skin: load(folder, 'raghav') });
}
export interface Options { folder: string; /** Turns him and his blows, for scenes on open ground. */ turn?: number; /** Another man, or the same one another time. */ seed?: number; size?: number; every?: number; from?: number; cols?: number; view?: V; trace?: boolean }
function turned(s: Scene, by: number): Scene { if (!by || s.things || s.floor) return s; const c = Math.cos(by), n = Math.sin(by), start = s.start; return { ...s, yaw: (s.yaw ?? 0) + by, start: start && [start[0] * c + start[2] * n, start[1], start[2] * c - start[0] * n], view: [s.view[0] + by, s.view[1], s.view[2]], blows: s.blows?.map(([t, b, g]) => [t, { ...b, push: [b.push[0] * c + b.push[2] * n, b.push[1], b.push[2] * c - b.push[0] * n] }, g]) }; }
/** The animator blinks and breathes by chance. Here chance is the same every time. */
export function dice() { let n = 7; Math.random = () => (n = (n * 16807) % 2147483647) / 2147483647; }
export async function run(name: string, which: Which, o: Options) {
  const { rig, skin } = await ready(o.folder); dice(); const scene = turned(SCENES[name], o.turn ?? 0); if (!SCENES[name]) throw new Error(`no scene ${name}`);
  let clock = 0; const flat = scene.floor ?? (() => 0); let now: Thing[] = scene.things?.(0) ?? [];
  const ground: Ground = { floor: (x, z, max) => { let y = flat(x, z); for (const t of now) if (t.kind === 'wall' && t.y + t.hy <= max && Math.abs(x - t.x) < t.hx && Math.abs(z - t.z) < t.hz) y = Math.max(y, t.y + t.hy); return y; }, grip: () => scene.grip ?? 0.9, drift: scene.drift && ((_x, _y, _z, out) => { const d = scene.drift!(clock); for (let i = 0; i < 3; i++) out[i] = d[i]; return true; }), near: (x, y, z, r, out) => { let n = 0; for (const t of now) { const w = closest(t, x, y, z); if (w.d < r && n < out.length) Object.assign(out[n++], t); } return n; } };
  const world = { groundHeight: (x: number, z: number, max = 1e9) => ground.floor(x, z, max), blocked: (x: number, y: number, z: number, r: number, h: number) => now.some((t) => t.kind !== 'man' && t.y + t.hy > y + 0.4 && t.y - t.hy < y + h && closest(t, x, t.y, z).d < r) } as unknown as MovementWorld;
  const start = scene.start ?? [0, 0, 0]; let p: PlayerState = { id: 0, character: 'raghav', position: [start[0], ground.floor(start[0], start[2], 1e9), start[2]], velocity: [0, 0, 0], yaw: scene.yaw ?? 0, pitch: 0, stance: 'stand', health: 100, weapon: 'carbine', ammo: 30, reserve: 90, reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion() };
  const a = new Animator(rig), s: Shown = { state: p, position: [...p.position], yaw: p.yaw, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false }, physics = new Physics(RAPIER), me = new PlayerBody(physics, rig, new Pose(), 1, 80, true), b = me.body; b.logging = true; b.who = o.seed ?? 1;
  const other = which === 'c' ? new Follow(RAPIER, physics.world, { rest: rig.rest, parent: rig.parent }) : null;
  if (other) { const n = 110, w = 11, hs = new Float32Array((n + 1) ** 2); for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) hs[j + i * (n + 1)] = flat((i / n - 0.5) * w, (j / n - 0.5) * w); physics.world.createCollider(RAPIER.ColliderDesc.heightfield(n, n, hs, { x: w, y: 1, z: w }).setFriction(0.6).setCollisionGroups(0x00020004)); }
  const dt = 1 / 60, tiles: Picture[] = [], last = new Float32Array(84), older = new Float32Array(84), was = [NaN, 0, NaN, 0], log: string[] = [], done = new Set<unknown>(); let before = [...p.position], reelX = 0, reelZ = 0, dead = false, far = 0, jump = 0, jumpAt = 0, joint = 0, slip = 0, slipAt = 0, sink = 0, low = 9, steps = 0, ms = 0, busy = 0, spent = 0;
  // How the outline reads: degrees the trunk leans along the push (minus: against it), how low the hips go, and when he is on the ground.
  const first = scene.blows?.[0], pl = Math.hypot(first?.[1].push[0] ?? 0, first?.[1].push[2] ?? 0) || 1, ux = (first?.[1].push[0] ?? 0) / pl, uz = (first?.[1].push[2] ?? 0) / pl; let against = 0, along = 0, hips = 9, ground0 = 0;
  const m = new Float32Array(ALL * 16);
  let led = 9;
  for (let f = 0; f * dt < scene.seconds; f++) {
    const t = f * dt, go = (scene.go ?? []).filter((g) => g[0] <= t).pop(); now = scene.things?.(t) ?? []; clock = t;
    // ---- the game
    for (const blow of scene.blows ?? []) if (!done.has(blow) && blow[0] <= t + 1e-6) { const g = blow[2]; if (g?.reel) { const l = Math.hypot(blow[1].push[0], blow[1].push[2]) || 1; reelX = blow[1].push[0] / l * g.reel; reelZ = blow[1].push[2] / l * g.reel; } if (g?.floored) p = { ...p, floored: g.floored }; if (g?.dead) dead = true; }
    if (f % 2 === 0) {
      before = [...p.position]; if (name === 'car-slow' && now[0].vz) { const w = now[0].z - now[0].hz - 0.36; if (p.position[2] > w) p.position[2] = w; }
      p = stepMovement(p, { seq: f, moveX: go?.[1] ?? 0, moveY: go?.[2] ?? 0, yaw: scene.yaw ?? 0, pitch: 0, buttons: go?.[3] ?? 0, weaponSlot: 0 }, world);
      if (scene.slides && p.floored) { const y = flat(p.position[0], p.position[2]); if (y - flat(p.position[0], p.position[2] - 1) > 0.25) { reelX = 0; reelZ = -2.5; p.floored = Math.max(p.floored, 11); } }
      if (scene.over !== undefined && p.floored && t > 0.62) { led = Math.max(scene.over, Math.min(led, p.position[2]) - 2.5 / 30); if (led > scene.over) p.floored = Math.max(p.floored, 24); }
      const X = p.position[0] + reelX / 30, Z = p.position[2] + reelZ / 30; if (!world.blocked!(X, p.position[1], Z, 0.32, 1.7)) { p.position[0] = X; p.position[2] = Z; p.position[1] = Math.max(ground.floor(X, Z, p.position[1] + 0.5), p.position[1] - 0.3); } if (scene.drift) { const d = scene.drift(t); p.position[0] += d[0] / 30; p.position[2] += d[2] / 30; } reelX *= 0.79; reelZ *= 0.79; if (led < 9) p.position[2] = led;
    }
    const k = f % 2 ? 1 : 0.5; s.state = dead ? { ...p, floored: undefined, health: 0, stance: 'dead' as never } : p; for (let i = 0; i < 3; i++) s.position[i] = before[i] + (p.position[i] - before[i]) * k; s.zoom += ((p.aiming ? 1 : 0) - s.zoom) * 0.2;
    if (which !== 'a' && s.state.floored) s.state = { ...s.state, floored: undefined, stance: 'stand' };
    if (which !== 'a' && dead) s.state = { ...p, floored: undefined, stance: 'stand' };
    a.update(dt, s, world as never, null);
    // ---- the body
    const state = { x: s.position[0], y: s.position[1], z: s.position[2], vx: (p.position[0] - before[0]) * 30, vz: (p.position[2] - before[2]) * 30, yaw: a.yaw, floored: !!p.floored, dead, aims: s.zoom };
    const t0 = performance.now(); if (which !== 'a') me.before(dt, a.pose, state, which === 'b' ? ground : undefined);
    for (const blow of scene.blows ?? []) {
      if (done.has(blow) || blow[0] > t + 1e-6) continue; done.add(blow); const { kind, part, push, at, hard } = blow[1], c = Math.cos(a.yaw), n = Math.sin(a.yaw), spot = at && [s.position[0] + at[0] * c + at[2] * n, s.position[1] + at[1], s.position[2] - at[0] * n + at[2] * c];
      if (which === 'a') { a.hit(Math.atan2(push[0], push[2]), Math.hypot(...push) * 9); continue; }
      if (other) { other.hit(me.want, part, ...push); if (blow[2]?.dead) other.limp = 99; else if (blow[2]?.floored) other.limp = blow[2].floored / 30; continue; }
      const metres = blow[2]?.metres ?? (blow[2]?.reel ?? 0) * 0.159; b.bound = !blow[2]?.floored; if (kind === 'shove') b.shove(me.want, part, ...push, spot, 0.5, metres); else if (kind === 'shot') b.hurt(me.want, part, ...push, hard ?? 0.7, spot, metres); else b.blast(me.want, s.position[0], 0, s.position[2] - 3, ...push, metres); if (blow[2]?.floored) b.lose(dead ? 1.35 : struggle(blow[2].floored, push), dead ? 1.2 : metres);
    }
    if (which === 'b') { physics.step(dt, () => me.want, () => me.truth, ground); me.after(a.pose); }
    if (other?.on) { other.before(dt, me.want); physics.world.timestep = dt; physics.world.step(); other.show(me.want); me.back(other.out, a.pose); }
    const cost = performance.now() - t0; if (b.state !== 'off' || other?.on) { ms = Math.max(ms, busy > 20 ? cost : 0); spent += cost; busy++; }
    // ---- measured: joints in the world
    const c = Math.cos(a.yaw), n = Math.sin(a.yaw), P = a.pose.p, w = (j: number, r: number) => (r === 1 ? s.position[1] + P[j * 3 + 1] : r === 0 ? s.position[0] + P[j * 3] * c + P[j * 3 + 2] * n : s.position[2] - P[j * 3] * n + P[j * 3 + 2] * c);
    let jerk = 0, worst = 0; for (let j = 0; j < 28; j++) for (let r = 0; r < 3; r++) { const v = w(j, r), i = j * 3 + r; if (!Number.isFinite(v)) throw new Error(`${name} ${which}: joint ${j} is not a number at ${t.toFixed(2)}`); const e = Math.abs(v - 2 * last[i] + older[i]); if (e > jerk) { jerk = e; worst = j; } older[i] = last[i]; last[i] = v; } if (o.trace && jerk > 0.12 && f > 9) console.log('   jump', t.toFixed(3), worst, (jerk * 100).toFixed(0)); if (f > 9 && jerk > jump) { jump = jerk; jumpAt = t; joint = worst; }
    if (f > 9) { if (!p.floored && !dead) far = Math.max(far, which === 'b' && b.state === 'up' ? b.off : Math.hypot(w(0, 0) - s.position[0], w(0, 2) - s.position[2])); for (let i = 0; i < 2; i++) { const foot = i ? J.footR : J.footL, x = w(foot, 0), z = w(foot, 2), y = w(foot, 1) - ground.floor(x, z, w(foot, 1) + 0.3); sink = Math.min(sink, y - 0.072); if (y < 0.085 && Number.isFinite(was[i * 2])) { const v = Math.hypot(x - was[i * 2], z - was[i * 2 + 1]) * 60; if (v > slip && t > 0.5) { slip = v; slipAt = t; } } was[i * 2] = y < 0.085 ? x : NaN; was[i * 2 + 1] = z; } { const up = w(4, 1) - w(0, 1), lean = Math.atan2((w(4, 0) - w(0, 0)) * ux + (w(4, 2) - w(0, 2)) * uz, up) * 57.3, hip = w(0, 1) - ground.floor(w(0, 0), w(0, 2), 1e9); if (first && t > first[0] && !ground0) { if (t < first[0] + 0.6) against = Math.min(against, lean); along = Math.max(along, lean); hips = Math.min(hips, hip); if (hip < 0.42) ground0 = t - first[0]; } }
      low = Math.min(low, w(5, 1) - ground.floor(w(5, 0), w(5, 2), 1e9)); steps = Math.max(steps, b.steps.count); }
    if (o.trace && f % 3 === 0) console.log(t.toFixed(2), b.state, 'w', b.weight.toFixed(2), 'off', b.off.toFixed(2), 'alarm', b.steps.alarm.toFixed(2), 'out', b.steps.out.toFixed(2), 'n', b.steps.count, 'pelvis', [0, 1, 2].map((r) => w(0, r).toFixed(2)).join(' '), 'head', [0, 1, 2].map((r) => w(5, r).toFixed(2)).join(' '), 'feet', b.steps.feet.map((g) => `${g.sx.toFixed(2)},${g.sz.toFixed(2)}${g.planted ? '_' : '^'}`).join(' '), 'truth', s.position[0].toFixed(2), s.position[2].toFixed(2));
    if (o.size && f % (o.every ?? 6) === 0 && t >= (o.from ?? 0.4)) { const pic = new Picture(o.size, Math.round(o.size * 1.15), [s.position[0] * 0.3 + w(0, 0) * 0.7, s.position[1] * 0.4 + ground.floor(w(0, 0), w(0, 2), 1e9) * 0.6 + 0.85, s.position[2] * 0.3 + w(0, 2) * 0.7], o.view ?? scene.view); pic.floor(flat, s.position[0], s.position[2], 4.5, scene.colour); for (const t of now) if (t.kind !== 'wall' || t.hy < 1 || true) pic.box(t.x, t.y, t.z, t.hx, t.hy, t.hz, t.yaw, t.kind === 'car' ? [150, 60, 50] : [150, 140, 120]); rig.write(a.pose, m); pic.skin(skin, m, s.position as V, a.yaw); tiles.push(pic); }
  }
  for (const l of b.log) log.push(`${l.t.toFixed(2)} ${l.what}`); void steps;
  const names = Object.entries(J).find(([, v]) => v === joint)?.[0] ?? joint;
  return { log, picture: tiles.length ? sheet(tiles, o.cols ?? 10) : null, row: { scene: name, by: which, steps: which === 'b' ? steps : '', 'off cm': +(far * 100).toFixed(0), 'jump cm': +(jump * 100).toFixed(1), 'at': +jumpAt.toFixed(2), joint: names, 'slip cm/s': +(slip * 100).toFixed(0), 'at ': +slipAt.toFixed(2), 'sink cm': +(sink * 100).toFixed(1), 'head low': +low.toFixed(2), 'lean': `${against.toFixed(0)} ${along.toFixed(0)}`, hips: +hips.toFixed(2), 'down s': ground0 ? +ground0.toFixed(2) : '', 'ms': busy ? +(spent / busy).toFixed(2) : '', 'worst ms': +ms.toFixed(2) } };
}
export { RAPIER };
S['ledge-back'] = { title: 'thrown off a ledge two metres high', seconds: 4.5, view: [1.57, 0.12, 6], floor: (_x, z) => (z < -0.9 ? -2 : 0), over: -2.6, blows: [[0.5, shove(0.2, -4), { floored: 60, metres: 0.6 }]] };
S['ledge-near'] = { title: 'shoved at the edge of a ledge', seconds: 4, view: [1.57, 0.12, 5], floor: (_x, z) => (z < -0.45 ? -2 : 0), blows: [[0.5, shove(0, -1.8), { metres: 0.06 }]] };
