// On one spot: he stands and the view swings by a half, a quarter and an eighth of a turn, both ways, free and behind the gun. Do two shoes ever stand on one spot, do hips turn over a
// shoe that stays, how deep are his knees, how many steps does he take and how long is he low? No browser.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/spot.ts [--json "name" from to step]
import { fileURLToPath } from 'node:url';
import type { Animator } from '../../../src/client/characters/players/animator.ts';
import { B } from '../../../src/client/characters/players/data.ts';
import { Button as K } from '../../../src/shared/types.ts';
import type { Leg } from './course.ts';
import { shots } from './leaps.ts';

const deg = 180 / Math.PI, NAMES = ['pelvis', 'spine2', 'neck', 'head', 'upperarmL', 'forearmL', 'handL', 'upperarmR', 'forearmR', 'handR', 'thighL', 'calfL', 'footL', 'toeL', 'thighR', 'calfR', 'footR', 'toeR'], turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export interface Spot { name: string; t: number; down: boolean[]; /** Metres between the two shoes, and across his body. */ apart: number; across: number; /** Degrees the hips are turned over each shoe, against how it stands at rest. */ over: number[]; knees: number[]; head: number; hips: number; lean: number; yaw: number; joints: number[][]; /** The balls of his feet on the ground. */ feet: number[][] }
export function spot(only = '', slow: number | number[] = 1): Spot[] {
  const out: Spot[] = [], legs: Leg[] = []; for (const how of ['free', 'aims'] as const) for (const a of [0.8, 1.57, 2.36, 3.1]) for (const s of [1, -1]) { const name = `${how} ${Math.round(a * s * deg)}`; if (!name.includes(only)) continue; const gun = how === 'aims' ? { keys: K.aim } : {}; legs.push({ name: 'waits', time: 0.9, ...gun }, { name, flick: [a * s, 0.35], time: 1.5, ...gun }); }
  let was = '', from = 0; const rest = [0.1, -0.1];
  shots(legs, {}, (a: Animator, t, leg) => {
    if (leg !== was) { was = leg; from = t; } if (leg === 'waits') { a.own_feet.forEach((f, n) => { rest[n] = turn(f.yaw - a.yaw); }); return; }
    const p = a.pose.p, J = (n: string) => { const b = (B as unknown as Record<string, number>)[n] * 3; return [p[b], p[b + 1], p[b + 2]]; }, l = J('toeL'), r = J('toeR'), bend = (S: string) => { const u = J('thigh' + S), k = J('calf' + S), f = J('foot' + S), v = [0, 1, 2].map((e) => k[e] - u[e]), w = [0, 1, 2].map((e) => f[e] - k[e]); return Math.acos(Math.min(1, (v[0] * w[0] + v[1] * w[1] + v[2] * w[2]) / Math.hypot(...v) / Math.hypot(...w))) * deg; }, n = J('neck'), h = J('pelvis');
    out.push({ name: leg, t: t - from, down: [...a.going.down], apart: Math.hypot(l[0] - r[0], l[2] - r[2]), across: r[0] - l[0], over: a.own_feet.map((f, i) => Math.abs(turn(f.yaw - a.yaw - rest[i])) * deg), knees: [bend('L'), bend('R')], head: p[B.head * 3 + 1], hips: h[1], lean: Math.atan2(h[2] - n[2], n[1] - h[1]) * deg, yaw: a.yaw, joints: NAMES.map(J), feet: [l, r].map((q) => { const o = (a as unknown as { last: number[] }).last, c = Math.cos(a.yaw), s = Math.sin(a.yaw); return [o[0] + q[0] * c + q[2] * s, q[1], o[2] - q[0] * s + q[2] * c]; }) });
  }, slow); return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const j = process.argv.indexOf('--json'); if (j > 0) { const [n, a, b, s] = process.argv.slice(j + 1, j + 5); console.log(JSON.stringify(spot(n).filter((r) => r.name === n && r.t >= +a && r.t <= +b).filter((_, i) => i % +s === 0).map((r) => ({ t: r.t, down: r.down, j: r.joints })))); }
  else { const all = spot(); for (const name of new Set(all.map((s) => s.name))) {
    const r = all.filter((s) => s.name === name), both = r.filter((s) => s.down[0] && s.down[1]), top = r[0].head, low = Math.min(...r.map((s) => s.head)), sinks = r.find((s) => s.head < top - 0.03), up = [...r].reverse().find((s) => s.head < top - 0.03), begins = r.find((s) => Math.abs(turn(s.yaw - r[0].yaw)) > 0.05), late = (n: number) => { let c = 0, m = 0; for (const s of r) { c = s.down[n] && s.over[n] > 35 ? c + 1 : 0; m = Math.max(m, c); } return m / 60; }, steps = (n: number) => r.filter((s, i) => i > 0 && !s.down[n] && r[i - 1].down[n]).length;
    console.log(name.padEnd(10), `both down nearest ${both.length ? (Math.min(...both.map((s) => s.apart)) * 100).toFixed(0) : '-'}, under 20 cm ${(both.filter((s) => s.apart < 0.2).length / 60).toFixed(2)} s, across ${(Math.min(...r.map((s) => s.across)) * 100).toFixed(0)}`, `| hips over 35 on a shoe L ${late(0).toFixed(2)} R ${late(1).toFixed(2)} s`, `| steps ${steps(0)}+${steps(1)}`, `| turns from ${begins?.t.toFixed(2)}, low ${sinks?.t.toFixed(2) ?? '-'}-${up?.t.toFixed(2) ?? '-'} head -${((top - low) * 100).toFixed(0)}`, `| knee most ${Math.max(...r.map((s) => Math.max(...s.knees))).toFixed(0)}, at rest ${Math.max(...r.at(-1)!.knees).toFixed(0)}`, `lean ${Math.max(...r.map((s) => s.lean)).toFixed(0)}`);
  } }
}
