// Hands that hold nothing: no claws. Measures them in the poses of play, and the four shapes themselves, and draws them for hands.mjs.
import { Animator, type Shown } from '../../../src/client/characters/players/animator.ts';
import { B, FINGERS } from '../../../src/client/characters/players/data.ts';
import { shapes, type HandShape } from '../../../src/client/characters/players/hands.ts';
import { Pose, type Rig } from '../../../src/client/characters/players/skeleton.ts';
import { newMotion, stepMovement, type MovementWorld } from '../../../src/shared/movement.ts';
import type { PlayerState } from '../../../src/shared/types.ts';
import { loadRig } from './whole.ts';

type V = [number, number, number]; type Side = 'L' | 'R';
const minus = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], long = (a: V) => Math.hypot(...a), dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], angle = (a: V, b: V) => Math.acos(Math.max(-1, Math.min(1, dot(a, b) / (long(a) * long(b) || 1)))) * 180 / Math.PI;

export interface Hand { /** The ends of neighbouring fingers: the widest gap across the hand, and the smallest distance in any direction, cm. */ gap: number; tight: number; /** Degrees between forefinger and little finger, seen on the palm. */ fan: number; /** How far the four fingers are bent, all three joints together, on average. */ bend: number; /** From the end of the thumb to the forefinger, cm. */ thumb: number; /** From the end of the thumb to the nearer end of forefinger and middle finger, cm: what fits between, and the flesh round it. */ pinch: number; /** Lowest and highest joint of the fingers above the ground, cm. */ low: number; high: number }
export function hand(rig: Rig, pose: Pose, S: Side): Hand {
  const at = (b: number): V => [pose.p[b * 3], pose.p[b * 3 + 1], pose.p[b * 3 + 2]], bones = FINGERS[S], wrist = at(B[`hand${S}`]);
  // The last bone has no end in the skeleton. It goes on as the one before, turned by its own joint, two thirds as long.
  const end = (f: number): V => { const b = bones[f * 3 + 1], c = bones[f * 3 + 2], d: V = [0, 1, 2].map((k) => (rig.rest[c * 3 + k] - rig.rest[b * 3 + k]) * 0.75) as V, q = pose.q.subarray(c * 4, c * 4 + 4), t: V = [2 * (q[1] * d[2] - q[2] * d[1]), 2 * (q[2] * d[0] - q[0] * d[2]), 2 * (q[0] * d[1] - q[1] * d[0])], p = at(c); return [p[0] + d[0] + q[3] * t[0] + q[1] * t[2] - q[2] * t[1], p[1] + d[1] + q[3] * t[1] + q[2] * t[0] - q[0] * t[2], p[2] + d[2] + q[3] * t[2] + q[0] * t[1] - q[1] * t[0]]; };
  const tips = [0, 1, 2, 3, 4].map(end), chain = (f: number) => [at(bones[f * 3]), at(bones[f * 3 + 1]), at(bones[f * 3 + 2]), tips[f]], gaps = [0, 1, 2].map((f) => long(minus(tips[f], tips[f + 1])) * 100);
  const palm = minus(at(bones[3]), wrist); let bend = 0; for (let f = 0; f < 4; f++) { const c = chain(f); bend += (angle(minus(c[1], c[0]), minus(c[2], c[1])) + angle(minus(c[2], c[1]), minus(c[3], c[2])) + angle(palm, minus(c[1], c[0]))) / 4; }
  // The fan without the bend: only what lies across the hand.
  const row = minus(at(bones[0]), at(bones[9])), l = long(palm), u = palm.map((x) => x / l) as V, w = row.map((x, k) => x - u[k] * dot(row, u)) as V, r = long(w), lean = (f: number) => { const c = chain(f), d = minus(c[1], c[0]); return Math.asin(Math.max(-1, Math.min(1, dot(d, w) / r / long(d)))) * 180 / Math.PI; };
  const c = chain(0), T = tips[4]; let thumb = Infinity; for (let i = 0; i < 3; i++) for (let k = 0; k <= 8; k++) thumb = Math.min(thumb, long(minus(T, [0, 1, 2].map((n) => c[i][n] + (c[i + 1][n] - c[i][n]) * k / 8) as V)) * 100);
  const heights = [0, 1, 2, 3, 4].flatMap(chain).map((p) => p[1] * 100); const across = [0, 1, 2].map((f) => Math.abs(dot(minus(tips[f], tips[f + 1]), w)) / r * 100); return { gap: Math.max(...across), tight: Math.min(...gaps), fan: lean(0) - lean(3), bend, thumb, pinch: Math.min(long(minus(T, tips[0])), long(minus(T, tips[1]))) * 100, low: Math.min(...heights), high: Math.max(...heights) };
}

