import type { Vec3 } from '../../../shared/types.ts';
import { blend, clamp, look, mix, near, sides, thing, w, type Draw, type Make, type P2 } from './make.ts';
import { strap } from './newyear.ts';

// Mission 11, the last mile, most of it seen from a car at 15 to 25 m/s: one shape, one colour that says what it is, and enough on
// it for whoever gets out. A parking meter that is prayed to, a jury with shields, a crossing guard's paddle, a smith for cars, half
// a tent in the wind, a string of bulbs over somebody's door.

const HALF = Math.PI / 2;
const noise = (x: number, y: number, z: number): number => Math.sin(x * 23 + y * 11) * Math.sin(z * 19 - x * 7) + 0.5 * Math.sin(y * 31 + z * 37);
const steel = look('metal', 0x8b8f90, { under: 0xc2c6c8, wear: 0.15 }), iron = look('metal', (x, y, z) => (noise(x * 3, y * 3, z * 3) > 0.6 ? 0x5a4436 : 0x3b3c3e), { rough: 0.6, under: 0x9a9c9c, wear: 0.2 }), brass = look('metal', 0xa9853f, { under: 0xd4b56c, wear: 0.2 });
const oak = look('wood', (x, y, z) => (Math.sin((x + z) * 60 + Math.sin(y * 4) * 2) > 0.5 ? 0x7d5a38 : 0x8d6843), { under: 0xc4a274, wear: 0.15 }), rope = look('cloth', (x, y, z) => (Math.sin((x + y + z) * 140) > 0 ? 0xb39a6c : 0x9a8258), { rough: 1, edge: 0 });

/** Letters out of strokes, 0.7 wide and 1 high, their middle at the origin. */
const S: P2[] = [[0.3, 0.38], [0.12, 0.5], [-0.14, 0.5], [-0.32, 0.36], [-0.3, 0.14], [0.02, 0.01], [0.3, -0.14], [0.32, -0.36], [0.14, -0.5], [-0.12, -0.5], [-0.32, -0.38]], TEE: P2[][] = [[[-0.33, 0.47], [0.33, 0.47]], [[0, 0.47], [0, -0.53]]], O: P2[] = Array.from({ length: 13 }, (_, i): P2 => [0.31 * Math.sin((i / 12) * Math.PI * 2), 0.48 * Math.cos((i / 12) * Math.PI * 2)]), PEE: P2[][] = [[[-0.27, -0.53], [-0.27, 0.47]], [[-0.27, 0.45], [0.12, 0.45], [0.29, 0.32], [0.29, 0.1], [0.12, -0.03], [-0.27, -0.03]]];

const bulb = (lit: boolean): Draw => (m) => {
  m.turn(look('plastic', 0x1f2a22, { under: 0x59635a, wear: 0.15 }), [0, -0.05, 0], [[0.018, 0], [0.021, 0.004], [0.02, 0.04], [0.009, 0.052]], 9); m.turn(brass, [0, -0.062, 0], [[0.013, 0], [0.013, 0.013]], 9);
  const g = lit ? look('glass', (_x, y) => (y < -0.075 && y > -0.11 ? 0xfff2cf : 0xffce84), { glow: 90, edge: 0 }) : look('glass', (x, y) => (Math.abs(x) < 0.006 && y > -0.1 ? 0x5a5448 : 0xa9a393), { edge: 0 });
  m.ball(g, [0, -0.094, 0], [0.062, 0.08, 0.062], [0, 0, 0], 10, 8, (_x, y) => 1 - 0.2 * clamp(y));
};

