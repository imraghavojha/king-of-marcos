// Every stop and every change of way in a fight, not only those of one film: from any direction, while the view swings by any angle, behind the gun or without it. Do his legs
// stay under him? No browser.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/halts.ts [--rows "part of a name"] [--worst 12]
import { fileURLToPath } from 'node:url';
import { Button as K } from '../../../src/shared/types.ts';
import type { Animator } from '../../../src/client/characters/players/animator.ts';
import { B } from '../../../src/client/characters/players/data.ts';
import type { Leg } from './course.ts';
import { shots } from './leaps.ts';

const deg = 180 / Math.PI, F: [number, number] = [0, 1];
const WAYS: [string, [number, number]][] = [['forwards', F], ['backwards', [0, -1]], ['to the right', [1, 0]], ['to the left', [-1, 0]], ['back and right', [0.7, -0.7]]], SWINGS = [0, 1.6, -1.6, 3.1];
export interface Under { name: string; t: number; v: number; /** Degrees from the feet that carry to the hips, and how much of that the trunk goes along with. */ legs: number; along: number; /** Metres from the middle of the feet to the hips; between the feet across his body. */ off: number; /** Degrees the trunk leans along with that. */ lean: number; across: number; down: string; hips: number }
/** `then`: what he does after it. Nothing, or on in another direction. */
export function halts(then: [number, number] | null = null, only = '', each?: (a: Animator, t: number, name: string) => void): Under[] {
  const legs: Leg[] = [], out: Under[] = []; const names: string[] = [];
  for (const [way, move] of WAYS) for (const swing of SWINGS) for (const how of ['shoots', 'aims', 'free'] as const) {
    const name = `${way}, view ${Math.round(swing * deg)}, ${how}`; if (!name.includes(only)) continue; names.push(name); const gun = how === 'shoots' ? { shots: 0.2 } : how === 'aims' ? { keys: K.aim } : {};
    legs.push({ name: 'waits', time: how === 'free' ? 1.4 : 0.5, ...gun }, { name: 'goes', move, time: 1.1 + 0.13 * (names.length % 5), ...gun }, { name, time: 1.1, ...(then ? { move: then } : {}), ...(swing ? { flick: [swing, 0.35] as [number, number] } : {}), ...gun });
  }
  let i = -1, was = '', n = 0; const at = [NaN, NaN]; let from = 0;
  // Two hundred seconds do not fit in one walk of the bench: in pieces.
  for (let k = 0; k < legs.length; k += 45) shots(legs.slice(k, k + 45), {}, (a: Animator, t, leg) => {
    const p = a.pose.p, l = (a as unknown as { last: number[] }).last, v = Math.hypot(l[0] - at[0], l[2] - at[1]) * 60; at[0] = l[0]; at[1] = l[2]; if (leg !== was) { was = leg; from = t; i++; } if (n++ % 2 || leg === 'waits' || leg === 'goes') return; each?.(a, t - from, leg);
    const down = a.going.down, w = [down[0] || !down[1] ? 1 : 0, down[1] || !down[0] ? 1 : 0], all = w[0] + w[1], q = (b: number, c: number) => p[b * 3 + c], hx = (q(B.thighL, 0) + q(B.thighR, 0)) / 2, hy = (q(B.thighL, 1) + q(B.thighR, 1)) / 2, hz = (q(B.thighL, 2) + q(B.thighR, 2)) / 2, X = hx - (q(B.footL, 0) * w[0] + q(B.footR, 0) * w[1]) / all, Z = hz - (q(B.footL, 2) * w[0] + q(B.footR, 2) * w[1]) / all, d = Math.hypot(X, Z), tx = q(B.neck, 0) - hx, tz = q(B.neck, 2) - hz;
    const ox = hx - (q(B.footL, 0) + q(B.footR, 0)) / 2, oz = hz - (q(B.footL, 2) + q(B.footR, 2)) / 2, O = Math.hypot(ox, oz);
    out.push({ name: leg, t: t - from, v, legs: Math.atan2(d, hy) * deg, along: d > 0.02 ? Math.atan2((tx * X + tz * Z) / d, q(B.neck, 1) - hy) * deg : 0, off: O, lean: O > 0.02 ? Math.atan2((tx * ox + tz * oz) / O, q(B.neck, 1) - hy) * deg : 0, across: q(B.footR, 0) - q(B.footL, 0), down: down.map((x) => (x ? '#' : '.')).join(''), hips: hy });
  });
  return out;
}
/** Both legs hang the same way: the hips are more than 15 cm off the middle of both feet, on the ground or not, while he hardly goes, and the trunk does not go along with a third of it. That is what an eye takes for a plank. */
export const hung = (s: Under) => s.v < 1.6 && s.off > 0.15 && s.lean < Math.atan2(s.off, s.hips) * deg * 0.33;
/** A plank: he hardly goes any more, the legs lean more than 15 degrees and the trunk does not go along with even a third of it. Faster than that a leg pushes from behind him, as it should. */
export const plank = (s: Under) => s.v < 1.6 && s.legs > 15 && s.along < s.legs * 0.33;
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (n: string) => (process.argv.indexOf(n) > 0 ? process.argv[process.argv.indexOf(n) + 1] : ''), rows = arg('--rows'), worst = Number(arg('--worst') || 12), say = (s: Under) => `${s.t.toFixed(2)} v ${s.v.toFixed(1)} ${s.down} legs ${s.legs.toFixed(0).padStart(2)} trunk ${s.along.toFixed(0).padStart(3)} off ${(s.off * 100).toFixed(0).padStart(2)} across ${(s.across * 100).toFixed(0).padStart(3)} hips ${(s.hips * 100).toFixed(0)}`;
  for (const [what, then] of [['stops', null], ['goes on to the right', [1, 0]], ['goes on forwards', F]] as [string, [number, number] | null][]) {
    const all = halts(then, rows); if (rows) { for (const s of all) console.log(what, s.name, say(s)); continue; }
    const by = new Map<string, Under[]>(); for (const s of all) (by.get(s.name) ?? by.set(s.name, []).get(s.name)!).push(s); const planks = all.filter(plank).length, both = all.filter((s) => s.off > 0.15 && s.down === '##' && s.v < 0.5).length;
    console.log(`${what}: ${all.length} pictures, plank in ${planks} (${(planks / all.length * 100).toFixed(1)} %), hung ${all.filter(hung).length} (over 25 cm ${all.filter((s) => hung(s) && s.off > 0.25).length}), legs over 25 degrees ${all.filter((s) => s.legs > 25 && plank(s)).length}, stands with hips over 15 cm off ${both}, feet crossed ${all.filter((s) => s.across < -0.02).length}, nearer than 8 cm ${all.filter((s) => s.across < 0.08).length}`);
    for (const [name, r] of [...by].map(([k, r]) => [k, r, r.filter(hung)] as const).sort((a, b) => b[2].length - a[2].length).slice(0, worst).map(([k, , r]) => [k, r] as const)) if (r.length) { const m = r.reduce((a, b) => (b.off > a.off ? b : a)); console.log(`   ${String(r.length).padStart(2)} ${name.padEnd(34)} worst ${say(m)}`); }
  }
}
