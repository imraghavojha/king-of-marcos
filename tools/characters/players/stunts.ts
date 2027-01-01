// The work of stunts.mjs: scenes, measurements and a small software renderer.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Course, type CourseDef } from '../../../src/shared/course.ts';
import { newMotion, stepMovement, type MovementWorld } from '../../../src/shared/movement.ts';
import { HANG, OFF, hands, type Stunt } from '../../../src/shared/stunts.ts';
import { Button as K, type PlayerState, type Vec3 } from '../../../src/shared/types.ts';
import { Animator, type Shown } from '../../../src/client/characters/players/animator.ts';
import { shapes, type HandShape } from '../../../src/client/characters/players/hands.ts';
import { B, BONES, FINGERS, grips, type Clip, type Motion } from '../../../src/client/characters/players/data.ts';
import { qaxis, qeuler, qmul, rotate } from '../../../src/client/characters/players/maths.ts';
import { Rig, type Pose } from '../../../src/client/characters/players/skeleton.ts';
import { played } from '../locomotion/recorded.ts';

/** Two towers whose lips face each other, a wall with a pipe, a narrow gap, a stream and a floor that tips. */
const course: CourseDef = {
  pieces: [
    { id: 'here', at: [0, 20, 5], blocks: [{ at: [0, -5, 0], half: [4, 5, 5] }], keys: [] }, { id: 'there', at: [0, 20, -8], blocks: [{ at: [0, -5, 0], half: [4, 5, 4] }], keys: [] },
    { id: 'yard', at: [20, 20, 0], blocks: [{ at: [0, -0.5, 0], half: [6, 0.5, 6] }, { at: [0, 2, -4], half: [2, 2, 1] }], keys: [] },
    { id: 'alley', at: [40, 20, 0], blocks: [{ at: [0, -0.5, 0], half: [6, 0.5, 6] }, { at: [0, 1.2, -0.62], half: [2, 1.2, 0.3] }, { at: [0, 1.2, 0.62], half: [2, 1.2, 0.3] }], keys: [] },
    { id: 'stream', at: [60, 19, 0], blocks: [{ at: [0, -0.5, 0], half: [3, 0.5, 14] }], keys: [] },
    { id: 'deck', at: [80, 20, 0], blocks: [{ at: [0, -0.2, 0], half: [4, 0.2, 12] }], keys: [{ t: 0.4 }, { t: 2, turn: [0, -0.62, 0], ease: 'fall' }, { t: 9, turn: [0, -0.7, 0] }] },
  ],
  edges: [{ id: 'near', a: [-4, 20, 0], b: [4, 20, 0], out: [0, -1] }, { id: 'far', a: [-4, 20, -4], b: [4, 20, -4], out: [0, 1] }],
  lines: [
    { id: 'pipe', kind: 'climb', points: [[20, 20, -2.6], [20, 23.9, -2.6], [20, 24, -3.4]], out: [0, 1] },
    { id: 'slot', kind: 'squeeze', points: [[37.6, 20, 0], [42.4, 20, 0]] }, { id: 'flood', kind: 'sweep', points: [[60, 19, 12], [60, 19, -12]] },
  ],
};
interface Scene { start: Vec3; yaw?: number; seconds: number; view: [yaw: number, up: number, far: number]; steps: [at: number, buttons: number, x: number, y: number, turn?: number][]; stunt?: Stunt; other?: { stunt: Stunt; lifts?: number }; begin?: string; sweep?: boolean; weapon?: PlayerState['weapon']; /** Two players: the second one is down and is dragged by the first. */ drag?: boolean; /** What the host would do to him before each step, at second t. */ host?: (p: PlayerState, t: number) => void; rope?: Vec3 }
const lip = (kind: Stunt['kind'], more: Partial<Stunt> = {}): Stunt => ({ kind, on: 1, u: 4, t: 0, n: 0, face: 0, ...more });
const under: Vec3 = [0, 20 - HANG, -4 + OFF];
export const SCENES: Record<string, Scene> = {
  hang: { start: under, seconds: 6.2, view: [0.75, 0.25, 3.1], stunt: lip('hang'), steps: [[0, 0, 0, 0], [1.6, 0, 1, 0], [3.4, 0, 0, 0], [4.2, 0, -1, 0], [5.4, 0, 0, 0]] },
  oneHand: { start: under, seconds: 5, view: [0.9, 0.25, 3.1], weapon: 'pistol', stunt: lip('hang'), steps: [[0, 0, 0, 0], [0.8, K.aim, 0, 0], [1.6, K.aim, 0, 0, -2], [3, K.aim | K.fire, 0, 0], [4, 0, 0, 0, 0]] },
  pull: { start: under, seconds: 2.4, view: [1.3, 0.25, 3.4], stunt: lip('hang'), steps: [[0, 0, 0, 0], [0.8, 0, 0, 1], [1.7, 0, 0, 0]] },
  leap: { start: [0, 20 - HANG, -OFF], yaw: 0, seconds: 3, view: [1.5, 0.3, 5], stunt: { ...lip('hang'), on: 0, face: Math.PI }, steps: [[0, 0, 0, 0], [0.7, K.jump, 0, 1], [0.8, 0, 0, 0]] },
  catch: { start: [0, 20, 3], seconds: 2.9, view: [1.5, 0.2, 5], steps: [[0, 0, 0, 1], [0.6, K.jump, 0, 1], [0.7, 0, 0, 1], [1.34, 0, 0, 0]] },
  climb: { start: [20, 20, -2.2], seconds: 5, view: [0.8, 0.25, 3.3], steps: [[0, 0, 0, 1], [1.8, 0, 0, 0], [2.3, 0, 0, 1], [4.6, 0, 0, 0]] },
  squeeze: { start: [37.4, 20, 0], yaw: -Math.PI / 2, seconds: 5, view: [0.15, 0.2, 3.4], steps: [[0, 0, 0, 1]] },
  swept: { start: [60, 19, 10], seconds: 4.2, view: [1.2, 0.5, 3.8], sweep: true, steps: [[0, 0, 0, 0]] },
  skid: { start: [80, 20, 4], seconds: 4, view: [1.2, 0.3, 3.6], weapon: 'pistol', steps: [[0, 0, 0, 0], [1.6, K.aim, 0, 0, 0.6], [2.6, K.aim | K.fire, 0, 0, -0.6]] },
  carry: { start: [80, 20, 8], seconds: 4.6, view: [0.9, 0.25, 3.4], steps: [[0, 0, 0, 0], [0.7, 0, 0, 1], [1.9, 0, 0, 0], [2.6, 0, 0, 0]], host: (p, t) => { if (t < 3.5) p.holding = 'bottle'; else delete p.holding; if (t > 2.4 && t < 3.5) p.arming = true; else delete p.arming; } },
  hooked: { start: [80, 20, 8], seconds: 4.4, view: [1.35, 0.25, 3.4], weapon: 'pistol', rope: [80, 20, -10], steps: [[0, 0, 0, 0], [2.4, K.aim, 0, 0], [3.4, 0, 0, 0]], host: (p, t) => { if (t < 0.5) return; p.hooked = 5; p.velocity[0] = 0; p.velocity[2] = -2.2; } },
  drag: { start: [80, 20, -6], seconds: 4.4, view: [1.35, 0.4, 3.8], weapon: 'pistol', drag: true, steps: [[0, 0, 0, 0], [0.4, 0, 0, -1], [2.6, K.aim, 0, -1]] },
  jump: { start: [80, 20, 0], seconds: 2.0, view: [1.2, 0.15, 3.4], steps: [[0, 0, 0, 0], [0.4, K.jump, 0, 0], [0.5, 0, 0, 0]] },
  reverse: { start: [80, 20, 0], seconds: 3.2, view: [1.2, 0.15, 3.6], steps: [[0, 0, 0, 1], [1.2, 0, 0, -1], [2.4, 0, 0, 0]] },
  floored: { start: [80, 20, 0], seconds: 3, view: [1.2, 0.3, 3.8], steps: [[0, 0, 0, 0]], host: (p, t) => { if (Math.abs(t - 0.5) < 0.017) p.floored = 24; } },
  held: { start: [0, 20 - HANG - 0.3, -4 + OFF], seconds: 4.9, view: [1.35, 0.45, 4.4], stunt: lip('held', { with: 1 }), other: { stunt: lip('grip', { face: Math.PI, with: 0 }), lifts: 2.6 }, steps: [[0, 0, 0, 0]] },
};

