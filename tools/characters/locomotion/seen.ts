// What a lens behind him sees of a jog and a sprint, in the numbers that were measured in films of RDR2 and GTA V (see docs/LOCOMOTION-STUDY.md): one sine
// for each stride, from end to end, in degrees and in per cent of the way from his neck to his hips. No browser.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/seen.ts
import { fileURLToPath } from 'node:url';
import { B } from '../../../src/client/characters/players/data.ts';
import type { Animator } from '../../../src/client/characters/players/animator.ts';
import { PACES, upper } from './upper.ts';

type P3 = [number, number, number];
interface Look { leg: string; t: number; j: Record<string, P3>; chest: number; hips: number; pack: number; phase: number; /** The pack in the picture: degrees its upper edge tips, the right end up, and degrees its height leans, the top to the left. One piece that rolls has both alike. */ edge: number; upright: number; /** The same of the chest. */ cEdge: number; cUpright: number }
const JOINTS = { neck: B.neck, head: B.head, ls: B.upperarmL, rs: B.upperarmR, lh: B.thighL, rh: B.thighR, le: B.forearmL, re: B.forearmR, lw: B.handL, rw: B.handR, lk: B.calfL, rk: B.calfR }, deg = 180 / Math.PI;
/** End to end of the sine with `h` waves to a stride, and the part of the movement it is. */
export function wave(phase: number[], y: number[], h = 1): [number, number, number] {
  const n = y.length, m = y.reduce((a, b) => a + b, 0) / n; let c = 0, s = 0, all = 0; for (let i = 0; i < n; i++) { const a = phase[i] * Math.PI * 2 * h; c += (y[i] - m) * Math.cos(a); s += (y[i] - m) * Math.sin(a); all += (y[i] - m) ** 2; }
  c *= 2 / n; s *= 2 / n; return [2 * Math.hypot(c, s), all ? ((c * c + s * s) * n) / 2 / all : 0, Math.atan2(s, c) / Math.PI / 2];
}
/** The lens stands a little above him: it looks down on his back by 9.5 degrees (walk-9, course). RDR2 18, GTA V 11. */
const DOWN = 9.5 / deg, cd = Math.cos(DOWN), sd = Math.sin(DOWN), up = (y: number, back: number) => y * cd - back * sd;
/** A point of him in the picture, metres right and up. The lens of a sprint stands 3.4 m behind him: an arm that swings back comes nearer to it, grows and sinks. */
const BEHIND = 3.4, HIGH = 1.35 + BEHIND * Math.tan(DOWN), eye = (p: P3): [number, number] => { const y = p[1] - HIGH, z = BEHIND + p[2], deep = z * cd - y * sd; return [(p[0] * BEHIND) / deep, ((y * cd + z * sd) * BEHIND) / deep]; };
function flat(a: Animator) { const p = one(a, B.pack), c = one(a, B.chest); return { edge: p[0], upright: p[1], cEdge: c[0], cUpright: c[1] }; }
function one(a: Animator, b: number) { const q = a.pose.q.subarray(b * 4, b * 4 + 4), [x, y, z, w] = q, X = [1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y)], Y = [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)]; return [Math.atan2(up(X[1], X[2]), X[0]) * deg, Math.atan2(-Y[0], up(Y[1], Y[2])) * deg]; }
interface Take { first: number; last: number }
/** Where in the stride of the recording the drawn body is, 0 to 1. */
function stride(a: Animator) { const { mover, rig } = a as unknown as { mover: { locomotionFrame: number }; rig: { motion: { clean: { take: Take[]; clips: Record<string, Take> } } } }, f = mover.locomotionFrame, { take, clips } = rig.motion.clean, t = [clips.Jog_Loop, clips.Sprint_Loop].find((c) => f >= c.first && f <= c.last) ?? take[Math.floor(f)]; return (f - t.first) / (t.last - t.first); }
/** `bare`: without a gun, so that both arms are free. */
export function seen(bare = false) {
  const looks: Look[] = []; const animators: Animator[] = [];
  const beats = upper(PACES, (a, s_) => { if (bare) s_.unarmed = true; animators.push(a); const p = a.pose.p, w = { phase: stride(a) }; if (looks.length || true) looks.push({ leg: '', t: 0, j: Object.fromEntries(Object.entries(JOINTS).map(([k, b]) => [k, [p[b * 3], p[b * 3 + 1], -p[b * 3 + 2]]])) as Record<string, P3>, chest: 0, hips: 0, pack: 0, phase: w.phase, ...flat(a) }); });
  // `each` comes before the picture is worked out: what it sees is the picture before.
  return (leg: string, after = 1.3) => {
    const r = beats.map((b, i) => ({ ...b, k: looks[i + 1] })).filter((b) => b.k && b.leg === leg && b.t > after); let n = r.length; const ph = r.map((b) => b.k.phase); while (n > 1 && Math.abs(((ph[n - 1] - ph[0] + 1.5) % 1) - 0.5) > 0.03) n--; const q = r.slice(0, n), phase = ph.slice(0, n), J = (k: string) => q.map((b) => b.k.j[k]), mid = (a: P3[], b: P3[]) => a.map((x, i) => x.map((v, d) => (v + b[i][d]) / 2) as P3);
    const hip = mid(J('lh'), J('rh')), sm = mid(J('ls'), J('rs')), L = J('neck').reduce((a, x, i) => a + Math.hypot(x[0] - hip[i][0], x[1] - hip[i][1]), 0) / n, tilt = (a: P3[], b: P3[]) => a.map((x, i) => Math.atan2(up(b[i][1], -b[i][2]) - up(x[1], -x[2]), b[i][0] - x[0]) * deg), w = (y: number[], h = 1) => wave(phase, y, h), of = (a: P3[], b: P3[], d: number) => a.map((x, i) => ((x[d] - b[i][d]) / L) * 100);
    // As it was measured in the films: against the middle of the shoulders, in per cent of the way from neck to hips, both in the picture.
    const seen_ = (k: string) => J(k).map(eye), nk = seen_('neck'), hp = hip.map(eye), sh = J('ls').map((x, i) => [0, 1].map((d) => (eye(x)[d] + eye(q[i].k.j.rs)[d]) / 2)), LL = nk.reduce((a, x, i) => a + Math.hypot(x[0] - hp[i][0], x[1] - hp[i][1]), 0) / n, shot = (k: string, d: number) => seen_(k).map((x, i) => ((x[d] - sh[i][d]) / LL) * 100);
    return { against: w(q.map((b) => b.chest - b.hips)), chest: w(q.map((b) => b.chest)), hips: w(q.map((b) => b.hips)), pack: w(q.map((b) => b.chest + b.pack)), tip: w(tilt(J('ls'), J('rs'))), edge: w(q.map((b) => b.k.edge)), upright: w(q.map((b) => b.k.upright)), cEdge: w(q.map((b) => b.k.cEdge)), cUpright: w(q.map((b) => b.k.cUpright)), hipTip: w(tilt(J('lh'), J('rh'))), trunk: w(sm.map((x, i) => Math.atan2(x[0] - hip[i][0], x[1] - hip[i][1]) * deg)), head: w(of(J('head'), hip, 0)), headWay: w(J('head').map((x) => x[0] / 1.78 * 100)), elbowL: w(shot('le', 1)), elbowR: w(shot('re', 1)), outL: w(shot('le', 0)), outR: w(shot('re', 0)), handL: w(shot('lw', 1)), handR: w(shot('rw', 1)), /** The box each joint stays in: left, right, low, high. */ box: Object.fromEntries(['le', 're', 'lw', 'rw'].map((k) => [k, [0, 1].flatMap((d) => [Math.min(...shot(k, d)), Math.max(...shot(k, d))])])), /** Left minus right, and when: knee up, thigh forwards; elbow and shoulder behind. In every film the left elbow is behind when the left knee is up. */ knees: w(J('lk').map((x, i) => (x[1] - q[i].k.j.rk[1]) * 100)), thighs: w(J('lk').map((x, i) => (x[2] - q[i].k.j.rk[2]) * 100)), elbows: w(J('le').map((x, i) => (q[i].k.j.re[2] - x[2]) * 100)), shoulders: w(J('ls').map((x, i) => (q[i].k.j.rs[2] - x[2]) * 100)), bob: w(J('head').map((x) => x[1] * 100), 2), hipBob: w(hip.map((x) => x[1] * 100), 2), lean: q.reduce((a, b) => a + b.lean, 0) / n, L, stride: 0 };
  };
}
export const told = (s: ReturnType<ReturnType<typeof seen>>) => Object.entries(s).map(([k, v]) => (Array.isArray(v) ? `${k} ${v[0].toFixed(1)}(${v[1].toFixed(2)}@${v[2].toFixed(2)})` : typeof v === 'number' ? `${k} ${v.toFixed(2)}` : `${k} ${Object.entries(v).map(([j, x]) => `${j} ${x.map((n) => n.toFixed(0)).join('/')}`).join(', ')}`)).join('  ');
if (process.argv[1] === fileURLToPath(import.meta.url)) { for (const bare of [false, true]) { const s = seen(bare); for (const leg of ['jog', 'sprint']) console.log(leg.padEnd(7), told(s(leg))); } }
