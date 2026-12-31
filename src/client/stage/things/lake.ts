import type { Vec3 } from '../../../shared/types.ts';
import { blend, clamp, look, mix, near, sides, thing, w, type P2 } from './make.ts';

// Mission 5. What has stood in water for years: paint that comes off in plates, rust that runs down from every bolt,
// green where the waves reach. The buoy is a small one for a lake; its shape is that of the large ones at sea.

const rusty = (c: number, water = 0.12): { of: 'lacquer'; c: (x: number, y: number, z: number) => number } => ({ of: 'lacquer', c: (x, y, z) => { const a = Math.atan2(z, x), n = Math.sin(a * 9 + y * 3) * Math.sin(a * 23 + 1) + 0.5 * Math.sin(y * 31 + x * 17); return y < water ? (n > 0 ? 0x34402c : 0x4a4a34) : n > 0.62 ? 0x6b3a20 : n > 0.45 ? blend(c, 0x6b3a20, 0.5) : c; } });
const paint = look('lacquer', rusty(0x8f2f22).c, { under: 0x5f3520, wear: 0.16, rough: 0.6 }), steel = look('lacquer', (x, y, z) => (Math.sin(y * 21 + x * 13) * Math.sin(z * 17 + y * 5) > 0.5 ? 0x6b3a20 : 0x8f2f22), { under: 0x5f3520, wear: 0.2, rough: 0.6 });
const bronze = look('metal', (x, y, z) => (Math.sin(Math.atan2(z, x) * 7 + y * 12) > 0.6 ? 0x4f6a58 : 0x6e5630), { rough: 0.5, under: 0xb08a4a }), iron = look('metal', 0x3a3633, { rough: 0.7, under: 0x77706a });

/** Of a coat that has been wet for days. */
const wet = look('cloth', (x, y, z) => { const n = Math.sin(x * 29 + y * 7) * Math.sin(y * 23 + z * 31); return n > 0.55 ? 0x20231f : n < -0.7 ? 0x4f5448 : 0x353a33; }, { edge: 0, rough: 0.6, under: 0x6d6f60, wear: 0.06 }), inside = look('cloth', 0x5a4a30, { edge: 0, rough: 0.6 });

