import type { Vec3 } from '../../../shared/types.ts';
import { blend, clamp, look, mix, sides, thing, w, type Make, type P2, type Thing } from './make.ts';
import { rope as line } from './grips.ts';
import { bed, BOLT, bucket, cloth, guy, hang, keg, LAMP, litter, MUD, PATCHED, peg, SOAKED, step, stool, TOLL, wood, type Cut } from './tent.ts';

// The rest of a camp that is made of cloth: the round tent of somebody who does not sleep on the ground, a sheet over two
// paddles, the awning of a courthouse on its way down, and what is left of a tent after a truck.

// ---- The round one. A pole in the middle, sixteen gores, ropes at the eave, a wall that hangs from it.
const BELL = { r: 1.95, wall: 1.45, high: 3.35, n: 16, a: 0x8d826a, b: 0x5e2730 };
function bell(m: Make, lit: boolean, far: boolean): void {
  const { r, wall, high, n } = BELL, through = lit ? 1 : 0, gore = (Math.PI * 2) / n, top = far ? 0.02 : 0.07, rows = far ? 2 : 6, cols = far ? 1 : 2;
  const out = (g: number, k: number, y: number, much: number): Vec3 => { const a = (g + k) * gore + Math.PI / 2, free = 4 * k * (1 - k), d = much * (1 - 0.035 * free); return [d * Math.cos(a), y, d * Math.sin(a)]; };
  // The roof hangs between the pole and the ropes: steep above, flat at the eave.
  const roof = (g: number, k: number, v: number): Vec3 => { const free = 4 * k * (1 - k); return out(g, k, mix(high, wall, v) - (0.16 + 0.05 * free) * hang(v) - 0.05 * free * step(0.8, 1, v), top + (r - top) * v); };
  const c = (g: number) => (g % 2 ? BELL.b : BELL.a), wet = (v: number) => 0.12 + 0.3 * hang(v);
  // The mouth is one gore wide on each side of -z, and its two halves are folded round the corner.
  const mouth = n / 2;
  for (let g = 0; g < n; g++) {
    // du runs against the angle, so that du × dv looks outwards.
    cloth(m, c(g), cols, rows, (u, v) => roof(g, 1 - u, v), { uv: (u, v) => [(0.5 + (0.5 - u) * v) * BOLT, v * 2.7], through, wet: (_, v) => wet(v), sway: (_, v) => 0.012 * hang(v), fold: (_, v) => 0.2 + 0.4 * v });
    if (g === mouth || g === mouth - 1) continue;
    const foot = (k: number, v: number): Vec3 => { const p = out(g, k, mix(wall - 0.05 * 4 * k * (1 - k), 0.014 + 0.05 * 4 * k * (1 - k), v), r - 0.003 + 0.04 * v + 0.05 * hang(v) * Math.sin(g * 2.3) * 4 * k * (1 - k)); return p; };
    cloth(m, BELL.a, cols, far ? 1 : 4, (u, v) => foot(1 - u, v), { uv: (u, v) => [(1 - u) * BOLT, v * wall], through, wet: (_, v) => 0.1 + step(0.6, 1, v), mud: (_, v) => 0.8 * step(0.7, 1, v), sway: (u, v) => 0.02 * hang(v) * 4 * u * (1 - u), fold: () => 0.5 });
    // A cut border over the seam between roof and wall.
    if (!far) m.sheet(look('cloth', c(g + 1), { under: MUD, edge: 0 }), 2, 1, (u, v) => { const p = out(g, 1 - u, wall - 0.05 * 4 * u * (1 - u) - v * (u === 0.5 ? 0.2 : 0.07), r + 0.012); return p; });
  }
  for (const s of sides) {
    // Held back by a rope: narrow in the middle, wide on the ground.
    const g = s > 0 ? mouth - 1 : mouth, at = (k: number, v: number): Vec3 => { const wide = v < 0.55 ? mix(0.7, 0.2, v / 0.55) : mix(0.2, 0.5, (v - 0.55) / 0.45), q = s > 0 ? k * wide : 1 - k * wide, p = out(g, q, mix(wall - 0.02, 0.014, v), r - 0.003 + 0.04 * v); return [p[0], p[1], p[2] - 0.05 * Math.sin(k * 12) * k * Math.min(1, v * 3)]; };
    cloth(m, BELL.a, far ? 1 : 5, far ? 2 : 6, (u, v) => at(s > 0 ? 1 - u : u, v), { uv: (u, v) => [u * 0.6, v * wall], through: through * 0.6, wet: (_, v) => 0.1 + step(0.6, 1, v), mud: (_, v) => 0.8 * step(0.7, 1, v), fold: () => 0.9 });
  }
  m.rod(wood(0x5b4730), [0, 0, 0], [0, high + (far ? 0.5 : 0.42), 0], 0.085, 0.05, far ? 3 : 8);
  if (far) { m.sheet(look('earth', 0x54452a), 1, 1, (v, u) => [(u - 0.5) * 2.4, 0.02, (v - 0.5) * 2.4]); return; }
  m.turn(look('leather', 0x3a2a1f, { under: 0x6a5038 }), [0, high - 0.07, 0], [[0.13, 0], [0.075, 0.1], [0.03, 0.14]], 9);
  m.turn(look('metal', 0x8a6d3a, { under: 0xb89a5c, wear: 0.3 }), [0, high + 0.41, 0], [[0.02, 0], [0.05, 0.05], [0.02, 0.1], [0, 0.17]], 8);
  for (let g = 0; g < n; g += 2) { if (g === mouth) continue; const p = roof(g, 0, 1), a = g * gore + Math.PI / 2, b: Vec3 = [(r + 1.05) * Math.cos(a), 0.05, (r + 1.05) * Math.sin(a)]; if (g === 4) guy(m, p, b, true, 3); else { m.tube(line, [p, [mix(p[0], b[0], 0.5), mix(p[1], b[1], 0.5) - 0.035, mix(p[2], b[2], 0.5)], b], 0.014, 3, 4); peg(m, b[0], b[2], -a, g); } }
  litter(m, 2.7, 2.6); keg(m, LAMP[0], LAMP[2]); bed(m, 1.05, 0.45, 0x5a2430, 4, 0.1); bucket(m, -0.6, 0.9); stool(m, -1.2, -2.7, -0.5);
}

