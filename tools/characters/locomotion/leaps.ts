import type { MovementWorld } from '../../../src/shared/movement.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
// Does any part of him leap? Head, chest and hips in the world, thirty pictures a second: how much further one of them goes in a picture than the speed it
// had already takes it, and how far chest and hips turn. In g, because that is what a film can be compared with. No browser.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/leaps.ts [course|fight] [--rows from to] [--worst 20]
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gait } from '../../../src/shared/gait.ts';
import { Button as K } from '../../../src/shared/types.ts';
import type { World } from '../../../src/sim/world.ts';
import { Animator, type Shown } from '../../../src/client/characters/players/animator.ts';
import { B, grips } from '../../../src/client/characters/players/data.ts';
import { Rig } from '../../../src/client/characters/players/skeleton.ts';
import { CRITIC, Walker, type Leg } from './course.ts';

const from = fileURLToPath(new URL('../../../assets/built/characters/players/', import.meta.url)), deg = 180 / Math.PI, F: [number, number] = [0, 1], AIM = K.aim;
export const POINTS = { head: B.head, chest: B.chest, hips: B.pelvis } as const; type Point = keyof typeof POINTS;
/** What happens to him besides the keys, by the name of the leg: seconds into it. `blast`: metres before him and to his right. */
interface Hap { at: number; play?: string; blast?: [number, number]; threat?: [number, number] | null }
/** The plan of fight.ts from where he gets away, with the hand on the mouse as it was in walk-10: he stands with his back to them, looks round, throws, and it blows up before him. */
export const FIGHT: Leg[] = [
  { name: 'towards them', move: F, time: 1.6 }, { name: 'stops and aims', keys: AIM, shots: 0.12, time: 1.6 }, { name: 'aimed, to the right', move: [1, 0], keys: AIM, shots: 0.12, time: 1.6 }, { name: 'aimed, backwards', move: [0, -1], keys: AIM, shots: 0.12, time: 1.6 },
  { name: 'gets away', move: F, keys: K.sprint, flick: [Math.PI, 0.7], time: 2.6 }, { name: 'turns round', flick: [-Math.PI, 0.65], time: 0.7 }, { name: 'throws short', time: 0.8 }, { name: 'backs away from the blast', move: [0, -1], time: 1.5 }, { name: 'runs from it', move: F, flick: [2.2, 0.6], time: 1.4 },
  { name: 'on the move', move: [-0.7, 0.7], flick: [-2.2, 0.6], time: 1.6 }, { name: 'from the hip, to the right', move: [1, 0], shots: 0.2, time: 1.6 }, { name: 'from the hip, to the left', move: [-1, 0], shots: 0.2, time: 1.6 },
  { name: 'aimed, forward', move: F, keys: AIM, shots: 0.12, time: 1.4 }, { name: 'crouches and aims', keys: AIM | K.crouch, shots: 0.12, time: 1.6 }, { name: 'backwards', move: [0, -1], shots: 0.2, time: 1.4 }, { name: 'stands', time: 1.4 },
  { name: 'throws at a stand', flick: [Math.PI, 0.2], time: 2 }, { name: 'sprint', move: F, keys: K.sprint, time: 2 }, { name: 'stops in a blast', time: 1.6 }, { name: 'jog', move: F, time: 1.4 }, { name: 'stops', time: 1.4 },
];
const HAPS: Record<string, Hap[]> = { 'crouches and aims': [{ at: 0.5, threat: [2.2, 0.4] }, { at: 1.4, threat: null }], stands: [{ at: 0.3, threat: [2, -0.4] }, { at: 1.2, threat: null }], 'throws short': [{ at: 0.55, play: 'throw' }], 'backs away from the blast': [{ at: 0.42, blast: [6.5, 0] }], 'throws at a stand': [{ at: 0.3, play: 'throw' }], 'stops in a blast': [{ at: 0.6, blast: [8, 3] }] };
export interface Shot { t: number; leg: string; v: number; at: Record<Point, number[]>; yaw: Record<'chest' | 'hips', number> }
import { body, recorded } from './recorded.ts';
export function shots(legs: Leg[], haps = HAPS, each?: (a: Animator, t: number, leg: string, s: Shown) => void, /** So many sixtieths of a second to a picture: 2 is a machine that draws 30 a second, [1, 3, 7, 1] one that stumbles. */ slow: number | number[] = 1, /** Another ground than the course, and where he starts on it. */ real: MovementWorld | null = null, from_: Vec3 = [0, 0, 0], weapon = 'carbine'): Shot[] {
  const read = (n: string) => readFileSync(from + n), ints = (n: string) => { const b = read(n); return new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, json = (n: string) => JSON.parse(read(n).toString()), info = json('motion.json'), had = gait.on, dice = Math.random; gait.on = true; let seed = 11; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rig = new Rig({ ...(body.drawn && { clean: recorded() }), moves: { info: json('moves.json'), bin: ints('moves.bin') }, frames: ints('motion.bin'), clips: Object.fromEntries(info.clips.map((c: { name: string }) => [c.name, c])), parent: info.parents, rest: Float32Array.from(info.rest.flat()), tips: info.tips }, grips(json('grips.json')));
  const w = new Walker(from_, 'raghav', weapon as 'carbine', legs, real), a = new Animator(rig), dt = 1 / 60, out: Shot[] = [], world = { groundHeight: w.world.groundHeight, blocked: w.world.blocked, around: () => [], boxes: [] } as unknown as World, shown = { state: w.seen.state, position: [0, 0, 0], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: true, cold: false, friend: null, watched: false } as unknown as Shown; let leg: Leg | null = null, t0 = 0, n = 0, t1 = 0, drawn = 0, pictures = 0;
  // Lifted onto the stage by the film: five metres in one picture. Nothing of it may be left in his legs.
  shown.position[1] = -5; for (let i = 0; i < 30; i++) a.update(dt, shown, world, null);
  while (!w.done && w.seen.time < 150) {
    const s = w.step(dt); if (s.leg !== leg) { leg = s.leg; t0 = s.time; t1 = -1; } const t = s.time - t0; shown.state = s.state; for (let k = 0; k < 3; k++) shown.position[k] = s.position[k]; shown.yaw = s.yaw; shown.pitch = s.pitch; shown.zoom += ((s.state.aiming ? 1 : 0) - shown.zoom) * (1 - Math.exp(-10 * dt));
    for (const h of haps[s.leg.name] ?? []) if (h.at > t1 && h.at <= t) { if (h.play) a.play(h.play); if (h.blast) { const c = Math.cos(s.yaw), q = Math.sin(s.yaw), [f, r] = h.blast; a.blast(s.position[0] + r * c - f * q, s.position[1], s.position[2] - r * q - f * c, 5); } if (h.threat !== undefined) { const c = Math.cos(s.yaw), q = Math.sin(s.yaw); shown.threat = h.threat && [s.position[0] + h.threat[1] * c - h.threat[0] * q, s.position[1] + 1.6, s.position[2] - h.threat[1] * q - h.threat[0] * c]; } } t1 = t;
    if (s.shot) a.shot(0.011); const long = typeof slow === 'number' ? slow : slow[pictures % slow.length]; if (++drawn < long) continue; drawn = 0; pictures++; a.update(dt * long, shown, world, null); each?.(a, s.time, s.leg.name, shown); if (n++ % 2) continue;
    const c = Math.cos(a.yaw), q = Math.sin(a.yaw), p = a.pose.p, place = (b: number) => [s.position[0] + p[b * 3] * c + p[b * 3 + 2] * q, s.position[1] + p[b * 3 + 1], s.position[2] - p[b * 3] * q + p[b * 3 + 2] * c], yaw = (b: number) => { const [x, y, z, w_] = a.pose.q.subarray(b * 4, b * 4 + 4); return (a.yaw + Math.atan2(2 * (x * z + w_ * y), 1 - 2 * (x * x + y * y))) * deg; };
    out.push({ t: s.time, leg: s.leg.name, v: Math.hypot(s.state.velocity[0], s.state.velocity[2]), at: { head: place(B.head), chest: place(B.chest), hips: place(B.pelvis) }, yaw: { chest: yaw(B.chest), hips: yaw(B.pelvis) } });
  }
  gait.on = had; Math.random = dice; return out;
}
export interface Leap { t: number; leg: string; what: Point; /** Change of speed from one picture to the next. */ g: number; /** Metres further than the speed it had, and upwards alone. */ off: number; up: number }
export function leaps(all: Shot[]): Leap[] {
  const out: Leap[] = []; for (let i = 2; i < all.length; i++) for (const what of Object.keys(POINTS) as Point[]) { const [a, b, c] = [all[i - 2], all[i - 1], all[i]].map((s) => s.at[what]), d = a.map((x, k) => c[k] - 2 * b[k] + x), off = Math.hypot(d[0], d[1], d[2]); out.push({ t: all[i].t, leg: all[i].leg, what, g: off * 900 / 9.81, off, up: d[1] }); }
  return out.sort((a, b) => b.g - a.g);
}
export const turns = (all: Shot[]) => all.slice(1).flatMap((s, i) => (['chest', 'hips'] as const).map((what) => ({ t: s.t, leg: s.leg, what, by: Math.abs(((s.yaw[what] - all[i].yaw[what] + 540) % 360 + 360) % 360 - 180) }))).sort((a, b) => b.by - a.by);
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (n: string) => process.argv.indexOf(n), all = shots(process.argv[2] === 'fight' ? FIGHT : CRITIC), n = Number(process.argv[arg('--worst') + 1]) && arg('--worst') > 0 ? Number(process.argv[arg('--worst') + 1]) : 18, seen = new Set<string>();
  if (arg('--rows') > 0) { const a = Number(process.argv[arg('--rows') + 1]), b = Number(process.argv[arg('--rows') + 2]); for (const s of all) if (s.t >= a && s.t <= b) console.log(s.t.toFixed(3), s.leg.padEnd(20), 'v', s.v.toFixed(2), Object.entries(s.at).map(([k, p]) => `${k} ${p.map((x) => x.toFixed(3)).join(' ')}`).join('  '), 'yaw', s.yaw.chest.toFixed(0), s.yaw.hips.toFixed(0)); }
  for (const l of leaps(all)) { const key = `${l.what}${Math.round(l.t * 5)}`; if (seen.has(key)) continue; seen.add(key); if (seen.size > n) break; console.log(l.t.toFixed(2), l.leg.padEnd(26), l.what.padEnd(6), `${l.g.toFixed(1)} g, ${(l.off * 100).toFixed(1)} cm (${(l.up * 100).toFixed(1)} up)`); }
  for (const l of turns(all).slice(0, 6)) console.log(l.t.toFixed(2), l.leg.padEnd(26), l.what.padEnd(6), `turns ${l.by.toFixed(0)} degrees in a picture`);
}
