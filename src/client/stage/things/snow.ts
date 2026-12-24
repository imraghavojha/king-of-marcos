import * as T from 'three/webgpu';
import type { Vec3 } from '../../../shared/types.ts';
import { blend, clamp, look, mix, near, sides, thing, w, type Look, type Make, type P2 } from './make.ts';
import { chalk } from './tower.ts';

// Mission 10. Wet snow from a yard, which has grass and gravel in it. Card and staples. Eleven coats of other people.

/** Snow that has been rolled over a yard: blue in the hollows, and dirty where it touched the ground. */
const snowed = (dirt: number, seed = 0): Look => look('snow', (x, y, z) => { const n = Math.sin(x * 23 + seed) * Math.sin(y * 19 + z * 27 + seed * 2); return n > 0.62 - dirt * 0.4 ? 0x9a968a : n < -0.55 ? 0xb4c0cc : 0xd5dadd; });
const HALF = Math.PI / 2, twig = look('wood', 0x46362a, { under: 0x86705a }), coal = look('earth', 0x141414, { rough: 0.7 });
const hay = look('cloth', 0x7a7044, { edge: 0 });
/** Lumps and the flat stripes that rolling leaves. */
const lumps = (seed: number, much = 0.05) => (x: number, y: number, z: number): number => 1 + much * (Math.sin(x * 5 + seed) * Math.sin(y * 6 + seed * 3) + 0.6 * Math.sin(z * 9 + x * 4 + seed)) - 0.03 * Math.abs(Math.sin(Math.atan2(z, y) * 5));
function litter(m: Make, r: number, y: number, n: number, seed: number): void {
  // Straw and twigs that were rolled in: one end in the snow, the other out of it.
  for (let i = 0; i < n; i++) { const a = i * 2.4 + seed, b = 0.75 * w(i + seed, 3), at = (k: number, da: number): Vec3 => [r * k * Math.cos(b) * Math.cos(a + da), y + r * k * 0.95 * Math.sin(b), r * k * Math.cos(b) * Math.sin(a + da)]; m.rod(i % 3 ? hay : twig, at(0.88, -0.03), at(1.05, 0.13), 0.005, 0.003, 3); }
}
/** The face looks towards -z. `low` puts it as it lies after the fall. */
function head(m: Make): void {
  m.ball(snowed(0, 5), [0, 0, 0], [0.45, 0.42, 0.44], [0, 0.6, 0], 18, 12, lumps(5, 0.03));
  for (const s of sides) m.ball(coal, [s * 0.075, 0.045, -0.2], [0.042, 0.046, 0.03], [0, 0, s * 0.3], 6, 4, (x, y) => 1 + 0.14 * Math.sin(x * 4 + y * 5));
  for (let i = 0; i < 6; i++) { const a = -0.55 + i * 0.22; m.ball(coal, [Math.sin(a) * 0.115, -0.065 - 0.035 * Math.cos(a * 2.6), -0.193 - 0.004 * Math.cos(a * 3)], [0.021, 0.02, 0.02], [0, 0, i], 5, 3); }
  // No carrot anywhere: the neck of a green bottle.
  m.at([0, 0, -0.2], [-Math.PI / 2 - 0.08, 0, 0], () => m.turn(look('glass', 0x1d3a26, { rough: 0.12 }), [0, 0, 0], [[0.03, 0], [0.027, 0.03], [0.015, 0.075], [0.014, 0.112], [0.0175, 0.114], [0.0175, 0.128], [0.012, 0.13], [0, 0.126]], 9));
}
/** Paper card crown, flat points all round. */
const gold = look('paper', (x, y, z) => (Math.sin(Math.atan2(z, x) * 13 + y * 40) > 0.93 ? 0x8f6a24 : 0xb98c2e), { rough: 0.4, under: 0xb5aa92, edge: 0, wear: near([0.08, 0.1, -0.07], 0.06, 0.9) });
const oval = (u: number, r: number, y: number): Vec3 => { const a = -u * Math.PI * 2; return [r * 0.95 * Math.cos(a), y, r * 1.05 * Math.sin(a)]; };