// ---- A sheet over a line between two paddles. The rain has found the middle of it.
interface Sheet { wide: number; deep: number; front: number; c: number; stripe?: number; pool: number; seed: number }
const RIVER: Sheet = { wide: 3.6, deep: 2.6, front: 1.85, c: 0x2f5470, pool: 0.3, seed: 2 }, STRIPES: Sheet = { wide: 3.1, deep: 2.3, front: 1.7, c: 0x9a8f78, stripe: 0x7a3a30, pool: 0.22, seed: 5 };
function lean(m: Make, t: Sheet, far: boolean): void {
  const x = t.wide / 2, z = t.deep / 2, at = (u: number, v: number): Vec3 => {
    const free = 4 * u * (1 - u), pegs = Math.abs(Math.sin(u * Math.PI * 3)), d = Math.hypot(u - 0.56, v - 0.5);
    return [(u - 0.5) * t.wide * (1 - 0.05 * Math.sin(Math.PI * v)), mix(t.front - 0.13 * free, 0.015 + 0.06 * pegs, v ** 0.9) - 0.12 * hang(v) * free - t.pool * Math.exp(-((d / 0.2) ** 2)) + 0.02 * Math.sin(u * 17 + v * 5) * free * v * (1 - v) * 4, -z + t.deep * v + 0.05 * pegs * v];
  };
  const parts = t.stripe ? 5 : 1, nu = far ? Math.max(1, Math.round(6 / parts)) : Math.ceil(15 / parts);
  for (let k = 0; k < parts; k++) cloth(m, k % 2 ? t.stripe! : t.c, nu, far ? 4 : 10, (u, v) => { const p = at((k + 1 - u) / parts, v); return p; }, { uv: (u, v) => [((k + 1 - u) / parts) * t.wide, v * t.deep * 1.25], wet: (u, v) => 0.35 + 0.6 * step(0.8, 1, v) + 0.4 * Math.exp(-((Math.hypot((k + 1 - u) / parts - 0.56, v - 0.5) / 0.25) ** 2)), mud: (_, v) => 0.8 * step(0.84, 1, v), sway: (u, v) => 0.02 * hang(v) * 4 * u * (1 - u), fold: (_, v) => 0.3 + 0.5 * v });
  for (const s of sides) {
    const p = at(s > 0 ? 1 : 0, 0), pole = look('metal', 0x8b8d8c, { under: 0xb9bbba, wear: 0.3 });
    m.rod(pole, [p[0] + s * 0.04, 0, p[2] - 0.03], [p[0] + s * 0.018, p[1] + 0.05, p[2] - 0.018], 0.034, 0.034, far ? 3 : 6);
    // The blade is up, where it does not sink in.
    m.ball(look('plastic', s > 0 ? 0xb8762a : 0x9a3b2c, { under: 0xd8cfc0, wear: 0.3 }), [p[0] + s * 0.013, p[1] + 0.25, p[2] - 0.016], [0.17, 0.46, 0.03], [0, 0.3 * s, 0], far ? 4 : 8, far ? 2 : 5);
    if (far) m.rod(line, p, [p[0] + s * 0.25, 0.03, p[2] - 1.1], 0.014, 0.014, 3); else guy(m, p, [p[0] + s * 0.25, 0.05, p[2] - 1.1], s < 0 && t.seed === 5, t.seed + s);
  }
  if (far) return;
  for (let k = 0; k <= 3; k++) { const p = at(k / 3, 1); m.rod(line, p, [p[0], 0.055, p[2] + 0.13], 0.012, 0.012, 3); peg(m, p[0], p[2] + 0.13, -Math.PI / 2, k + t.seed); }
  // What has collected in it since noon.
  const low = at(0.56, 0.5); m.sheet(look('glass', 0x3c4038, { rough: 0.06, under: 0x3c4038, edge: 0 }), 10, 1, (u, v) => { const a = -u * Math.PI * 2; return v ? [low[0], low[1] + 0.055, low[2]] : [low[0] + 0.24 * Math.cos(a), low[1] + 0.055, low[2] + 0.17 * Math.sin(a)]; }, 'u');
}

