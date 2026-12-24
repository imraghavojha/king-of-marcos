import type { Vec3 } from '../../../shared/types.ts';
import { clamp, look, mix, near, thing, w, type Look, type Make } from './make.ts';

// What stands on tables and between feet in more than one mission: bowls, mugs, bread, an onion for a tooth. Enamel
// that has been dropped, bread that somebody has baked in a tray, and nothing that matches.

const enamel = look('lacquer', 0xbdb8a8, { under: 0x2a2826, wear: 0.24, rough: 0.3 }), rimmed = look('lacquer', 0x27384a, { under: 0x2a2826, wear: 0.5 }), wood = look('wood', 0x8a6238, { under: 0xb99466 }), iron = look('metal', 0x2c2c2d, { under: 0x7d7a75, rough: 0.6 });
const twine = look('cloth', 0x8a7b5a, { edge: 0 });

function bowl(m: Make, full: boolean): void {
  m.turn(enamel, [0, 0, 0], [[0, 0.003], [0.042, 0.003], [0.044, 0], [0.048, 0.004], [0.066, 0.02], [0.079, 0.045], [0.085, 0.066]], 20);
  m.turn(enamel, [0, 0, 0], [[0.083, 0.066], [0.077, 0.046], [0.064, 0.022], [0.045, 0.007], [0, 0.006]], 20);
  m.tube(rimmed, Array.from({ length: 12 }, (_, i): Vec3 => [0.0845 * Math.cos(i * 0.5236), 0.0665, 0.0845 * Math.sin(i * 0.5236)]), 0.0048, 5, 24, true);
  if (!full) return;
  // Barley, a carrot, and fat that has gone to the edge.
  m.disc(look('glass', 0x6a4420, { rough: 0.16 }), [0, 0.05, 0], 0.0785, 20);
  for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.017 * Math.sqrt(i + 0.6) * 1.05; m.ball(look('leather', [0xa8551e, 0xb39a62, 0x8f7a48, 0x5d6a34][i % 4], { edge: 0, rough: 0.3 }), [r * Math.cos(a), 0.05, r * Math.sin(a)], [0.016 + 0.004 * w(i), 0.009, 0.013], [0, i, 0], 6, 4); }
}
const crust: Look = look('earth', (x, y) => (y < -0.02 ? 0x5a3a1c : Math.sin(x * 90) > 0.86 ? 0xc79a5c : 0x93602c), { rough: 0.8, edge: 0 });

const soot = look('lacquer', (_, y) => (y < 0.12 ? 0x121110 : y < 0.2 ? 0x2a2522 : 0x5b5a52), { under: 0x6d6a64, underMetal: 1, wear: 0.3 });
/** Twenty litres. Foot at the origin, rim 0.32 m up. */
function pot(m: Make, full: boolean): void {
      m.turn(soot, [0, 0, 0], [[0, 0], [0.17, 0], [0.195, 0.018], [0.2, 0.06], [0.2, 0.305], [0.212, 0.318], [0.208, 0.325], [0.194, 0.318]], 24); m.turn(soot, [0, 0, 0], [[0.194, 0.318], [0.19, 0.2]], 24);
  if (full) {
      m.disc(look('glass', 0x5c3a1c, { rough: 0.2 }), [0, 0.252, 0], 0.193, 24); for (let i = 0; i < 20; i++) { const a = i * 2.4, r = 0.04 * Math.sqrt(i + 0.4) * 0.98; m.ball(look('leather', [0xa8551e, 0xb39a62, 0x8f7a48, 0x6a4a30][i % 4], { edge: 0, rough: 0.3 }), [r * Math.cos(a), 0.252, r * Math.sin(a)], [0.03, 0.014, 0.024], [0, i, 0.1], 6, 4); }
  } else m.disc(look('lacquer', 0x4a3a2a), [0, 0.03, 0], 0.19, 20, [0, 0, 0]);
      for (const s of [-1, 1]) { m.tube({ ...iron, wear: 0.6 }, [[s * 0.198, 0.26, -0.05], [s * 0.255, 0.265, -0.045], [s * 0.268, 0.262, 0], [s * 0.255, 0.265, 0.045], [s * 0.198, 0.26, 0.05]], 0.014, 6, 12); for (const z of [-0.05, 0.05]) m.box(iron, [s * 0.202, 0.26, z], [0.008, 0.04, 0.03], [0, 0, 0], 0.003); }
  if (!full) return;
      // The ladle, as somebody has left it.
      m.tube(look('metal', 0x8f908e, { wear: 0.4 }), [[0.05, 0.24, -0.03], [-0.06, 0.29, -0.13], [-0.13, 0.335, -0.185], [-0.17, 0.352, -0.22]], 0.012, 5, 9);
}
function trivet(m: Make): void {
    m.tube(iron, Array.from({ length: 12 }, (_, i): Vec3 => [0.18 * Math.cos(i * 0.5236), 0.452, 0.18 * Math.sin(i * 0.5236)]), 0.018, 5, 24, true);
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, c = Math.cos(a), s = Math.sin(a); m.rod(iron, [0.186 * c, 0.455, 0.186 * s], [0.265 * c, 0, 0.265 * s], 0.02, 0.018, 6); m.rod(iron, [0, 0.448, 0], [0.206 * c, 0.448, 0.206 * s], 0.012, 0.012, 5); }
}
function ashes(m: Make): void {
    for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.1, r = 0.05 + 0.1 * ((i * 0.37) % 1); m.box(look('wood', i % 3 ? 0x1d1714 : 0x3b2c22, { under: 0x5c5a57, wear: 0.5 }), [r * Math.cos(a), 0.02 + 0.012 * (i % 3), r * Math.sin(a)], [0.2, 0.035, 0.04], [0.1 * w(i), a, 0.08 * w(i * 3)], 0.006); }
    m.ball(look('earth', 0x6a6762), [0, 0.004, 0], [0.46, 0.04, 0.46], [0, 0, 0], 14, 6, (x, _, z) => 1 + 0.08 * Math.sin(x * 9 + z * 6));
}

