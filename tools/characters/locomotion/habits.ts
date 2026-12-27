// What the shoes do under ordinary hands: each pattern of keys begins at sixteen moments of the stride, by the game's own movement and animator, without
// a browser. A shoe stands when its ball is within 2.5 cm of the floor, whatever the animator says of it.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/habits.ts [pattern] [--each] [--show pattern:n]
import { readFileSync } from 'node:fs';
import { gait } from '../../../src/shared/gait.ts';
import { Button as K } from '../../../src/shared/types.ts';
import { Animator, type Shown } from '../../../src/client/characters/players/animator.ts';
import { Rig } from '../../../src/client/characters/players/skeleton.ts';
import { B, grips } from '../../../src/client/characters/players/data.ts';
import { Walker, type Leg } from './course.ts';
import type { World } from '../../../src/sim/world.ts';
gait.on = true;
const args = process.argv.slice(2), from = new URL('../../../assets/built/characters/players/', import.meta.url), read = (n: string) => readFileSync(new URL(n, from)), ints = (b: Buffer) => new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
const info = JSON.parse(read('motion.json').toString()), rig = new Rig({ moves: { info: JSON.parse(read('moves.json').toString()), bin: ints(read('moves.bin')) }, frames: ints(read('motion.bin')), clips: Object.fromEntries(info.clips.map((c: { name: string }) => [c.name, c])), parent: info.parents, rest: Float32Array.from(info.rest.flat()), tips: info.tips }, grips(JSON.parse(read('grips.json').toString())));
type M = [number, number]; const F: M = [0, 1], leg = (move: M | undefined, time: number, more: Partial<Leg> = {}): Leg => ({ name: '', move, time, ...more }), rest = (time = 1.2) => leg(undefined, time), calm = { calm: true }, run = { keys: K.sprint };
/** `n` is the moment of the stride at which it happens: 0 to 15 times 45 ms, a whole double step. */
export const HABITS: Record<string, (t: number) => Leg[]> = {
  'walk, stop': (t) => [leg(F, 1.4 + t, calm), rest()],
  'jog, stop': (t) => [leg(F, 1.4 + t), rest()],
  'sprint, stop': (t) => [leg(F, 2 + t, run), rest(1.6)],
  'start, let go soon': (t) => [leg(F, 0.1 + t), rest()],
  'taps': (t) => [leg(F, 0.8 + t), rest(0.17), leg(F, 0.3), rest(0.13), leg(F, 0.2), rest(0.3), leg(F, 0.5), rest(0.9)],
  'jog, key back': (t) => [leg(F, 1.4 + t), leg([0, -1], 1.2), rest(0.6)],
  'walk, key back': (t) => [leg(F, 1.4 + t, calm), leg([0, -1], 1.4, calm), rest(0.6)],
  'jog, key right': (t) => [leg(F, 1.4 + t), leg([1, 0], 1.2), rest(0.6)],
  'zigzag': (t) => [leg(F, 1.2 + t), leg([-0.7, 0.7], 0.5), leg([0.7, 0.7], 0.5), leg([-0.7, 0.7], 0.5), rest(0.6)],
  'right and left': (t) => [leg([1, 0], 0.8 + t), leg([-1, 0], 0.7), leg([1, 0], 0.7), rest(0.6)],
  'jog, look round': (t) => [leg(F, 1.4 + t), leg(F, 1.4, { flick: [Math.PI * 0.75, 0.3] })],
  'sprint, look round': (t) => [leg(F, 2 + t, run), leg(F, 1.6, { keys: K.sprint, flick: [Math.PI * 0.75, 0.3] })],
  'jog into sprint and back': (t) => [leg(F, 1 + t), leg(F, 1.2, run), leg(F, 1.2)],
  'aim and go round': (t) => [leg(F, 1 + t), leg(F, 0.7, { keys: K.aim }), leg([1, 0], 0.7, { keys: K.aim }), leg([0, -1], 0.7, { keys: K.aim }), rest(0.6)],
  'turn on the spot': (t) => [rest(0.6 + t), leg(undefined, 1, { flick: [Math.PI / 2, 0.35] }), leg(undefined, 1, { flick: [-Math.PI * 0.8, 0.4] })],
  'start from a turn': (t) => [rest(0.6), leg(undefined, 0.1 + t / 2, { flick: [2, 0.4] }), leg(F, 1.2)],
  // From here on the ground is not flat: a kerb of 15 cm every 2.5 m up and down, and stairs of 17 by 29 cm.
  'kerbs': (t) => [leg(F, 2.6 + t), rest(1), leg(F, 1.5), rest(0.8)],
  'kerbs at a walk': (t) => [leg(F, 2.6 + t, calm), rest(1), leg(F, 1.5, calm), rest(0.8)],
  'stairs': (t) => [leg(F, 2.2 + t), rest(1), leg(F, 1), leg([0, -1], 1.2), rest(0.8)],
};
const wants = args.find((a) => !a.startsWith('--')) ?? '', at = B as Record<string, number>, names = Object.keys(at);
const all: Record<string, string | number>[] = [], show = args.includes('--show') ? args[args.indexOf('--show') + 1].split(':') : null;
for (const [name, legs] of Object.entries(HABITS)) {
  if (show ? name !== show[0] : !name.includes(wants)) continue; let steps = 0, over = 0, far = 0, pops = 0, jolts = 0, hips = 0, secs = 0, hang = 0, hung = 0, air = 0, hangAt = '', grazes = 0, deep = 0, deepAt = '', lifted = 0, liftAt = ''; const slid: number[] = []; let worst = [0, ''] as [number, string], pop = [0, ''] as [number, string], jolt = [0, ''] as [number, string];
  for (let n = 0; n < 16; n++) {
    if (show && +show[1] !== n) continue;
    const ls = legs(n * 0.045), floor = name.startsWith('kerb') ? (z: number) => (Math.floor(-z / 2.5) & 1) * 0.15 : name === 'stairs' ? (z: number) => Math.max(0, Math.min(14, Math.floor((-z - 3) / 0.29))) * 0.17 : null,
      w = new Walker([0, 0, 0], 'raghav', 'carbine', ls, floor && { groundHeight: (_x: number, z: number, max = Infinity) => { let h = floor(z); while (h > max) h -= name === 'stairs' ? 0.17 : 0.15; return h; }, blocked: () => false } as any), a = new Animator(rig), world = w.world as unknown as World;
    const s: Shown = { state: w.seen.state, position: [0, 0, 0], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false } as Shown;
    const feet = [0, 1].map(() => ({ x: 0, z: 0, d: 0, k: 0, t: 0, on: false, was: 0 })), old: number[][] = []; let t = 0, still = 0;
    const close = (f: (typeof feet)[0]) => { if (f.on && f.k > 2) { steps++; slid.push(f.d); if (f.d > 0.06) over++; if (f.d > 0.1) far++; if (f.d > worst[0]) worst = [f.d, `${n} ${f.t.toFixed(2)}`]; } f.on = false; };
    while (true) {
      const q = w.step(1 / 60); if (w.done) break; t += 1 / 60; s.state = q.state; for (let i = 0; i < 3; i++) s.position[i] = q.position[i]; s.yaw = q.yaw; s.pitch = q.pitch; s.zoom += (+!!q.state.aiming - s.zoom) * 0.15;
      a.update(1 / 60, s, world, null); const c = Math.cos(a.yaw), m = Math.sin(a.yaw), { p } = a.pose, put = (j: number) => [s.position[0] + p[j * 3] * c + p[j * 3 + 2] * m, s.position[1] + p[j * 3 + 1], s.position[2] - p[j * 3] * m + p[j * 3 + 2] * c];
      const line: string[] = [], v = Math.hypot(q.state.velocity[0], q.state.velocity[2]);
      feet.forEach((f, k) => { const [x, y, z] = put(k ? at.toeR : at.toeL), h = y - 0.0084 - w.world.groundHeight(x, z, s.position[1] + 0.45), d = Math.hypot(x - f.x, z - f.z), g = (a as any).going.down[k]; if (t > 0.1) { if (h <= 0.025) { if (!f.on) { f.on = true; f.d = 0; f.k = 0; f.t = t; } else if (d > 0.012 + v / 45) { /* As fast as a leg swings: it brushes the floor or an edge, it does not stand and slide. */ grazes++; if (h < deep) { deep = h; deepAt = `${n} ${t.toFixed(2)}`; } } else { f.d += d; f.k++; } } else close(f); /* A shoe that stood is gone in one picture. */ if (f.was < 0.012 && d > 0.075 && h < 0.06) { pops++; if (d > pop[0]) pop = [d, `${n} ${t.toFixed(2)}`]; } } f.was = d; f.x = x; f.z = z; if (v < 0.05 && q.state.velocity[1] === 0 && t > 0.5 && (still += 0.5) > 24 && h > lifted) { lifted = h; liftAt = `${n} ${t.toFixed(2)}`; } if (v >= 0.05) still = 0; line.push(`${k ? 'R' : 'L'} h ${(h * 100).toFixed(1).padStart(5)} way ${(d * 100).toFixed(1).padStart(5)} ${g ? 'down' : '  up'}`); });
      { /* Neither shoe on the floor while his speed changes against his way: nobody brakes on air. */ const V = q.state.velocity, W = q.before.velocity, against = v > 0.4 && v < 4.6 && ((V[0] - W[0]) * W[0] + (V[2] - W[2]) * W[2]) / v < -0.08; air = feet.every((f) => !f.on) ? air + 1 : 0; if (against && air > 3) hang++; if (against && air > hung) { hung = air; hangAt = `${n} ${t.toFixed(2)}`; } }
      const j = Array.from({ length: 28 }, (_, b) => put(b)).flat(); if (old.length > 1 && t > 0.2) { for (let b = 0; b < 28; b++) { let d = 0; for (let i = b * 3; i < b * 3 + 3; i++) d += (j[i] - 2 * old[1][i] + old[0][i]) ** 2; d = Math.sqrt(d); if (d > 0.12) { jolts++; } if (d > jolt[0]) jolt = [d, `${names.find((x) => at[x] === b)} ${n} ${t.toFixed(2)}`]; } hips = Math.max(hips, Math.abs(j[1] - old[1][1])); } old.push(j); if (old.length > 2) old.shift();
      if (show) { const W = (a as any).walk; console.log(t.toFixed(2), 'v', v.toFixed(2), 'yaw', a.yaw.toFixed(2), 'key', q.leg.move ?? '-', line.join(' | '), W?.on ? 'take' : 'own ', W?.strides.climb.on ? 'climb' : '', W?.mover.aside ? 'aside' : '', 'brake', W?.brake.toFixed(2), 'frame', W?.mover.frame.toFixed(0), args.includes('--more') ? `y ${s.position[1].toFixed(2)} hips ${(put(0)[1] - s.position[1]).toFixed(2)} level ${((W?.strides.level ?? 0) - s.position[1]).toFixed(2)} lower ${W?.strides.lower.toFixed(2)} floors ${W?.strides.foot.map((f: any) => (f.floor - s.position[1]).toFixed(2) + '>' + (f.next - s.position[1]).toFixed(2)).join(' ')} at ${W?.strides.foot.map((f: any) => (-(f.z - s.position[2])).toFixed(2)).join(' ')} z ${(-s.position[2]).toFixed(2)}` : ''); }
    }
    feet.forEach(close); secs += t;
  }
  slid.sort((x, y) => x - y); const cm = (x: number) => +(x * 100).toFixed(1); all.push({ pattern: name, steps, 'over 6 cm %': +(100 * over / steps).toFixed(1), 'over 10 cm': far, 'worst cm': cm(worst[0]), 'n t': worst[1], grazes, 'deep cm': cm(deep), 'deep at': deepAt, 'stands, shoe up cm': cm(lifted), 'up at': liftAt, 'brakes on air': hang, 'longest s': +(hung / 60).toFixed(2), 'air at': hangAt, pops, 'pop cm': cm(pop[0]), 'pop at': pop[1], jolts, 'jolt cm': cm(jolt[0]), 'jolt at': jolt[1], 'hips up/down cm': cm(hips) });
}
if (!show) { console.table(all); const sum = (k: string) => all.reduce((x, r) => x + +r[k], 0); console.log('ALL steps', sum('steps'), 'over 6 cm', all.reduce((x, r) => x + Math.round(+r['over 6 cm %'] * +r.steps / 100), 0), 'over 10', sum('over 10 cm'), 'brakes on air', sum('brakes on air'), 'grazes', sum('grazes'), 'pops', sum('pops'), 'jolts', sum('jolts')); }