function load(folder: string, who: string) {
  const info = JSON.parse(readFileSync(`${folder}/${who}.json`, 'utf8')), raw = gunzipSync(readFileSync(`${folder}/${who}.bin.gz`)), blob = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer, wear = new Set(info.groups.map((g: string, i: number) => ['body', 'hat', 'shoes', 'pack', 'holster', 'hairfar'].includes(g) ? i : -1));
  return info.kinds.filter((k: { name: string }) => k.name !== 'glass' && k.name !== 'brow').map((k: Record<string, number> & { levels: [number, number][][]; name: string }) => {
    const n = k.vertices, parts = k.levels.flatMap((g, i) => wear.has(i) && g[k.name === 'hair' ? 2 : 1][1] ? [new Uint32Array(blob, g[k.name === 'hair' ? 2 : 1][0], g[k.name === 'hair' ? 2 : 1][1])] : []), tri = new Uint32Array(parts.reduce((s, p) => s + p.length, 0)); let at = 0; for (const p of parts) { tri.set(p, at); at += p.length; }
    return { p: new Float32Array(blob, k.position, n * 3), w: new Uint8Array(blob, k.skinWeight, n * 4), j: new Uint8Array(blob, k.skinIndex, n * 4), c: new Uint8Array(blob, k.color, n * 4), tri };
  }) as { p: Float32Array; w: Uint8Array; j: Uint8Array; c: Uint8Array; tri: Uint32Array }[];
}
type Matrix = (x: number, y: number, z: number) => [number, number, number];
/** One picture: triangles with a depth buffer, one lamp from the upper left behind the lens. */
export class Picture {
  /** Which garment each point of the picture shows: whatever `now` was when it was drawn. */
  readonly tag: Uint8Array; now = 0;
  rgb: Uint8Array; private depth: Float32Array; readonly w: number; readonly h: number; private eye: Vec3; private f: Vec3; private r: Vec3; private u: Vec3; private lens: number;
  constructor(w: number, h: number, at: Vec3, view: Scene['view']) {
    this.w = w; this.h = h; this.rgb = new Uint8Array(w * h * 3).fill(58); this.tag = new Uint8Array(w * h); this.depth = new Float32Array(w * h).fill(1e9); const [yaw, up, far] = view, c = Math.cos(up), d: Vec3 = [Math.sin(yaw) * c, Math.sin(up), Math.cos(yaw) * c];
    this.eye = [at[0] + d[0] * far, at[1] + d[1] * far, at[2] + d[2] * far]; this.f = [-d[0], -d[1], -d[2]]; this.r = [Math.cos(yaw), 0, -Math.sin(yaw)]; const [r, f] = [this.r, this.f]; this.u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]]; this.lens = h * 1.25;
  }
  project(p: ArrayLike<number>, o = 0): [number, number, number] { const x = p[o] - this.eye[0], y = p[o + 1] - this.eye[1], z = p[o + 2] - this.eye[2], d = x * this.f[0] + y * this.f[1] + z * this.f[2], k = this.lens / Math.max(d, 0.05); return [this.w / 2 + (x * this.r[0] + y * this.r[1] + z * this.r[2]) * k, this.h / 2 - (x * this.u[0] + y * this.u[1] + z * this.u[2]) * k, d]; }
  /** The same with light per pixel, from the upper left behind the lens and a weaker one from the right. */
  soft(v: Float32Array, n: Float32Array, c: Uint8Array, a: number, b: number, d: number, inside = false) {
    const A = this.project(v, a * 3), B_ = this.project(v, b * 3), C = this.project(v, d * 3), area = (B_[0] - A[0]) * (C[1] - A[1]) - (B_[1] - A[1]) * (C[0] - A[0]); if (Math.abs(area) < 1e-6 || Math.min(A[2], B_[2], C[2]) < 0.1) return;
    const x0 = Math.max(0, Math.floor(Math.min(A[0], B_[0], C[0]))), x1 = Math.min(this.w - 1, Math.ceil(Math.max(A[0], B_[0], C[0]))), y0 = Math.max(0, Math.floor(Math.min(A[1], B_[1], C[1]))), y1 = Math.min(this.h - 1, Math.ceil(Math.max(A[1], B_[1], C[1]))), { f, r } = this;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const e = ((B_[0] - x) * (C[1] - y) - (B_[1] - y) * (C[0] - x)) / area, g = ((C[0] - x) * (A[1] - y) - (C[1] - y) * (A[0] - x)) / area, q = 1 - e - g; if (e < 0 || g < 0 || q < 0) continue; const z = e * A[2] + g * B_[2] + q * C[2], o = y * this.w + x; if (z >= this.depth[o]) continue; this.depth[o] = z; this.tag[o] = this.now;
      let nx = e * n[a * 3] + g * n[b * 3] + q * n[d * 3], ny = e * n[a * 3 + 1] + g * n[b * 3 + 1] + q * n[d * 3 + 1], nz = e * n[a * 3 + 2] + g * n[b * 3 + 2] + q * n[d * 3 + 2]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const back = nx * f[0] + ny * f[1] + nz * f[2] > 0.15; if (back) { nx = -nx; ny = -ny; nz = -nz; } if (inside && back) { this.rgb[o * 3] = 255; this.rgb[o * 3 + 1] = this.rgb[o * 3 + 2] = 30; this.tag[o] = 255; continue; }
      const side = nx * r[0] + nz * r[2], front = -(nx * f[0] + ny * f[1] + nz * f[2]), key = Math.max(0, ny * 0.45 - side * 0.72 + front * 0.52), fill = Math.max(0, side * 0.7 + ny * 0.2 + front * 0.3), ao = (e * c[a * 4 + 3] + g * c[b * 4 + 3] + q * c[d * 4 + 3]) / 255, lit = (0.16 + fill * 0.22) * (0.25 + 0.75 * ao) + key * 1.05 * (0.6 + 0.4 * ao);
      for (let k = 0; k < 3; k++) { const base = ((e * c[a * 4 + k] + g * c[b * 4 + k] + q * c[d * 4 + k]) / 255) ** 2.2 * 0.9 + 0.02; this.rgb[o * 3 + k] = Math.min(255, 255 * (base * lit * 1.5) ** (1 / 2.2)); }
    }
  }
  /** A flat piece of the set in tiles of half a metre, so that one behind the lens does not take the rest with it, and the eye has something to measure by. */
  sheet(v: Float32Array, a: number, b: number, c: number, d: number) {
    const far = (p: number, q: number) => Math.hypot(v[p] - v[q], v[p + 1] - v[q + 1], v[p + 2] - v[q + 2]), n = Math.max(1, Math.round(far(a, b) * 2)), m = Math.max(1, Math.round(far(a, d) * 2)), t = new Float32Array(12);
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].forEach(([x, y], k) => { for (let r = 0; r < 3; r++) { const u = x / n, w = y / m; t[k * 3 + r] = (v[a + r] * (1 - u) + v[b + r] * u) * (1 - w) + (v[d + r] * (1 - u) + v[c + r] * u) * w; } }); const e = (i + j) % 2 ? 122 : 108; this.triangle(t, 0, 3, 6, e, e - 3, e - 10); this.triangle(t, 0, 6, 9, e, e - 3, e - 10); }
  }
  triangle(v: Float32Array, a: number, b: number, c: number, red: number, green: number, blue: number) {
    const A = this.project(v, a), B_ = this.project(v, b), C = this.project(v, c); if (A[2] < 0.1 || B_[2] < 0.1 || C[2] < 0.1) return;
    const area = (B_[0] - A[0]) * (C[1] - A[1]) - (B_[1] - A[1]) * (C[0] - A[0]); if (Math.abs(area) < 1e-6) return;
    const ux = v[b] - v[a], uy = v[b + 1] - v[a + 1], uz = v[b + 2] - v[a + 2], wx = v[c] - v[a], wy = v[c + 1] - v[a + 1], wz = v[c + 2] - v[a + 2]; let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const facing = -(nx * this.f[0] + ny * this.f[1] + nz * this.f[2]), s = facing < 0 ? -1 : 1, lit = 0.35 + 0.65 * Math.max(0, s * (ny * 0.6 - (nx * this.f[0] + nz * this.f[2]) * 0.55 - (nx * this.r[0] + nz * this.r[2]) * 0.5)), x0 = Math.max(0, Math.floor(Math.min(A[0], B_[0], C[0]))), x1 = Math.min(this.w - 1, Math.ceil(Math.max(A[0], B_[0], C[0]))), y0 = Math.max(0, Math.floor(Math.min(A[1], B_[1], C[1]))), y1 = Math.min(this.h - 1, Math.ceil(Math.max(A[1], B_[1], C[1])));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const e = ((B_[0] - x) * (C[1] - y) - (B_[1] - y) * (C[0] - x)) / area, g = ((C[0] - x) * (A[1] - y) - (C[1] - y) * (A[0] - x)) / area, q = 1 - e - g; if (e < 0 || g < 0 || q < 0) continue; const z = e * A[2] + g * B_[2] + q * C[2], o = y * this.w + x; if (z >= this.depth[o]) continue; this.depth[o] = z; this.rgb[o * 3] = Math.min(255, red * lit); this.rgb[o * 3 + 1] = Math.min(255, green * lit); this.rgb[o * 3 + 2] = Math.min(255, blue * lit); }
  }
}
const CUBE = [0, 1, 3, 0, 3, 2, 4, 6, 7, 4, 7, 5, 0, 4, 5, 0, 5, 1, 2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3];

