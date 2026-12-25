// He stands on the bed of a truck that sets off, turns, brakes and jumps: do his feet stay with it, how far do they go, does he sway and catch himself? No browser.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/deck.ts [--rows]
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gait } from '../../../src/shared/gait.ts';
import { newMotion } from '../../../src/shared/movement.ts';
import { Animator, type Shown } from '../../../src/client/characters/players/animator.ts';
import { B, grips } from '../../../src/client/characters/players/data.ts';
import { Rig } from '../../../src/client/characters/players/skeleton.ts';

const from = fileURLToPath(new URL('../../../assets/built/characters/players/', import.meta.url)), deg = 180 / Math.PI;
/** Until when, metres a second squared forwards, radians a second it turns, radians its nose goes up. */
export const RIDE: [number, string, number, number, number][] = [[2, 'stands', 0, 0, 0], [6, 'sets off', 4, 0, 0], [8, 'drives', 0, 0, 0], [10, 'left', 0, 0.6, 0], [12, 'right', 0, -0.6, 0], [14, 'drives', 0, 0, 0], [16, 'brakes', -7.5, 0, 0], [18, 'stands', 0, 0, 0], [20, 'on a slope', 0, 0, 0.2]];
export interface Beat { t: number; leg: string; v: number; hips: number; lean: number; aside: number; drop: number; down: boolean[]; /** Right and back in the frame of the truck, metres from his place. */ feet: [number, number][]; knees: number[]; body: number }
export function ride(rate = 60, facing = 0, aims = false, legs = RIDE): Beat[] {
  const read = (n: string) => readFileSync(from + n), ints = (n: string) => { const b = read(n); return new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, json = (n: string) => JSON.parse(read(n).toString()), info = json('motion.json'), had = gait.on; gait.on = true;
  const rig = new Rig({ moves: { info: json('moves.json'), bin: ints('moves.bin') }, frames: ints('motion.bin'), clips: Object.fromEntries(info.clips.map((c: { name: string }) => [c.name, c])), parent: info.parents, rest: Float32Array.from(info.rest.flat()), tips: info.tips }, grips(json('grips.json'))), a = new Animator(rig), place = [-0.45, 0.72, 1.35], out: Beat[] = [];
  const state = { id: 0, weapon: 'carbine', stance: 'stand', health: 100, velocity: [0, 0, 0], position: [0, 0, 0], motion: newMotion(), vehicle: 1, aiming: aims } as unknown as Shown['state'], shown = { state, position: [...place], yaw: facing, pitch: 0, zoom: aims ? 1 : 0, shoulder: 1, seat: { pose: 'stand', hands: [[0, 0, 0], [0, 0, 0]], feet: [[0, 0, 0], [0, 0, 0]], drives: false, window: 0, recline: 0 }, helping: false, lowered: false, safe: !aims, cold: false, friend: null, watched: false } as unknown as Shown;
  // The truck as the game has it, thirty times a second; the picture lies between two of those.
  interface Car { p: number[]; yaw: number; v: number; nose: number; leg: string } const now: Car = { p: [0, 0, 0], yaw: 0, v: 0, nose: 0, leg: '' }; let old: Car = { ...now, p: [...now.p] }, tick = 0; const last = legs[legs.length - 1][0];
  for (let k = 1, t = 0; t < last; k++) {
    t = k / rate; while (tick / 30 < t) { old = { ...now, p: [...now.p] }; tick++; const l = legs.find((x) => tick / 30 <= x[0]) ?? legs[legs.length - 1]; now.leg = l[1]; now.v = Math.max(0, now.v + l[2] / 30); now.yaw += l[3] / 30; now.nose += (l[4] - now.nose) * 0.2; now.p[0] -= Math.sin(now.yaw) * now.v / 30; now.p[2] -= Math.cos(now.yaw) * now.v / 30; }
    const u = 1 - (tick / 30 - t) * 30, m = (x: number, y: number) => x + (y - x) * u, yaw = m(old.yaw, now.yaw), nose = m(old.nose, now.nose), c = Math.cos(yaw), s = Math.sin(yaw), cn = Math.cos(nose), sn = Math.sin(nose), X = [c, 0, -s], Y = [s * sn, cn, c * sn], Z = [s * cn, -sn, c * cn], at = [0, 1, 2].map((i) => m(old.p[i], now.p[i]) + X[i] * place[0] + Y[i] * place[1] + Z[i] * place[2]);
    a.deck.step(1 / rate, at, X, Y, Z, a.yaw); shown.position = [...place] as Shown['position']; shown.yaw = facing; a.update(1 / rate, shown, null, null);
    const p = a.pose.p, C = Math.cos(a.yaw), S = Math.sin(a.yaw), W = (b: number) => [p[b * 3] * C + p[b * 3 + 2] * S, p[b * 3 + 1], p[b * 3 + 2] * C - p[b * 3] * S], H = W(B.thighL).map((x, i) => (x + W(B.thighR)[i]) / 2), N = W(B.neck), knee = (b: number) => { const h = W(b), k_ = W(b + 1), f = W(b + 2), q = h.map((x, i) => k_[i] - x), r = f.map((x, i) => x - k_[i]); return Math.acos(Math.min(1, (q[0] * r[0] + q[1] * r[1] + q[2] * r[2]) / Math.hypot(...q) / Math.hypot(...r))) * deg; };
    const feet = (a as unknown as { own: { feet: { foot: { x: number; z: number; down: boolean }[] } } }).own.feet.foot; out.push({ t, leg: now.leg, v: now.v, hips: H[1], lean: Math.atan2(N[2] - H[2], N[1] - H[1]) * deg, aside: Math.atan2(N[0] - H[0], N[1] - H[1]) * deg, drop: a.deck.drop, down: feet.map((f) => f.down), feet: feet.map((f) => [f.x - place[0], f.z - place[2]]), knees: [knee(B.thighL), knee(B.thighR)], body: a.yaw * deg });
  }
  gait.on = had; return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const c = (v: number) => (v * 100).toFixed(0).padStart(4), g = (v: number) => v.toFixed(0).padStart(4);
  if (process.argv.includes('--rows')) for (const b of ride().filter((_, i) => i % 6 === 0)) console.log(b.t.toFixed(1).padStart(4), b.leg.padEnd(10), 'v', b.v.toFixed(1).padStart(4), 'hips', c(b.hips), 'leans back', g(b.lean), 'right', g(b.aside), 'feet', b.feet.flat().map(c).join(''), b.down.map((d) => (d ? '#' : '.')).join(''), 'knees', b.knees.map(g).join(''));
  else for (const rate of [60, 30, 20, 15]) for (const aims of [false, true]) { const r = ride(rate, aims ? Math.PI : 0, aims), far = Math.max(...r.flatMap((b) => b.feet.map((f) => Math.hypot(...f)))), near = Math.min(...r.map((b) => Math.hypot(b.feet[0][0] - b.feet[1][0], b.feet[0][1] - b.feet[1][1]))), wide = (k: 'lean' | 'aside') => `${g(Math.min(...r.map((b) => b[k])))} to${g(Math.max(...r.map((b) => b[k])))}`; let steps = 0; r.forEach((b, i) => { if (i) for (const n of [0, 1]) if (!b.down[n] && r[i - 1].down[n]) steps++; }); console.log(String(rate).padEnd(3), aims ? 'aims back' : 'free     ', 'foot from his place at most', c(far), 'cm, shoes never nearer than', c(near), 'cm, steps', steps, '| back', wide('lean'), ' right', wide('aside'), '| hips', c(Math.min(...r.map((b) => b.hips))), 'to', c(Math.max(...r.map((b) => b.hips))), '| knees at most', g(Math.max(...r.flatMap((b) => b.knees)))); }
}
