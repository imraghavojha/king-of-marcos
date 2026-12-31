// Hands on wheel, bars and reins: how far each palm is from where it holds, for every vehicle, while he steers from stop to stop and looks round. Centimetres.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/wheel.ts
import { newMotion } from '../../../src/shared/movement.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { readFileSync } from 'node:fs';
import { HORSE } from '../../../src/client/characters/players/boarding.ts';
import { Animator, SEATED, type Shown } from '../../../src/client/characters/players/animator.ts';
import { B, grips, type Clip } from '../../../src/client/characters/players/data.ts';
import { rotate } from '../../../src/client/characters/players/maths.ts';
import { Rig } from '../../../src/client/characters/players/skeleton.ts';
import { SPECS, type Seat, type SpecId } from '../../../src/client/vehicles/specs.ts';
import { recorded } from './recorded.ts';

export type Kind = SpecId | 'horse';
export const KINDS = [...(Object.keys(SPECS) as SpecId[]).filter((k) => SPECS[k].seats?.length), 'horse'] as Kind[];
const seatsOf = (kind: Kind): Seat[] => (kind === 'horse' ? HORSE : SPECS[kind].seats);
/** The seat as the game builds it, with his hands where the wheel has taken them. `steer`: -1 to 1. */
export function seated(kind: Kind, steer: number): NonNullable<Shown['seat']> {
  const seat = seatsOf(kind)[0], near = (p: readonly number[]): Vec3 => [p[0] - seat.hip[0] + SEATED[0], p[1] - seat.hip[1] + SEATED[1], p[2] - seat.hip[2] + SEATED[2]];
  const hands = seat.hands.map((h) => {
    if (kind === 'horse') return near(h); const { center: c, tilt, kind: k } = SPECS[kind].steering;
    if (k === 'bars') { const b = -steer * 0.45, x = h[0] - c[0], z = h[2] - c[2]; return near([c[0] + x * Math.cos(b) + z * Math.sin(b), h[1], c[2] - x * Math.sin(b) + z * Math.cos(b)]); }
    const a = Math.max(-1.1, Math.min(1.1, -steer * 1.1)), ax = [0, Math.sin(tilt), Math.cos(tilt)], v = h.map((x, i) => x - c[i]), d = v[1] * ax[1] + v[2] * ax[2], cr = [ax[1] * v[2] - ax[2] * v[1], ax[2] * v[0], -ax[1] * v[0]], co = Math.cos(a), si = Math.sin(a);
    return near(v.map((x, i) => c[i] + x * co + cr[i] * si + ax[i] * d * (1 - co)));
  }) as [Vec3, Vec3];
  return { hands, feet: [near(seat.feet[0]), near(seat.feet[1])], pose: seat.pose, drives: true, gunner: kind === 'horse' || kind === 'golfCart', window: seat.pose === 'sit' && seat.door ? Math.sign(seat.hip[0]) : 0, recline: seat.lean, ...(seat.pose === 'sit' && kind !== 'horse' && { room: SPECS[kind].size[1] - 0.06 - seat.hip[1] }) };
}
export interface Row { kind: Kind; /** The farthest a palm was from its place after the first second; how far a shoulder moved in one picture; how far his head is before his hips; and the least bend of an elbow, degrees. */ off: number; step: number; ahead: number; bend: number }
export function wheel(kind: Kind, rhythm: number[] = [1 / 60]): Row {
  const dir = 'assets/built/characters/players/', m = JSON.parse(readFileSync(dir + 'motion.json', 'utf8')), bin = readFileSync(dir + 'motion.bin'), rig = new Rig({ parent: m.parents, rest: Float32Array.from(m.rest.flat()), tips: m.tips, frames: new Int16Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength)), clean: recorded(), clips: Object.fromEntries(m.clips.map((c: Clip) => [c.name, c])) }, grips(JSON.parse(readFileSync(dir + 'grips.json', 'utf8'))));
  const state = { id: 0, character: 'raghav', position: [0, 0, 0], velocity: [0, 0, 0], yaw: 0, pitch: 0, health: 100, stance: 'stand', vehicle: 1, unarmed: true, aiming: false, weapon: 'carbine', ammo: 30, reserve: 20, motion: newMotion() } as unknown as PlayerState, a = new Animator(rig);
  const s: Shown = { state, position: [0, 0, 0], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false }, row: Row = { kind, off: 0, step: 0, ahead: 0, bend: 180 }, palm = new Float32Array(3); let last: Float32Array | null = null, t = 0;
  for (let i = 0; t < 6; i++) {
    const dt = rhythm[i % rhythm.length]; t += dt; s.seat = seated(kind, t < 1 ? 0 : Math.sin((t - 1) * 1.8)); s.yaw = t < 3 ? 0 : 0.8 * Math.sin((t - 3) * 2); s.pitch = 0.1 * Math.sin(t); a.update(dt, s, null, null); if (t < 1) continue; const { p, q } = a.pose;
    for (const [n, S] of (['L', 'R'] as const).entries()) { const h = B[`hand${S}`], u = B[`upperarm${S}`], f = B[`forearm${S}`], want = s.seat.hands[n]; rotate(palm, 0, q, h * 4, rig.grip[S][0], rig.grip[S][1], rig.grip[S][2]); row.off = Math.max(row.off, Math.hypot(...[0, 1, 2].map((k) => p[h * 3 + k] + palm[k] - want[k]))); const g = [0, 1, 2].map((k) => p[u * 3 + k] - p[f * 3 + k]), w = [0, 1, 2].map((k) => p[h * 3 + k] - p[f * 3 + k]); row.bend = Math.min(row.bend, 180 - Math.acos(Math.max(-1, Math.min(1, (g[0] * w[0] + g[1] * w[1] + g[2] * w[2]) / Math.hypot(...g) / Math.hypot(...w)))) * 180 / Math.PI); if (last) row.step = Math.max(row.step, Math.hypot(...[0, 1, 2].map((k) => p[u * 3 + k] - last![u * 3 + k]))); }
    row.ahead = Math.max(row.ahead, p[2] - p[B.head * 3 + 2]); last = p.slice();
  }
  return row;
}
if (import.meta.main) for (const kind of KINDS) { const r = wheel(kind); console.log(kind.padEnd(12), `palm off ${(r.off * 100).toFixed(1)} cm, elbow bent at least ${r.bend.toFixed(0)}, head ${(r.ahead * 100).toFixed(0)} cm before the hips, shoulder ${(r.step * 100).toFixed(1)} cm a picture`); }