// ---- What is left. A tent that a truck has gone over lies flat, and what was in it shows through.
function heap(m: Make, t: Cut, far: boolean): void {
  const wide = t.half * 2 + 0.5, long = t.long + 0.35, lumps: readonly (readonly [number, number, number, number])[] = [[-0.85, 1.0, 0.45, 0.13], [0.85, 1.05, 0.45, 0.12], [-t.side * 0.5, 0, 0.25, 0.19], [0.2 * w(t.seed), -1.1, 0.35, 0.09]];
  const at = (u: number, v: number): Vec3 => {
    const a = u - 0.5, b = v - 0.5, rim = Math.max(Math.abs(a), Math.abs(b)) * 2, x = a * wide * (1 - 0.1 * w(Math.round(v * 9) + t.seed) * Math.abs(a) * 2 - 0.12 * b), z = b * long * (1 - 0.09 * w(Math.round(u * 9) + t.seed * 2) * Math.abs(b) * 2) + 0.2 * a;
    let y = 0.02 + 0.03 * Math.abs(Math.sin(x * 5 + z * 2.4 + t.seed)) * Math.abs(Math.cos(z * 3.1 - x)) + 0.045 * Math.exp(-(((x - 0.35 * z + 0.25) / 0.09) ** 2));
    for (const [cx, cz, r, h] of lumps) y += h * Math.exp(-(((x - cx) / r) ** 2 + ((z - cz) / r) ** 2));
    // Two wheels.
    y *= 1 - 0.85 * Math.max(...sides.map((s) => Math.exp(-(((x - s * 0.74 - 0.05 * z) / 0.15) ** 4))));
    return [x, rim > 0.985 ? 0.006 : y + 0.01, z];
  };
  cloth(m, blend(t.c, 0x3a3226, 0.18), far ? 9 : 19, far ? 7 : 17, (u, v) => { const p = at(v, u); return p; }, { uv: (u, v) => [u * long, v * wide], wet: (u, v) => 0.45 + 0.4 * w(Math.round(u * 6) + Math.round(v * 5) * 3) + 0.4 * step(0.8, 1, Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) * 2), mud: (u, v) => { const p = at(v, u); return clamp(0.15 + 0.85 * Math.max(...sides.map((s) => Math.exp(-(((p[0] - s * 0.74 - 0.05 * p[2]) / 0.17) ** 4))))); }, fold: () => 1 });
  const bark = wood(0x5b4730), n = far ? 3 : 6;
  // The legs of the mouth have slid out from under it, the ridge is in two.
  m.rod(bark, [-1.5, 0.032, -t.long / 2 - 0.35], [0.9, 0.05, -t.long / 2 + 0.12], 0.07, 0.055, n); m.rod(bark, [0.05, 0.05, t.long / 2 - 0.35], [0.75, 0.035, t.long / 2 + 0.75], 0.065, 0.055, n);
  if (far) return;
  // Where it broke: long splinters.
  for (let k = 0; k < 4; k++) m.rod(wood(0xa58a60), [0.05, 0.05, t.long / 2 - 0.33], [0.02 + 0.03 * w(k), 0.08 + 0.02 * w(k * 3), t.long / 2 - 0.55 - 0.05 * w(k * 5)], 0.02, 0.004, 3);
  for (const s of sides) { const p = at(s > 0 ? 1 : 0, 0.75); guy(m, [p[0], 0.012, p[2]], [s * (t.half + 0.75), 0.05, p[2] + 0.5], true, t.seed + s); }
  const q = at(0.12, 0); m.tube(line, [[q[0], 0.012, q[2]], [q[0] - 0.2, 0.012, q[2] - 0.25], [q[0] + 0.1, 0.012, q[2] - 0.5], [q[0] + 0.45, 0.012, q[2] - 0.45]], 0.014, 4, 9);
}