export const lake = {
  /** The ringers have boarded over the viewing well. Origin at the walking surface. */
  patrolBoards: thing('stand', [1.54, 0.06, 5.1], (m) => {
    const plank = look('wood', (x, _y, z) => Math.sin(x * 72 + Math.sin(z * 2)) > 0.5 ? 0x80684a : 0x675338);
    for (let i = 0; i < 7; i++) m.box(plank, [(i - 3) * 0.22, -0.03, 0], [0.218, 0.06, 5.1]);
  }),
  /** A drum with a deck and a tower of four legs. Origin at the waterline; its deck is 0.44 m up, the pin for the bell 2.05 m. */
  bellBuoy: thing('stand', [1.62, 2.98, 1.62], (m) => {
    m.turn(paint, [0, 0, 0], [[0, -0.5], [0.6, -0.5], [0.74, -0.38], [0.76, -0.3], [0.76, 0.3], [0.74, 0.38], [0.7, 0.43], [0, 0.44]], 32);
    // Rubber round it, held by straps, and torn where boats have come alongside.
    m.tube(look('rubber', (x, y, z) => (Math.sin(Math.atan2(z, x) * 11) > 0.8 ? 0x3a3c34 : 0x1b1c1b), { under: 0x55564e, wear: near([0.5, 0.2, 0.6], 0.3, 0.8) }), Array.from({ length: 24 }, (_, i): Vec3 => [0.77 * Math.cos(i * 0.2618), 0.2 + 0.006 * w(i), 0.77 * Math.sin(i * 0.2618)]), 0.075, 7, 40, true);
    for (let i = 0; i < 8; i++) { const a = i * 0.7854 + 0.2; m.box(iron, [0.79 * Math.cos(a), 0.2, 0.79 * Math.sin(a)], [0.05, 0.11, 0.05], [0, -a, 0], 0.004); }
    // Two eyes to lift it by, and a hatch with its bolts.
    for (const s of sides) m.tube({ ...iron, wear: 0.4 }, [[s * 0.6, 0.42, -0.07], [s * 0.61, 0.52, -0.05], [s * 0.61, 0.545, 0], [s * 0.61, 0.52, 0.05], [s * 0.6, 0.42, 0.07]], 0.028, 6, 10); m.turn(steel, [0.1, 0.434, 0.12], [[0, 0], [0.17, 0], [0.17, 0.018], [0, 0.022]], 16); for (let i = 0; i < 6; i++) m.rod(iron, [0.1 + 0.145 * Math.cos(i * 1.047), 0.445, 0.12 + 0.145 * Math.sin(i * 1.047)], [0.1 + 0.145 * Math.cos(i * 1.047), 0.468, 0.12 + 0.145 * Math.sin(i * 1.047)], 0.026, 0.024, 6);
    const leg = (y: number): number => mix(0.44, 0.25, (y - 0.43) / 1.9);
    for (const x of sides) for (const z of sides) { m.rod(steel, [x * leg(0.42), 0.42, z * leg(0.42)], [x * leg(2.33), 2.33, z * leg(2.33)], 0.055, 0.05, 7); m.box(steel, [x * leg(0.45), 0.446, z * leg(0.45)], [0.13, 0.02, 0.13], [0, 0, 0], 0.004); }
    // Rings of angle iron, a brace on each side, bent on one of them.
    for (const y of [1.05, 2.3]) for (const s of sides) { const l = leg(y); m.rod(steel, [-l, y, s * l], [l, y, s * l], 0.04, 0.04, 6); m.rod(steel, [s * l, y, -l], [s * l, y, l], 0.04, 0.04, 6); }
    for (const s of sides) { m.rod(steel, [-leg(0.5), 0.5, s * leg(0.5)], [leg(1.05), 1.05, s * leg(1.05)], 0.028, 0.028, 6); m.tube(steel, [[s * leg(0.5), 0.5, -leg(0.5)], [s * (leg(0.78) - (s > 0 ? 0.05 : 0)), 0.78, 0], [s * leg(1.05), 1.05, leg(1.05)]], 0.028, 6, 6); }
    for (const s of sides) m.rod(steel, [s * leg(2.09), 2.09, -leg(2.09)], [s * leg(2.09), 2.09, leg(2.09)], 0.04, 0.04, 6);
    // The beam with the pin, a plate against the radar on top, and what gulls leave on it.
    m.box({ ...steel, wear: 0.4 }, [0, 2.09, 0], [2 * leg(2.09) + 0.02, 0.07, 0.07], [0, 0, 0], 0.006); m.rod(iron, [0, 2.05, -0.06], [0, 2.05, 0.06], 0.03, 0.03, 8); for (const s of sides) m.box(iron, [0, 2.055, s * 0.045], [0.06, 0.08, 0.014], [0, 0, 0], 0.003);
    m.board(paint, [[-0.25, 2.32], [0.25, 2.32], [0.18, 2.48], [-0.18, 2.48]], 0.012); m.at([0, 0, 0], [0, Math.PI / 2, 0], () => m.board(paint, [[-0.25, 2.32], [0.25, 2.32], [0.18, 2.48], [-0.18, 2.48]], 0.012));
    for (let i = 0; i < 7; i++) m.ball(look('snow', 0xb9b8ac, { rough: 1 }), [0.55 * Math.cos(i * 2.4), 0.437, 0.55 * Math.sin(i * 2.4)], [0.07 + 0.02 * w(i), 0.012, 0.05], [0, i, 0], 7, 4);
  }),
  /** Its bell with the clapper on which a hand is laid. Origin at the pin; it swings by `roll`. Mouth 0.42 m wide. */
  buoyBell: thing('stand', [0.42, 0.6, 0.42], (m) => {
    m.turn({ ...bronze, wear: (_, y) => clamp(0.8 - Math.abs(y + 0.4) * 9) }, [0, 0, 0], [[0.205, -0.44], [0.21, -0.425], [0.19, -0.38], [0.152, -0.29], [0.13, -0.18], [0.118, -0.1], [0.09, -0.068], [0, -0.062]], 24); m.turn({ ...bronze, c: 0x2c2a20 }, [0, 0, 0], [[0, -0.085], [0.1, -0.1], [0.115, -0.2], [0.15, -0.33], [0.185, -0.41], [0.205, -0.44]].reverse() as unknown as P2[], 20);
    m.tube(bronze, [[-0.05, -0.07, 0], [-0.045, -0.02, 0], [0, 0.012, 0], [0.045, -0.02, 0], [0.05, -0.07, 0]], 0.03, 7, 10);
    for (const y of [-0.115, -0.37]) m.tube(bronze, Array.from({ length: 12 }, (_, i): Vec3 => [(y < -0.2 ? 0.187 : 0.123) * Math.cos(i * 0.5236), y, (y < -0.2 ? 0.187 : 0.123) * Math.sin(i * 0.5236)]), 0.01, 4, 24, true);
    m.rod(iron, [0, -0.08, 0], [0.02, -0.4, 0], 0.024, 0.03, 7); m.ball({ ...iron, wear: 0.4 }, [0.022, -0.43, 0], [0.09, 0.09, 0.09], [0, 0, 0], 12, 8); m.tube(look('cloth', 0x8a7b5a, { edge: 0 }), [[0.022, -0.46, 0], [0.026, -0.52, 0.01], [0.02, -0.59, 0.004]], 0.016, 5, 6);
  }),
  /** The skipper's coat, sleeves knotted round that bell. Origin at the same pin; it slides down by `y`. */
  buoyCoat: thing('stand', [0.557, 0.685, 0.6], (m) => {
    const at = (u: number, t: number, out = 0): Vec3 => { const a = -u * Math.PI * 2, y = mix(-0.56, 0.0, t), tied = Math.exp(-(((y + 0.13) / 0.05) ** 2)), r = [0.265, 0.27, 0.262, 0.25, 0.225, 0.185, 0.17, 0.155, 0.1][Math.round(t * 8)] * (1 + (0.05 + 0.05 * tied) * Math.sin(a * 7 + t * 4) + 0.02 * Math.sin(a * 3)) - 0.02 * tied + out; return [r * Math.cos(a), y - (t === 0 ? 0.035 * Math.sin(a * 2 + 1) : 0), r * Math.sin(a)]; };
    m.sheet(wet, 30, 8, (u, t) => at(u, t), 'u'); m.sheet(inside, 30, 8, (u, t) => at(1 - u, t, -0.007), 'u');
    // Where it opens, a hand of lining, and the buttons which do not meet.
    m.sheet(inside, 3, 6, (u, t) => { const p = at(0.7 + 0.05 * u, t * 0.6, 0.012 + 0.03 * u * (1 - t)); return p; }); for (let i = 0; i < 3; i++) m.ball(look('plastic', 0x8a7a50, { wear: 0.4 }), at(0.665, 0.1 + 0.22 * i, 0.004), [0.026, 0.026, 0.026], [0, 0, 0], 7, 4);
    // The sleeves go round once and end in a knot with two wet ends.
    m.tube(wet, Array.from({ length: 14 }, (_, i): Vec3 => { const a = -1.6 + (i / 14) * Math.PI * 2; return [0.185 * Math.cos(a), -0.13 + 0.018 * Math.sin(a * 2), 0.185 * Math.sin(a)]; }), 0.058, 7, 28, true); m.ball(wet, [0, -0.135, -0.205], [0.13, 0.1, 0.09], [0, 0, 0.4], 9, 6, (x, y, z) => 1 + 0.12 * Math.sin(Math.atan2(y, x) * 4 + z * 3));
    for (const s of sides) m.tube(wet, [[s * 0.03, -0.15, -0.21], [s * 0.075, -0.25, -0.262], [s * 0.09, -0.36, -0.278], [s * 0.1, -0.46 - 0.05 * s, -0.27]], (t) => 0.05 + 0.022 * t, 8, 8);
    // Collar, up.
    m.sheet(wet, 14, 2, (u, t) => { const a = mix(0.2, 4.6, u); return [(0.1 + 0.03 * t) * Math.cos(a), 0.0 + 0.09 * t, (0.1 + 0.03 * t) * Math.sin(a)]; });
  }),
  /** The same on the water, arms out, air under its back. Origin at the surface. */
  coatAfloat: thing('stand', [1.48, 0.129, 1.001], (m) => {
    m.sheet(wet, 16, 14, (u, t) => { const z = mix(0.5, -0.42, t), x = mix(-1, 1, u), half = 0.27 + 0.06 * clamp(z * 2) - 0.13 * clamp((-z - 0.32) * 10); return [x * half * (1 + 0.04 * Math.sin(z * 21)), -0.012 + 0.11 * Math.exp(-((x * 1.3) ** 2) - ((z + 0.05) / 0.3) ** 2) + 0.016 * Math.sin(x * 9 + z * 13) * (1 - x * x) + 0.01, z + 0.02 * Math.sin(x * 6)]; });
    for (const s of sides) m.sheet(wet, 9, 9, (u, t) => { const a = -u * Math.PI * 2, x = mix(0.17, 0.74, t), r = mix(0.095, 0.058, t) * (1 + 0.1 * Math.sin(t * 15)); return [s * x, 0.008 + 0.24 * r * Math.sin(a) + 0.02 * Math.exp(-((t - 0.4) ** 2) * 20), -0.27 - s * 0.1 * t * t + 0.05 * t + r * Math.cos(a) * s]; }, 'u');
    m.tube({ ...wet, wear: 0.2 }, [[-0.13, 0.012, -0.4], [-0.09, 0.035, -0.45], [0, 0.045, -0.46], [0.09, 0.035, -0.45], [0.13, 0.012, -0.4]], 0.045, 6, 12); m.sheet(inside, 4, 5, (u, t) => { const z = mix(0.51, 0.24, t), k = 1 - t; return [mix(0.18, 0.36, u), 0.014 + 0.02 * k + 0.012 * Math.sin(u * 5), z + 0.01]; });
  }),
  /** Brass, on the sill of the ticket window, beside a card that says how. Goes down with a finger. */
  ticketBell: thing('hand', [0.2, 0.076, 0.105], (m) => {
    const brass = look('metal', (x, y, z) => (Math.sin(Math.atan2(z, x) * 5 + y * 60) > 0.75 ? 0x5a4a28 : 0x9a7a3a), { rough: 0.28, under: 0xcaa860 }), wood = look('wood', 0x4a2e1c, { under: 0x8a6238, wear: 0.25 });
    m.turn(wood, [-0.045, 0, 0], [[0, 0], [0.049, 0], [0.052, 0.004], [0.05, 0.014], [0.044, 0.018], [0, 0.018]], 22); m.rod(brass, [-0.045, 0.016, 0], [-0.045, 0.062, 0], 0.009, 0.009, 7);
    m.turn({ ...brass, wear: near([-0.045, 0.058, 0.01], 0.035, 0.9) }, [-0.045, 0, 0], [[0.042, 0.022], [0.0435, 0.024], [0.04, 0.036], [0.031, 0.048], [0.017, 0.0555], [0, 0.057]], 22); m.turn({ ...brass, c: 0x3a3020 }, [-0.045, 0, 0], [[0, 0.054], [0.016, 0.053], [0.03, 0.045], [0.0385, 0.034], [0.042, 0.022]].reverse() as unknown as P2[], 18);
    // The button is bright: seventy summers of thumbs.
    m.turn({ ...brass, wear: 1 }, [-0.045, 0, 0], [[0.004, 0.056], [0.0045, 0.066], [0.009, 0.0675], [0.0095, 0.071], [0.006, 0.0755], [0, 0.076]], 12);
    m.box(wood, [0.052, 0.007, -0.004], [0.07, 0.014, 0.024], [0, 0.12, 0], 0.002);
    m.at([0.05, 0.006, -0.01], [0, 0.12, 0], () => { m.at([0, 0.024, 0], [0.5, Math.PI, 0], () => { m.board(look('paper', 0xc2b48e, { under: 0x7a6a48, wear: 0.15 }), [[-0.034, -0.024], [0.034, -0.024], [0.034, 0.024], [-0.034, 0.024]], 0.002, { round: 0.0005 }); for (let i = 0; i < 3; i++) m.flat(look('paper', i ? 0x3a342c : 0x7a2420), [[-0.026 + 0.004 * i, 0.012 - 0.014 * i], [0.026 - 0.006 * i, 0.012 - 0.014 * i], [0.026 - 0.006 * i, (i ? 0.0155 : 0.018) - 0.014 * i], [-0.026 + 0.004 * i, (i ? 0.0155 : 0.018) - 0.014 * i]], 0.0004); }); });
  }),
  /** A sounding line: forty metres of cord with knots, and its lead. Origin on the boards. */
  soundingLine: thing('stand', [0.576, 0.076, 0.415], (m) => {
    const cord = look('cloth', (x, y, z) => (Math.sin(Math.atan2(z, x) * 38 + y * 90) > 0.3 ? 0x8f815e : 0x6d6246), { edge: 0 });
    m.tube(cord, Array.from({ length: 78 }, (_, i): Vec3 => { const a = i * 0.698, k = i / 77, r = 0.215 - 0.03 * ((i / 9) % 3) + 0.008 * w(i); return [r * Math.cos(a) - 0.04, 0.007 + 0.052 * k + 0.004 * w(i, 3), r * Math.sin(a)]; }), 0.014, 5, 150);
    for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.3; m.ball(look('cloth', [0x8a2a24, 0xb9b2a0, 0x2c3a5a][i % 3], { edge: 0 }), [0.2 * Math.cos(a) - 0.04, 0.045 + 0.004 * i, 0.2 * Math.sin(a)], [0.034, 0.028, 0.03], [0, a, 0], 6, 4); }
    m.tube(cord, [[0.12, 0.06, 0.03], [0.2, 0.07, 0.1], [0.27, 0.02, 0.1], [0.292, 0.02, 0.05]], 0.012, 5, 10); m.rod(look('metal', 0x55585a, { under: 0x8d9092, wear: 0.4 }), [0.295, 0.022, 0.06], [0.3, 0.026, -0.1], 0.03, 0.05, 10);
  }),
};