/** One coat of the rope, knotted by its sleeves to the next one. `y` is the knot above it. */
function coat(m: Make, y: number, i: number, last: boolean): void {
  const c = [0x3a4048, 0x5a4634, 0x2c3a34, 0x6a5c48, 0x4a2a2a, 0x33363c, 0x6e6248, 0x283444, 0x574a40, 0x3c3c36, 0x5c3a30][i % 11], cloth = look('cloth', (x, h, z) => (Math.sin(Math.atan2(z, x) * 6 + h * 9) > 0.75 ? blend(c, 0x000000, 0.35) : c), { edge: 0, under: blend(c, 0xb0a690, 0.35), wear: 0.12 }), lining = look('cloth', blend(c, [0x7a5a3a, 0x8a2f2f, 0x55606a][i % 3], 0.75), { edge: 0, rough: 0.6 });
  const long = 0.58, turn = i * 2.1, r = (t: number): number => [0.045, 0.085, 0.112, 0.118, 0.1, 0.07, 0.042][Math.round(t * 6)];
  m.at([0.03 * w(i), y, 0.03 * w(i, 3)], [0, turn, 0], () => {
    // Twisted by the weight that hung on it.
    m.sheet(cloth, 10, 5, (u, t) => { const a = -u * Math.PI * 2 + t * 1.3, k = r(1 - t) * (1 + 0.16 * Math.sin(a * 4 + t * 2) + 0.05 * w(i)); return [k * Math.cos(a), -long + 0.05 + (long - 0.1) * t, k * 0.8 * Math.sin(a)]; }, 'u');
    m.ball(cloth, [0, 0, 0], [0.15, 0.115, 0.13], [0.3 * w(i), i, 0.5], 8, 6, (x, h, z) => 1 + 0.13 * Math.sin(Math.atan2(h, x) * 4 + z * 3));
    for (const s of sides) m.sheet(s > 0 ? cloth : lining, 5, 3, (u, t) => { const a = (s > 0 ? -1 : 1) * u * Math.PI * 2, k = 0.026 + 0.012 * t; return [s * (0.045 + 0.075 * Math.sin(t * 1.5)) + k * Math.cos(a), 0.01 - 0.13 * t * t + k * 0.5 * Math.sin(a), 0.03 * s + k * Math.sin(a)]; }, 'u');
    // A lapel that has come open, buttons, and here and there a collar of fur or a belt.
    m.sheet(lining, 3, 4, (u, t) => [0.03 + 0.085 * u + 0.02 * Math.sin(t * 5), -0.13 - 0.3 * t, -0.055 - 0.075 * u * Math.sin(t * 3.1)]);
    for (let k = 0; k < 2; k++) m.ball(look('plastic', i % 2 ? 0x1c1a18 : 0x6d5a3a), [-0.02, -0.22 - 0.1 * k, -0.086], [0.024, 0.024, 0.044], [0, 0, 0], 6, 3);
    if (i % 4 === 1) m.tube(look('leather', 0x3a2618), Array.from({ length: 7 }, (_, k): Vec3 => [0.106 * Math.cos(k * 0.8976), -0.34 + 0.01 * w(k), 0.09 * Math.sin(k * 0.8976)]), 0.02, 4, 12, true);
    if (last) for (const s of sides) m.sheet(cloth, 5, 4, (u, t) => { const a = -u * Math.PI * 2, k = 0.04 - 0.012 * t; return [s * (0.035 + 0.05 * t) + k * Math.cos(a), -0.5 - 0.4 * t, k * Math.sin(a) + 0.02 * Math.sin(t * 4)]; }, 'u');
  });
}
/** The blessing, letter by letter, as somebody writes it who has done forty doors. x to the right, metres, middle at 0.45. */
const LETTERS: readonly (readonly P2[])[] = [[[0.17, 0.27], [0.09, 0.305], [0.015, 0.24], [0, 0.14], [0.03, 0.035], [0.1, 0], [0.175, 0.035]], [[0.235, 0.152], [0.325, 0.148]], [[0.281, 0.198], [0.279, 0.104]], [[0.392, 0], [0.4, 0.15], [0.41, 0.302]], [[0.41, 0.302], [0.45, 0.21], [0.492, 0.138]], [[0.492, 0.138], [0.535, 0.22], [0.572, 0.3]], [[0.572, 0.3], [0.578, 0.15], [0.588, 0]], [[0.655, 0.15], [0.748, 0.153]], [[0.7, 0.2], [0.702, 0.1]], [[0.82, 0.3], [0.823, 0.15], [0.82, 0]], [[0.822, 0.3], [0.91, 0.298], [0.945, 0.235], [0.905, 0.172], [0.823, 0.162]], [[0.823, 0.162], [0.925, 0.155], [0.97, 0.085], [0.92, 0.012], [0.82, 0]]];
/** The same in pieces of a hand's breadth, in the order in which they are written: x, y, x, y. For the time before it is finished. */
export const blessing: readonly (readonly [number, number, number, number])[] = LETTERS.flatMap((l) => {
  const c = new T.CatmullRomCurve3(l.map(([x, y]) => new T.Vector3(x, y, 0))), n = Math.max(1, Math.round(c.getLength() / 0.09)), p = c.getSpacedPoints(n);
  return Array.from({ length: n }, (_, i) => [p[i].x, p[i].y, p[i + 1].x, p[i + 1].y] as const);
});

