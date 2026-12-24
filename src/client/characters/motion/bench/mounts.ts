// The rides of horses.ts through the army's own mounts.ts, with the horse's real clips, which are formulas and need no pack: this tries the patch, not the idea.
//   node --experimental-strip-types --no-warnings src/client/characters/motion/bench/mounts.ts          today, or MOTION=horse in a copy with the patch
import { asked } from './asked.ts';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { Ground } from '../feet.ts';
import { STAND } from '../horse.ts';
import { RIDES, type Ride } from './horses.ts';
import { HERE } from './today.ts';

const flat: Ground = () => 0, HOOF = [10, 17, 23, 27], LEG = [7, 14, 20, 24];
interface Clips { parents: number[]; rest: number[]; clips: { name: string; anim: string; seconds: number; loop: boolean; stride: number; count: number; frames: number[] }[] }
/** The army's stand-in data with the horse's skeleton and clips in it, packed as the pack does it. */
export async function stable(root: string) {
  const { backup } = await import(pathToFileURL(`${root}/src/client/characters/army/standin.ts`).href), data = backup(), had = JSON.parse(execFileSync('python3', [fileURLToPath(new URL('./horse_clips.py', import.meta.url))], { encoding: 'utf8', maxBuffer: 1 << 27 })) as Clips, before = data.frames.length / 64, total = had.clips.reduce((n, c) => n + c.count, 0), words = new Uint32Array((before + total) * 64), raw = new Int16Array(words.buffer), pos = new Float32Array(words.buffer);
  words.set(data.frames); let at = before; for (const c of had.clips) { const clip = { ...c, layer: 'full', skeleton: 1, start: at, frames: undefined }; data.clip.set(c.name, clip); data.clips?.push(clip); for (let f = 0; f < c.count; f++, at++) { for (let i = 0; i < 120; i++) raw[at * 128 + i] = Math.round(Math.max(-1, Math.min(1, c.frames[f * 124 + i])) * 32767); for (let k = 0; k < 3; k++) pos[at * 64 + 60 + k] = c.frames[f * 124 + 120 + k]; } }
  data.frames = words; data.skeletons[1] = { parents: had.parents, rest: Float32Array.from(had.rest) }; return data;
}
export interface Hoofs { steps: number; slide: number; mean: number; float: number; sink: number; snap: number; stretch: number; saddle: number; miss: number; rows: number }
type J = { x: number; y: number; z: number; w: number };
export async function trot(root: string, r: Ride, data: unknown): Promise<Hoofs> {
  const { MountHorse, ...rest } = await import(pathToFileURL(`${root}/src/client/characters/army/mounts.ts`).href) as { MountHorse: new (d: unknown, seed: number, id: number) => any }, { standOn } = await import(pathToFileURL(`${root}/src/client/characters/motion/mount.ts`).href); void rest;
  const ground = r.ground ?? flat, horse = new MountHorse(data, 5, 1), world = { groundHeight: (x: number, z: number, max = 99) => ground(x, z, max) }, ctx = { world, level: { world }, environment: { wetness: 0 } }, dt = 1 / 60, R = horse.rest as J[], out: Hoofs = { steps: 0, slide: 0, mean: 0, float: 0, sink: 0, snap: 0, stretch: 0, saddle: 0, miss: 0, rows: 0 }, slides: number[] = [], open = [-1, -1, -1, -1], states: { p: number[]; yaw: number; v: number[] }[] = [];
  let x = 0, z = 0, yaw = 0; for (let n = 0; n <= r.seconds * 30 + 2; n++) { const [v, spin] = r.at(n / 30); yaw += spin / 30; const vx = -Math.sin(yaw) * v, vz = -Math.cos(yaw) * v; x += vx / 30; z += vz / 30; states.push({ p: [x, ground(x, z, 99), z], yaw, v: [vx, 0, vz] }); }
  const old = new Float32Array(12), joints: number[][] = []; standOn?.(ctx);
  for (let f = 0; f * dt < r.seconds; f++) {
    const at = (s: (typeof states)[0]) => ({ id: 1, kind: 'horse', position: s.p, rotation: [0, Math.sin(s.yaw / 2), 0, Math.cos(s.yaw / 2)], velocity: s.v, health: 1e4, occupants: [] }), a = states[f >> 1], b = states[(f >> 1) + 1]; horse.vehicle(at(b), at(a), (f & 1) / 2, dt, f, ctx);
    if (f > 60) out.miss = Math.max(out.miss, horse.hoofed?.miss ?? 0); const P = horse.positions as J[], Q = horse.rotations as J[], now = new Float32Array(12), flatJ: number[] = []; for (const j of [...LEG, ...LEG.map((l) => l + 1), ...LEG.map((l) => l + 2), ...HOOF, 30]) flatJ.push(P[j].x - horse.position[0], P[j].y, P[j].z - horse.position[2]); joints.push(flatJ); for (const v of horse.rows as Float32Array) out.rows = (Math.imul(out.rows, 31) + Math.round(v * 1e6)) | 0;
    HOOF.forEach((h, i) => { const q = Q[h], vx = STAND[i * 2] - R[h].x, vy = -R[h].y, vz = STAND[i * 2 + 1] - R[h].z, tx = 2 * (q.y * vz - q.z * vy), ty = 2 * (q.z * vx - q.x * vz), tz = 2 * (q.x * vy - q.y * vx); now[i * 3] = P[h].x + vx + q.w * tx + q.y * tz - q.z * ty; now[i * 3 + 1] = P[h].y + vy + q.w * ty + q.z * tx - q.x * tz; now[i * 3 + 2] = P[h].z + vz + q.w * tz + q.x * ty - q.y * tx; for (let k = 0; k < 3; k++) { const m = LEG[i] + k, len = (u: J, w: J) => Math.hypot(u.x - w.x, u.y - w.y, u.z - w.z); out.stretch = Math.max(out.stretch, Math.abs(len(P[m], P[m + 1]) - len(R[m], R[m + 1]))); } });
    if (f > 8) for (let i = 0; i < 4; i++) { const o = i * 3, high = now[o + 1] - ground(now[o], now[o + 2], now[o + 1] + 0.4), was = old[o + 1] - ground(old[o], old[o + 2], old[o + 1] + 0.4), d = Math.hypot(now[o] - old[o], now[o + 2] - old[o + 2]); out.sink = Math.max(out.sink, -high); if (high < 0.02 && was < 0.02) { if (open[i] < 0) { open[i] = slides.length; slides.push(0); } slides[open[i]] += d; } else open[i] = -1; }
    if (f > 9) { const l = joints.length; for (let j = 0; j < flatJ.length; j += 3) { const s = Math.hypot(...[0, 1, 2].map((k) => joints[l - 1][j + k] - 2 * joints[l - 2][j + k] + joints[l - 3][j + k])); if (j < 48) out.snap = Math.max(out.snap, s); else out.saddle = Math.max(out.saddle, s); } } old.set(now);
  }
  out.steps = slides.length; out.slide = Math.max(0, ...slides); out.mean = slides.reduce((a, b) => a + b, 0) / Math.max(1, slides.length); return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = process.argv[2] ?? HERE; let data; try { data = await stable(root); } catch (e) { console.log(`No clips: python3 with numpy is needed. Nothing was measured. ${(e as Error).message.split('\n')[0]}`); process.exit(1); }
  const cm = (n: number) => +(n * 100).toFixed(1), rows = []; for (const r of RIDES) { const v = await trot(root, r, data); rows.push({ ride: r.name, steps: v.steps, 'slide max': cm(v.slide), 'slide mean': cm(v.mean), sinks: cm(v.sink), 'leg jolt': cm(v.snap), 'saddle jolt': cm(v.saddle), 'bones grow': cm(v.stretch), 'hoof off its place': cm(v.miss), rows: v.rows }); } console.log(asked); console.table(rows);
}
