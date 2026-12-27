// The same man on a slow machine: course (with its stairs) and fight (with its throws), drawn 60, 30, 20, 15 and 10 times a second and in a rhythm that stumbles.
// How much further his trunk tips than at 60 at the same moment, how far his head comes off his hips, and the hardest leap. No browser.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/rates.ts [course|fight]
import { fileURLToPath } from 'node:url';
import { B } from '../../../src/client/characters/players/data.ts';
import { CRITIC } from './course.ts';
import { FIGHT, shots } from './leaps.ts';

const deg = 180 / Math.PI;
export const RATES: [string, number | number[]][] = [['30', 2], ['20', 3], ['15', 4], ['10', 6], ['stumbles', [1, 3, 7, 1]]];
/** One picture: seconds, leg, degrees his trunk is off upright, metres the head is over the hips, head, chest and hips in the world, and which way chest and hips look, radians. */
export interface Seen { t: number; leg: string; tips: number; over: number; at: number[][]; yaw: number[] }
export function seen(route: 'course' | 'fight', slow: number | number[] = 1): Seen[] {
  const out: Seen[] = [];
  shots(route === 'fight' ? FIGHT : CRITIC, route === 'fight' ? undefined : {}, (a, t, leg) => {
    const p = a.pose.p, l = (a as unknown as { last: number[] }).last, h = B.head * 3, n = B.neck * 3, q = B.pelvis * 3, c = Math.cos(a.yaw), s = Math.sin(a.yaw);
    const look = (b: number) => { const [x, y, z, w] = a.pose.q.subarray(b * 4, b * 4 + 4); return a.yaw + Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y)); };
    out.push({ yaw: [look(B.chest), look(B.pelvis)], t, leg, tips: Math.atan2(Math.hypot(p[n] - p[q], p[n + 2] - p[q + 2]), p[n + 1] - p[q + 1]) * deg, over: p[h + 1] - p[q + 1], at: [h, B.chest * 3, q].map((b) => [l[0] + p[b] * c + p[b + 2] * s, l[1] + p[b + 1], l[2] - p[b] * s + p[b + 2] * c]) });
  }, slow);
  return out;
}
/** How much further he tips than at 60 within a tenth of a second around that moment, worst first. */
export function further(all: Seen[], plain: Seen[], near = 0.1) { return all.filter((s) => s.t > 0.5).map((s) => { let most = 0; for (const p of plain) if (Math.abs(p.t - s.t) <= near + 1e-6) most = Math.max(most, p.tips); return { ...s, more: s.tips - most }; }).sort((a, b) => b.more - a.more); }
/** Metres head, chest and hips are in a picture from where they are at 60 at that moment, worst first. */
export function apart(all: Seen[], plain: Seen[]) { const by = new Map(plain.map((p) => [Math.round(p.t * 60), p])); return all.flatMap((s) => { const p = by.get(Math.round(s.t * 60)); return p && s.t > 0.5 ? [{ t: s.t, leg: s.leg, off: Math.max(...s.at.map((a, i) => Math.hypot(a[0] - p.at[i][0], a[1] - p.at[i][1], a[2] - p.at[i][2]))) }] : []; }).sort((a, b) => b.off - a.off); }
/** Pictures nearer together than this are taken as one: the ruler of leaps.ts is one of thirty pictures a second. */
const LEAST = 1 / 30 - 1e-3;
const thinned = (all: Seen[]) => { const out: Seen[] = []; for (const s of all) if (!out.length || s.t - out.at(-1)!.t >= LEAST) out.push(s); return out; };
/** The hardest leap in g, as in leaps.ts, whatever the pictures are apart; and the quickest turn of chest or hips, degrees in a thirtieth of a second. */
export function hardest(all: Seen[]) {
  const r = thinned(all).filter((s) => s.t > 0.2); let g = { g: 0, t: 0, leg: '' }, by = { by: 0, t: 0, leg: '' };
  for (let i = 1; i < r.length; i++) {
    const [b, c] = [r[i - 1], r[i]], h = c.t - b.t; for (const n of [0, 1]) { const d = c.yaw[n] - b.yaw[n], turn = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) * deg / (h * 30); if (turn > by.by) by = { by: turn, t: c.t, leg: c.leg }; }
    if (i < 2) continue; const a = r[i - 2], k = b.t - a.t; for (let n = 0; n < 3; n++) { const d = [0, 1, 2].map((x) => ((c.at[n][x] - b.at[n][x]) / h - (b.at[n][x] - a.at[n][x]) / k) / ((h + k) / 2) / 9.81), l = Math.hypot(d[0], d[1], d[2]); if (l > g.g) g = { g: l, t: c.t, leg: c.leg }; }
  } return { leap: g, turn: by };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const route of ['course', 'fight'] as const) {
  if (process.argv[2] && process.argv[2] !== route) continue; const plain = seen(route); const hard = (a: Seen[]) => { const h = hardest(a); return `${h.leap.g.toFixed(1)} g at ${h.leap.t.toFixed(2)}, turns ${h.turn.by.toFixed(0)} at ${h.turn.t.toFixed(2)}`; }; console.log(route, '60:', `${hard(plain)}, tips ${Math.max(...plain.map((s) => s.tips)).toFixed(0)}, head over hips at least ${(Math.min(...plain.map((s) => s.over)) * 100).toFixed(0)} cm`);
  for (const [name, slow] of RATES) { const all = seen(route, slow), f = further(all, plain)[0], d = apart(all, plain), low = all.reduce((a, b) => (b.over < a.over ? b : a)); console.log(name.padStart(9), `${String(all.length).padStart(5)} pictures, tips ${Math.max(...all.map((s) => s.tips)).toFixed(0)}, ${f.more.toFixed(1)} further at ${f.t.toFixed(2)} ${f.leg}; head over hips ${(low.over * 100).toFixed(0)} cm at ${low.t.toFixed(2)}; from the man at 60: ${(d[0].off * 100).toFixed(0)} cm at ${d[0].t.toFixed(2)} ${d[0].leg}, half of the pictures under ${(d[d.length >> 1].off * 100).toFixed(1)}; ${hard(all)}`); }
}