// ---- The awning over a judge, 6.2 by 2.3, origin where its rail was. On its way down air stands under it.
const STRIPE: P2 = [0xb9ab8a, 0x6d2b30];
function awning(m: Make, how: 'hangs' | 'falls' | 'lies'): void {
  const down = how === 'lies', hung = how === 'hangs', parts = 13, wide = 6.2, deep = 2.33;
  const at = (u: number, v: number): Vec3 => {
    const x = (u - 0.5) * wide, a = 4 * u * (1 - u), b = 4 * v * (1 - v);
    if (down) {
      // It lies over a bench, two chairs and somebody who shouts.
      const under = 0.62 * Math.exp(-(((x + 0.4) / 1.1) ** 4)) * Math.exp(-(((v - 0.45) / 0.27) ** 4)) + 0.75 * Math.exp(-(((x - 1.75) / 0.28) ** 2 + ((v - 0.55) / 0.16) ** 2)) + 0.4 * Math.exp(-(((x + 2.3) / 0.3) ** 2 + ((v - 0.4) / 0.2) ** 2));
      return [x * (1 - 0.06 * b) + 0.07 * Math.sin(v * 9), 0.012 + under + 0.05 * Math.abs(Math.sin(u * 23 + v * 6)) * (1 - under) * Math.min(1, 8 * b), (v - 0.5) * deep * (1 - 0.12 * a) + 0.12 * Math.sin(u * 7)];
    }
    // Over its rail, down to a cord on each side, slack from post to post.
    if (hung) return [x, 0.075 - 0.42 * Math.abs(v - 0.5) * 2 - 0.075 * a * (1 - b) - 0.05 * Math.sin(Math.PI * Math.abs(v - 0.5) * 2) * (0.6 + 0.4 * Math.abs(Math.sin(u * 13 * Math.PI))), (v - 0.5) * deep];
    return [x * (1 - 0.04 * b), 0.34 * a ** 0.7 * b ** 0.7 - 0.06 * Math.abs(Math.sin(u * 13)) * (1 - b) - 0.12 * (1 - a), (v - 0.5) * deep];
  };
  for (let k = 0; k < parts; k++) {
    cloth(m, STRIPE[k % 2], 2, down ? 12 : 8, (u, v) => at((k + 1 - u) / parts, v), { uv: (u, v) => [(1 - u) * BOLT, v * deep], wet: () => 0.25, sway: (_, v) => (down ? 0 : hung ? 0.02 * Math.abs(v - 0.5) * 2 : 0.05), fold: () => 0.6 });
    // The border in front, cut in half rounds.
    if (!down) for (const e of hung ? [0, 1] : [0]) m.sheet(look('cloth', STRIPE[(k + 1) % 2], { under: MUD, edge: 0 }), 2, 1, (u, v) => { const p = at((k + (e ? u : 1 - u)) / parts, e); return [p[0], p[1] - v * (u === 0.5 ? 0.24 : 0.12), p[2] - (e ? -0.02 : 0.02) * v]; });
  }
  if (hung) {
    const pole = wood(0x6b5236); m.rod(pole, [-3.12, 0.036, 0], [3.12, 0.036, 0], 0.075, 0.075, 8);
    for (const s of sides) { m.rod(pole, [3 * s, -3.04, 0], [3 * s, 0.03, 0], 0.082, 0.07, 8); for (const e of sides) m.rod(line, at(s > 0 ? 1 : 0, e > 0 ? 1 : 0), [3 * s, -1.5, 0], 0.014, 0.014, 4); }
    return;
  }
  for (const s of sides) { const p = at(s > 0 ? 1 : 0, 0); if (down) m.tube(line, [p, [p[0] + s * 0.25, 0.012, p[2] - 0.1], [p[0] + s * 0.3, 0.012, p[2] - 0.45], [p[0] + s * 0.05, 0.012, p[2] - 0.6]], 0.014, 4, 9); else m.tube(line, [p, [p[0] + s * 0.05, p[1] + 0.3, p[2] - 0.1], [p[0] + s * 0.02, p[1] + 0.62, p[2] - 0.05], [p[0] + s * 0.12, p[1] + 0.85, p[2] + 0.12]], 0.014, 4, 9); }
}
/** Tent cloth in the lake: a bubble of air still under it, the rest just below the surface, ropes behind it. */
function adrift(m: Make): void {
  const at = (u: number, v: number): Vec3 => { const a = u - 0.5, b = v - 0.5, r = Math.hypot(a * 1.1, b), wave = 0.035 * Math.sin(a * 13 + b * 6) + 0.025 * Math.sin(b * 17 - a * 5); return [a * 3.1 * (1 - 0.25 * b * b * 4 + 0.05 * w(Math.round(v * 9))), 0.3 * Math.exp(-(((a + 0.12) / 0.17) ** 2 + ((b - 0.05) / 0.2) ** 2)) + wave - 0.35 * r * r, b * 2.5 * (1 - 0.12 * Math.sin(a * 9))]; };
  cloth(m, TOLL.c, 14, 14, (u, v) => at(v, u), { uv: (u, v) => [u * 2.5, v * 3.1], wet: (u, v) => 1 - 0.5 * Math.exp(-((Math.hypot(v - 0.38, u - 0.55) / 0.2) ** 2)), mud: (u, v) => 0.3 + 0.2 * w(Math.round(u * 5) + Math.round(v * 5) * 3), sway: () => 0.03, fold: () => 0.8 });
  for (const [u, v, s] of [[0, 0, -1], [1, 1, 1], [1, 0, 1]] as const) { const p = at(u, v); m.tube(line, [p, [p[0] + s * 0.4, p[1] - 0.05, p[2] - 0.1], [p[0] + s * 0.75, p[1] - 0.02, p[2] + 0.2], [p[0] + s * 1.2, p[1] - 0.12, p[2] + 0.1]], 0.014, 4, 9); }
}