export const snow = {
  /** Three balls, a bottle for a nose, two arms. 1.62 m without a hat. Origin on the ground, face towards -z. */
  snowman: thing('stand', [1.36, 1.63, 0.89], (m) => {
    m.ball(snowed(0.6, 1), [0, 0.38, 0], [0.88, 0.82, 0.86], [0, 0.2, 0], 22, 13, (x, y, z) => lumps(1)(x, y, z) * (y < -0.86 ? 0.92 : 1)); m.ball(snowed(0.25, 3), [0.012, 0.98, 0], [0.64, 0.6, 0.62], [0, 1.1, 0.04], 20, 12, lumps(3, 0.04));
    m.at([0, 1.42, -0.01], [0.04, 0.08, -0.03], () => head(m));
    // Snow pressed into the joints by hand.
    for (const [y, r, n] of [[0.73, 0.23, 8], [1.235, 0.15, 7]]) for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + y; m.ball(snowed(0.1, i), [r * Math.cos(a), y + 0.015 * w(i), r * Math.sin(a)], [0.19, 0.1, 0.12], [0, -a + 1.57, 0], 7, 5, lumps(i, 0.06)); }
    for (let i = 0; i < 3; i++) m.ball(coal, [0.012 + 0.008 * w(i), 1.1 - 0.11 * i, [-0.283, -0.303, -0.298][i]], [0.04, 0.038, 0.03], [0, 0, i], 6, 4);
    for (const s of sides) { const up = s > 0 ? 0.2 : -0.12, e: Vec3 = [s * 0.68, 1.06 + up, -0.09]; m.tube(twig, [[s * 0.26, 1.03, -0.02], [s * 0.46, 1.07 + up * 0.35, -0.05], e], (t) => 0.024 - 0.013 * t, 5, 6); for (const k of [-1, 0.6]) m.rod(twig, [s * 0.55, 1.065 + up * 0.6, -0.066], [s * (0.62 + 0.02 * k), 1.07 + up * 0.75 + 0.075 * k, -0.1], 0.011, 0.006, 4); }
    litter(m, 0.42, 0.38, 26, 1); litter(m, 0.305, 0.98, 9, 4);
  }),
  /** The helmet that belongs on it, with snow on top. Origin at its rim: 1.5 m up on a whole snowman. */
  snowHelmet: thing('hand', [0.301, 0.309, 0.351], (m) => {
    const iron = look('metal', 0x4d4f50, { under: 0x8f908d, rough: 0.5, wear: (_, y) => clamp(0.6 - y * 3) });
    m.sheet(iron, 20, 7, (u, t) => { const a = -u * Math.PI * 2, r = [1, 1.01, 1, 0.94, 0.8, 0.58, 0.3, 0][Math.round(t * 7)], y = [0, 0.03, 0.08, 0.13, 0.18, 0.216, 0.238, 0.243][Math.round(t * 7)]; return [0.142 * r * Math.cos(a), y, 0.164 * r * Math.sin(a)]; }, 'u');
    m.sheet(look('cloth', 0x2a2420, { edge: 0 }), 16, 4, (u, t) => { const a = u * Math.PI * 2, r = Math.cos(t * HALF); return [0.138 * r * Math.cos(a), 0.006 + 0.2 * Math.sin(t * HALF), 0.16 * r * Math.sin(a)]; }, 'u');
    m.tube({ ...iron, wear: 0.7 }, Array.from({ length: 12 }, (_, i): Vec3 => [0.144 * Math.cos(i * 0.5236), 0.006, 0.166 * Math.sin(i * 0.5236)]), 0.014, 5, 24, true);
    m.box(look('metal', 0x7d7f7f, { wear: 0.5 }), [0, 0.02, -0.17], [0.03, 0.135, 0.008], [0.06, 0, 0], 0.003); for (let i = 0; i < 10; i++) m.ball(look('metal', 0x7d7f7f, { wear: 0.6 }), [0.143 * Math.cos(i * 0.628 + 0.3), 0.045, 0.165 * Math.sin(i * 0.628 + 0.3)], [0.013, 0.013, 0.013], [0, 0, 0], 5, 3);
    m.sheet(snowed(0, 2), 16, 4, (u, t) => { const a = -u * Math.PI * 2, r = 0.72 * (1 - t) * (1 + 0.16 * Math.sin(a * 3) + 0.08 * Math.sin(a * 7)); return [0.142 * r * Math.cos(a) + 0.01, 0.192 + 0.07 * Math.sin(t * HALF) - 0.012 * (1 - t) * (1 + Math.sin(a * 3)), 0.164 * r * Math.sin(a)]; }, 'u');
    m.tube(look('leather', 0x3a2618, { wear: 0.4 }), [[0.137, 0.004, 0.02], [0.12, -0.03, 0.03], [0.09, -0.045, 0.02], [0.075, -0.03, 0]].map(([x, y, z]) => [x, y * 0.35 + 0.003, z] as Vec3), 0.01, 4, 8);
  }),
  /** What is left when somebody has gone through it: a broken ball, lumps, boot prints, its face looking up. Origin on the ground. */
  snowmanTrodden: thing('stand', [1.684, 0.496, 1.614], (m) => {
    const print = (x: number, z: number, a: number): boolean => { const c = Math.cos(a), s = Math.sin(a); return [[0.42, 0.34, 0.5], [0.3, -0.38, 0.7], [-0.52, 0.42, 0.4]].some(([X, Z, t]) => { const u = (x - X) * Math.cos(t) - (z - Z) * Math.sin(t), v = (x - X) * Math.sin(t) + (z - Z) * Math.cos(t); return Math.abs(u) < 0.06 && Math.abs(v) < 0.16; }) && c * c + s * s > 0; };
    // A flat heap with prints in it.
    m.sheet(look('snow', (x, _, z) => (print(x, z, 0) ? 0x8d8c86 : Math.sin(x * 17) * Math.sin(z * 21) > 0.5 ? 0x9f9d94 : 0xccd2d6)), 34, 13, (u, t) => { const a = -u * Math.PI * 2, k = 1 - t, r = (0.78 + 0.1 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7)) * k, x = r * Math.cos(a), z = r * Math.sin(a) * 0.95; return [x, t === 0 ? 0 : 0.012 + (print(x, z, a) ? 0.015 : 0.09 * Math.min(1, t * 2.4) + 0.028 * Math.sin(x * 13) * Math.sin(z * 11)), z]; }, 'u');
    // Half of the lowest ball still stands, and its broken side shows clean snow.
    m.at([-0.22, 0.05, -0.1], [0, 0.5, 0], () => { m.sheet(snowed(0.6, 1), 13, 9, (u, t) => { const a = Math.PI * (1 - u) - 0, b = mix(-0.15, 1.45, t), k = 0.4 * lumps(1)(Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)); return [k * Math.cos(b) * Math.cos(a), k * 0.95 * Math.sin(b), k * Math.cos(b) * Math.sin(a)]; }); m.sheet(look('snow', 0xdfe4e6), 13, 6, (u, t) => { const x = mix(0.4, -0.4, u), top = Math.sqrt(Math.max(0, 0.16 - x * x)) * 0.97; return [x, mix(-0.06, top, t), -0.03 * Math.sin(t * 3.1) * Math.sin(u * 3.1) + 0.02 * Math.sin(u * 19 + t * 11) * Math.sin(u * 3.1)]; }); });
    for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 0.34 + 0.34 * ((i * 0.618) % 1), d = 0.09 + 0.09 * Math.abs(w(i)); m.ball(snowed(0.5, i), [r * Math.cos(a), 0.08 + d * 0.22, r * Math.sin(a) * 0.95], [d * 1.3, d, d * 1.1], [i, i * 2, 0], 7, 5, lumps(i, 0.12)); }
    m.at([0.33, 0.215, -0.02], [1.15, 0.5, 0.3], () => head(m));
    m.tube(twig, [[-0.6, 0.06, -0.3], [-0.45, 0.12, -0.42], [-0.15, 0.05, -0.62]], (t) => 0.024 - 0.013 * t, 5, 6); m.tube(twig, [[0.5, 0.1, 0.44], [0.62, 0.13, 0.3], [0.78, 0.05, 0.22]], (t) => 0.024 - 0.013 * t, 5, 6);
    for (let i = 0; i < 3; i++) m.ball(coal, [-0.05 + 0.13 * i, 0.105, 0.34 + 0.07 * w(i)], [0.04, 0.038, 0.034], [i, 0, i], 6, 4);
  }),
  /** A ball that somebody rolls: 0.86 m across, use `size` while it grows. Origin on the ground. */
  snowRolled: thing('stand', [0.9, 0.85, 0.88], (m) => { m.ball(snowed(0.6, 1), [0, 0.41, 0], [0.88, 0.84, 0.86], [0, 0.2, 0], 24, 15, lumps(1)); litter(m, 0.425, 0.41, 34, 1); }),
  /** One for the hand. You can see the fingers. Origin in its middle. */
  snowball: thing('hand', [0.088, 0.082, 0.086], (m) => {
    m.ball(snowed(0.1, 2), [0, 0, 0], [0.088, 0.082, 0.086], [0, 0, 0], 16, 11, (x, y, z) => 1 + 0.02 * Math.sin(x * 9 + z * 6) - 0.05 * Math.max(0, Math.sin(Math.atan2(y, x) * 4)) * clamp(-z * 3) - 0.07 * Math.exp(-((x - 0.6) ** 2 + (y - 0.6) ** 2) * 9));
    for (let i = 0; i < 5; i++) m.ball(i % 2 ? hay : coal, [0.042 * Math.cos(i * 1.9), 0.016 * w(i), 0.041 * Math.sin(i * 1.9)], [0.008, 0.005, 0.006], [0, i, 0], 4, 3);
  }),
  /** Pushed together with a broom. Origin on the ground. */
  snowHeap: thing('stand', [0.95, 0.3, 0.72], (m) => {
    m.sheet(snowed(0.75, 7), 24, 8, (u, t) => { const a = -u * Math.PI * 2, k = Math.cos(t * HALF), r = (1 + 0.08 * Math.sin(a * 3) + 0.05 * Math.sin(a * 8)) * k; return [0.45 * r * Math.cos(a), t === 0 ? 0 : 0.27 * Math.sin(t * HALF) * (1 + 0.08 * (1 - t) * Math.sin(a * 5 + t * 4)), 0.34 * r * Math.sin(a)]; }, 'u');
    for (let i = 0; i < 15; i++) { const a = i * 2.4, k = 0.25 + 0.75 * ((i * 0.618) % 1), d = 0.05 + 0.05 * Math.abs(w(i)); m.ball(snowed(0.6, i), [0.42 * k * Math.cos(a), 0.25 * Math.sqrt(Math.max(0, 1 - k * k)) + 0.012, 0.32 * k * Math.sin(a)], [d * 1.3, d, d], [i, i, 0], 6, 4, lumps(i, 0.12)); }
  }),

  /** Out of a cake box: gold card, printed stones, one staple, one bent point. A little too large. Origin at the rim, 6 cm below the top of a head. */
  paperCrown: thing('hand', [0.225, 0.125, 0.25], (m) => {
    const tip = (u: number): number => Math.max(0, 1 - Math.abs(((u * 9 + 0.5) % 1) - 0.5) * 2.2), bent = (u: number): number => clamp(1 - Math.abs(u - 0.61) * 24), at = (u: number, t: number, out = 0): Vec3 => { const h = 0.05 + 0.075 * tip(u), y = h * t, k = bent(u) * clamp((y - 0.06) / 0.05); return oval(u, 0.1135 + out + 0.004 * t + 0.0016 * Math.sin(u * 31) + 0.045 * k, y - 0.05 * k * k); };
    m.sheet(gold, 54, 3, (u, t) => at(u, t), 'u'); m.sheet(look('paper', 0xa9a08c, { edge: 0 }), 54, 3, (u, t) => at(1 - u, t, -0.0006), 'u');
    // Printing: a dark line, and stones with a white glint, a little beside where they should be.
    for (const [a, b, c] of [[0.1, 0.13, 0x7a2024], [0.23, 0.26, 0x7a2024]]) m.sheet(look('paper', c, { edge: 0, wear: 0.2 }), 36, 1, (u, t) => { const p = oval(u, 0.1144 + 0.0016 * Math.sin(u * 31), 0); return [p[0], mix(a, b, t) * 0.12, p[2]]; }, 'u');
    for (let i = 0; i < 9; i++) { const u = (i + 0.03) / 9, p = oval(u, 0.1148 + 0.0016 * Math.sin(u * 31), 0.05), a = -u * Math.PI * 2; if (bent(u)) continue; m.at(p, [0, Math.PI / 2 - a, 0], () => { m.flat(look('paper', [0x8a1f28, 0x1f4c6a, 0x23583c][i % 3], { rough: 0.4 }), Array.from({ length: 8 }, (_, k): P2 => [0.011 * Math.cos(k * 0.785), 0.014 * Math.sin(k * 0.785)]), 0.0004); m.flat(look('paper', 0xd6d0c0), [[-0.005, 0.004], [-0.002, 0.004], [-0.004, 0.008]], 0.001); }); }
    m.at(oval(0.25, 0.1152, 0.03), [0, 0, 0], () => m.box(look('metal', 0x9a9b9b), [0, 0, -0.001], [0.012, 0.0014, 0.0014], [0, 0, 0.1], 0));
  }),
  /** One roll of the cake of the kings, with sugar and almonds. Origin on the tray; the side where it was torn off looks towards +z. */
  kingCakeRoll: thing('hand', [0.15, 0.078, 0.135], (m) => roll(m, 0.15, 0.07, 0.13, 1)),
  /** The large one in the middle, which nobody takes before everybody has had one. */
  kingCakeMiddle: thing('hand', [0.17, 0.092, 0.17], (m) => roll(m, 0.17, 0.084, 0.168, 5)),
  /** Willow, with a cloth in it and a loaf in the cloth. Origin at its foot; the cord goes to the handle, 0.34 m up. */
  breadBasket: thing('stand', [0.37, 0.35, 0.29], (m) => {
    const willow = look('wood', (x, y, z) => ((Math.round(y / 0.014) + Math.round(Math.atan2(z, x) * 6)) % 2 ? 0x8a6a42 : 0x5f4629), { under: 0xb49468, edge: 0, wear: 0.2 }), at = (u: number, y: number, r: number): Vec3 => { const a = -u * Math.PI * 2; return [0.17 * r * Math.cos(a), y, 0.13 * r * Math.sin(a)]; };
    m.sheet(willow, 24, 10, (u, t) => at(u, 0.145 * t, (0.8 + 0.2 * t) * (1 + 0.018 * (Math.round(t * 10) % 2 ? 1 : -1) * (Math.round(u * 24) % 2 ? 1 : -1))), 'u'); m.at([0, 0.004, 0], [0, 0, 0], () => m.disc(willow, [0, 0, 0], 0.136, 16), [1, 1, 0.765]);
    m.tube(look('wood', 0x7a5a34, { under: 0xb49468 }), Array.from({ length: 12 }, (_, i) => at(i / 12, 0.147, 1.02)), 0.017, 5, 26, true);
    m.tube(look('wood', 0x7a5a34, { under: 0x4a3622, wear: near([0, 0.34, 0], 0.1, 0.8) }), [[-0.168, 0.11, 0], [-0.165, 0.2, 0], [-0.115, 0.3, 0], [0, 0.34, 0], [0.115, 0.3, 0], [0.165, 0.2, 0], [0.168, 0.11, 0]], 0.016, 6, 20);
    m.sheet(look('cloth', (x, _, z) => (Math.abs(Math.sin(x * 60)) > 0.96 || Math.abs(Math.sin(z * 60)) > 0.96 ? 0x7a2a2c : 0xb9b2a0), { edge: 0 }), 20, 5, (u, t) => { const a = -u * Math.PI * 2, r = [1.12, 1.06, 0.95, 0.7, 0.4, 0.02][Math.round(t * 5)]; return at(u, [0.105 + 0.02 * Math.sin(a * 4), 0.158, 0.15, 0.115, 0.1, 0.095][Math.round(t * 5)] + 0.006 * Math.sin(a * 5), r); }, 'u');
    m.ball(look('earth', (x, y, z) => (y > 0.02 && Math.abs(x * 0.6 + z) < 0.01 ? 0xcfae76 : 0x93602c), { rough: 0.8 }), [0.01, 0.14, 0], [0.21, 0.11, 0.15], [0, 0.4, 0], 14, 8);
  }),
  /** Eleven coats, 6.4 m, tied by their sleeves. Origin at the window sill it hangs from; a little `roll` and `pitch` for the wind. */
  coatRope: thing('stand', [0.384, 6.807, 0.382], (m) => {
    for (let i = 0; i < 11; i++) coat(m, -0.06 - i * 0.58, i, i === 10);
    m.tube(look('cloth', 0x3a4048, { edge: 0 }), [[0, -0.06, 0], [0.02, 0.0, 0.05], [0.02, 0.02, 0.12], [0.01, 0.01, 0.2]], 0.06, 6, 7);
  }),
  /** One pull of chalk, a metre long and as wide as the stick, broken where the wall is rough. It does not shine. Origin in its middle, lying flat: `size` is its length. */
  chalkStroke: thing('hand', [1, 0.002, 0.034], (m) => chalk(m, 1, 0.034, 3)),
  /** C + M + B, finished, 0.97 m wide and 0.3 m high. Origin at the foot of the letters, in their middle, on the wall; it is read from -z. */
  chalkBlessing: thing('hand', [0.99, 0.32, 0.002], (m) => m.at([0, 0, 0], [0, Math.PI, 0], () => {
    const dust = look('snow', (x, y) => (Math.sin(x * 170) * Math.sin(y * 210) > 0.45 ? 0x96968f : 0xcac9c1), { rough: 1, under: 0x7d7d78, wear: 0.3 });
    for (const [i, l] of LETTERS.entries()) m.stroke(dust, l.map(([x, y]): P2 => [x - 0.485, y]), (t) => 0.019 + 0.004 * Math.sin(t * 9 + i) + 0.003 * w(Math.round(t * 20) + i), 0.0008 + 0.0001 * i, l.length < 3 ? 6 : l.length * 4);
    // Where his sleeve went over it.
    m.flat(look('snow', 0x8c8c86, { rough: 1, under: 0x77776f, wear: 0.62 }), [[0.4, 0.05], [0.49, 0.03], [0.485, 0.1], [0.42, 0.12]], 0.0004);
  })),
};
function roll(m: Make, x: number, y: number, z: number, seed: number): void {
  m.ball(look('earth', (_, h) => (h < -0.012 ? 0xb98a4c : h > 0.022 ? 0x8a4c1c : 0xa8682a), { rough: 0.42 }), [0, y * 0.46, 0], [x, y * 1.1, z], [0, seed, 0], 16, 10, (_, b) => (b < -0.8 ? 0.86 : 1));
  if (seed < 5) m.ball(look('earth', 0xcfb279, { rough: 0.95 }), [0, y * 0.42, z * 0.37], [x * 0.62, y * 0.62, z * 0.22], [0, 0, 0], 8, 5, (a, b) => 1 + 0.1 * Math.sin(a * 7 + b * 9));
  const at = (a: number, r: number): Vec3 => [x * 0.5 * r * Math.cos(a), y * (0.46 + 0.55 * Math.sqrt(1 - r * r)) - 0.001, z * 0.5 * r * Math.sin(a)];
  for (let i = 0; i < 16; i++) m.ball(look('snow', 0xdcdad2, { rough: 0.4 }), at(i * 2.4 + seed, 0.12 + 0.52 * ((i * 0.618) % 1)), [0.0065, 0.006, 0.006], [i, i, 0], 4, 3);
  for (let i = 0; i < 7; i++) { const a = i * 1.1 + seed, p = at(a, 0.45 + 0.2 * w(i)); m.ball(look('leather', 0xc9a873, { under: 0x7a4a24, wear: 0.35 }), p, [0.02, 0.0035, 0.011], [0.4 * Math.sin(a), i, -0.4 * Math.cos(a)], 6, 3); }
}
