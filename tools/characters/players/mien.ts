// Faces in ordinary play, in numbers: do the eyes look at things, does effort build up and fade, does the mouth breathe with the chest, and what does it cost?
import { Animator, type Shown } from '../../../src/client/characters/players/animator.ts';
import { B, FACE } from '../../../src/client/characters/players/data.ts';
import { qeuler, rotate } from '../../../src/client/characters/players/maths.ts';
import { Mien, type Sight, type Toil } from '../../../src/client/characters/players/mien.ts';
import { newMotion, stepMovement, type MovementWorld } from '../../../src/shared/movement.ts';
import { Button as K, type PlayerState } from '../../../src/shared/types.ts';
import { loadRig } from './whole.ts';
import type { Rig } from '../../../src/client/characters/players/skeleton.ts';

const dt = 1 / 60, flat: MovementWorld = { groundHeight: () => 0 };
/** Somebody who plays, without a game round him. `now` is called before every picture and may change everything. */
class Actor {
  a: Animator; m = new Mien(); toil: Toil = { speed: 0, heavy: 0, down: false, aims: false, speaks: false, dead: false, blind: false }; sights: Sight[] = []; keys = 0; ahead = 0; /** Turns the head after the animator, as the look over the shoulder does. */ head: ((i: number) => void) | null = null; f = 0; p: PlayerState; s: Shown;
  private rig: Rig;
  constructor(rig: Rig, change: Partial<PlayerState> = {}) {
    this.rig = rig; this.m.stern = true; this.a = new Animator(rig); this.p = { id: 0, character: 'raghav', position: [0, 0, 0], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'pistol', ammo: 9, reserve: 9, reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion(), ...change };
    this.s = { state: this.p, position: [0, 0, 0], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: true, safe: true, cold: false, friend: null, watched: false };
  }
  local = (x: number, y: number, z: number, out: Float32Array) => { const c = Math.cos(this.a.yaw), n = Math.sin(this.a.yaw), dx = x - this.s.position[0], dz = z - this.s.position[2]; out[0] = dx * c - dz * n; out[1] = y - this.s.position[1]; out[2] = dx * n + dz * c; };
  step() {
    const { p, s, a, m, toil: t } = this; if (this.f % 2 === 0) this.p = stepMovement(p, { seq: this.f, moveX: 0, moveY: this.ahead, yaw: 0, pitch: 0, buttons: this.keys, weaponSlot: 0 }, flat); this.f++; s.state = this.p; s.position = [...this.p.position];
    t.speed = Math.hypot(this.p.velocity[0], this.p.velocity[2]); t.down = this.p.stance === 'downed'; t.aims = this.p.aiming; m.breathe(dt, t); (s as { breath?: number }).breath = m.breath; a.update(dt, s, flat as never, null); this.head?.(this.f); m.toil(dt, t, a.face); m.look(dt, t, this.sights, this.rig, a.pose, this.local);
  }
  /** Degrees between where the left eye points and a place in the world. */
  off(to: Sight): number { const v = new Float32Array(3), w = new Float32Array(3), { p, q } = this.a.pose, e = B.eyeL; rotate(v, 0, q, e * 4, 0, 0, -1); this.local(to.x, to.y, to.z, w); for (let k = 0; k < 3; k++) w[k] -= (p[B.eyeL * 3 + k] + p[B.eyeR * 3 + k]) / 2; const l = Math.hypot(...w); return Math.acos(Math.min(1, (v[0] * w[0] + v[1] * w[1] + v[2] * w[2]) / l)) * 180 / Math.PI; }
}
const spread = (x: number[]) => { const m = x.reduce((a, b) => a + b, 0) / x.length; return [m, Math.sqrt(x.reduce((a, b) => a + (b - m) ** 2, 0) / x.length)]; };