export const table = {
  /** Enamel, with soup in it. Foot at the origin. */
  soupBowl: thing('hand', [0.174, 0.068, 0.174], (m) => bowl(m, true)),
  /** The same, empty: for the shelf, or lying on its side or its rim. */
  soupBowlEmpty: thing('hand', [0.174, 0.068, 0.174], (m) => bowl(m, false)),
  /** A tin mug with a handle that is hot. */
  tinMug: thing('hand', [0.12, 0.082, 0.084], (m) => {
    m.turn(enamel, [0, 0, 0], [[0, 0.003], [0.036, 0.003], [0.038, 0], [0.0405, 0.004], [0.0405, 0.08]], 16); m.turn(enamel, [0, 0, 0], [[0.0385, 0.08], [0.0385, 0.007], [0, 0.006]], 16);
    m.tube(rimmed, Array.from({ length: 10 }, (_, i): Vec3 => [0.0402 * Math.cos(i * 0.6283), 0.08, 0.0402 * Math.sin(i * 0.6283)]), 0.004, 5, 20, true); m.disc(look('glass', 0x2a1609, { rough: 0.1 }), [0, 0.058, 0], 0.0383, 16);
    m.tube({ ...rimmed, wear: 0.7 }, [[0.039, 0.068, 0], [0.064, 0.066, 0], [0.075, 0.046, 0], [0.066, 0.022, 0], [0.039, 0.016, 0]], 0.0075, 6, 14);
  }),
  /** A round loaf with a cross cut into it, floured. Origin on the board. */
  loaf: thing('hand', [0.25, 0.12, 0.199], (m) => {
    m.ball({ ...crust, c: (x, y, z) => (y < -0.4 * 0.06 ? 0x5a3a1c : Math.abs(x * 0.7 + z) < 0.012 || Math.abs(x - z * 0.9) < 0.01 ? 0xd0b078 : y > 0.035 ? 0xb58a52 : 0x8c5a28) }, [0, 0.056, 0], [0.25, 0.128, 0.2], [0, 0, 0], 22, 14, (x, y, z) => { const cut = Math.exp(-(((x * 0.7 * 0.125 + z * 0.1) / 0.012) ** 2)) + Math.exp(-(((x * 0.125 - z * 0.09) / 0.011) ** 2)); return (y < -0.82 ? 0.88 : 1) * (1 + 0.02 * Math.sin(x * 7 + z * 5) - (y > 0.2 ? 0.055 * Math.min(1, cut) : 0)); });
  }),
  /** A slice off it. */
  breadSlice: thing('hand', [0.13, 0.016, 0.099], (m) => {
    const edge = (r: number, y: number) => (u: number): Vec3 => { const a = -u * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return [0.065 * r * c * (1 - 0.1 * s), y, 0.0525 * r * s * (s > 0 ? 0.86 : 1.02)]; };
    m.sheet(crust, 16, 1, (u, t) => edge(1, t ? 0.0155 : 0.0005)(u), 'u');
    for (const y of [0.0005, 0.0155]) m.sheet(look('earth', 0xc9b184, { rough: 0.95 }), 16, 2, (u, t) => { const k = y > 0.01 ? t : 1 - t; return edge(mix(1, 0.01, k), y + (y > 0.01 && t === 0.5 ? 0.0012 * Math.sin(u * 30) : 0))(u); }, 'u');
  }),
  /** Paid for a tooth. */
  onion: thing('hand', [0.074, 0.088, 0.074], (m) => {
    m.ball(look('leather', (x, y, z) => (y > 0.026 ? 0x8a7a50 : Math.sin(Math.atan2(z, x) * 9 + y * 20) > 0.55 ? 0x7d4216 : 0xa9651f), { rough: 0.34, under: 0xd6c48e, wear: near([0.02, 0, -0.025], 0.03, 0.8) }), [0, 0.034, 0], [0.074, 0.07, 0.074], [0, 0, 0.06], 16, 10, (_, y) => (y > 0.8 ? 1.16 : 1));
    m.rod(look('cloth', 0xa08c5c, { edge: 0 }), [0, 0.068, 0], [0.006, 0.0865, 0.002], 0.011, 0.005, 6); for (let i = 0; i < 6; i++) m.rod(look('cloth', 0xb7a988, { edge: 0 }), [0.004 * Math.cos(i), 0.004, 0.004 * Math.sin(i)], [0.011 * Math.cos(i), 0.0004, 0.011 * Math.sin(i)], 0.0014, 0.001, 3);
  }),
  /** One cent. Every man in the queue has one. */
  penny: thing('hand', [0.019, 0.002, 0.019], (m) => {
    const copper = look('metal', 0x7a4526, { under: 0xc98a5c, wear: 0.4 }); m.turn(copper, [0, 0, 0], [[0, 0], [0.0095, 0], [0.0095, 0.0016], [0.0085, 0.0016], [0.0082, 0.0012], [0, 0.0012]], 16);
    m.sheet(look('metal', 0x4c2c1a, { under: 0xb98054, wear: 0.4 }), 9, 1, (u, t) => { const a = -u * Math.PI * 2; return [t * 0.005 * Math.cos(a) * (1 + 0.2 * Math.sin(a * 2)), 0.00135 + 0.0002 * (1 - t), t * 0.006 * Math.sin(a)]; }, 'u');
  }),
  /** Twenty litres of stew on an iron stand over what is left of a fire. Its rim is 0.78 m up. */
  stewPot: thing('stand', [0.55, 0.833, 0.515], (m) => { m.at([0, 0.46, 0], [0, 0, 0], () => pot(m, true)); trivet(m); ashes(m); }),
  /** The same without stand and fire, for a cart or a stove. Foot at the origin. */
  soupPot: thing('stand', [0.55, 0.357, 0.437], (m) => pot(m, true)),
  /** The same with nothing in it. */
  soupPotEmpty: thing('stand', [0.55, 0.325, 0.424], (m) => pot(m, false)),
  /** Kicked over: the pot on its side, what was in it, the stand on its rim. Origin where the fire was. */
  stewPotSpilt: thing('stand', [2.19, 0.588, 0.839], (m) => {
    ashes(m); m.at([0.3, 0.205, 0.05], [0, 0.35, -1.62], () => pot(m, false)); m.at([-0.38, 0.265, -0.1], [0, 0.5, 1.48], () => trivet(m), 1);
    m.sheet(look('glass', (x, _, z) => (Math.sin(x * 19) * Math.sin(z * 23) > 0.4 ? 0x6d4a26 : 0x4f3318), { rough: 0.25 }), 30, 5, (u, t) => { const a = -u * Math.PI * 2, r = (0.42 + 0.07 * Math.sin(a * 3) + 0.05 * Math.sin(a * 5 + 1)) * (1 - t); return [0.82 + r * Math.cos(a), t === 0 ? 0.001 : 0.008 + 0.004 * t, 0.12 + r * 0.95 * Math.sin(a)]; }, 'u');
    for (let i = 0; i < 24; i++) { const a = i * 2.4, r = 0.085 * Math.sqrt(i); m.ball(look('leather', [0xa8551e, 0xb39a62, 0x8f7a48, 0x6a4a30][i % 4], { edge: 0, rough: 0.35 }), [0.82 + r * Math.cos(a), 0.014, 0.12 + r * 0.95 * Math.sin(a)], [0.034, 0.02, 0.026], [0, i, 0.1], 6, 4); }
  }),
  /** Half an oil drum with holes and a fire in it that lights a camp. Origin on the ground, rim 0.6 m up; the flames are yours. */
  fireCan: thing('stand', [0.594, 0.595, 0.594], (m) => {
    const burnt = look('lacquer', (x, y, z) => { const n = Math.sin(Math.atan2(z, x) * 9 + y * 6) * Math.sin(y * 17 + x * 8); return y > 0.42 + 0.06 * n ? 0x1b1715 : n > 0.3 ? 0x6b3a20 : n < -0.6 ? 0x2f4a55 : 0x4a2c1c; }, { under: 0x6b4630, rough: 0.8, wear: 0.15 });
    m.turn(burnt, [0, 0, 0], [[0, 0.012], [0.275, 0.012], [0.283, 0], [0.292, 0.012], [0.286, 0.03], [0.286, 0.27], [0.297, 0.285], [0.286, 0.3], [0.286, 0.575]], 28); m.turn({ ...burnt, c: 0x15110f }, [0, 0, 0], [[0.279, 0.575], [0.279, 0.3], [0.276, 0.36], [0, 0.35]], 24);
    m.tube({ ...burnt, wear: 0.5 }, Array.from({ length: 20 }, (_, i): Vec3 => [0.283 * Math.cos(i * 0.314), 0.578 + 0.012 * w(i), 0.283 * Math.sin(i * 0.314)]), 0.016, 5, 36, true);
    // Holes, punched with a pick from outside, and red behind them.
    for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.2, y = 0.13 + 0.05 * (i % 2); m.at([0.287 * Math.cos(a), y, 0.287 * Math.sin(a)], [0, Math.PI / 2 - a, 0], () => { m.flat(look('earth', 0xff6a20, { glow: 5 }), Array.from({ length: 6 }, (_, k): readonly [number, number] => [(0.02 + 0.004 * w(k + i)) * Math.cos(k * 1.047), 0.02 * Math.sin(k * 1.047)]), 0.0012); }); }
    m.ball(look('earth', (x, y, z) => (Math.sin(x * 40) * Math.sin(z * 37) > 0.2 ? 0x4a2010 : 0x1c1816)), [0, 0.36, 0], [0.54, 0.12, 0.54], [0, 0, 0], 14, 6, (x, _, z) => 1 + 0.06 * Math.sin(x * 9 + z * 7));
    for (let i = 0; i < 6; i++) { const a = i * 1.05, c = Math.cos(a), k = Math.sin(a); m.rod(look('wood', (_, y) => (y > 0.3 ? 0x5a4330 : 0x171311), { under: 0x6a6460, wear: 0.3 }), [0.16 * c, 0.39, 0.16 * k], [-0.2 * c, 0.56 + 0.05 * w(i), -0.2 * k + 0.05], 0.055, 0.045, 7); }
  }),
  /** Brown paper, folded over twice, with its ticket stapled on. Grease has come through at one corner. */
  takeawayBag: thing('hand', [0.228, 0.266, 0.159], (m) => {
    const kraft = look('paper', (x, y, z) => (x > 0.03 && y < 0.09 && Math.hypot(x - 0.09, y - 0.03) < 0.055 + 0.01 * Math.sin(z * 90) ? 0x5f4526 : 0x94714a), { edge: 0, under: 0xb8976a, wear: 0.15 });
    const ring = (u: number, t: number): Vec3 => { const a = -u * Math.PI * 2, c = Math.cos(a), k = Math.sin(a), q = 1 / Math.max(Math.abs(c), Math.abs(k)), y = [0, 0.07, 0.14, 0.19, 0.225, 0.262][Math.round(t * 5)], deep = [0.074, 0.076, 0.07, 0.048, 0.016, 0.009][Math.round(t * 5)]; return [0.112 * Math.max(-1, Math.min(1, c * q)) * (1 + 0.012 * Math.sin(y * 90)), y, deep * Math.max(-1, Math.min(1, k * q)) * (1 + 0.05 * Math.sin(y * 70 + c * 5))]; };
    m.sheet(kraft, 24, 5, ring, 'u'); m.sheet(kraft, 1, 1, (u, t) => [mix(-0.112, 0.112, u), 0.0005, mix(-0.074, 0.074, t)]);
    m.box(kraft, [0, 0.246, -0.006], [0.228, 0.036, 0.018], [0.08, 0, 0.01], 0.003); m.at([-0.03, 0.225, -0.018], [0.12, Math.PI, 0.05], () => { m.board(look('paper', 0xc8c2b0, { edge: 0 }), [[-0.028, -0.075], [0.028, -0.075], [0.028, 0.028], [-0.028, 0.028]], 0.002, { round: 0.0005 }); for (let i = 0; i < 6; i++) m.flat(look('paper', 0x37343a), [[-0.021, -0.062 + i * 0.012], [0.004 + 0.012 * w(i), -0.062 + i * 0.012], [0.004 + 0.012 * w(i), -0.0585 + i * 0.012], [-0.021, -0.0585 + i * 0.012]], 0.0004); m.box(look('metal', 0x9a9b9b), [0, 0.018, 0.001], [0.012, 0.0015, 0.002], [0, 0, 0], 0); });
  }),
  /** Twenty-five kilos of flour in printed cotton, one seam open. Origin on the ground, lying. */
  flourSack: thing('stand', [0.709, 0.194, 0.429], (m) => {
    const cotton = look('cloth', (x, y, z) => (Math.sin(x * 30 + z * 12) * Math.sin(z * 26) > 0.75 ? 0x9a937f : 0xbdb6a2), { edge: 0, under: 0xd8d3c4, wear: 0.15 });
    m.sheet(cotton, 40, 14, (u, t) => { const a = -u * Math.PI * 2, b = (t - 0.5) * Math.PI, sq = (v: number): number => Math.sign(v) * Math.abs(v) ** 0.45, c = Math.cos(b) ** 0.7, x = sq(Math.cos(a)) * c, z = sq(Math.sin(a)) * c; return [0.32 * (t === 0 || t === 1 ? 0 : x) * (1 - 0.05 * Math.abs(z)), 0.09 + 0.09 * Math.sin(b) * (b < 0 ? 0.98 : 1 + 0.08 * Math.sin(x * 6 + z * 4) * Math.cos(b)), 0.205 * (t === 0 || t === 1 ? 0 : z) * (1 - 0.07 * Math.abs(x))]; }, 'u');
    for (const s of [-1, 1]) for (const k of [-1, 1]) m.ball(cotton, [s * 0.305, 0.09, k * 0.185], [0.085, 0.03, 0.05], [0, -s * k * 0.6, 0], 7, 5);
    // Two blue lines and a red ear of wheat, printed not quite straight.
    const top = (x: number, z: number): Vec3 => { const c = Math.max(Math.abs(x) / 0.32, Math.abs(z) / 0.205) ** (1 / 0.7); return [x, 0.0925 + 0.09 * Math.sqrt(Math.max(0, 1 - c * c)) * (1 + 0.05 * c), z]; };
    for (const s of [-1, 1]) m.sheet(look('cloth', 0x2f4a6a, { edge: 0, wear: 0.3, under: 0xbdb6a2 }), 14, 1, (u, t) => top(mix(-0.17, 0.17, u), s * 0.08 + 0.01 * u + mix(0.007, -0.007, t))); for (let i = 0; i < 7; i++) m.sheet(look('cloth', 0x8a2f2a, { edge: 0, wear: 0.3, under: 0xbdb6a2 }), 3, 1, (u, t) => { const x = -0.09 + 0.028 * i + 0.03 * u; return top(x, (i % 2 ? 1 : -1) * 0.034 * u + mix(0.006, -0.006, t)); });
    m.tube(look('cloth', 0x7a2f2a, { edge: 0 }), Array.from({ length: 15 }, (_, i): Vec3 => [0.317, 0.09 + 0.004 * w(i), -0.17 + i * 0.0243]), 0.007, 4, 28); m.ball(look('snow', 0xd8d4c8, { rough: 1 }), [0.285, 0.014, 0.13], [0.16, 0.05, 0.16], [0, 0, 0], 12, 6, (x, _, z) => 1 + 0.08 * Math.sin(x * 9 + z * 7));
  }),
  /** Cast net, gathered over an arm or thrown on a heap. Origin on the ground. */
  netHeap: thing('stand', [0.874, 0.226, 0.726], (m) => {
    // Folds of net are mostly shadow; threads lie over them.
    m.ball(look('cloth', 0x39362d, { edge: 0 }), [0, 0.07, 0], [0.8, 0.26, 0.66], [0, 0, 0], 18, 8, (x, y, z) => (y < -0.45 ? 0.6 : 1) * (1 + 0.1 * Math.sin(x * 8 + z * 3) + 0.05 * Math.sin(z * 14)));
    for (let k = 0; k < 11; k++) { const a = k * 0.571, s = Math.sin(a), c = Math.cos(a); m.tube(twine, Array.from({ length: 7 }, (_, i): Vec3 => { const t = i / 3 - 1, x = 0.4 * t, z = 0.12 * Math.sin(k * 2.1 + t * 3) + 0.05 * w(k), y = 0.075 + 0.135 * Math.sqrt(Math.max(0, 1 - t * t * 0.95)) - (Math.abs(t) > 0.9 ? 0.05 : 0); return [x * c - z * s, y, (x * s + z * c) * 0.84]; }), 0.012, 4, 14); }
    for (let i = 0; i < 14; i++) { const a = i * 0.449; m.ball(look('metal', 0x5a5b5c, { under: 0x93928e }), [0.42 * Math.cos(a) * (1 + 0.05 * w(i)), 0.014, 0.35 * Math.sin(a) * (1 + 0.05 * w(i, 3))], [0.034, 0.028, 0.03], [0, a, 0], 6, 4); m.tube(twine, [[0.42 * Math.cos(a), 0.018, 0.35 * Math.sin(a)], [0.36 * Math.cos(a + 0.12), 0.05, 0.3 * Math.sin(a + 0.12)], [0.3 * Math.cos(a), 0.09, 0.24 * Math.sin(a)]], 0.006, 3, 4); }
  }),
  /** The same in the air, 3 m across: threads in rings and spokes, lead round the edge. Origin in its middle, opening downwards. */
  netThrown: thing('stand', [3.015, 0.654, 3.065], (m) => {
    const dome = (r: number, a: number): Vec3 => [r * Math.cos(a) * (1 + 0.03 * Math.sin(a * 5)), 0.34 - 0.27 * r * r + 0.03 * Math.sin(a * 7) * r, r * Math.sin(a) * (1 + 0.03 * Math.cos(a * 4))];
    for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; m.tube(twine, [dome(0.02, a), dome(0.5, a + 0.05), dome(1, a - 0.04), dome(1.48, a)], 0.009, 3, 6); }
    for (const [k, r] of [0.14, 0.32, 0.52, 0.72, 0.92, 1.12, 1.31].entries()) m.tube(twine, Array.from({ length: 24 }, (_, i) => dome(r + (i % 2 ? 1 : -1) * 0.045 * Math.min(1, r / 0.7) ** 2, i * Math.PI / 12 + 0.02 * k)), 0.007, 3, 48, true);
    m.tube(look('cloth', 0x5f5640, { edge: 0 }), Array.from({ length: 24 }, (_, i) => dome(1.48, i * Math.PI / 12)), 0.016, 4, 48, true); for (let i = 0; i < 24; i++) { const p = dome(1.48, (i + 0.5) * Math.PI / 12); m.ball(look('metal', 0x5a5b5c), p, [0.034, 0.028, 0.034], [0, 0, 0], 5, 3); }
  }),
  /** A letter written on the back of a menu, with a stub of pencil. */
  letterPage: thing('hand', [0.216, 0.008, 0.279], (m) => {
    m.sheet(look('paper', 0xcdbf9a, { edge: 0, under: 0x8f7c56, wear: near([0.09, 0, 0.12], 0.05, 0.8) }), 7, 5, (u, t) => { const x = (u - 0.5) * 0.216, z = (0.5 - t) * 0.279; return [x, 0.001 + 0.004 * clamp((Math.abs(x) - 0.07) * 20) * clamp(z * 10 + 0.4), z]; });
    for (let i = 0; i < 11; i++) { const long = 0.12 + 0.03 * w(i), z = -0.105 + i * 0.0165; m.sheet(look('paper', 0x3c3a42, { edge: 0 }), 12, 1, (u, t) => [-0.07 + long * u, 0.0018, z + (0.5 - t) * 0.0032 + 0.0018 * Math.sin(u * 60 + i)]); }
    m.rod(look('wood', 0xb8862a, { wear: 0.5 }), [0.02, 0.0055, 0.095], [0.082, 0.0055, 0.07], 0.0075, 0.0075, 6); m.rod(wood, [0.02, 0.0055, 0.095], [0.008, 0.0055, 0.1], 0.007, 0.0015, 6);
  }),
};
