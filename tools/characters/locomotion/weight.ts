// The weight of a body in numbers: how he falls into his first step, and how a sprint goes from leg to leg. No browser.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/weight.ts [--rows]
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gait } from '../../../src/shared/gait.ts';
import { Button as K } from '../../../src/shared/types.ts';
import type { World } from '../../../src/sim/world.ts';
import { Animator, type Shown } from '../../../src/client/characters/players/animator.ts';
import { B, grips } from '../../../src/client/characters/players/data.ts';
import { Rig } from '../../../src/client/characters/players/skeleton.ts';
import { Walker, type Leg } from './course.ts';
import { played } from './recorded.ts';

const from = fileURLToPath(new URL('../../../assets/built/characters/players/', import.meta.url)), deg = 180 / Math.PI;
/** One picture: seconds since the leg began, degrees and metres. `front`: the higher shoe, `thigh`: the steeper thigh from hanging down, forwards. */
export interface Beat { t: number; leg: string; v: number; /** Hips to neck, forward. */ chest: number; head: number; side: number; hipSide: number; feet: number[]; ahead: number[]; thigh: number; down: boolean[]; shoulders: number; hips: number; roll: number; phase: number; /** In the world: hips, chest and head, where he goes, degrees; how far trunk and legs lean across his way; both hands from the hips, sideways and forwards; height of both balls. */ yaws: number[]; path: number; leans: number[]; hands: number[][]; at: number[][] }
export function body(legs: Leg[]): Beat[] {
  const read = (n: string) => readFileSync(from + n), ints = (n: string) => { const b = read(n); return new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, json = (n: string) => JSON.parse(read(n).toString()), info = json('motion.json'), had = gait.on; gait.on = true;
  const rig = new Rig({ ...played(), frames: ints('motion.bin'), clips: Object.fromEntries(info.clips.map((c: { name: string }) => [c.name, c])), parent: info.parents, rest: Float32Array.from(info.rest.flat()), tips: info.tips }, grips(json('grips.json')));
  const w = new Walker([0, 0, 0], 'raghav', 'carbine', legs), a = new Animator(rig), dt = 1 / 60, out: Beat[] = [], world = { groundHeight: w.world.groundHeight, blocked: w.world.blocked } as unknown as World, shown = { state: w.seen.state, position: [0, 0, 0], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: true, cold: false, friend: null, watched: false } as unknown as Shown; let leg: Leg | null = null, t0 = 0;
  while (!w.done && w.seen.time < 120) {
    const s = w.step(dt); if (s.leg !== leg) { leg = s.leg; t0 = s.time; } shown.state = s.state; for (let k = 0; k < 3; k++) shown.position[k] = s.position[k]; shown.yaw = s.yaw; shown.pitch = s.pitch; a.update(dt, shown, world, null);
    const p = a.pose.p, at = (j: number) => [p[j * 3], p[j * 3 + 1], -p[j * 3 + 2]], mid = (i: number, j: number) => at(i).map((x, k) => (x + at(j)[k]) / 2), H = mid(B.thighL, B.thighR), N = at(B.neck), line = (i: number, j: number) => { const x = at(i), y = at(j); return Math.atan2(y[2] - x[2], y[0] - x[0]) * deg; }, th = ([[B.thighL, B.calfL], [B.thighR, B.calfR]]).map(([i, j]) => { const x = at(i), y = at(j); return Math.atan2(y[2] - x[2], x[1] - y[1]) * deg; });
    const walk = a as unknown as { walk: { strides: { foot: { down: boolean }[] }; phase: number } }; const sh = [at(B.upperarmL), at(B.upperarmR)];
    out.push({ t: s.time - t0, leg: s.leg.name, v: Math.hypot(s.state.velocity[0], s.state.velocity[2]), chest: Math.atan2(N[2] - H[2], N[1] - H[1]) * deg, head: at(B.head)[1], side: at(B.head)[0], hipSide: H[0], feet: [at(B.toeL)[1], at(B.toeR)[1]], ahead: [at(B.toeL)[2], at(B.toeR)[2]], thigh: Math.max(...th), down: a.mover?.active ? [...a.going.down] : walk.walk.strides.foot.map((f) => f.down), shoulders: line(B.upperarmL, B.upperarmR), hips: line(B.thighL, B.thighR), roll: Math.atan2(sh[1][1] - sh[0][1], sh[1][0] - sh[0][0]) * deg, phase: walk.walk.phase, ...world_(a, s, p) });
  }
  gait.on = had; return out;
}
function world_(a: Animator, s: { position: readonly number[]; state: { velocity: readonly number[] } }, p: Float32Array) {
  const q = a.pose.q, c = Math.cos(a.yaw), n = Math.sin(a.yaw), yaw = (b: number) => { const [x, y, z, w] = q.subarray(b * 4, b * 4 + 4); return (a.yaw + Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y))) * deg; }, at = (j: number) => [s.position[0] + p[j * 3] * c + p[j * 3 + 2] * n, s.position[1] + p[j * 3 + 1], s.position[2] - p[j * 3] * n + p[j * 3 + 2] * c], [vx, , vz] = s.state.velocity, v = Math.hypot(vx, vz) || 1;
  const H = at(B.thighL).map((x, k) => (x + at(B.thighR)[k]) / 2), L = at(B.toeL), R = at(B.toeR), low = L[1] < R[1] ? L : R, across = (u: number[], w: number[]) => Math.atan2(((u[0] - w[0]) * -vz + (u[2] - w[2]) * vx) / v, u[1] - w[1]) * deg;
  return { yaws: [yaw(B.pelvis), yaw(B.chest), yaw(B.head)], path: Math.atan2(-vx, -vz) * deg, leans: [across(H, low), across(at(B.neck), H)], hands: [B.handL, B.handR].map((b) => [p[b * 3] - (p[B.thighL * 3] + p[B.thighR * 3]) / 2, -p[b * 3 + 2], p[b * 3 + 1]]), at: [L, R] };
}
const F: [number, number] = [0, 1];
/** From standing into a walk, a jog and a sprint, from standing with a turn, and three seconds of sprinting. */
export const LEGS: Leg[] = [{ name: 'stand', time: 1.4 }, { name: 'jog', move: F, time: 1.4 }, { name: 'stand', time: 2.2 }, { name: 'sprint', move: F, keys: K.sprint, time: 4 }, { name: 'stand', time: 2.6 }, { name: 'turned', move: [0, -1], time: 1.4 }, { name: 'stand', time: 2.2 }, { name: 'walk', move: F, calm: true, time: 1.6 }, { name: 'stand', time: 1.5 }];
/** The first step of a leg. */
export function onset(all: Beat[], leg: string) {
  const i = all.findIndex((b) => b.leg === leg), still = all[i - 1], go = all.slice(i, i + 60), early = go.filter((b) => b.t < 0.4), chest = (t: number) => go.find((b) => b.t >= t - 1e-6)!.chest - still.chest, off = early.findIndex((b) => !b.down[0] || !b.down[1]), n = off < 0 ? 0 : early[off].down[0] ? 1 : 0, on = go.findIndex((b, k) => k > off && b.down[n]);
  return { still: still.chest, chest: [0.1, 0.15, 0.2, 0.3].map(chest), sinks: still.head - Math.min(...early.map((b) => b.head)), sinksBy15: still.head - go.find((b) => b.t >= 0.15)!.head, foot: Math.max(...early.flatMap((b) => b.feet)), thigh: Math.max(...early.map((b) => b.thigh)), off: early[Math.max(0, off)].t, lands: on < 0 ? 9 : go[on].t };
}
/** A steady sprint: how far the head goes from side to side, in per cent of 1.78 m, how far the hips do, the chest leans, the shoulders turn against the hips. */
export function sprint(all: Beat[]) {
  const r = all.filter((b) => b.leg === 'sprint' && b.t > 1.8), wide = (f: (b: Beat) => number) => Math.max(...r.map(f)) - Math.min(...r.map(f));
  return { head: wide((b) => b.side) / 1.78 * 100, hips: wide((b) => b.hipSide) * 100, roll: wide((b) => b.roll) / 2, twist: wide((b) => b.shoulders - b.hips) / 2, shoulders: wide((b) => b.shoulders) / 2, bob: wide((b) => b.head) * 100, row: r };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const all = body(LEGS), f = (v: number, n = 1) => v.toFixed(n);
  for (const leg of ['jog', 'sprint', 'turned', 'walk']) { const o = onset(all, leg); console.log(`${leg.padEnd(7)} chest +${o.chest.map((v) => f(v)).join(' ')} at 0.1 0.15 0.2 0.3 s (stood ${f(o.still)}), head sinks ${f(o.sinks * 100)} cm (${f(o.sinksBy15 * 100)} by 0.15), front foot ${f(o.foot * 100)} cm, thigh ${f(o.thigh, 0)}, off ${f(o.off, 2)} s, down ${f(o.lands, 2)} s`); }
  const s = sprint(all); console.log(`sprint  head side ${f(s.head)} %, hips side ${f(s.hips)} cm, shoulder line rolls ±${f(s.roll)}, twist ±${f(s.twist)}, shoulders ±${f(s.shoulders)}, bob ${f(s.bob)} cm`);
  if (process.argv.includes('--rows')) for (const b of all) if ((b.leg === 'sprint' && (b.t < 0.6 || (b.t > 2 && b.t < 2.8))) || (b.leg === 'jog' && b.t < 0.6)) console.log(b.leg, f(b.t, 2), 'v', f(b.v), 'chest', f(b.chest), 'head', f(b.head, 3), 'x', f(b.side, 3), 'hip x', f(b.hipSide, 3), 'feet', b.feet.map((v) => f(v, 2)).join(' '), 'ahead', b.ahead.map((v) => f(v, 2)).join(' '), 'thigh', f(b.thigh, 0), b.down.map((d) => (d ? '#' : '.')).join(''), 'sh', f(b.shoulders, 0), 'hi', f(b.hips, 0), 'roll', f(b.roll), 'ph', f(b.phase, 2));
}
