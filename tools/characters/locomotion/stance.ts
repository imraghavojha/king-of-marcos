// Do his feet stand under him, where are his hands and how does he hold his trunk? Read picture by picture from the course or the fight, no browser.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/stance.ts course|fight [--rows from to] [--leg "part of a name"]
import { fileURLToPath } from 'node:url';
import type { Animator } from '../../../src/client/characters/players/animator.ts';
import { B } from '../../../src/client/characters/players/data.ts';
import { rotate } from '../../../src/client/characters/players/maths.ts';
import { CRITIC } from './course.ts';
import { FIGHT, shots } from './leaps.ts';

const deg = 180 / Math.PI, v0 = new Float32Array(3);
export interface Stand {
  t: number; leg: string; /** Metres a second. */ v: number; takes: boolean; /** Which feet carry. */ down: [boolean, boolean];
  /** Metres from the middle of the feet to the hips, over the ground; the same for a foot that carries alone. */ off: number;
  /** Degrees the line from the feet that carry to the hips leans, and the trunk from hips to neck: forwards and to the right in his own frame. */ legs: number; fore: number; right: number;
  /** Metres between the feet, along his body and across it. */ along: number; across: number;
  /** Metres over his hips: both hands; and forwards of them. */ hands: [number, number]; reach: [number, number]; /** Metres from the floor: head and hips; knees over the hips, less than nothing below. */ head: number; hips: number; knees: [number, number];
  /** Degrees the chest itself is tipped forwards and to the right of the way he goes, and turned away from it, left is positive; and the hips turned. */ chest: [number, number, number]; pelvis: number; /** Degrees each elbow is bent, 0 is a straight arm. */ elbows: [number, number];
}
export function stands(legs = CRITIC, haps?: Parameters<typeof shots>[1]): Stand[] {
  const out: Stand[] = [], was = [NaN, NaN, NaN], before = [0, 0, 0]; let n = 0, v = 0;
  shots(legs, haps, (a: Animator, t, leg) => {
    const p = a.pose.p, at = (b: number, k: number) => p[b * 3 + k], last = (a as unknown as { last: number[] }).last; { const s = Math.hypot(last[0] - was[0], last[2] - was[2]) * 60; if (!Number.isNaN(s)) v = s; was[0] = last[0]; was[2] = last[2]; } if (n++ % 2) return;
    const down = a.going.down, w = [down[0] || !down[1] ? 1 : 0, down[1] || !down[0] ? 1 : 0], all = w[0] + w[1], fx = (at(B.footL, 0) * w[0] + at(B.footR, 0) * w[1]) / all, fz = (at(B.footL, 2) * w[0] + at(B.footR, 2) * w[1]) / all, hx = (at(B.thighL, 0) + at(B.thighR, 0)) / 2, hy = (at(B.thighL, 1) + at(B.thighR, 1)) / 2, hz = (at(B.thighL, 2) + at(B.thighR, 2)) / 2, mx = (at(B.footL, 0) + at(B.footR, 0)) / 2, mz = (at(B.footL, 2) + at(B.footR, 2)) / 2;
    const vx = last[0] - before[0], vz = last[2] - before[2], goes = Math.hypot(vx, vz) > 0.01 ? Math.atan2(-vx, -vz) : a.yaw; before[0] = last[0]; before[2] = last[2];
    const axis = (b: number, x: number, y: number, z: number) => { rotate(v0, 0, a.pose.q, b * 4, x, y, z); const h = a.yaw - goes, c = Math.cos(h), s = Math.sin(h); return [v0[0] * c + v0[2] * s, v0[1], v0[2] * c - v0[0] * s]; }, u = axis(B.chest, 0, 1, 0), f = axis(B.chest, 0, 0, -1), g = axis(B.pelvis, 0, 0, -1);
    const elbow = (a_: number, b_: number, c_: number) => { let d = 0, m = 0, l = 0; for (let k = 0; k < 3; k++) { const x = at(b_, k) - at(a_, k), y = at(c_, k) - at(b_, k); d += x * y; m += x * x; l += y * y; } return Math.acos(d / Math.sqrt(m * l)) * deg; };
    const up = at(B.neck, 1) - hy; out.push({ t, leg, v, takes: a.going.recorded, down: [down[0], down[1]], off: Math.hypot(hx - mx, hz - mz), legs: Math.atan2(Math.hypot(hx - fx, hz - fz), hy) * deg, fore: Math.atan2(-(at(B.neck, 2) - hz), up) * deg, right: Math.atan2(at(B.neck, 0) - hx, up) * deg, along: -(at(B.footR, 2) - at(B.footL, 2)), across: at(B.footR, 0) - at(B.footL, 0), hands: [at(B.handL, 1) - hy, at(B.handR, 1) - hy], elbows: [elbow(B.upperarmL, B.forearmL, B.handL), elbow(B.upperarmR, B.forearmR, B.handR)], reach: [-(at(B.handL, 2) - hz), -(at(B.handR, 2) - hz)], head: at(B.head, 1), hips: hy, knees: [at(B.calfL, 1) - hy, at(B.calfR, 1) - hy], chest: [Math.atan2(-u[2], u[1]) * deg, Math.atan2(u[0], u[1]) * deg, Math.atan2(-f[0], -f[2]) * deg], pelvis: Math.atan2(-g[0], -g[2]) * deg });
  });
  return out;
}
export const row = (s: Stand) => `${s.t.toFixed(2)} ${s.leg.slice(0, 24).padEnd(24)} v ${s.v.toFixed(1)} ${s.takes ? 'take' : 'plan'} ${s.down.map((d) => (d ? '#' : '.')).join('')} off ${(s.off * 100).toFixed(0).padStart(3)} legs ${s.legs.toFixed(0).padStart(3)} fore ${s.fore.toFixed(0).padStart(3)} right ${s.right.toFixed(0).padStart(3)} chest ${s.chest.map((c) => c.toFixed(0).padStart(4)).join('')} pelvis ${s.pelvis.toFixed(0).padStart(4)} feet ${(s.along * 100).toFixed(0).padStart(4)} ${(s.across * 100).toFixed(0).padStart(4)} hands ${s.hands.map((h) => (h * 100).toFixed(0).padStart(4)).join('')} fwd ${s.reach.map((h) => (h * 100).toFixed(0).padStart(4)).join('')} head ${(s.head * 100).toFixed(1)} hips ${(s.hips * 100).toFixed(1)} knees ${s.knees.map((h) => (h * 100).toFixed(0).padStart(4)).join('')}`;
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf('--rows'), a = i > 0 ? Number(process.argv[i + 1]) : 0, b = i > 0 ? Number(process.argv[i + 2]) : 1e9, l = process.argv.indexOf('--leg'), name = l > 0 ? process.argv[l + 1] : '', all = stands(process.argv[2] === 'fight' ? FIGHT : CRITIC);
  for (const s of all) if (s.t >= a && s.t <= b && s.leg.includes(name)) console.log(row(s));
}