export function run(name: string, o: { folder: string; size: number; every: number; who?: string; view?: string }) {
  const scene = SCENES[name], { folder } = o, info = JSON.parse(readFileSync(`${folder}/motion.json`, 'utf8')), bin = readFileSync(`${folder}/motion.bin`), motion: Motion = { ...played(folder), frames: new Int16Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength)), clips: Object.fromEntries((info.clips as Clip[]).map((c) => [c.name, c])), parent: info.parents, rest: Float32Array.from(info.rest.flat()), tips: info.tips };
  const rig = new Rig(motion, grips(JSON.parse(readFileSync(`${folder}/grips.json`, 'utf8')))), c = new Course(structuredClone(course)); c.state.starts[5] = name === 'skid' ? 12 : 0; if (scene.sweep) c.state.sweeps.push({ on: 2, at: 12, radius: 99 });
  const world = { course: c, groundHeight: (x: number, z: number, max = 1e9) => { const y = c.top(x, z, max); return Number.isFinite(y) ? y : -50; } } as unknown as MovementWorld;
  const fresh = (id: number, at: Vec3, stunt?: Stunt): PlayerState => ({ id, character: 'raghav', position: [...at], velocity: [0, 0, 0], yaw: scene.yaw ?? 0, pitch: 0, stance: 'stand', health: 100, weapon: scene.weapon ?? 'carbine', ammo: 30, reserve: 90, reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion(), ...(stunt && { stunt: { ...stunt } }) });
  const cast = [{ p: fresh(0, scene.start, scene.stunt), who: o.who ?? 'raghav' }, ...(scene.other ? [{ p: fresh(1, [0, 20, -4.35], scene.other.stunt), who: 'mohit' }] : []), ...(scene.drag ? [{ p: { ...fresh(1, [80, 20, -7]), stance: 'downed' as const, health: 0, draggedBy: 0 }, who: 'mohit' }] : [])].map((x) => ({ ...x, before: [...x.p.position] as Vec3, a: new Animator(rig), s: { state: x.p, position: [...x.p.position], yaw: x.p.yaw, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false } as Shown, body: load(folder, x.who), last: new Float32Array(BONES * 3), older: new Float32Array(BONES * 3), turn: new Float32Array(BONES * 4), held: {} as Record<string, [number, number]> }));
  const dt = 1 / 60, tiles: Picture[] = []; let yaw = scene.yaw ?? 0, miss = 0, missAt = 0, slip = 0, slipAt = 0, pop = 0, popAt = 0, popJoint = 0, spin = 0, spinAt = 0, spinJoint = 0, hold = 0, grip = 0; const kinds = new Set<string>(), view = scene.view.map((v, i) => typeof o.view === 'string' ? Number(o.view.split(',')[i] ?? v) : v) as Scene['view'];
  for (let f = 0; f * dt < scene.seconds; f++) {
    const t = f * dt, step = scene.steps.filter((q) => q[0] <= t).pop()!; yaw += (step[4] ?? 0) * dt; if (scene.other) yaw = cast[0].p.yaw;
    if (f % 2 === 0) for (const x of cast) {
      x.before = [...x.p.position]; const lifts = scene.other?.lifts, due = lifts !== undefined && Math.abs(t - lifts) < dt / 2; if (due && x.p.id === 0) x.p = { ...x.p, stunt: { ...x.p.stunt!, kind: 'lift', t: 0, n: hands.LIFT } }; if (lifts !== undefined && x.p.id === 1 && t > lifts + hands.LIFT / 30) x.p = { ...x.p, stunt: undefined };
      if (!x.p.id) scene.host?.(x.p, t); if (scene.drag) { const [me, him] = cast; if (!x.p.id) { if (t > 0.4) me.p.dragging = 1; } else { const dx = me.p.position[0] - him.p.position[0], dz = me.p.position[2] - him.p.position[2], d = Math.hypot(dx, dz), pull = Math.min(4, Math.max(0, d - 0.95) * 30) / Math.max(0.01, d); him.p.velocity[0] = dx * pull; him.p.velocity[2] = dz * pull; } }
      c.now = (x.p.clock ?? 0) + 1; x.p = stepMovement(x.p, { seq: f, moveX: x.p.id ? 0 : step[2], moveY: x.p.id ? 0 : step[3], yaw: x.p.id ? Math.PI : yaw, pitch: 0, buttons: x.p.id ? K.use : step[1], weaponSlot: 0 }, world);
      if (x.p.id === 0 && x.p.stunt) kinds.add(x.p.stunt.kind);
    }
    const k = f % 2 ? 1 : 0.5;
    for (const x of cast) {
      const { a, s, p, before } = x; s.state = p; for (let i = 0; i < 3; i++) s.position[i] = before[i] + (p.position[i] - before[i]) * k; s.yaw = p.id ? Math.PI : yaw; s.zoom += ((p.aiming ? 1 : 0) - s.zoom) * 0.2; if (step[1] & K.fire && f % 14 === 0 && !p.id) a.shot(0.02);
      s.other = scene.rope ?? (scene.drag ? cast[1 - p.id].s.position : null); if (x.held.arm && !p.arming && !p.holding) a.toss(); x.held.arm = p.arming ? [1, 1] : undefined!;
      if (p.stunt?.kind === 'grip') { const q = cast[0].p.stunt; s.lifting = q?.kind === 'lift' ? Math.min(1, q.t / q.n) : 0; }
      a.update(dt, s, world as never, null); const cy = Math.cos(a.yaw), sy = Math.sin(a.yaw);
      if (f > 6) for (let j = 0; j < 30; j++) {
        const P = [s.position[0] + a.pose.p[j * 3] * cy + a.pose.p[j * 3 + 2] * sy, s.position[1] + a.pose.p[j * 3 + 1], s.position[2] - a.pose.p[j * 3] * sy + a.pose.p[j * 3 + 2] * cy]; if (P.some((v) => !Number.isFinite(v))) throw new Error(`${name}: joint ${j} is not a number at ${t.toFixed(2)}`);
        let jerk = 0; for (let n = 0; n < 3; n++) { jerk = Math.max(jerk, Math.abs(P[n] - 2 * x.last[j * 3 + n] + x.older[j * 3 + n])); x.older[j * 3 + n] = x.last[j * 3 + n]; x.last[j * 3 + n] = P[n]; } if (f > 9 && jerk > pop) { pop = jerk; popAt = t; popJoint = j; }
        const l = a.pose.local, d = Math.abs(l[j * 4] * x.turn[j * 4] + l[j * 4 + 1] * x.turn[j * 4 + 1] + l[j * 4 + 2] * x.turn[j * 4 + 2] + l[j * 4 + 3] * x.turn[j * 4 + 3]), w = 2 * Math.acos(Math.min(1, d)) / dt; if (f > 9 && w > spin) { spin = w; spinAt = t; spinJoint = j; } for (let n = 0; n < 4; n++) x.turn[j * 4 + n] = l[j * 4 + n];
      }
      // Hands that hold on: how far the middle of the fist is from the lip.
      if (p.stunt?.kind === 'hang' && a.stunts && p.stunt.t > 8) for (const S of ['L', 'R'] as const) if (a.stunts.holds(S)) { const h = B[`hand${S}`], g = rig.grip[S], q = a.pose.q.subarray(h * 4, h * 4 + 4), tx = 2 * (q[1] * g[2] - q[2] * g[1]), ty = 2 * (q[2] * g[0] - q[0] * g[2]), tz = 2 * (q[0] * g[1] - q[1] * g[0]), y = g[1] + q[3] * ty + q[2] * tx - q[0] * tz + a.pose.p[h * 3 + 1], z = g[2] + q[3] * tz + q[0] * ty - q[1] * tx + a.pose.p[h * 3 + 2], d = Math.hypot(y - HANG, z + OFF); hold++; miss = Math.max(miss, d); if (d === miss) missAt = t; const w = s.position[0] + a.pose.p[h * 3] * cy + a.pose.p[h * 3 + 2] * sy, was = x.held[S]; if (was && was[0] === f - 1) { const v = Math.abs(w - was[1]) / dt; if (v > slip) { slip = v; slipAt = t; } } x.held[S] = [f, w]; }
    }
    if (scene.other && cast[0].p.stunt?.kind === 'held' && f > 40) { const w = cast.map((x) => { const cy = Math.cos(x.a.yaw), sy = Math.sin(x.a.yaw), h = B.handL * 3, q = x.a.pose.p; return [x.s.position[0] + q[h] * cy + q[h + 2] * sy, x.s.position[1] + q[h + 1], x.s.position[2] - q[h] * sy + q[h + 2] * cy]; }); grip = Math.max(grip, Math.hypot(w[0][0] - w[1][0], w[0][1] - w[1][1], w[0][2] - w[1][2])); }
    if (o.size && f % o.every === 0 && t > 0.05) {
      const s = cast[0].s, pic = new Picture(o.size, Math.round(o.size * 1.25), [s.position[0], s.position[1] + (scene.other ? 1.7 : 1.05), s.position[2]], view), box = new Float32Array(24); tiles.push(pic);
      c.def.pieces!.forEach((piece, i) => { if (Math.abs(piece.at[0] - s.position[0]) > 9) return; const pose = c.poseAt(i, cast[0].p.clock ?? 0); for (const b of piece.blocks) { for (let n = 0; n < 8; n++) { const l = [b.at[0] + (n & 4 ? 1 : -1) * b.half[0], b.at[1] + (n & 2 ? 1 : -1) * b.half[1], b.at[2] + (n & 1 ? 1 : -1) * b.half[2]]; for (let r = 0; r < 3; r++) box[n * 3 + r] = pose.r[r] * l[0] + pose.r[r + 3] * l[1] + pose.r[r + 6] * l[2] + pose.p[r]; }
        if (name === 'squeeze' && b.at[2] > 0.3) continue; for (let n = 0; n < 36; n += 6) pic.sheet(box, CUBE[n] * 3, CUBE[n + 1] * 3, CUBE[n + 2] * 3, CUBE[n + 5] * 3); } });
      for (const x of cast) draw(pic, x, rig);
    }
  }
  const cols = Math.max(1, Math.min(tiles.length, 10)), rows = Math.ceil(tiles.length / cols), W = tiles[0]?.w ?? 0, H = tiles[0]?.h ?? 0, pixels = Buffer.alloc(cols * W * rows * H * 3); tiles.forEach((p, i) => { const x = (i % cols) * W, y = Math.floor(i / cols) * H; for (let r = 0; r < H; r++) pixels.set(p.rgb.subarray(r * W * 3, (r + 1) * W * 3), ((y + r) * cols * W + x) * 3); });
  const joint = (n: number) => Object.keys(B).find((q) => B[q as keyof typeof B] === n);
  const faults = [[hold && miss > 0.03, `a hand is ${(miss * 100).toFixed(1)} cm off the lip at ${missAt.toFixed(2)} s`], [hold && slip > 0.12, `a hand that holds slips at ${(slip * 100).toFixed(0)} cm/s at ${slipAt.toFixed(2)} s`], [grip > 0.17, `the hands of the two are ${(grip * 100).toFixed(0)} cm apart`], [pop > 0.45, `${Object.keys(B).find((q) => B[q as keyof typeof B] === popJoint)} jumps ${(pop * 100).toFixed(0)} cm in one frame at ${popAt.toFixed(2)} s`]].filter(([bad]) => bad).map(([, text]) => `${name}: ${text}`);
  return { faults, width: cols * W, height: rows * H, pixels, row: { scene: name, went: [...kinds].join(' '), 'hand off lip cm': hold ? +(miss * 100).toFixed(1) : '', 'at ': hold ? +missAt.toFixed(2) : '', 'hand slips cm/s': hold ? +(slip * 100).toFixed(0) : '', 'at  ': hold ? +slipAt.toFixed(2) : '', 'wrists apart cm': grip ? +(grip * 100).toFixed(1) : '', 'biggest jump cm': +(pop * 100).toFixed(1), at: +popAt.toFixed(2), joint: joint(popJoint), 'fastest turn rad/s': +spin.toFixed(0), when: +spinAt.toFixed(2), bone: joint(spinJoint) } };
}
function draw(pic: Picture, x: { a: Animator; s: Shown; body: ReturnType<typeof load> }, rig: Rig) {
  const m = new Float32Array(BONES * 16), cy = Math.cos(x.a.yaw), sy = Math.sin(x.a.yaw), P = x.s.position; rig.write(x.a.pose, m); const place: Matrix = (a, b, c) => [P[0] + a * cy + c * sy, P[1] + b, P[2] - a * sy + c * cy];
  for (const k of x.body) {
    const v = new Float32Array(k.p.length), done = new Uint8Array(k.p.length / 3);
    for (const i of k.tri) { if (done[i]) continue; done[i] = 1; let a = 0, b = 0, c = 0; const [px, py, pz] = k.p.subarray(i * 3, i * 3 + 3); for (let n = 0; n < 4; n++) { const w = k.w[i * 4 + n] / 255; if (!w) continue; const o = k.j[i * 4 + n] * 16; a += w * (m[o] * px + m[o + 4] * py + m[o + 8] * pz + m[o + 12]); b += w * (m[o + 1] * px + m[o + 5] * py + m[o + 9] * pz + m[o + 13]); c += w * (m[o + 2] * px + m[o + 6] * py + m[o + 10] * pz + m[o + 14]); } v.set(place(a, b, c), i * 3); }
    for (let i = 0; i < k.tri.length; i += 3) { const a = k.tri[i]; pic.triangle(v, a * 3, k.tri[i + 1] * 3, k.tri[i + 2] * 3, 30 + k.c[a * 4] * 1.1, 30 + k.c[a * 4 + 1] * 1.1, 30 + k.c[a * 4 + 2] * 1.1); }
  }
}