// ---- The wagons across the street. He stands right before them: boards with grain, and sacks that are sewn shut and have been leaned on.
const TIMBER = [0x80603f, 0x6c5036, 0x8d6d49, 0x745839, 0x614931].map((c) => look('wood', (x, y, z) => blend(c, 0x3d3226, 0.28 + 0.3 * noise(x * 0.7, y, z * 0.7)), { under: 0xa08a68, wear: 0.24 }));
const SACKING = [0xa68c62, 0x937a52, 0xb09a72, 0x9c8664].map((c) => look('cloth', (x, y, z) => blend(c, 0x54442d, 0.16 + 0.22 * noise(x * 0.5, y * 0.6, z * 0.4) + 0.4 * clamp(0.5 - y * 3.5) * 0.6), { under: 0xc3ae88, edge: 0, wear: 0.12 }));
/** A full sack, its middle at the origin, lying along z, sewn shut at both ends. `n` makes it another one. */
function sack(m: Make, n: number, at: Vec3, turn: Vec3, wide = 0.7, high = 0.44, long = 1.5): void {
  m.at(at, turn, () => m.sheet(SACKING[n % SACKING.length], 10, 9, (u, t) => {
    const a = u * Math.PI * 2, c = Math.cos(a), k = Math.sin(a), e = [-1, -0.93, -0.86, -0.58, -0.2, 0.2, 0.58, 0.86, 0.93, 1][Math.round(t * 9)], end = Math.abs(e) ** 3, open = 1 - e ** 6;
    // Grain sinks: broad below, a hollow somewhere on top, and folds that die away where it is sewn shut.
    const fold = 1 + open * (0.08 * end * Math.sin(a * 5 + n * 2.3) + 0.04 * Math.sin(a * 3 + e * 4 + n)), thick = (1 - Math.abs(e) ** 5) ** 0.6, sunk = k > 0 ? 1 - 0.16 * Math.exp(-(((e - 0.35 * w(n, 3)) / 0.35) ** 2)) : 0.9;
    return [(wide / 2) * (0.88 + 0.12 * (1 - e * e)) * Math.sign(c) * Math.abs(c) ** 0.75 * fold, (high / 2) * thick * Math.sign(k) * Math.abs(k) ** 0.8 * sunk * fold + 0.03 * end * w(n, 5), (e * long) / 2 + 0.01 * open * Math.sin(a * 2 + n)];
  }, 'u'));
}
/** A wheel in the plane of x and y, its axle at the origin. */
function wheel(m: Make, at: Vec3, turn: Vec3 = [0, 0, 0]): void {
  m.at(at, turn, () => {
    m.sheet(look('wood', (x, y) => (Math.hypot(x, y) > 0.54 ? 0x4b4640 : blend(0x6c5036, 0x3d3226, 0.3 + 0.3 * noise(x, y, 0))), { under: 0x9a8a70, wear: 0.2 }), 16, 4, (u, t) => { const a = u * Math.PI * 2, [r, z] = [[0.56, -0.035], [0.56, 0.035], [0.47, 0.035], [0.47, -0.035], [0.56, -0.035]][Math.round(t * 4)]; return [r * Math.cos(a), r * Math.sin(a), z]; }, 'u');
    for (let k = 0; k < 8; k++) { const a = k * 0.7854 + 0.2; m.box(TIMBER[k % 3], [0.28 * Math.cos(a), 0.28 * Math.sin(a), 0], [0.42, 0.05, 0.04], [0, 0, a], 0); }
    m.turn(iron, [0, 0, 0], [[0.09, -0.07], [0.1, 0.06], [0.07, 0.1], [0, 0.1]], 6, [HALF, 0, 0]);
  });
}
/** 4.6 m, seen from the side, as large as the body it stands for. The load is its own. */
function wain(m: Make, load: () => void): void {
  for (const s of sides) for (let i = 0; i < 4; i++) m.box(TIMBER[(i * 2 + (s > 0 ? 1 : 0)) % 5], [0.03 * w(i, 2), 0.72 + i * 0.2, s * (0.8 + 0.012 * w(i))], [4.5 + 0.1 * w(i + s, 3), 0.185, 0.055], [0, 0, 0.004 * w(i, 4)], 0.012);
  for (const s of sides) for (let i = 0; i < 3; i++) m.box(TIMBER[(i + 2) % 5], [s * 2.24, 0.76 + i * 0.22, 0], [0.05, 0.205, 1.58], [0, 0, 0], 0);
  m.box(TIMBER[1], [0, 0.64, 0], [4.6, 0.1, 1.6], [0, 0, 0], 0); m.box(SACKING[1], [0, 1.16, 0], [4.42, 0.1, 1.56], [0, 0, 0], 0);
  for (const x of [-2.1, -0.7, 0.7, 2.1]) for (const s of sides) m.box(TIMBER[4], [x, 1.05, s * 0.855], [0.09, 1, 0.07], [0, 0, 0.012 * w(x)], 0);
  for (const x of [-1.45, 1.45]) { m.box(iron, [x, 0.56, 0], [0.13, 0.13, 1.9], [0, 0, 0], 0); for (const s of sides) wheel(m, [x, 0.56, s * 0.98], [0, s < 0 ? Math.PI : 0, 0]); }
  for (const s of sides) m.rod(TIMBER[2], [2.2, 0.62, s * 0.35], [4.2, 0.12, s * 0.42], 0.09, 0.075, 5);
  load();
}

