// Does he live above the hips? Chest against hips, the pack as a weight of its own, the free arm, the lean on stairs, in bends and in a stop. No browser.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/upper.ts [--rows]
import { body, recorded } from './recorded.ts';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gait } from '../../../src/shared/gait.ts';
import { Button as K, type PlayerState } from '../../../src/shared/types.ts';
import type { World } from '../../../src/sim/world.ts';
import { Animator, type Shown } from '../../../src/client/characters/players/animator.ts';
import { Hang } from '../../../src/client/characters/players/hang.ts';
import { B, grips } from '../../../src/client/characters/players/data.ts';
import { Rig } from '../../../src/client/characters/players/skeleton.ts';
import { CRITIC, Walker, type Leg } from './course.ts';

const from = fileURLToPath(new URL('../../../assets/built/characters/players/', import.meta.url)), deg = 180 / Math.PI;
/** One picture. Degrees and metres; yaw in the world, left positive. `pack`: turn against the chest, metres it stands under and behind its place on his back. */
export interface Beat { t: number; leg: string; v: number; path: number; hips: number; chest: number; head: number; pack: number; packUp: number; packOff: number; packTip: number; /** The chest itself, right side up. */ roll: number; lean: number; aside: number; shoulder: number; left: number[]; right: number[]; gun: number; neck: number[]; body: number }
export function upper(legs: Leg[], each?: (a: Animator, s: PlayerState, t: number, world: World) => void, /** Metres the picture of him stands beside the place he has in the game. */ aside?: (t: number) => [number, number]): Beat[] {
  const read = (n: string) => readFileSync(from + n), ints = (n: string) => { const b = read(n); return new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, json = (n: string) => JSON.parse(read(n).toString()), info = json('motion.json'), had = gait.on; gait.on = true;
  const rig = new Rig({ ...(body.drawn && { clean: recorded() }), moves: { info: json('moves.json'), bin: ints('moves.bin') }, frames: ints('motion.bin'), clips: Object.fromEntries(info.clips.map((c: { name: string }) => [c.name, c])), parent: info.parents, rest: Float32Array.from(info.rest.flat()), tips: info.tips }, grips(json('grips.json')));
  const w = new Walker([0, 0, 0], 'raghav', 'carbine', legs), a = new Animator(rig), hang = new Hang(), dt = 1 / 60, out: Beat[] = [], world = { groundHeight: w.world.groundHeight, blocked: w.world.blocked } as unknown as World, shown = { state: w.seen.state, position: [0, 0, 0], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: true, cold: false, friend: null, watched: false } as unknown as Shown; let leg: Leg | null = null, t0 = 0;
  while (!w.done && w.seen.time < 120) {
    const s = w.step(dt); if (s.leg !== leg) { leg = s.leg; t0 = s.time; } shown.state = s.state; for (let k = 0; k < 3; k++) shown.position[k] = s.position[k]; if (aside) { const o = aside(s.time); shown.position[0] += o[0]; shown.position[2] += o[1]; } shown.yaw = s.yaw; shown.pitch = s.pitch; shown.zoom += ((s.state.aiming ? 1 : 0) - shown.zoom) * (1 - Math.exp(-10 * dt)); each?.(a, s.state, s.time, world); if (s.shot) a.shot(0.011); a.update(dt, shown, world, null); hang.update(dt, a.carried, rig, a.pose);
    const p = a.pose.p, q = a.pose.q, at = (j: number) => [p[j * 3], p[j * 3 + 1], -p[j * 3 + 2]], yaw = (b: number) => { const [x, y, z, w_] = q.subarray(b * 4, b * 4 + 4), f = [-2 * (x * z + w_ * y), -(1 - 2 * (x * x + y * y))]; return Math.atan2(-f[0], -f[1]) * deg; }, line = (i: number, j: number) => { const x = at(i), y = at(j); return Math.atan2(y[2] - x[2], y[0] - x[0]) * deg; }, L = at(B.upperarmL), R = at(B.upperarmR), H = at(B.thighL).map((x, k) => (x + at(B.thighR)[k]) / 2), N = at(B.neck), S = L.map((x, k) => (x + R[k]) / 2), local = a.pose.local;
    const v = s.state.velocity, tw = local.subarray(B.pack * 4, B.pack * 4 + 4), g = a as unknown as { gunQ?: Float32Array };
    out.push({ t: s.time - t0, leg: s.leg.name, v: Math.hypot(v[0], v[2]), path: Math.atan2(-v[0], -v[2]) * deg, body: a.yaw * deg, hips: a.yaw * deg + line(B.thighL, B.thighR), chest: a.yaw * deg + line(B.upperarmL, B.upperarmR), head: a.yaw * deg + yaw(B.head), pack: 2 * Math.atan2(tw[1], tw[3]) * deg, packUp: hang.sunk, packOff: 2 * Math.atan2(tw[0], tw[3]) * deg, roll: Math.asin(Math.max(-1, Math.min(1, 2 * (q[B.chest * 4] * q[B.chest * 4 + 1] + q[B.chest * 4 + 3] * q[B.chest * 4 + 2])))) * deg, packTip: 2 * Math.atan2(tw[2], tw[3]) * deg, lean: Math.atan2(N[2] - H[2], N[1] - H[1]) * deg, aside: Math.atan2(N[0] - H[0], N[1] - H[1]) * deg, shoulder: Math.atan2(R[1] - L[1], R[0] - L[0]) * deg, left: at(B.handL).map((x, k) => x - S[k]), right: at(B.handR).map((x, k) => x - S[k]), gun: g.gunQ ? 1 : 0, neck: N });
  }
  gait.on = had; return out;
}
const wide = (a: number[]) => Math.max(...a) - Math.min(...a), mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
/** Pictures by which `b` comes after `a`, and how alike they are then. */
export function late(a: number[], b: number[], most = 14) { const A = mean(a), Q = mean(b), c = (n: number) => { let x = 0, y = 0, z = 0; for (let i = most; i < a.length; i++) { const u = a[i - n] - A, w = b[i] - Q; x += u * w; y += u * u; z += w * w; } return x / Math.sqrt(y * z || 1); }; let best = 0; for (let n = 0; n <= most; n++) if (c(n) > c(best)) best = n; return [best / 60, c(best)]; }
/** A steady pace: degrees from one end to the other, and metres. */
export function pace(all: Beat[], leg: string, after = 1.2) {
  const r = all.filter((b) => b.leg === leg && b.t > after), rel = r.map((b) => b.chest - b.hips), packs = r.map((b) => b.chest + b.pack);
  return { chest: wide(r.map((b) => b.chest)), hips: wide(r.map((b) => b.hips)), against: wide(rel), pack: wide(packs), packLate: late(r.map((b) => b.chest), packs), bounce: wide(r.map((b) => b.packUp)) * 100, roll: wide(r.map((b) => b.roll)), tips: wide(r.map((b) => b.roll + b.packTip)), tipLate: late(r.map((b) => b.roll), r.map((b) => b.roll + b.packTip)), shoulder: wide(r.map((b) => b.shoulder)), arm: wide(r.map((b) => b.left[2])) * 100, right: wide(r.map((b) => b.right[2])) * 100, lean: mean(r.map((b) => b.lean)) };
}
const F: [number, number] = [0, 1];
export const PACES: Leg[] = [{ name: 'stand', time: 1 }, { name: 'walk', move: F, calm: true, time: 4 }, { name: 'jog', move: F, time: 4 }, { name: 'sprint', move: F, keys: K.sprint, time: 4 }, { name: 'stops', time: 2.5 }];
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const all = upper(PACES), n = (v: number, d = 1) => v.toFixed(d).padStart(5);
  for (const leg of ['walk', 'jog', 'sprint']) { const p = pace(all, leg); console.log(leg.padEnd(7), 'degrees end to end: chest', n(p.chest), 'hips', n(p.hips), 'chest against hips', n(p.against), 'pack', n(p.pack), `(${p.packLate.map((x) => x.toFixed(2)).join(' s, alike ')})`, 'shoulders tip', n(p.shoulder), 'chest tips', n(p.roll), 'pack tips', n(p.tips), `(${p.tipLate.map((x) => x.toFixed(2)).join(' s, alike ')})`, '| cm: pack', n(p.bounce), 'left hand', n(p.arm), 'right hand', n(p.right), '| lean', n(p.lean)); }
  const st = all.filter((b) => b.leg === 'stops'); console.log('stop   lean', st.filter((_, i) => i % 6 === 0).slice(0, 14).map((b) => b.lean.toFixed(0)).join(' '), '| pack cm', st.filter((_, i) => i % 6 === 0).slice(0, 18).map((b) => (b.packUp * 100).toFixed(1)).join(' '), '| pack off his back, degrees', st.filter((_, i) => i % 6 === 0).slice(0, 18).map((b) => b.packOff.toFixed(0)).join(' '));
  const c = upper(CRITIC), up = c.filter((b) => b.leg === 'stairs' && b.neck[1] > 0); console.log('stairs lean', up.filter((_, i) => i % 15 === 0).map((b) => b.lean.toFixed(0)).join(' '));
  let t = 0, was = c[0]; const turns: string[] = []; const rows = c.map((b) => { t += 1 / 60; const r = { ...b, T: t }; was = b; return r; }); void was;
  for (const [a, b] of [[31.2, 32.6], [33, 34], [42.2, 43.4]]) turns.push(`${a}: ` + rows.filter((r) => r.T > a && r.T < b).filter((_, i) => i % 6 === 0).map((r) => { const w = (x: number) => (((x - r.path) % 360) + 540) % 360 - 180; return `${w(r.head).toFixed(0)}/${w(r.chest).toFixed(0)}/${w(r.hips).toFixed(0)}`; }).join(' ')); console.log('bends, head/chest/hips against his way\n' + turns.join('\n'));
}