export interface Shot { name: string; face: number[]; eyes: [number, number]; pose: string }
export function mien(folder: string, print = false): { problems: string[]; shots: Shot[] } {
  const rig = loadRig(folder, []), out: string[] = [], shots: Shot[] = [], say = (...t: unknown[]) => { if (print) console.log(...t); }, want = (ok: boolean, text: string) => { if (!ok) out.push(text); };
  const keep = (name: string, x: Actor, pose = 'ease') => { const l = x.a.pose.local, o = B.eyeL * 4; shots.push({ name, face: [...x.m.face], pose, eyes: [Math.atan2(2 * (l[o + 1] * l[o + 3] + l[o] * l[o + 2]), 1 - 2 * (l[o] * l[o] + l[o + 1] * l[o + 1])), Math.asin(Math.max(-1, Math.min(1, 2 * (l[o] * l[o + 3] - l[o + 1] * l[o + 2]))))] }); };
  { // Two quiet minutes: blinks.
    const x = new Actor(rig), at: number[] = []; let shut = false; for (let i = 0; i < 7200; i++) { x.step(); const now = x.m.face[FACE.blink] > 0.8; if (now && !shut) at.push(i * dt); shut = now; if (i === 300) keep('at rest', x); }
    const gaps = at.slice(1).map((t, i) => t - at[i]), [mean, wide] = spread(gaps); say(`blinks: ${(at.length / 2).toFixed(0)} a minute, ${mean.toFixed(1)} s apart, give or take ${wide.toFixed(1)}`); want(at.length / 2 > 8 && at.length / 2 < 30, `${(at.length / 2).toFixed(0)} blinks a minute`); want(wide > mean * 0.3, 'blinks come like a clock');
  }
  // What the eyes do with something that is there.
  const watch = (name: string, sights: Sight[], least: number, most: number, change: (x: Actor, i: number) => void = () => {}) => {
    const x = new Actor(rig); x.sights = sights; let on = 0, off = 0, jumps = 0, worst = 0, wide = 0, was: Sight | null = null, since = 0; const N = 3600;
    for (let i = 0; i < N; i++) { change(x, i); x.step(); if (x.m.at) { since = x.m.at === was || (was && x.m.at.id === was.id && x.m.at.kind === was.kind) ? since + 1 : 0; if (since > 12) { on++; const d = x.off(x.m.at); off += d; worst = Math.max(worst, d); if (on === 40) keep(name, x); } } if (x.m.at !== was) jumps++; was = x.m.at; const l = x.a.pose.local, o = B.eyeL * 4; wide = Math.max(wide, 2 * Math.acos(Math.min(1, Math.abs(l[o + 3]))) * 180 / Math.PI); }
    const share = on / N; say(`${name}: eyes on it ${(share * 100).toFixed(0)}% of the time, ${(off / Math.max(1, on)).toFixed(1)} degrees off on average, ${worst.toFixed(1)} at worst, ${(jumps / (N * dt) * 60).toFixed(0)} changes a minute, eyes turned ${wide.toFixed(0)} degrees at most`);
    want(share >= least && share <= most, `${name}: eyes are on it ${(share * 100).toFixed(0)}% of the time, not ${least * 100} to ${most * 100}`); want(on === 0 || off / on < 1.5, `${name}: eyes miss it by ${(off / on).toFixed(1)} degrees`); want(wide < 45, `${name}: eyes turn by ${wide.toFixed(0)} degrees`);
  };
  watch('a soldier to the left', [{ kind: 'danger', id: 1, x: -5, y: 1.6, z: -12 }], 0.35, 0.9); watch('a soldier behind him', [{ kind: 'danger', id: 1, x: 2, y: 1.6, z: 12 }], 0, 0.001);
  watch('a friend who speaks', [{ kind: 'speaks', id: 2, x: 0.9, y: 1.68, z: -2 }, { kind: 'friend', id: 2, x: 0.9, y: 1.68, z: -2 }], 0.45, 0.92); watch('a bottle on the ground', [{ kind: 'reach', id: 3, x: 0.5, y: 0.4, z: -2.9 }], 0.05, 0.4);
  const walks: Sight = { kind: 'danger', id: 4, x: -4, y: 1.6, z: -9 }; watch('a soldier who walks past', [walks], 0.3, 0.9, (_x, i) => { walks.x = 4 * Math.sin(i / 60 * 0.35); });
  for (const [name, x0, z0] of [['straight behind him', 0.4, 8], ['behind him to the left', -5, 7]] as const) { // The head goes round for 0.8 s every 3 s; a friend walks beside him.
    const x = new Actor(rig); x.sights = [{ kind: 'danger', id: 1, x: x0, y: 1.6, z: z0 }, { kind: 'friend', id: 2, x: 1.2, y: 1.68, z: -1.5 }]; let there = 0, wrong = 0, n = 0, was = 0, jump = 0; const turn = new Float32Array(4);
    x.head = (i) => { const u = (i / 60) % 3, k = u < 0.8 ? Math.sin(Math.PI * Math.min(1, u / 0.3) / 2) * (u > 0.6 ? 1 - (u - 0.6) / 0.2 : 1) : 0; qeuler(turn, 0, 1.35 * k, 0, 0); const l = x.a.pose.local, o = B.head * 4; l.set(turn, o); for (const b of [B.head, B.eyeL, B.eyeR]) rig.joint(x.a.pose, b); };
    for (let i = 0; i < 1800; i++) { x.step(); const u = (i / 60) % 3, l = x.a.pose.local, o = B.eyeL * 4, yaw = 2 * Math.atan2(l[o + 1], l[o + 3]); if (i > 60) jump = Math.max(jump, Math.abs(yaw - was)); was = yaw; if (u > 0.35 && u < 0.58) { n++; if (yaw > 0.4) there++; if (yaw < -0.05) wrong++; if (i === 570) keep(`over the shoulder, ${name}`, x); } }
    say(`somebody ${name}: while the head is round, eyes are in that corner ${(there / n * 100).toFixed(0)}% of the time and on the wrong side ${(wrong / n * 100).toFixed(0)}%`); want(there / n > 0.85 && wrong === 0, `somebody ${name}: head and eyes disagree`);
  }
  { // A sprint of 12 s, then standing.
    const x = new Actor(rig), line: number[] = [], open: number[] = [], air: number[] = []; let jump = 0, last = 0; for (let i = 0; i < 60 * 52; i++) { x.ahead = i < 720 ? 1 : 0; x.keys = i < 720 ? K.sprint : 0; x.step(); if (i > 60) jump = Math.max(jump, Math.abs(x.m.breath - last)); last = x.m.breath; line.push(Math.max(x.m.face[FACE.effort], x.m.face[FACE.worry], x.m.face[FACE.jaw])); if (i > 720 && i < 1200) { open.push(x.m.face[FACE.jaw]); air.push(x.m.breath); } if (i === 150) keep('sprint, 2 s', x, 'ease'); if (i === 700) keep('sprint, 12 s', x); if (i === 960) keep('4 s after', x); if (i === 2400) keep('28 s after', x); }
    const peak = Math.max(...line.slice(600, 720)), mean = (from: number, to: number) => line.slice(from, to).reduce((a, b) => a + b, 0) / (to - from), back = line.findIndex((_, i) => i > 720 && i + 120 < line.length && mean(i, i + 120) < peak * 0.35) - 720, [mo, so] = spread(open), [ma, sa] = spread(air), joint = open.reduce((s, o, i) => s + (o - mo) * (air[i] - ma), 0) / open.length / (so * sa);
    say(`sprint: after 1 s ${line[60].toFixed(2)}, after 4 s ${line[240].toFixed(2)}, after 12 s ${peak.toFixed(2)}; calm again after ${(back * dt).toFixed(1)} s; mouth and breath go together ${joint.toFixed(2)}; largest step of the breath ${jump.toFixed(3)}`);
    want(line[60] < peak * 0.7 && peak > 0.35, 'a sprint shows in the face at once, or not at all'); want(back * dt > 3 && back * dt < 20, `after a sprint he is calm again in ${(back * dt).toFixed(1)} s`); want(joint > 0.7, 'the mouth does not breathe with the chest'); want(jump < 0.12, 'the breath jumps');
  }
  { // A load for five seconds.
    const x = new Actor(rig), line: number[] = []; for (let i = 0; i < 900; i++) { x.toil.heavy = i > 60 && i < 360 ? 0.85 : 0; x.step(); line.push(x.m.face[FACE.effort]); if (i === 240) keep('lifts', x); } const gone = line.findIndex((v, i) => i > 360 && v < line[340] * 0.2) - 360; say(`lifts: ${line[90].toFixed(2)} after half a second, ${line[340].toFixed(2)} at the end, gone after ${(gone * dt).toFixed(1)} s`); want(line[90] > 0.4 && gone * dt > 1 && gone * dt < 6, 'lifting does not show, or goes at once');
  }
  { // A blow.
    const x = new Actor(rig), line: number[] = []; for (let i = 0; i < 600; i++) { if (i === 60) x.a.hit(0, 25); x.step(); line.push(x.m.face[FACE.pain]); if (i === 78) keep('hit', x); if (i === 150) keep('1.5 s later', x); } const peak = Math.max(...line), gone = line.findIndex((v, i) => i > 70 && v < 0.08) - 60; say(`hit: pain ${peak.toFixed(2)}, gone after ${(gone * dt).toFixed(1)} s`); want(peak > 0.5 && gone * dt > 1.5 && gone * dt < 6, `pain is gone after ${(gone * dt).toFixed(1)} s`);
  }
  { const x = new Actor(rig, { stance: 'downed', health: 0 }); x.ahead = 1; const line: number[] = []; for (let i = 0; i < 900; i++) { x.step(); line.push(x.m.face[FACE.pain]); if (i === 700) keep('crawls wounded', x, 'ease'); } const [m] = spread(line.slice(200)); say(`crawls: pain ${m.toFixed(2)}, between ${Math.min(...line.slice(200)).toFixed(2)} and ${Math.max(...line.slice(200)).toFixed(2)}`); want(m > 0.35 && m < 0.85, 'crawling wounded does not hurt'); }
  { // What it costs.
    const x = new Actor(rig); x.sights = [walks, { kind: 'speaks', id: 2, x: 0.9, y: 1.68, z: -2 }, { kind: 'reach', id: 3, x: 0.5, y: 0.4, z: -2.9 }]; for (let i = 0; i < 600; i++) x.step(); const N = 40000, time = (f: () => void) => { const t = performance.now(); for (let i = 0; i < N; i++) f(); return (performance.now() - t) / N * 1000; };
    time(() => { x.m.toil(dt, x.toil, x.a.face); x.m.look(dt, x.toil, x.sights, rig, x.a.pose, x.local); }); const near = time(() => { x.m.toil(dt, x.toil, x.a.face); x.m.look(dt, x.toil, x.sights, rig, x.a.pose, x.local); }), far = time(() => x.m.plain(x.a.face)); say(`cost: ${near.toFixed(2)} microseconds for a face near the lens, ${far.toFixed(2)} further away than 15 m`); want(near < 40, `a face costs ${near.toFixed(0)} microseconds`);
  }
  return { problems: out, shots };
}