export const lastMile = {
  /** One of the wagons across the street with what they live on: two rows of sacks. */
  wainSacks: thing('stand', [6.514, 1.975, 2.16], (m) => wain(m, () => {
    for (let i = 0; i < 7; i++) sack(m, i, [-1.89 + i * 0.63, 1.41 + 0.025 * w(i, 2), 0.04 * w(i)], [0.03 * w(i, 3), 0.07 * w(i, 4), 0.06 * w(i, 5)]);
    for (let i = 0; i < 5; i++) sack(m, i + 16, [-1.42 + i * 0.66 + 0.05 * w(i, 6), 1.76 + 0.03 * w(i, 7), 0.07 * w(i, 8)], [0.05 * w(i, 9), 0.16 * w(i, 3), 0.09 * w(i, 2)], 0.72, 0.42, 1.38);
  })),
  /** The same wagon with what was a household: a chest, a basket, bedding in a red cloth, poles, a pot. */
  wainHouse: thing('stand', [6.514, 2.36, 2.16], (m) => wain(m, () => {
    m.at([-1.3, 1.58, 0], [0, 0.1, 0], () => { for (let i = 0; i < 4; i++) m.box(TIMBER[i], [0, -0.3 + i * 0.2, 0], [1.1, 0.196, 1.16], [0, 0, 0], 0.014); for (const x of [-0.36, 0.36]) m.box(iron, [x, 0, 0], [0.07, 0.82, 1.19], [0, 0, 0], 0); m.box(brass, [0, 0.08, -0.585], [0.13, 0.16, 0.03], [0, 0, 0], 0.005); });
    m.at([0.1, 1.2, 0.1], [0, -0.14, 0], () => m.sheet(look('cloth', (x, y, z) => (Math.sin(y * 45) * Math.sin((x + z) * 26) > 0 ? 0x9a7846 : 0x735630), { under: 0xbd9d66, wear: 0.2 }), 20, 6, (u, t) => { const a = -u * Math.PI * 2, c = Math.cos(a), k = Math.sin(a), [r, y] = [[0.88, 0], [0.94, 0.2], [1, 0.4], [1.05, 0.56], [0.97, 0.6], [0.9, 0.5], [0, 0.46]][Math.round(t * 6)]; return [0.6 * r * Math.sign(c) * Math.abs(c) ** 0.5, y, 0.5 * r * Math.sign(k) * Math.abs(k) ** 0.5]; }, 'u'));
    m.ball(look('cloth', (x, y, z) => blend(0x8a2f2c, 0x3d1a1a, 0.25 + 0.3 * noise(x, y, z)), { under: 0xa8625a, edge: 0, wear: 0.15 }), [1.35, 1.47, 0], [1.26, 0.66, 1.3], [0, 0.3, 0], 20, 9, (x, y, z) => 1 + 0.07 * Math.sin(Math.atan2(z, x) * 7 + y * 2) * (1 - Math.abs(y)) + 0.05 * Math.sin(x * 4 + z * 5));
    m.tube(rope, [[1.35, 1.2, 0.66], [1.37, 1.64, 0.5], [1.35, 1.815, 0], [1.33, 1.64, -0.5], [1.35, 1.2, -0.66]], 0.03, 4, 12);
    for (let i = 0; i < 4; i++) m.rod(TIMBER[i], [0.6 + i * 0.12, 1.18, 0.55], [0.9 + i * 0.3, 2.35, 0.4 - i * 0.2], 0.05, 0.04, 5);
    m.turn(brass, [-0.05, 1.64, 0.05], [[0.12, 0], [0.24, 0.05], [0.27, 0.2], [0.25, 0.27], [0.23, 0.26], [0.22, 0.08], [0, 0.05]], 12);
  })),
  /** What is left of one that has been over a kerb sideways. */
  wainBroken: thing('stand', [3.818, 0.404, 2.891], (m) => {
    for (let i = 0; i < 9; i++) m.box(TIMBER[i % 5], [1.5 * w(i), 0.04 + 0.03 * i, w(i, 3)], [1.5 + 0.7 * Math.abs(w(i, 4)), 0.05, 0.17], [0.1 * w(i, 2), 1.6 * w(i, 6), 0.07 * w(i, 5)], 0.01);
    wheel(m, [-1.3, 0.1, 0.5], [HALF, 0, 0]); wheel(m, [0.9, 0.1, -0.8], [HALF, 0, 0.5]);
    for (let i = 0; i < 6; i++) sack(m, i, [1.3 * w(i, 7), 0.17, w(i, 8)], [0, i * 1.1, 0.05 * w(i)], 0.66, 0.36, 1.05);
  }),
  // A side step as work trucks have it. Origin where a man stands on it, +x away from the truck, whose side is at -0.37: the plate begins there,
  // without a gap. Tread plate with its ends turned up, a round edge, and two arms that go up to the rail of the bed: one sees what carries it.
  runningBoard: thing('stand', [0.47, 0.37, 1.11], (m) => {
    m.box(iron, [-0.145, -0.022, 0], [0.45, 0.03, 1.02], [0, 0, 0], 0.01);
    m.rod(steel, [0.085, -0.022, -0.51], [0.085, -0.022, 0.51], 0.022, 0.022, 10);
    for (const z of [-1, 1]) {
      m.box(iron, [-0.145, 0.004, z * 0.522], [0.45, 0.026, 0.07], [-z * 0.62, 0, 0], 0.008);
      m.rod(iron, [0.03, -0.045, z * 0.36], [-0.33, -0.045, z * 0.36], 0.02, 0.02, 8);
      m.rod(iron, [-0.34, -0.05, z * 0.36], [-0.365, 0.27, z * 0.36], 0.02, 0.02, 8);
      m.box(iron, [-0.365, 0.27, z * 0.36], [0.02, 0.09, 0.07], [0, 0, 0], 0.005);
    }
    for (let i = 0; i < 8; i++) for (let k = 0; k < 4; k++) m.box(steel, [-0.3 + k * 0.1, -0.005, (i - 3.5) * 0.118], [0.052, 0.006, 0.012], [0, (i + k) % 2 ? 0.7 : -0.7, 0], 0.002);
  }),
  /** A parking meter with one head: 1.47 m, a pipe, a cast body, a window like an eye. The front looks towards -z. */
  parkingMeter: thing('stand', [0.29, 1.452, 0.283], (m) => {
    const cast = look('lacquer', (x, y, z) => blend(noise(x, y, z) > 0.5 ? 0x67757a : 0x73828a, 0x4c4a44, 0.5 * clamp(1 - (y - 1.02) * 9)), { under: 0xb9bdbf, underMetal: 1, wear: near([0, 1.17, -0.08], 0.09, 0.5) }), pipe = look('metal', (x, y, z) => blend(noise(x * 2, y, z * 2) > 0.4 ? 0x7d8182 : 0x8a8e8f, 0x6a5038, 0.8 * clamp(1 - y * 7)), { rough: 0.6, under: 0xb9bdbf, wear: 0.12 });
    m.turn(look('scenic', 0x8f8c84, { under: 0xb0ada4, wear: 0.15 }), [0, 0, 0], [[0.14, 0], [0.145, 0.006], [0.1, 0.022], [0.04, 0.03], [0.03, 0.031]], 14); m.rod(pipe, [0, 0.01, 0], [0, 1.03, 0], 0.062, 0.06, 12);
    m.turn(cast, [0, 0.99, 0], [[0.032, 0], [0.042, 0.006], [0.042, 0.04], [0.052, 0.055]], 14);
    // The body: narrow below, shoulders, a round head with a window before and behind.
    const depth = (y: number) => 0.056 + 0.012 * Math.sin(clamp((y - 1.04) / 0.4) * Math.PI), wide = (t: number) => [0.052, 0.076, 0.084, 0.086, 0.092, 0.1, 0.098, 0.08, 0.045, 0.004][Math.round(t * 9)], high = (t: number) => [1.04, 1.075, 1.13, 1.2, 1.235, 1.29, 1.35, 1.405, 1.44, 1.452][Math.round(t * 9)];
    m.sheet(cast, 18, 9, (u, t) => { const a = -u * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), y = high(t), k = t > 0.7 ? wide(t) / 0.1 : 1; return [wide(t) * Math.sign(c) * Math.abs(c) ** 0.6, y, depth(y) * (0.35 + 0.65 * k) * Math.sign(s) * Math.abs(s) ** 0.6]; }, 'u');
    for (const f of sides) m.at([0, 1.335, f * 0.056], [0, f < 0 ? Math.PI : 0, 0], () => { const half = (r: number, y = 0): P2[] => [[r, y], ...Array.from({ length: 9 }, (_, i): P2 => [r * Math.cos((i / 8) * Math.PI), y + r * Math.sin((i / 8) * Math.PI)]).slice(1)]; m.board(steel, half(0.079, -0.006), 0.01); m.flat(look('plastic', (_x, y) => (y > 0.052 ? 0xd9d3bf : 0xe6e0cc), { edge: 0 }), half(0.067), 0.0012); for (let i = 0; i < 9; i++) { const a = 0.35 + i * 0.305; m.flat(look('lacquer', i % 4 ? 0x2a2c2e : 0xa8352a, { edge: 0 }), [[0.05, -0.0012], [0.061, -0.0012], [0.061, 0.0012], [0.05, 0.0012]].map(([x, y]): P2 => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]), 0.002); } });
    // The pointer has come to its end. The plate with what it costs, the slot, the box with its lock.
    m.at([0, 1.335, -0.0585], [0, Math.PI, 0.05], () => m.flat(look('lacquer', 0x17181a, { edge: 0 }), [[0.0, -0.002], [0.055, 0], [0, 0.002]], 0.0022));
    m.box(brass, [0, 1.243, -0.067], [0.11, 0.03, 0.006], [0, 0, 0], 0.002); for (let i = 0; i < 2; i++) m.box(look('lacquer', 0x2a2c2e, { edge: 0 }), [0.004 * i, 1.249 - 0.011 * i, -0.0705], [0.08 - 0.02 * i, 0.004, 0.001], [0, 0, 0], 0);
    m.box(steel, [0.052, 1.175, -0.066], [0.034, 0.054, 0.008], [0, 0, 0], 0.002); m.box(look('plastic', 0x0c0d0e, { edge: 0 }), [0.052, 1.178, -0.0705], [0.004, 0.032, 0.001], [0, 0, 0], 0);
    m.box(cast, [0, 1.09, -0.062], [0.09, 0.055, 0.012], [0, 0, 0], 0.004); m.turn(brass, [0, 1.09, -0.067], [[0.012, 0], [0.011, 0.004], [0, 0.005]], 9, [-HALF, 0, 0]);
    // A wreath of wire and twigs round the pipe, and a ribbon: somebody has understood what it is.
    m.tube(look('leather', (x, _y, z) => (noise(x * 4, 0, z * 4) > 0 ? 0x4c5a34 : 0x66613a), { edge: 0 }), Array.from({ length: 12 }, (_, i): Vec3 => [0.052 * Math.cos(i * 0.5236), 0.98 + 0.008 * Math.sin(i * 2.4), 0.052 * Math.sin(i * 0.5236)]), 0.03, 6, 20, true); strap(m, look('cloth', 0xa3342b, { edge: 0 }), 7, (t) => [0.03 + 0.03 * t + 0.008 * Math.sin(t * 9), 0.975 - 0.17 * t, -0.066 - 0.006 * Math.sin(t * 7)], () => [0.01, 0.002, 0], [0, 0, 1], 0.0016);
  }),
  /** Its handle. The axle is the origin, 1.17 up and 0.07 in front of the meter's middle; it turns with `roll`. */
  meterHandle: thing('hand', [0.066, 0.025, 0.049], (m) => { m.rod(steel, [0, 0, 0.012], [0, 0, -0.024], 0.026, 0.024, 10); m.box(steel, [0, 0, -0.03], [0.066, 0.018, 0.012], [0, 0, 0], 0.005); m.box(look('lacquer', 0xa8352a, { edge: 0 }), [0.022, 0, -0.0364], [0.008, 0.008, 0.001], [0, 0, 0], 0); }),
  /** The red flag behind the glass, on both sides: the time is up. At the place of the meter. */
  meterFlag: thing('hand', [0.091, 0.046, 0.124], (m) => { for (const f of sides) m.at([0, 1.335, f * 0.0592], [0, f < 0 ? Math.PI : 0, 0], () => { const arc = (r: number, a: number): P2 => [r * Math.cos(a), r * Math.sin(a)]; const red = look('lacquer', 0xd2301f, { glow: 24, edge: 0 }); for (let i = 0; i < 6; i++) m.flat(red, [arc(0.012, 0.5 + i * 0.357), arc(0.052, 0.5 + i * 0.357), arc(0.052, 0.857 + i * 0.357), arc(0.012, 0.857 + i * 0.357)], 0.002); m.flat(look('lacquer', 0xf3ecdc, { edge: 0 }), [[-0.026, 0.026], [0.026, 0.026], [0.026, 0.034], [-0.026, 0.034]], 0.0026); }); }),
  /** A round shield, 0.77 across, its field limed white to be seen from a car. Lies like the shield of the kit: the face is +y, the straps -y. */
  juryShield: thing('hand', [0.767, 0.167, 0.767], (m) => {
    const face = look('lacquer', (x, _y, z) => { const r = Math.hypot(x, z); return r > 0.31 ? (noise(x * 2, 0, z * 2) > 0.5 ? 0x8f2f26 : 0xa3382c) : r > 0.285 ? 0x2a2624 : noise(x * 3, 0, z * 3) > 0.75 ? 0xcfc8b6 : 0xece6d6; }, { rough: 0.6, under: 0x8d6843, wear: (x, _y, z) => 0.12 + 0.6 * clamp(1 - Math.hypot(x - 0.2, z + 0.16) / 0.09) + 0.5 * clamp(1 - Math.hypot(x + 0.23, z - 0.1) / 0.06) }), dome = (r: number) => 0.03 * (1 - (r / 0.385) ** 2);
    m.sheet(face, 28, 7, (u, t) => { const a = -u * Math.PI * 2, r = 0.372 * (1 - t); return [r * Math.cos(a), 0.02 + dome(r), r * Math.sin(a)]; }, 'u'); m.sheet(oak, 28, 3, (u, t) => { const a = u * Math.PI * 2, r = 0.372 * (1 - t); return [r * Math.cos(a), 0.004 + dome(r), r * Math.sin(a)]; }, 'u');
    m.tube(iron, Array.from({ length: 20 }, (_, i): Vec3 => [0.374 * Math.cos(i * 0.3142), 0.013, 0.374 * Math.sin(i * 0.3142)]), 0.022, 6, 28, true); m.turn(brass, [0, 0.046, 0], [[0.105, 0], [0.1, 0.006], [0.082, 0.009], [0.07, 0.034], [0.04, 0.056], [0, 0.063]], 18); for (let i = 0; i < 8; i++) m.ball(brass, [0.345 * Math.cos(i * 0.785), 0.026, 0.345 * Math.sin(i * 0.785)], [0.018, 0.012, 0.018], [0, 0, 0], 6, 4);
    for (const x of [-0.13, 0.12]) strap(m, look('leather', 0x5a3d28, { under: 0xa9835a, wear: 0.3 }), 8, (t) => [x, 0.03 - 0.085 * Math.sin(t * Math.PI), -0.1 + 0.2 * t], () => [0.022, 0, 0], [0, 1, 0], 0.005); m.box(oak, [0, 0.028, 0.2], [0.6, 0.02, 0.05], [0, 0, 0], 0.005); m.box(oak, [0, 0.028, -0.2], [0.6, 0.02, 0.05], [0, 0, 0], 0.005);
  }),
  /** The stick of a crossing guard's paddle, 1.3 m, taped where it is held. Its lower end is 0.12 below the hand, which is the origin. */
  stopStick: thing('hand', [0.035, 1.215, 0.035], (m) => { m.rod(oak, [0, -0.12, 0], [0, 1.08, 0], 0.03, 0.027, 9); for (let i = 0; i < 5; i++) m.rod(look('cloth', i % 2 ? 0xd9d4c4 : 0xc9b48a, { edge: 0, rough: 0.95 }), [0, -0.06 + 0.042 * i, 0], [0, -0.018 + 0.042 * i, 0], 0.034, 0.033, 9); m.turn(look('rubber', 0x2a2b2d, { under: 0x6a6b6d, wear: 0.3 }), [0, -0.135, 0], [[0.012, 0], [0.018, 0.004], [0.018, 0.03]], 9); }),
  /** Its sign: eight corners, 0.62 m, STOP on both sides. The middle is the origin, 1.3 m above the hand; faces towards -z and +z. */
  stopDisc: thing('hand', [0.619, 0.619, 0.038], (m) => {
    const eight = (r: number): P2[] => Array.from({ length: 8 }, (_, i) => { const a = Math.PI / 8 + (i * Math.PI) / 4; return [r * Math.cos(a), r * Math.sin(a)]; }), red = look('lacquer', (x, y) => (noise(x * 2, y * 2, 1) > 0.8 ? 0xb02a20 : 0xc43024), { rough: 0.35, under: 0x9aa0a2, underMetal: 1, wear: near([0.25, -0.2, 0], 0.13, 0.4) }), white = look('lacquer', 0xf2efe6, { edge: 0, under: 0xc43024, wear: 0.05 });
    m.at([0, 0, 0.003], [0, 0, 0], () => m.board(look('lacquer', 0xf2efe6, { under: 0x9aa0a2, underMetal: 1, wear: 0.1 }), eight(0.335), 0.006));
    for (const f of sides) m.at([0, 0, f * 0.0036], [0, f < 0 ? Math.PI : 0, 0], () => { m.flat(red, eight(0.305), 0); const at = (dx: number, p: P2[]): P2[] => p.map(([x, y]) => [dx + x * 0.155, y * 0.2]); m.stroke(white, at(-0.187, S), 0.029, 0.0008); for (const p of TEE) m.stroke(white, at(-0.063, p), 0.029, 0.0008, 1); m.stroke(white, at(0.063, O), 0.029, 0.0008); for (const p of PEE) m.stroke(white, at(0.187, p), 0.029, 0.0008, p.length > 2 ? undefined : 1); });
    m.rod(oak, [0, -0.31, -0.009], [0, -0.22, -0.009], 0.027, 0.02, 8); for (const y of [-0.24, -0.285]) m.rod(steel, [0, y, -0.026], [0, y, 0.012], 0.013, 0.013, 6);
  }),
  /** An anvil on a stump, a hammer on it, tongs against it. The face is 0.66 m up, the horn towards +x. */
  anvil: thing('stand', [0.563, 0.708, 0.56], (m) => {
    const bark = look('wood', (x, y, z) => (Math.hypot(x, z) < 0.19 && y > 0.41 ? (Math.sin(Math.hypot(x, z) * 190) > 0.4 ? 0x9a7a52 : 0xb08f62) : noise(x * 3, y, z * 3) > 0.2 ? 0x46372a : 0x5c4934), { under: 0xa98a60, wear: 0.1 }), face = look('metal', (x, y, z) => blend(0x3a3b3d, 0xa9adae, clamp((y - 0.63) * 40) * (noise(x * 4, 1, z * 4) > 0.8 ? 0.6 : 1)), { rough: 0.45, under: 0xc2c6c8, wear: 0.3 });
    m.sheet(bark, 18, 3, (u, t) => { const a = -u * Math.PI * 2, r = [0.235, 0.205, 0.2, 0.195][Math.round(t * 3)] * (1 + 0.035 * Math.sin(a * 5 + 1)); return [r * Math.cos(a), 0.42 * t, r * Math.sin(a)]; }, 'u'); m.sheet(bark, 18, 2, (u, t) => { const a = -u * Math.PI * 2, r = 0.195 * (1 - t) * (1 + 0.035 * Math.sin(a * 5 + 1) * (1 - t)); return [r * Math.cos(a), 0.42, r * Math.sin(a)]; }, 'u'); for (const y of [0.09, 0.35]) m.tube(iron, Array.from({ length: 14 }, (_, i): Vec3 => { const a = i * 0.4488, r = (y < 0.2 ? 0.222 : 0.2) * (1 + 0.035 * Math.sin(a * 5 + 1)); return [r * Math.cos(a), y, r * Math.sin(a)]; }), 0.018, 5, 20, true);
    m.box(face, [0, 0.445, 0], [0.27, 0.05, 0.2], [0, 0, 0], 0.012); m.sheet(face, 16, 5, (u, t) => { const a = -u * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = [1, 0.72, 0.6, 0.66, 0.95, 1.12][Math.round(t * 5)]; return [0.12 * k * (1 + 0.25 * t) * Math.sign(c) * Math.abs(c) ** 0.5, 0.465 + 0.105 * t, 0.075 * (0.4 + 0.6 * k) * Math.sign(s) * Math.abs(s) ** 0.5]; }, 'u'); m.box(face, [-0.02, 0.61, 0], [0.34, 0.1, 0.12], [0, 0, 0], 0.008); m.sheet(face, 12, 6, (u, t) => { const a = -u * Math.PI * 2, r = 0.055 * Math.sqrt(1 - t * 0.985); return [0.135 + 0.2 * t, 0.605 + 0.03 * t + r * Math.cos(a) * 0.85, r * Math.sin(a)]; }, 'u'); m.box(look('plastic', 0x101112, { edge: 0 }), [-0.155, 0.6605, 0], [0.018, 0.0008, 0.018], [0, 0, 0], 0);
    for (const s of sides) m.tube(iron, [[s * 0.115, 0.42, 0.115], [s * 0.115, 0.485, 0.09], [s * 0.115, 0.42, 0.06]], 0.012, 5, 7);
    // A hammer as he has laid it down, a horseshoe for a car, the tongs.
    m.rod(oak, [-0.13, 0.686, 0.035], [0.12, 0.677, 0.13], 0.02, 0.026, 8); m.at([-0.13, 0.686, 0.035], [0, -0.36, 0], () => m.box(iron, [0, 0, 0], [0.042, 0.044, 0.11], [0, 0, 0], 0.008)); m.tube(look('metal', (_x, _y, z) => (z < -0.03 ? 0x8a3a20 : 0x4a4644), { under: 0xb9bdbf, wear: 0.2 }), Array.from({ length: 8 }, (_, i): Vec3 => { const a = -0.6 + i * 0.63; return [0.05 + 0.047 * Math.cos(a), 0.668, -0.012 - 0.05 * Math.sin(a)]; }), 0.014, 5, 14);
    for (const s of sides) m.tube(iron, [[0.05 + s * 0.02, 0.012, 0.32], [0.05 + s * 0.022, 0.24, 0.252], [0.05 - s * 0.004, 0.42, 0.199], [0.05 - s * 0.022, 0.52, 0.18], [0.05 - s * 0.004, 0.555, 0.168]], 0.013, 5, 12);
  }),
  /** The pocket on a saddle: leather, a flap, two buckles, a cup on a string. Hangs from its upper edge, the horse is at -x. */
  saddlePocket: thing('hand', [0.123, 0.376, 0.392], (m) => {
    const hide = look('leather', (x, y, z) => (noise(x * 2, y * 2, z * 2) > 0.55 ? 0x5c3b25 : 0x6d4830), { under: 0xb08a5e, wear: (x, y, z) => 0.12 + 0.4 * clamp(1 - Math.hypot(y + 0.33, z - 0.1) / 0.1) }), flap = look('leather', 0x54351f, { under: 0xa9835a, wear: 0.2 });
    m.box(hide, [0.045, -0.225, 0], [0.1, 0.3, 0.32], [0, 0, 0.04], 0.03); strap(m, flap, 9, (t) => { const a = clamp(t * 1.6) * HALF; return [0.0 + 0.108 * Math.sin(a) - 0.012 * clamp(t * 2.6 - 1.6), -0.03 - 0.045 * (1 - Math.cos(a)) - 0.15 * clamp(t * 2.6 - 1.6), 0]; }, () => [0, 0, 0.165], [0.6, 0.8, 0], 0.006); m.box(flap, [-0.006, -0.05, 0], [0.012, 0.1, 0.3], [0, 0, 0], 0.003);
    for (const z of [-0.09, 0.09]) { m.box(look('leather', 0x3f2817, { under: 0x8d6843, wear: 0.3 }), [0.1, -0.24, z], [0.008, 0.16, 0.026], [0, 0, 0.04], 0.002); m.tube(brass, [[0.108, -0.215, z - 0.018], [0.108, -0.215, z + 0.018], [0.107, -0.255, z + 0.018], [0.107, -0.255, z - 0.018]], 0.005, 4, 8, true); }
    m.tube(rope, [[0.05, -0.12, 0.15], [0.058, -0.14, 0.178], [0.062, -0.2, 0.182]], 0.006, 4, 6); m.turn(steel, [0.066, -0.285, 0.19], [[0.03, 0], [0.034, 0.004], [0.037, 0.075], [0.034, 0.075], [0.03, 0.01], [0, 0.01]], 12); m.disc(steel, [0.066, -0.2848, 0.19], 0.03, 10, [Math.PI, 0, 0]);
  }),
  /** A lance, 4.05 m. The point, in whatever it has gone through, is the origin; it goes up along +y to the grip. Red and white, chipped. */
  lance: thing('stand', [0.24, 4.045, 0.24], (m) => {
    const paint = look('lacquer', (x, y, z) => { const turn = Math.atan2(z, x) / (Math.PI * 2) + y * 1.6; return y > 3.2 ? 0x7d5a38 : turn - Math.floor(turn) < 0.5 ? 0xb5342a : 0xe9e3d2; }, { under: 0xb08f62, wear: (x, y, z) => 0.1 + 0.35 * clamp(1 - Math.abs(y - 0.5) * 2) * clamp(noise(x * 2, y, z * 2)) });
    m.sheet(paint, 14, 30, (u, t) => { const a = -u * Math.PI * 2, r = mix(0.014, 0.034, clamp(t * 1.15)); return [r * Math.cos(a), 0.1 + 3.14 * t, r * Math.sin(a)]; }, 'u'); m.turn(steel, [0, -0.02, 0], [[0, 0], [0.012, 0.045], [0.02, 0.1], [0.017, 0.17]], 10);
    m.turn(steel, [0, 3.2, 0], [[0.036, 0], [0.115, 0.075], [0.12, 0.085], [0.112, 0.085], [0.034, 0.02]], 20); m.turn(oak, [0, 3.22, 0], [[0.034, 0], [0.026, 0.05], [0.024, 0.16], [0.04, 0.24], [0.05, 0.44], [0.046, 0.72], [0.034, 0.8], [0, 0.805]], 12); for (let i = 0; i < 5; i++) m.turn(look('leather', i % 2 ? 0x4a2f1c : 0x5a3d28, { under: 0xa9835a, wear: 0.4 }), [0, 3.285 + 0.024 * i, 0], [[0.026, 0], [0.029, 0.004], [0.029, 0.02], [0.026, 0.024]], 10);
  }),
  /** Its pennant, two tails, 0.95 m, tied to the shaft at the origin; it flies towards +x. */
  lancePennant: thing('hand', [0.999, 0.34, 0.09], (m) => {
    const c = look('cloth', (x, y) => (Math.abs(y) < 0.045 - 0.02 * x ? 0xe9e3d2 : x < 0.07 ? 0x7d2a22 : noise(x, y, 0) > 0.7 ? 0xa32e25 : 0xb5342a), { edge: 0, rough: 0.9 }), at = (s: number, t: number, k: number): Vec3 => { const x = 0.03 + 0.93 * t, split = clamp((t - 0.62) / 0.38), wide = mix(0.17, 0.085, t), mid = s * 0.075 * split; return [x, mix(mid, s * wide, k) - 0.05 * t * t, 0.05 * Math.sin(t * 7.5 + k * s * 0.6) * t]; };
    for (const s of sides) for (const f of sides) m.sheet(c, 13, 2, (u, t) => { const p = at(s, f * s > 0 ? u : 1 - u, t); return [p[0], p[1], p[2] + f * 0.0012]; }); for (const y of [-0.12, 0, 0.12]) m.tube(rope, Array.from({ length: 8 }, (_, i): Vec3 => [0.035 * Math.cos(i * 0.785), y, 0.035 * Math.sin(i * 0.785)]), 0.008, 4, 12, true);
    m.rod(rope, [0.034, -0.17, 0], [0.034, 0.17, 0], 0.009, 0.009, 5);
  }),
  /** Half a tent in the air: 5 m of striped canvas, blown up from below, two poles still in their pockets, a third on its cord, pegs on
   * strings. Its middle is the origin, the belly is up (+y); four cords meet 1.5 m below the middle. The edge that flies ahead is -z. */
  tentKite: thing('stand', [4.997, 2.78, 2.578], (m) => {
    const skin = (up: boolean) => look('cloth', (x, y, z) => { const s = Math.floor((x + 2.5) / 0.4166); return blend(s % 2 ? 0xe2d8bf : 0x9a3732, up ? 0x000000 : 0x2a1c18, (up ? 0.04 : 0.3) + (Math.abs(((x + 2.5) / 0.4166) % 1) < 0.05 ? 0.25 : 0) + (noise(x * 0.3, y, z * 0.3) > 0.9 ? 0.12 : 0)); }, { rough: 0.95, edge: 0 }), at = (a: number, b: number): Vec3 => [2.5 * a * (1 - 0.05 * b * b), 0.55 * (1 - a * a * 0.85) * (1 - 0.5 * b * b) - 0.25 + 0.05 * Math.sin(a * 11 + b * 2), 1.0 * b + 0.12 * (1 - a * a) * b];
    m.sheet(skin(true), 26, 9, (u, t) => at(u * 2 - 1, 1 - 2 * t)); m.sheet(skin(false), 26, 9, (u, t) => { const p = at(1 - 2 * u, 1 - 2 * t); return [p[0], p[1] - 0.014, p[2]]; });
    // The scallops of the roof's edge, still on the side that hangs lowest.
    for (const f of sides) m.sheet(skin(f > 0), 24, 2, (u, t) => { const a = f > 0 ? 1 - 2 * u : 2 * u - 1, p = at(a, -1), k = Math.abs(Math.sin((a + 1) * 2.5 / 0.4166 * Math.PI)); return [p[0], p[1] - (0.1 + 0.13 * k ** 0.6) * t, p[2] - 0.05 * t - f * 0.004]; });
    const pole = look('wood', (x, y, z) => (noise(x, y, z) > 0.4 ? 0x8d6c45 : 0x9d7b50), { under: 0xcfb083, wear: 0.12 }); for (const s of sides) { const p = at(s * 0.985, 1), q = at(s * 0.985, -1); m.rod(pole, [p[0], p[1] - 0.02, p[2] + 0.12], [q[0], q[1] - 0.02, q[2] - 0.12], 0.05, 0.05, 7); }
    const knot: Vec3 = [0, -1.5, 0]; for (const a of sides) for (const b of sides) { const p = at(a * 0.985, b * 0.92); m.tube(rope, [[p[0], p[1] - 0.02, p[2]], [p[0] * 0.5, (p[1] - 1.5) * 0.5 - 0.02, p[2] * 0.5], knot], 0.022, 4, 5); } m.ball(rope, knot, [0.09, 0.11, 0.09], [0, 0, 0], 7, 5);
    // What was to be packed as well: a pole on one cord, two pegs.
    const h = at(0.55, -1); m.tube(rope, [[h[0], h[1], h[2]], [h[0] + 0.12, h[1] - 0.5, h[2] - 0.2], [h[0] + 0.161, h[1] - 0.95, h[2] - 0.275]], 0.02, 4, 6); m.rod(pole, [h[0] + 0.24, h[1] - 0.72, h[2] - 0.35], [h[0] - 0.32, h[1] - 2.35, h[2] + 0.18], 0.05, 0.05, 7);
    for (const [a, l] of [[-0.5, 1.1], [0.1, 0.8]] as const) { const p = at(a, -1); m.tube(rope, [[p[0], p[1], p[2]], [p[0] + 0.05, p[1] - l * 0.6, p[2] - 0.15], [p[0] - 0.04, p[1] - l, p[2] - 0.1]], 0.016, 4, 5); m.rod(iron, [p[0] - 0.04, p[1] - l + 0.03, p[2] - 0.1], [p[0] + 0.02, p[1] - l - 0.25, p[2] - 0.13], 0.024, 0.014, 5); }
  }),
  /** The wall of that tent, torn off along one side and still on by its cord: hangs from its upper edge, 1.7 by 2.4 m. */
  tentWall: thing('stand', [1.691, 2.414, 0.338], (m) => {
    const c = look('cloth', (x, y) => blend(Math.floor((x + 5) / 0.28) % 2 ? 0xe2d8bf : 0x9a3732, 0x5a4a3a, 0.5 * clamp((-1.9 - y) * 1.4)), { edge: 0, rough: 0.95 }), at = (a: number, t: number): Vec3 => [0.84 * a * (1 - 0.35 * t) + 0.12 * Math.sin(t * 3.1), -2.25 * t - 0.16 * t * Math.abs(Math.sin(a * 6)), 0.16 * Math.sin(t * 5 + a) * t + 0.05 * Math.sin(a * 8) * (0.3 + t)];
    for (const f of sides) m.sheet(c, 12, 12, (u, t) => { const p = at((u * 2 - 1) * f, 1 - t); return [p[0], p[1], p[2] + f * 0.003]; }); m.tube(rope, Array.from({ length: 9 }, (_, i) => at(-1 + i / 4, 0)), 0.022, 5, 14);
  }),
  /** The same tent when the wind has had enough of it: a heap of canvas over its poles, one of them out in the open. */
  tentLanded: thing('stand', [4.063, 0.709, 2.507], (m) => {
    const heap = (a: number, b: number): Vec3 => { const r = Math.hypot(a, b), k = clamp(1 - r) ** 0.7; return [1.75 * a * (1 + 0.09 * Math.sin(b * 5 + 1)), 0.012 + k * (0.44 + 0.2 * Math.sin(a * 5 + 0.6) + 0.11 * Math.sin(b * 8 + a * 4) + 0.05 * Math.sin(a * 19 - b * 7)), 1.15 * b * (1 + 0.12 * Math.sin(a * 6))]; }, canvas = look('cloth', (x, y, z) => blend(Math.floor((x + 0.16 * Math.sin(z * 4) + 9) / 0.3) % 2 ? 0xe2d8bf : 0x9a3732, 0x5a4a3a, 0.5 * clamp(1 - y * 4) + (noise(x * 0.4, y, z * 0.4) > 0.9 ? 0.15 : 0)), { rough: 0.95, edge: 0 });
    m.sheet(canvas, 34, 14, (u, t) => { const a = -u * Math.PI * 2, r = 1 - t; return heap(r * Math.cos(a), r * Math.sin(a)); }, 'u'); const pole = look('wood', (x, y, z) => (noise(x, y, z) > 0.4 ? 0x8d6c45 : 0x9d7b50), { under: 0xcfb083, wear: 0.12 }); m.rod(pole, [-1.95, 0.05, 0.5], [0.55, 0.42, -0.25], 0.05, 0.05, 7); m.rod(pole, [0.2, 0.36, 0.1], [2.1, 0.03, -0.75], 0.05, 0.05, 7);
    m.tube(rope, [[1.5, 0.09, 0.2], [1.85, 0.014, 0.5], [1.75, 0.012, 0.95], [1.3, 0.012, 1.25], [0.8, 0.012, 1.18]], 0.022, 5, 18);
  }),
  /** The cord with its nine sockets, 7.2 m along x, on four hooks in the wall behind it (+z). The hooks are at y 0; it hangs through 0.16 m. Sockets at -3.2 + 0.8 i. */
  bulbCord: thing('stand', [7.266, 0.306, 0.184], (m) => {
    const cord = look('rubber', (x) => (Math.sin(x * 160) > 0 ? 0x25342a : 0x1b2620), { edge: 0 }), y = (x: number) => 0.012 - 0.16 * Math.sin(((x + 3.6) / 0.8) * 1.05) ** 2;
    m.tube(cord, Array.from({ length: 49 }, (_, i): Vec3 => { const x = -3.6 + i * 0.15; return [x, y(x), 0]; }), 0.012, 5, 72); for (const x of [-3.6, -1.206, 1.187, 3.58]) { m.tube(steel, [[x, 0.05, 0.155], [x, 0.03, 0.06], [x, 0.0, 0.0], [x, 0.01, -0.022], [x, 0.03, -0.02]], 0.007, 5, 8); m.ball(steel, [x, 0.05, 0.155], [0.028, 0.028, 0.012], [0, 0, 0], 7, 4); }
    for (let i = 0; i < 9; i++) { const x = -3.2 + 0.8 * i; m.turn(look('plastic', 0x1f2a22, { edge: 0 }), [x, y(x) - 0.02, 0], [[0.011, 0], [0.013, 0.01], [0.01, 0.03]], 7); } m.tube(cord, [[-3.6, 0.012, 0], [-3.66, -0.1, 0.02], [-3.63, -0.24, 0.05]], 0.012, 5, 7);
  }),
  /** A bulb that is lit. The cord is the origin, the bulb hangs 0.13 m below it. */
  bulbLit: thing('hand', [0.062, 0.136, 0.059], bulb(true)),
  /** The same without power. */
  bulbDark: thing('hand', [0.062, 0.136, 0.059], bulb(false)),
};
