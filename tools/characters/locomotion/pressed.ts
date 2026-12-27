// Pushed along a wall: is he upright, does his shoulder keep off it, does a hand go to it now and then? The wall of the critic's course. No browser.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/pressed.ts
import { fileURLToPath } from 'node:url';
import { B } from '../../../src/client/characters/players/data.ts';
import { CRITIC } from './course.ts';
import { upper } from './upper.ts';

const deg = 180 / Math.PI;
/** One picture beside the wall: metres and degrees. `knee`: of the straighter leg, 0 is straight. `lean`: forwards. `away`: across his way, the right side positive. */
export interface Beside { v: number; pressed: boolean; hips: number; head: number; knee: number; other: number; lean: number; away: number; side: number; hand: string }
export function beside(): Beside[] {
  const out: Beside[] = []; let last = '';
  const all = upper(CRITIC, (a, s) => {
    const p = a.pose.p, w = a as unknown as { walk: { against: string; side: number }; wall: { state: string } }, at = (b: number) => [p[b * 3], p[b * 3 + 1], p[b * 3 + 2]], bend = (h: number, k: number, f: number) => { const l = (x: number[], y: number[]) => Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]), x = l(at(h), at(k)), y = l(at(k), at(f)), z = l(at(h), at(f)); return 180 - Math.acos(Math.max(-1, Math.min(1, (x * x + y * y - z * z) / (2 * x * y)))) * deg; };
    const L = bend(B.thighL, B.calfL, B.footL), R = bend(B.thighR, B.calfR, B.footR), H = at(B.thighL).map((v, i) => (v + at(B.thighR)[i]) / 2), N = at(B.neck); last = w.walk.against;
    out.push({ v: Math.hypot(s.velocity[0], s.velocity[2]), pressed: last === 'along', hips: p[B.pelvis * 3 + 1], head: p[B.head * 3 + 1], knee: Math.min(L, R), other: Math.max(L, R), lean: Math.atan2(H[2] - N[2], N[1] - H[1]) * deg, away: Math.atan2(N[0] - H[0], N[1] - H[1]) * deg, side: w.walk.side, hand: w.wall.state });
  });
  return out.map((b, i) => ({ ...b, leg: all[i]?.leg })).filter((b) => (b as unknown as { leg: string }).leg === 'along the wall');
}
export const sums = (r: Beside[]) => { const q = r.filter((b) => b.pressed).slice(12), m = (f: (b: Beside) => number) => q.reduce((a, b) => a + f(b), 0) / q.length; return { n: q.length, v: m((b) => b.v), hips: m((b) => b.hips), head: m((b) => b.head), knee: m((b) => b.knee), other: Math.max(...q.map((b) => b.other)), lean: m((b) => b.lean), away: m((b) => b.away * -b.side), jump: Math.max(...r.slice(1).map((b, i) => Math.abs(b.head - r[i].head))) * 100 }; };
if (process.argv[1] === fileURLToPath(import.meta.url)) { const r = beside(); console.log(Object.entries(sums(r)).map(([k, v]) => `${k} ${v.toFixed(2)}`).join('  '), '| free of the wall: head', (r.filter((b) => !b.pressed).reduce((a, b) => a + b.head, 0) / r.filter((b) => !b.pressed).length).toFixed(2), '| hand', r.map((b) => b.hand).filter((h, i, a) => h !== a[i - 1]).join(' ')); }
