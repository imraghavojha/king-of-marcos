// How a man comes out of a run to a stand: ours, from sixteen moments of the stride, beside the recorded men (moves.bin). The same numbers for both, no browser.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/stopping.ts [--rows n] [--jog] [--men] [--turn]
// Ours come through `shots`, so it is the body the game draws. The rig built below holds only the recorded men he is laid beside.
import { readFileSync } from 'node:fs';
import { Button as K } from '../../../src/shared/types.ts';
import { B, grips } from '../../../src/client/characters/players/data.ts';
import { Rig, Pose } from '../../../src/client/characters/players/skeleton.ts';
import { rotate } from '../../../src/client/characters/players/maths.ts';
import { Moves } from '../../../src/client/characters/motion/moves.ts';
import type { Leg } from './course.ts';
import { shots } from './leaps.ts';

const deg = 180 / Math.PI, v0 = new Float32Array(3), arg = process.argv.slice(2), rows = arg.includes('--rows') ? +arg[arg.indexOf('--rows') + 1] : -1, turns = arg.includes('--turn');
interface S { t: number; v: number; /** Metres: hips over the floor, behind (less than nothing) the shoe that is ahead; head over the floor. */ hips: number; back: number; head: number; /** Degrees: hips to neck, and the chest itself, forwards. */ fore: number; chest: number; /** Metres between the shoes, along and across; degrees of each knee, 0 is straight; metres the hips are off the middle, to the right. */ along: number; across: number; knees: [number, number]; side: number; /** Degrees the chest and the hips face. */ faces: number; pelvis: number; hands: [number, number] }
/** `p` and `q` of a solved pose, facing -z. */
function look(p: Float32Array, q: Float32Array, t: number, v: number): S {
  const at = (b: number, k: number) => p[b * 3 + k], hx = (at(B.thighL, 0) + at(B.thighR, 0)) / 2, hy = (at(B.thighL, 1) + at(B.thighR, 1)) / 2, hz = (at(B.thighL, 2) + at(B.thighR, 2)) / 2, l = -at(B.footL, 2), r = -at(B.footR, 2);
  const knee = (n: number) => { const o = n ? B.thighR : B.thighL; let d = 0, m = 0, k = 0; for (let c = 0; c < 3; c++) { const x = at(o + 1, c) - at(o, c), y = at(o + 2, c) - at(o + 1, c); d += x * y; m += x * x; k += y * y; } return Math.acos(d / Math.sqrt(m * k)) * deg; };
  rotate(v0, 0, q, B.chest * 4, 0, 1, 0); const chest = Math.atan2(-v0[2], v0[1]) * deg; const face = (b: number) => { rotate(v0, 0, q, b * 4, 1, 0, 0); return Math.atan2(-v0[2], v0[0]) * deg; };
  return { t, v, hips: hy, back: -hz - Math.max(l, r), head: at(B.head, 1), fore: Math.atan2(-(at(B.neck, 2) - hz), at(B.neck, 1) - hy) * deg, chest, along: l - r, across: at(B.footR, 0) - at(B.footL, 0), knees: [knee(0), knee(1)], side: hx - (at(B.footL, 0) + at(B.footR, 0)) / 2, faces: face(B.chest), pelvis: face(0), hands: [at(B.handL, 1) - hy, at(B.handR, 1) - hy] };
}
const say = (s: S) => `${s.t.toFixed(2).padStart(5)} v ${s.v.toFixed(1)} hips ${(s.hips * 100).toFixed(0)} back ${(s.back * 100).toFixed(0).padStart(4)} head ${(s.head * 100).toFixed(0)} trunk ${s.fore.toFixed(0).padStart(3)} chest ${s.chest.toFixed(0).padStart(3)} along ${(s.along * 100).toFixed(0).padStart(3)} across ${(s.across * 100).toFixed(0).padStart(3)} knees ${s.knees.map((k) => k.toFixed(0).padStart(3)).join(' ')} side ${(s.side * 100).toFixed(0).padStart(3)} hands ${s.hands.map((k) => (k * 100).toFixed(0).padStart(3)).join(' ')} hips turned ${s.pelvis.toFixed(0)} chest turned ${s.faces.toFixed(0)}`;
/** Ours: the pictures from the moment he lets go of the keys. */
export function ours(n: number, jog = false): S[] {
  const legs: Leg[] = [{ name: 'goes', move: [0, 1], time: 2 + n * 0.045, ...(jog ? {} : { keys: K.sprint }) }, { name: 'stops', time: turns ? 2.5 : 7 }, ...(turns ? [{ name: 'turns', flick: [Math.PI / 2, 0.35] as [number, number], time: 1.6 }] : [])];
  const out: S[] = []; let from = -1; const was = [0, 0];
  shots(legs, {}, (a, t, leg) => { const l = (a as unknown as { last: number[] }).last, v = Math.hypot(l[0] - was[0], l[2] - was[1]) * 60; was[0] = l[0]; was[1] = l[2]; if (leg !== (turns ? 'turns' : 'stops')) return; if (from < 0) from = t; out.push(look(a.pose.p, a.pose.q, t - from, v)); if (turns) { const s = out[out.length - 1], y = (a.yaw * deg) % 360; s.faces += y; s.pelvis += y; } });
  return out;
}
/** Seconds until the trunk has come up and stays, from the first picture he brakes; the same for the hips; how much still moves afterwards. */
export function sum(all: S[]) {
  const stands = all.findIndex((s) => s.v < 0.1), end = all.filter((s) => s.t > 2 && s.t < 3), mean = (f: (s: S) => number) => end.reduce((x, s) => x + f(s), 0) / end.length, H = mean((s) => s.hips), F = mean((s) => s.fore), last = (f: (s: S) => boolean) => { let t = 0; for (const s of all) if (s.t < 2 && f(s)) t = s.t; return t; };
  const after = all.filter((s) => s.t > all[stands].t && s.t < all[stands].t + 1), span = (f: (s: S) => number, a = after) => Math.max(...a.map(f)) - Math.min(...a.map(f)); const late = all.filter((s) => s.t > 3);
  return { stands: all[stands].t, lowest: Math.min(...all.filter((s) => s.t < 1.2).map((s) => s.hips)), H, hipsUp: last((s) => s.hips < H - 0.025), trunkRests: last((s) => Math.abs(s.fore - F) > 2.5), moves: span((s) => s.fore), headMoves: span((s) => s.head) * 100, along: mean((s) => s.along) * 100, across: mean((s) => s.across) * 100, knees: [mean((s) => s.knees[0]), mean((s) => s.knees[1])], side: mean((s) => s.side) * 100, quiet: late.length ? span((s) => s.side, late) * 100 : 0 };
}
const read = (n: string) => readFileSync(new URL('../../../assets/built/characters/players/' + n, import.meta.url)), ints = (b: Buffer) => new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
if (arg.includes('--men')) {
  const m = JSON.parse(read('motion.json').toString()), mi = JSON.parse(read('moves.json').toString()), bin = ints(read('moves.bin')), rig = new Rig({ moves: { info: mi, bin }, frames: ints(read('motion.bin')), clips: Object.fromEntries(m.clips.map((c: { name: string }) => [c.name, c])), parent: m.parents, rest: Float32Array.from(m.rest.flat()), tips: m.tips }, grips(JSON.parse(read('grips.json').toString()))), moves = new Moves(bin, mi, rig, new Pose()), pose = new Pose();
  for (const t of mi.takes.filter((x: { name: string }) => /RunToStand|127_/.test(x.name))) { const P = t.path as number[][], v = P.map((_, i) => { const a = P[Math.max(0, i - 2)], b = P[Math.min(P.length - 1, i + 2)]; return Math.hypot(b[0] - a[0], b[1] - a[1]) * mi.fps / (Math.min(P.length - 1, i + 2) - Math.max(0, i - 2)); }); if (Math.min(...v.slice(20)) > 0.5) continue;
    console.log(t.name, 'slowest', Math.min(...v).toFixed(2)); for (let i = 0; i < P.length; i += 2) { moves.pose(pose, t.start + i, false); rig.solve(pose, 0, 28); pose.p.length; const s = look(pose.p, pose.q, i / mi.fps, v[i]); console.log(say(s)); } }
} else if (rows >= 0) { let next = 0; for (const s of ours(rows, arg.includes('--jog'))) if (s.t >= next) { console.log(say(s)); next += s.t < 1.6 ? 1 / 12 : 0.5; } }
else for (let n = 0; n < 16; n += arg.includes('--few') ? 4 : 1) { const s = sum(ours(n, arg.includes('--jog'))); console.log(String(n).padStart(2), Object.entries(s).map(([k, v]) => `${k} ${Array.isArray(v) ? v.map((x) => x.toFixed(0)).join('/') : k === 'lowest' || k === 'H' ? (v as number).toFixed(2) : (v as number).toFixed(k === 'stands' || k === 'hipsUp' || k === 'trunkRests' ? 2 : 0)}`).join('  ')); }
