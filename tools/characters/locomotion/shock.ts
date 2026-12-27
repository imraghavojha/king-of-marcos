// What a blast, a strong gun and a man who stands on top of him do to his body: every run twice, with and without, and the difference. No browser.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/shock.ts
import { fileURLToPath } from 'node:url';
import type { Animator } from '../../../src/client/characters/players/animator.ts';
import { B } from '../../../src/client/characters/players/data.ts';
import { Button as K } from '../../../src/shared/types.ts';
import { upper, type Beat } from './upper.ts';
import type { Leg } from './course.ts';

export const AT = 2;
const F: [number, number] = [0, 1];
export const LEGS: Record<string, Leg[]> = { stands: [{ name: 'a', time: 5 }], jogs: [{ name: 'a', move: F, time: 5 }], sprints: [{ name: 'a', move: F, keys: K.sprint, time: 5 }], aims: [{ name: 'a', keys: K.aim, time: 5 }] };
export type Row = { t: number; head: number; hips: number; chest: number; lean: number; look: number };
/** Centimetres and degrees against the same run without it. */
export function shaken(legs: Leg[], does: (a: Animator, t: number, first: boolean) => void): Row[] {
  const run = (on: boolean) => { const p: number[][] = []; let done = false; const beats: Beat[] = upper(legs, (a, _s, t) => { if (on && t >= AT) { does(a, t, !done); done = true; } p.push([a.pose.p[B.head * 3 + 1], a.pose.p[B.pelvis * 3 + 1]]); }); return { p, beats }; };
  const a = run(false), b = run(true), w = (x: number) => ((x % 360) + 540) % 360 - 180;
  return b.beats.map((q, i) => ({ t: i / 60 - AT, head: (b.p[i][0] - a.p[i][0]) * 100, hips: (b.p[i][1] - a.p[i][1]) * 100, chest: w(q.chest - a.beats[i].chest), lean: q.lean - a.beats[i].lean, look: w(q.head - a.beats[i].head) }));
}
/** A blast `far` metres off, `at` radians to his left. */
export const blast = (far: number, at: number) => (a: Animator, _t: number, first: boolean) => { if (!first) return; const p = (a as unknown as { last: number[] }).last, y = a.yaw + at; a.blast(p[0] - Math.sin(y) * far, p[1], p[2] - Math.cos(y) * far, 6); };
export const kick = (k: number) => (a: Animator, _t: number, first: boolean) => { if (first) a.shot(k); };
export const near = (at: number) => (a: Animator) => a.shock.press(1, at);
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const show = (name: string, r: Row[]) => { const w = r.filter((x) => x.t > -0.02 && x.t < 1), n = (k: keyof Row) => w.filter((_, i) => i % 5 === 0).map((x) => x[k].toFixed(0).padStart(4)).join(''); console.log(name); for (const k of ['head', 'hips', 'chest', 'lean', 'look'] as const) console.log('  ', k.padEnd(6), n(k)); };
  for (const l of ['stands', 'jogs', 'sprints', 'aims']) show(`${l}, blast 8 m left`, shaken(LEGS[l], blast(8, Math.PI / 2)));
  show('stands, blast 20 m left', shaken(LEGS.stands, blast(20, Math.PI / 2))); show('stands, pump gun', shaken(LEGS.stands, kick(0.065))); show('stands, a man at the left', shaken(LEGS.stands, near(1.2)));
}