type Ready = { pose: Pose; rig: Rig; s: Shown; bends: number[]; groups: string[]; kinds: { name: string; v: Float32Array; w: Float32Array; c: Uint8Array; /** On the sheet, and layer, stubble and so on as the shader gets them. */ uv: Float32Array; x: Uint8Array; levels: Uint32Array[][] }[] };
const ready = new Map<string, Ready>();
/** Somebody in a pose of play, every point in the world. Kept, because it is asked for many times. */
export interface Mask { face: ArrayLike<number>; /** Radians: to his left, up. */ eyes: [number, number] }
/** A hand somewhere else than the game has it: metres from the chest joint, to his right, up and back; then 1 for the right hand. To try clothes on. */
export type Reach = [number, number, number, number?];
export function posed(folder: string, who: string, pose: string, mask?: Mask, hand?: Reach): Ready {
  const key = `${folder} ${who} ${pose} ${mask ? Array.from(mask.face, (x) => x.toFixed(2)).join() + mask.eyes.map((x) => x.toFixed(2)).join() : ''}${hand?.join() ?? ''}`, old = ready.get(key); if (old) return old;
  // crawl0 to crawl100: so many pictures later, to see the whole movement.
  const info = JSON.parse(readFileSync(`${folder}/motion.json`, 'utf8')), bin = readFileSync(`${folder}/motion.bin`), motion: Motion = { ...played(folder), frames: new Int16Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength)), clips: Object.fromEntries((info.clips as Clip[]).map((c) => [c.name, c])), parent: info.parents, rest: Float32Array.from(info.rest.flat()), tips: info.tips };
  const rig = new Rig(motion, grips(JSON.parse(readFileSync(`${folder}/grips.json`, 'utf8')))), a = new Animator(rig), aim = pose === 'aim' || pose === 'downedAim', easy = /^(ease|stroll|jog|shape)/.test(pose), run_ = pose === 'run' || /^(stroll|jog)/.test(pose) || pose.startsWith('crawl'), low = pose.startsWith('crawl') || pose.startsWith('downed'), long = 96 + Number(pose.replace(/\D/g, '')), flat: MovementWorld = { groundHeight: () => 0 };
  let p: PlayerState = { id: 0, character: 'raghav', position: [0, 0, 0], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'carbine', ammo: 30, reserve: 90, reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion() }; const s: Shown = { state: p, position: [0, 0, 0], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false };
  if (easy) { p = { ...p, unarmed: true }; s.lowered = !pose.startsWith('jog'); s.safe = true; }
  if (low) p = { ...p, stance: 'downed', health: 0, weapon: 'pistol' };
  for (let f = 0; f < long; f++) { if (f % 2 === 0) p = stepMovement(p, { seq: f, moveX: 0, moveY: run_ ? 1 : 0, yaw: 0, pitch: 0, buttons: aim ? K.aim : 0, weaponSlot: 0 }, flat); if (easy) p.unarmed = true; s.state = p; s.position = [...p.position]; s.zoom = aim ? 1 : 0; a.update(1 / 60, s, flat as never, null); }
  if (hand) {
    const S = hand[3] ? 'R' : 'L', s_ = hand[3] ? 1 : -1, v = new Float32Array(3), P = a.pose.p, c = B.chest * 3, up = B[`upperarm${S}`]; rotate(v, 0, a.pose.q, B.chest * 4, hand[0], hand[1], hand[2]); rig.reach(a.pose, up, B[`forearm${S}`], B[`hand${S}`], 'arm', S, P[c] + v[0], P[c + 1] + v[1], P[c + 2] + v[2], s_ * 0.42, -0.85, 0.28);
    // As the game does it: the top of the upper arm swings with it but does not twist.
    const u = rig.bone[`upper${S}`], l = a.pose.local, o = up * 4, w0 = l[o] * u[0] + l[o + 1] * u[1] + l[o + 2] * u[2], q = new Float32Array(4); qaxis(q, 0, u[0], u[1], u[2], -2 * Math.atan2(w0, l[o + 3])); qmul(l, B[`rootarm${S}`] * 4, l, o, q, 0);
    // Whatever hangs from this arm goes along. Children have higher numbers, except thumbs and the old finger bones.
    const below = (b: number): boolean => { for (let k = b; k >= 0; k = rig.parent[k]) if (k === B[`hand${S}`]) return true; return false; }; for (let n = 0; n < 2; n++) for (let b = 0; b < BONES; b++) if (below(b) || b === B[`rootarm${S}`] || b === B[`twist${S}`]) rig.joint(a.pose, b);
  }
  // shape-fist and so on: one of the hands from hands.ts, on an arm that hangs.
  if (pose.startsWith('shape-')) for (const S of ['L', 'R'] as const) FINGERS[S].forEach((b, i) => { a.pose.local.set(shapes(rig)[S][pose.slice(6) as HandShape].subarray(i * 4, i * 4 + 4), b * 4); rig.joint(a.pose, b); });
  if (mask) for (const e of [B.eyeL, B.eyeR]) { qeuler(a.pose.local, e * 4, mask.eyes[0], mask.eyes[1], 0); rig.joint(a.pose, e); }
  const out = dressed(folder, who, rig, a, s, mask); ready.set(key, out); return out;
}
const read = new Map<string, { j: any; blob: ArrayBuffer }>();
/** Every point of him in the world, in the pose the animator has just made. */
export function dressed(folder: string, who: string, rig: Rig, a: Animator, s: Shown, mask?: Mask): Ready {
  const m = new Float32Array(BONES * 16), cy = Math.cos(a.yaw), sy = Math.sin(a.yaw); rig.write(a.pose, m);
  let file = read.get(who); if (!file) { const raw = gunzipSync(readFileSync(`${folder}/${who}.bin.gz`)); read.set(who, file = { j: JSON.parse(readFileSync(`${folder}/${who}.json`, 'utf8')), blob: raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer }); }
  const { j, blob } = file, bends = [a.folds[0], a.folds[1], a.folds[2], a.folds[3], 1], kinds: Ready['kinds'] = [];
  for (const k of j.kinds) {
    if (k.name === 'glass' || (k.name === 'brow' && !mask)) continue;
    const n = k.vertices, P = new Float32Array(blob, k.position, n * 3), N = new Int8Array(blob, k.normal, n * 4), W = new Uint8Array(blob, k.skinWeight, n * 4), J_ = new Uint8Array(blob, k.skinIndex, n * 4), v = new Float32Array(n * 3), w = new Float32Array(n * 3), folds = (k.name === 'cloth' || (mask && k.name !== 'limb')) && k.morphs, much = k.name === 'cloth' ? bends : Array.from(mask?.face ?? []), morph = folds ? new Int16Array(blob, k.morph, n * k.morphs * 3) : null, slope = folds && k.slope >= 0 ? new Int8Array(blob, k.slope, n * k.morphs * 3) : null, d = j.morphRange / 32767, e = j.slopeRange / 127;
    for (let i = 0; i < n; i++) {
      const o = i * 3; let x = P[o], y = P[o + 1], z = P[o + 2], nx = N[i * 4] / 127, ny = N[i * 4 + 1] / 127, nz = N[i * 4 + 2] / 127;
      if (morph) for (let t = 0; t < Math.min(k.morphs, much.length); t++) { const b = much[t]; if (!b) continue; const q = (t * n + i) * 3; x += morph[q] * d * b; y += morph[q + 1] * d * b; z += morph[q + 2] * d * b; if (slope) { nx += slope[q] * e * b; ny += slope[q + 1] * e * b; nz += slope[q + 2] * e * b; } }
      let X = 0, Y = 0, Z = 0, U = 0, V = 0, R = 0; for (let t = 0; t < 4; t++) { const g = W[i * 4 + t] / 255; if (!g) continue; const b = J_[i * 4 + t] * 16; X += g * (m[b] * x + m[b + 4] * y + m[b + 8] * z + m[b + 12]); Y += g * (m[b + 1] * x + m[b + 5] * y + m[b + 9] * z + m[b + 13]); Z += g * (m[b + 2] * x + m[b + 6] * y + m[b + 10] * z + m[b + 14]); U += g * (m[b] * nx + m[b + 4] * ny + m[b + 8] * nz); V += g * (m[b + 1] * nx + m[b + 5] * ny + m[b + 9] * nz); R += g * (m[b + 2] * nx + m[b + 6] * ny + m[b + 10] * nz); }
      const l = Math.hypot(U, V, R) || 1; v[o] = s.position[0] + X * cy + Z * sy; v[o + 1] = s.position[1] + Y; v[o + 2] = s.position[2] - X * sy + Z * cy; w[o] = (U * cy + R * sy) / l; w[o + 1] = V / l; w[o + 2] = (-U * sy + R * cy) / l;
    }
    const c = new Uint8Array(blob, k.color, n * 4).slice();
    // The iris is painted by the game's shader. Here it is a dark disc, so that one sees where he looks.
    if (mask && k.name === 'skin') { const L = new Uint8Array(blob, k.extra, n * 4); for (let i = 0; i < n; i++) if (L[i * 4] === 14) { const e = (P[i * 3] < 0 ? B.eyeL : B.eyeR) * 3, x = P[i * 3] - rig.rest[e], y = P[i * 3 + 1] - rig.rest[e + 1], z = P[i * 3 + 2] - rig.rest[e + 2], off = Math.atan2(Math.hypot(x, y), -z), shade = off < 0.20 ? 8 : off < 0.46 ? 62 : 215; if (Math.hypot(x, y, z) < 0.016) c[i * 4] = c[i * 4 + 1] = c[i * 4 + 2] = shade; } }
    kinds.push({ name: k.name, v, w, c, uv: new Float32Array(blob, k.uv, n * 2), x: new Uint8Array(blob, k.extra, n * 4), levels: k.levels.map((g: [number, number][]) => g.map(([at, count]) => new Uint32Array(blob, at, count))) });
  }
  return { pose: a.pose, rig, s, bends, groups: j.groups as string[], kinds };
}
/** One picture of a dressed body in a pose of play, seen from `view` (yaw, up, metres): shape, baked shade and folds, without the weaves of the real shader. `level`: which level of detail. */
export function still(o: { folder: string; who: string; pose: string; view: string; size: number; level?: number; middle?: number; /** Looks at this joint instead. */ joint?: number; mask?: Mask; hand?: Reach; /** Paints red where one looks at the inside of cloth. */ inside?: boolean; /** Only these garments. */ only?: string[] }) {
  const r = posed(o.folder, o.who, o.pose, o.mask, o.hand), near = o.joint === undefined ? null : r.pose.p.subarray(o.joint * 3, o.joint * 3 + 3), at = near ? [r.s.position[0] + near[0], 0, r.s.position[2] + near[2]] : r.s.position, skip = new Set(['under', 'rig', 'extras']), pic = new Picture(o.size, Math.round(o.size * 1.25), [at[0], near ? near[1] : o.middle ?? 1.12, at[2]], o.view.split(',').map(Number) as Scene['view']);
  for (const k of r.kinds) r.groups.forEach((name, g) => { if (skip.has(name) || (o.only && !o.only.includes(name))) return; pic.now = g + 1; const t = k.levels[g][o.level ?? 0]; for (let i = 0; i < t.length; i += 3) pic.soft(k.v, k.w, k.c, t[i], t[i + 1], t[i + 2], !!o.inside && k.name === 'cloth'); });
  return { width: pic.w, height: pic.h, pixels: Buffer.from(pic.rgb), tag: pic.tag, groups: r.groups };
}