const LIMITS: Partial<Record<HandShape, { gap: number; fan: [number, number]; bend: [number, number]; thumb: number }>> = {
  relaxed: { gap: 2.6, fan: [-14, 4], bend: [50, 80], thumb: 3.2 }, fist: { gap: 2.4, fan: [-14, 4], bend: [170, 260], thumb: 3.4 }, ground: { gap: 3, fan: [2, 16], bend: [0, 40], thumb: 7 }, wall: { gap: 4.2, fan: [12, 32], bend: [0, 50], thumb: 8 },
};
export function hands(folder: string, print = false): string[] {
  const rig = loadRig(folder, []), out: string[] = [], round = (h: Hand) => Object.entries(h).map(([k, v]) => `${k} ${v.toFixed(1)}`).join('  ');
  const judge = (name: string, h: Hand, as: HandShape) => { const l = LIMITS[as]!, say = (t: string) => out.push(`${name}: ${t}`); if (print) console.log(name.padEnd(30), round(h)); if (h.gap > l.gap) say(`fingers stand ${h.gap.toFixed(1)} cm apart at their ends, not ${l.gap}`); if (h.tight < 1.1) say(`two fingers go into each other, ${h.tight.toFixed(1)} cm between their middles`); if (h.fan < l.fan[0] || h.fan > l.fan[1]) say(`fingers fan out by ${h.fan.toFixed(0)} degrees`); if (h.bend < l.bend[0] || h.bend > l.bend[1]) say(`fingers are bent by ${h.bend.toFixed(0)} degrees, not ${l.bend.join(' to ')}`); if (h.thumb > l.thumb) say(`the thumb stands ${h.thumb.toFixed(1)} cm off the forefinger`); if (h.thumb < 1) say('the thumb goes into the forefinger'); };
  const pose = new Pose(); for (const name of Object.keys(LIMITS) as HandShape[]) for (const S of ['L', 'R'] as const) { rig.solve(pose); FINGERS[S].forEach((b, i) => { pose.local.set(shapes(rig)[S][name].subarray(i * 4, i * 4 + 4), b * 4); rig.joint(pose, b); }); judge(`shape ${name} ${S}`, hand(rig, pose, S), name); }
  const flat: MovementWorld = { groundHeight: () => 0 };
  // Everybody whose hand is free, over two seconds of play. The worst moment counts.
  for (const [name, change, ahead, more] of [['stands, no weapon', { unarmed: true }, 0, { lowered: true }], ['strolls, no weapon', { unarmed: true }, 0.3, { lowered: true }], ['runs, no weapon', { unarmed: true }, 1, { lowered: true }], ['walks with a pistol', { weapon: 'pistol' }, 0.3, { lowered: true }], ['crawls', { weapon: 'pistol', stance: 'downed', health: 0 }, 1, {}]] as [string, Partial<PlayerState>, number, Partial<Shown>][]) {
    const a = new Animator(rig); let p = { id: 0, character: 'raghav', position: [0, 0, 0], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'carbine', ammo: 9, reserve: 9, reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion(), ...change } as PlayerState;
    const s: Shown = { state: p, position: [0, 0, 0], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: true, cold: false, friend: null, watched: false, ...more }, crawls = name === 'crawls', free: Side[] = change.unarmed ? ['L', 'R'] : ['L'], worst: Record<string, Hand> = {}; let shuts = 0, quick = -1, lies = 0, seen = 0, deep = Infinity;
    for (let f = 0; f < 480; f++) {
      if (f % 2 === 0) p = { ...stepMovement(p, { seq: f, moveX: 0, moveY: ahead, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }, flat), ...(change.unarmed && { unarmed: true }) }; s.state = p; s.position = [...p.position]; a.update(1 / 60, s, flat as never, null); if (name.startsWith('runs')) { const b = hand(rig, a.pose, 'L').bend; if (quick < 0 && b > 70) quick = f; if (quick >= 0 && !shuts && b > 155) shuts = Math.max(1, f - quick); } if (f < 360) continue;
      for (const S of free) { const h = hand(rig, a.pose, S), o = (worst[S] ??= { ...h }); if (crawls) { deep = Math.min(deep, h.low); seen++; if (h.high < 7.5 && h.bend < 45) lies++; } if (h.gap > o.gap || h.thumb > o.thumb) worst[S] = { ...h, gap: Math.max(h.gap, o.gap), thumb: Math.max(h.thumb, o.thumb) }; }
    }
    for (const S of free) { const h = worst[S]; if (print) console.log(`${name} ${S}`.padEnd(30), round(h)); if (!crawls && h.gap > 2.6) out.push(`${name}: fingers of the ${S === 'L' ? 'left' : 'right'} hand stand ${h.gap.toFixed(1)} cm apart`); if (!crawls && h.thumb > 3.6) out.push(`${name}: the ${S === 'L' ? 'left' : 'right'} thumb stands ${h.thumb.toFixed(1)} cm off`); }
    if (name.startsWith('runs')) { for (const S of free) { const h = worst[S]; if (h.bend < 140) out.push(`${name}: the ${S === 'L' ? 'left' : 'right'} hand stays open, bent by ${h.bend.toFixed(0)} degrees`); } if (print) console.log(`  from half open to closed in ${(shuts * 1000 / 60).toFixed(0)} ms`); if (shuts < 8 || shuts > 30) out.push(`${name}: the hand closes in ${(shuts * 1000 / 60).toFixed(0)} ms`); }
    if (crawls) { if (print) console.log(`  the free hand lies flat ${(lies / seen * 100).toFixed(0)}% of the time, lowest joint ${deep.toFixed(1)} cm`); if (lies / seen < 0.35) out.push(`crawls: the free hand lies flat only ${(lies / seen * 100).toFixed(0)}% of the time`); if (deep < -0.5) out.push(`crawls: a finger is ${(-deep).toFixed(1)} cm under the ground`); }
  }
  return out;
}