export const camp = {
  tentBell: thing('stand', [6.137, 4.016, 6.03], (m) => bell(m, true, false)),
  tentBellFar: thing('stand', [3.974, 3.85, 3.937], (m) => bell(m, true, true)),
  tentBellOut: thing('stand', [6.137, 4.016, 6.03], (m) => bell(m, false, false)),
  tentBellOutFar: thing('stand', [3.974, 3.85, 3.937], (m) => bell(m, false, true)),
  tentLean: thing('stand', [4.16, 2.416, 3.969], (m) => lean(m, RIVER, false)),
  tentLeanFar: thing('stand', [4.112, 2.33, 3.756], (m) => lean(m, RIVER, true)),
  tentLeanStriped: thing('stand', [3.66, 2.266, 3.669], (m) => lean(m, STRIPES, false)),
  tentLeanStripedFar: thing('stand', [3.612, 2.18, 3.453], (m) => lean(m, STRIPES, true)),
  tentTollFlat: thing('stand', [5.029, 0.272, 5.714], (m) => heap(m, TOLL, false)),
  tentTollFlatFar: thing('stand', [4.476, 0.111, 5.342], (m) => heap(m, TOLL, true)),
  tentSoakedFlat: thing('stand', [5.028, 0.261, 4.99], (m) => heap(m, SOAKED, false)),
  tentSoakedFlatFar: thing('stand', [4.404, 0.11, 4.734], (m) => heap(m, SOAKED, true)),
  tentPatchedFlat: thing('stand', [5.024, 0.25, 5.608], (m) => heap(m, PATCHED, false)),
  tentPatchedFlatFar: thing('stand', [4.189, 0.096, 5.134], (m) => heap(m, PATCHED, true)),
  awningHangs: thing('stand', [6.24, 3.115, 2.37], (m) => awning(m, 'hangs')),
  awningFalls: thing('stand', [6.453, 1.105, 2.437], (m) => awning(m, 'falls')),
  awningLies: thing('stand', [6.85, 0.68, 3.015], (m) => awning(m, 'lies')),
  tentAdrift: thing('stand', [4.791, 0.607, 3.109], adrift),
} satisfies Record<string, Thing>;
