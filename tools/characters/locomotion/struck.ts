// Under a blow: does he give ground? A man strikes at him while he stands, eleven times, from all sides. How far he goes, which shoe leaves the ground when, how low his head
// comes, how far his trunk leans and which answer it was. No browser.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/struck.ts [--json from to step]
import { fileURLToPath } from 'node:url';
import type { Animator } from '../../../src/client/characters/players/animator.ts';
import { B } from '../../../src/client/characters/players/data.ts';
import { Button as K } from '../../../src/shared/types.ts';
import { shots } from './leaps.ts';

const deg = 180 / Math.PI, NAMES = ['pelvis', 'spine2', 'neck', 'head', 'upperarmL', 'forearmL', 'handL', 'upperarmR', 'forearmR', 'handR', 'thighL', 'calfL', 'footL', 'toeL', 'thighR', 'calfR', 'footR', 'toeR'];
export interface Seen { t: number; x: number; z: number; yaw: number; head: number; hips: number; down: boolean[]; feet: number[][]; lean: number[]; knees: number[]; answer: string | null; joints: number[][] }
/** Seconds of the blows and where from, radians left of where he faces, and whether from above. */
export const PLAN: [number, number, boolean][] = [[2, 0.2, true], [3.6, 1.2, true], [5.2, -1, false], [6.8, 0, true], [8.4, 2.6, true], [10, -0.4, false], [11.6, 0.6, true], [12.2, -0.6, true], [12.8, 0.1, true], [15.5, 0.3, true], [17, -1.4, true]];
export function struck(plan = PLAN, aims = false, slow: number | number[] = 1): Seen[] {
  const out: Seen[] = []; let i = 0; const once = new WeakSet<Animator>();
  shots([{ name: 'waits', time: (plan.at(-1)?.[0] ?? 0) + 3, ...(aims ? { keys: K.aim } : {}) }], {}, (a, t) => {
    void once; if (i < plan.length && t >= plan[i][0]) { const [, at, above] = plan[i++]; a.struck(a.yaw + at, above); }
    const p = a.pose.p, l = (a as unknown as { last: number[] }).last, c = Math.cos(a.yaw), s = Math.sin(a.yaw), J = (n: string) => { const b = (B as unknown as Record<string, number>)[n] * 3; return [p[b], p[b + 1], p[b + 2]]; }, W = (q: number[]) => [l[0] + q[0] * c + q[2] * s, q[1], l[2] - q[0] * s + q[2] * c];
    const hl = J('thighL'), hr = J('thighR'), hip = W([(hl[0] + hr[0]) / 2, (hl[1] + hr[1]) / 2, (hl[2] + hr[2]) / 2]), n = W(J('neck')), bend = (S: string) => { const u = J('thigh' + S), k = J('calf' + S), f = J('foot' + S), v = [0, 1, 2].map((e) => k[e] - u[e]), w = [0, 1, 2].map((e) => f[e] - k[e]); return Math.acos((v[0] * w[0] + v[1] * w[1] + v[2] * w[2]) / Math.hypot(...v) / Math.hypot(...w)) * deg; };
    out.push({ t, x: hip[0], z: hip[2], yaw: a.yaw, head: p[B.head * 3 + 1], hips: hip[1], down: [...a.going.down], feet: [W(J('toeL')), W(J('toeR'))], lean: [n[0] - hip[0], n[2] - hip[2], n[1] - hip[1]], knees: [bend('L'), bend('R')], answer: a.yielded.answer, joints: NAMES.map(J) });
  }, slow); return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const j = process.argv.indexOf('--json'), all = struck(PLAN, process.argv.includes('--aims'));
  if (j > 0) { const [a, b, s] = process.argv.slice(j + 1, j + 4).map(Number); console.log(JSON.stringify(all.filter((r) => r.t >= a && r.t <= b).filter((_, i) => i % s === 0).map((r) => ({ t: r.t, down: r.down, j: r.joints })))); }
  else for (const [when, at] of PLAN) {
    const r = all.filter((x) => x.t >= when - 1e-6 && x.t < when + 1.4), f = r[0], yaw = f.yaw + at, ax = Math.sin(yaw), az = Math.cos(yaw), moved = (x: Seen) => Math.hypot(x.x - f.x, x.z - f.z), away = (x: Seen) => (x.x - f.x) * ax + (x.z - f.z) * az, k = r.findIndex((x) => x.t >= when + 0.35), low = Math.min(...r.map((x) => x.head));
    const shoe = (n: number) => { const up = r.find((x) => !x.down[n]), dn = up && r.find((x) => x.t > up.t && x.down[n]); return up ? `${(up.t - when).toFixed(2)}-${dn ? (dn.t - when).toFixed(2) : '?'}` : 'stays'; }, apart = Math.min(...r.map((x) => Math.hypot(x.feet[0][0] - x.feet[1][0], x.feet[0][2] - x.feet[1][2])));
    const d = r[k], u = (dx: number, dz: number, l: number) => [dx / l, dz / l], [ux, uz] = u(d.x - f.x, d.z - f.z, Math.max(moved(d), 1e-6)), lean = Math.max(...r.map((x) => Math.atan2(x.lean[0] * ux + x.lean[1] * uz, x.lean[2]) * deg));
    console.log(when.toFixed(1), `from ${(at * deg).toFixed(0).padStart(4)}`, (f.answer ?? '').padEnd(6), (r[2].answer ?? '-').padEnd(6), `0.35 s: ${(moved(d) * 100).toFixed(0)} cm (away ${(away(d) * 100).toFixed(0)}), most ${(Math.max(...r.map(moved)) * 100).toFixed(0)}`, `head -${((f.head - low) / f.head * 100).toFixed(0)} %`, `lean ${lean.toFixed(0)}`, `shoes L ${shoe(0)} R ${shoe(1)}`, `apart ${(apart * 100).toFixed(0)}`, `knee ${Math.max(...r.map((x) => Math.max(...x.knees))).toFixed(0)}`);
  }
}
