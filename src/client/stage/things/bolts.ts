import type { Vec3 } from '../../../shared/types.ts';
import { look, mix, near, sides, thing, w, type Draw, type Look, type Make, type P2 } from './make.ts';
import { brass, iron, links, noise, nut, oak, paint, rope, rubber, rust, steel, tar } from './grips.ts';

// What a player has in hand for longer than ten seconds, third part: missions 2, 6 and 14. Under the bonnet of a dead car, the windlass
// of a gate and the hook of its chain; locks, chains and bars on doors; a gun out of a workshop, the bench it was made at, a tap.

const HALF = Math.PI / 2, TURN = Math.PI * 2;
const zinc = look('metal', (x, y, z) => (noise(x * 2, y * 2, z * 2) > 0.5 ? 0x858a88 : 0x9a9f9e), { rough: 0.5, under: 0xc6cac9, wear: 0.2 });
const old = look('wood', (x, y, z) => (Math.sin((x + z) * 55 + Math.sin(y * 5) * 2) > 0.4 ? 0x5a4835 : 0x6d5842), { rough: 0.95, under: 0xb0946c, wear: 0.15 });
const circle = (at: Vec3, r: number, n = 12): Vec3[] => Array.from({ length: n }, (_, i): Vec3 => [at[0], at[1] + r * Math.sin((i * TURN) / n), at[2] + r * Math.cos((i * TURN) / n)]);
/** A padlock hanging from the point `at`, its keyhole at -z. */
function padlock(m: Make, at: Vec3, turn: Vec3 = [0, 0, 0], size = 1): void {
  m.at(at, turn, () => {
    m.box(look('metal', (x, y, z) => (noise(x * 7, y * 7, z * 7) > 0.6 ? 0x6e5a34 : 0x94783c), { rough: 0.5, under: 0xd4b870, wear: 0.3 }), [0, -0.105, 0], [0.084, 0.082, 0.034], [0, 0, 0], 0.008);
    for (let i = 0; i < 4; i++) m.box(iron, [0, -0.135 + i * 0.02, 0], [0.0855, 0.0025, 0.0355], [0, 0, 0], 0.001);
    m.tube(steel, [[-0.029, -0.066, 0], [-0.029, -0.026, 0], [-0.02, -0.006, 0], [0, 0.002, 0], [0.02, -0.006, 0], [0.029, -0.026, 0], [0.029, -0.066, 0]], 0.012, 7, 14);
    m.turn(brass, [0, -0.108, -0.017], [[0.016, 0], [0.016, 0.003], [0.012, 0.004]], 12, [-HALF, 0, 0]); m.box(tar, [0, -0.111, -0.0205], [0.004, 0.015, 0.002], [0, 0, 0], 0);
  }, size);
}

// ---- 2. A car with its mouth open. Origin at the hinge of the bonnet, the nose at -z
const block = look('metal', (x, y, z) => (noise(x * 3, y * 3, z * 3) > 0.2 ? 0x4a4c4c : 0x5e605e), { rough: 0.75, under: 0x9a9c9a, wear: 0.15 });
const openHood: Draw = (m) => {
  // The well: black walls, the slam panel in front, the wings left and right.
  m.box(look('lacquer', 0x141516, { edge: 0 }), [0, -0.105, -0.6], [1.24, 0.02, 1.06], [0, 0, 0], 0); for (const s of sides) m.box(paint(0x3b3f43), [s * 0.63, -0.055, -0.6], [0.05, 0.11, 1.08], [0, 0, 0], 0.012); m.box(paint(0x24272a), [0, -0.055, -1.12], [1.26, 0.1, 0.07], [0, 0, 0], 0.012); m.box(paint(0x24272a), [0, -0.05, -0.09], [1.26, 0.11, 0.05], [0, 0, 0], 0.01);
  // Radiator with its cap, two hoses, the fan behind it.
  m.box(tar, [-0.05, -0.03, -1.03], [0.74, 0.09, 0.06], [0, 0, 0], 0.012); for (let i = 0; i < 9; i++) m.box(zinc, [-0.37 + i * 0.08, 0.0, -1.03], [0.006, 0.034, 0.064], [0, 0, 0], 0); m.turn(steel, [-0.26, 0.012, -1.03], [[0.03, 0], [0.032, 0.006], [0.024, 0.016], [0, 0.018]], 10); m.tube(rubber, [[0.2, 0.0, -1.02], [0.22, 0.04, -0.94], [0.14, 0.05, -0.86], [0.08, 0.02, -0.78]], 0.045, 8, 12);
  // Engine: valve cover with its bolts and the oil cap, four leads, the round pan of the air filter.
  m.box(block, [-0.02, -0.055, -0.6], [0.36, 0.09, 0.52], [0, 0, 0], 0.01); m.box(paint(0x8a3a2a, 0.25), [-0.08, 0.01, -0.6], [0.17, 0.07, 0.5], [0, 0, 0], 0.024); for (let i = 0; i < 4; i++) { const z = -0.79 + i * 0.125; m.ball(tar, [0.04, 0.0, z], [0.028, 0.034, 0.028], [0, 0, 0], 7, 4); m.tube(look('rubber', i % 2 ? 0x2a4a7a : 0x23406a), [[0.04, 0.01, z], [0.1, 0.075 + 0.01 * w(i), z + 0.01], [0.16, 0.05, mix(z, -0.42, 0.6)], [0.19, 0.01, -0.42 + 0.02 * w(i)]], 0.009, 4, 8); }
  m.turn(tar, [-0.08, 0.043, -0.46], [[0.026, 0], [0.028, 0.005], [0.02, 0.016], [0, 0.017]], 9); m.rod(tar, [0.19, -0.05, -0.42], [0.19, 0.02, -0.42], 0.075, 0.066, 10);
  m.turn(paint(0x2c3034), [-0.33, -0.03, -0.62], [[0.03, -0.04], [0.13, -0.03], [0.142, 0], [0.142, 0.05], [0.13, 0.062], [0.04, 0.066], [0, 0.066]], 18); m.turn(steel, [-0.33, 0.034, -0.62], [[0.014, 0], [0.013, 0.008], [0, 0.012]], 6); m.tube(tar, [[-0.42, 0.0, -0.74], [-0.46, 0.01, -0.88], [-0.47, -0.02, -1.0]], 0.055, 8, 10);
  // The place of the battery: a tray with a white ring of acid, its strap undone, and two leads that lie beside it with nothing to hold.
  m.box(look('metal', (x, y, z) => (Math.abs(Math.abs(x) - 0.1) < 0.02 || Math.abs(Math.abs(z) - 0.07) < 0.016 ? 0xb8bcae : 0x3a3a38), { rough: 0.9, edge: 0 }), [0.42, -0.07, -0.86], [0.3, 0.012, 0.21], [0, 0, 0], 0.002); m.box(look('lacquer', 0x1a1b1c), [0.42, -0.085, -0.86], [0.26, 0.03, 0.17], [0, 0, 0], 0); for (const s of sides) m.box(iron, [0.42 + s * 0.147, -0.055, -0.86], [0.006, 0.04, 0.2], [0, 0, 0], 0.001); m.rod(zinc, [0.57, -0.07, -0.86], [0.61, 0.11, -0.84], 0.008, 0.008, 5); m.rod(steel, [0.607, 0.095, -0.8417], [0.6085, 0.103, -0.8408], 0.02, 0.02, 6);
  for (const s of sides) { const z = -0.86 + s * 0.12; m.tube(look('rubber', s > 0 ? 0x8a2a20 : 0x1c1d1e), [[0.24 + 0.02 * s, -0.09, z + 0.22 * s], [0.3, 0.03, z + 0.12 * s], [0.36, 0.045, z + 0.03 * s], [0.42, -0.0, z - 0.02 * s]], 0.017, 6, 12); m.tube(look('metal', 0x8e9a8a, { rough: 0.8 }), Array.from({ length: 7 }, (_, i): Vec3 => [0.436 + 0.018 * Math.cos(2.9 + i * 0.85), -0.004, z - 0.02 * s + 0.018 * Math.sin(2.9 + i * 0.85)]), 0.01, 5, 10); }
  // A bottle for the washers, a box of fuses with its lid off, a rag.
  m.box(look('plastic', (x, y) => (y < 0.0 ? 0x5a86a8 : 0xc4c6bc), { rough: 0.5 }), [-0.47, -0.03, -0.3], [0.17, 0.13, 0.2], [0, 0, 0], 0.02); m.turn(look('plastic', 0x2a5a9a), [-0.47, 0.034, -0.34], [[0.028, 0], [0.028, 0.01], [0, 0.013]], 9); m.box(tar, [0.45, -0.05, -0.34], [0.2, 0.09, 0.26], [0, 0, 0], 0.01); for (let i = 0; i < 12; i++) m.box(look('plastic', [0xc8402a, 0x3a6ab0, 0xd0a832, 0x4a8a4a][(i * 3) % 4]), [0.39 + (i % 3) * 0.055, 0.0, -0.43 + Math.floor(i / 3) * 0.055], [0.03, 0.018, 0.012], [0, 0, 0], 0.002);
  // The bonnet itself, up: skin, and inside it ribs and a mat that hangs down at one corner. A rod holds it.
  m.at([0, 0.05, -0.05], [HALF - 0.68, 0, 0], () => {
    m.box(paint(0x3b3f43), [0, 0.018, -0.57], [1.34, 0.014, 1.14], [0, 0, 0], 0.006); for (const s of sides) m.box(paint(0x2f3336), [s * 0.6, 0.004, -0.57], [0.09, 0.02, 1.06], [0, 0, 0], 0.006); for (const z of [-0.09, -1.06]) m.box(paint(0x2f3336), [0, 0.004, z], [1.18, 0.02, 0.09], [0, 0, 0], 0.006); for (const s of sides) m.box(paint(0x2f3336), [s * 0.27, 0.005, -0.57], [0.055, 0.018, 1.0], [0, s * 0.42, 0], 0.005);
    m.box(look('cloth', 0x1d1e1f, { edge: 0 }), [0, 0.007, -0.55], [0.98, 0.012, 0.8], [0, 0, 0], 0.003); m.box(steel, [0, -0.012, -1.06], [0.07, 0.03, 0.03], [0, 0, 0], 0.004);
  });
  for (const s of sides) m.box(iron, [s * 0.56, 0.02, -0.07], [0.03, 0.09, 0.05], [0, 0, 0], 0.004); m.rod(zinc, [0.6, -0.02, -1.09], [0.6, 0.735, -0.66], 0.012, 0.012, 6);
};
/** Eight steel arms on a drum, between two posts on a sledge of beams. The axle lies along x, 0.95 m up; the gate is at -z. */
const gateWindlass: Draw = (m) => {
  for (const s of sides) {
    m.box(old, [s * 0.55, 0.075, 0], [0.18, 0.15, 1.3], [0, 0, 0], 0.014); m.box(old, [s * 0.55, 0.66, 0], [0.16, 1.05, 0.22], [0, 0, 0], 0.014); for (const z of sides) m.box(old, [s * 0.55, 0.42, z * 0.3], [0.1, 0.78, 0.1], [z * -0.72, 0, 0], 0.01);
    m.box(iron, [s * 0.55, 0.95, 0], [0.172, 0.14, 0.232], [0, 0, 0], 0.006); for (const z of sides) nut(m, [s * 0.637, 0.95, z * 0.08], [0, 0, -s * HALF], 0.028); m.box(iron, [s * 0.55, 1.18, 0], [0.17, 0.02, 0.23], [0, 0, 0], 0.004);
    // The wheel: a road sign's posts cut to length, crossed on a hub, with a rope from end to end so that nobody lets go in the rain.
    m.rod(iron, [s * 0.74, 0.95, 0], [s * 0.86, 0.95, 0], 0.15, 0.15, 12); for (let i = 0; i < 4; i++) { const a = i * HALF + (s > 0 ? 0.4 : 0.75), c = Math.cos(a), d = Math.sin(a); m.rod(look('metal', 0x7d8286, { under: 0xc8ccce, rough: 0.5, wear: near([s * 0.8, 0.95 + c * 0.56, d * 0.56], 0.15, 0.9) }), [s * 0.8, 0.95 + c * 0.05, d * 0.05], [s * 0.8, 0.95 + c * 0.62, d * 0.62], 0.042, 0.036, 8); m.rod(i % 2 ? rope : rubber, [s * 0.8, 0.95 + c * 0.47, d * 0.47], [s * 0.8, 0.95 + c * 0.6, d * 0.6], 0.052, 0.05, 8); }
    m.rod(iron, [s * 0.41, 0.95, 0], [s * 0.435, 0.95, 0], 0.48, 0.48, 18);
  }
  m.rod(steel, [-0.9, 0.95, 0], [0.9, 0.95, 0], 0.056, 0.056, 10); m.rod(old, [-0.41, 0.95, 0], [0.41, 0.95, 0], 0.3, 0.3, 14); m.box(old, [0, 0.2, 0.42], [1.24, 0.12, 0.14], [0, 0, 0], 0.012); m.box(old, [0, 0.2, -0.42], [1.24, 0.12, 0.14], [0, 0, 0], 0.012);
  const wire = look('metal', (x, y, z) => (Math.sin((x * 2 + y + z) * 160) > 0 ? 0x6a6c6a : 0x55483c), { rough: 0.6, under: 0x9ca09e });
  for (let i = 0; i < 6; i++) m.tube(wire, circle([-0.32 + i * 0.09 + 0.012 * w(i), 0.95, 0], 0.162), 0.03, 4, 12, true); m.tube(wire, [[0.2, 1.11, 0], [0.2, 1.09, -0.1], [0.19, 0.92, -0.34], [0.18, 0.6, -0.56], [0.2, 0.24, -0.72], [0.21, 0.03, -0.95]], 0.026, 6, 14); m.tube(iron, [[0.17, 0.03, -1.0], [0.21, 0.032, -0.95], [0.25, 0.03, -1.0], [0.24, 0.028, -1.07], [0.18, 0.028, -1.07], [0.17, 0.03, -1.0]], 0.024, 6, 14);
  // Teeth on one side and the pawl that lies in them; the brake is a boot on a plank.
  m.at([0.452, 0.95, 0], [0, HALF, 0], () => m.board(rust, Array.from({ length: 32 }, (_, i): P2 => { const a = (Math.floor(i / 2) * TURN) / 16 + (i % 2 ? 0.05 : 0), r = i % 2 ? 0.24 : 0.2; return [r * Math.cos(a), r * Math.sin(a)]; }), 0.02, { round: 0 })); m.box(steel, [0.455, 1.18, 0.09], [0.022, 0.03, 0.2], [0.5, 0, 0], 0.005); m.rod(steel, [0.43, 1.215, 0.16], [0.56, 1.215, 0.16], 0.022, 0.022, 7); m.box(iron, [0.54, 1.2, 0.13], [0.06, 0.06, 0.1], [0, 0, 0], 0.004);
};
/** It lies on the road: eye at +z, point at -z. */
const towHook: Draw = (m) => {
  const cast = look('metal', (x, y, z) => (noise(x * 4, y * 4, z * 4) > 0.45 ? 0x7e4a30 : 0xa8482a), { rough: 0.6, under: 0xb0aca4, wear: near([0, 0.04, -0.14], 0.11, 0.9) });
  m.tube(cast, [[0, 0.036, 0.1], [0.002, 0.036, 0.03], [0.055, 0.036, -0.03], [0.09, 0.036, -0.1], [0.075, 0.036, -0.17], [0.01, 0.036, -0.21], [-0.06, 0.036, -0.18], [-0.085, 0.036, -0.12]], (t) => 0.045 + 0.028 * Math.sin(Math.min(1, t * 1.25) * Math.PI), 9, 22); m.ball(cast, [-0.087, 0.036, -0.113], [0.044, 0.044, 0.06], [0, 0.3, 0], 8, 5);
  m.tube(cast, Array.from({ length: 10 }, (_, i): Vec3 => [0.042 * Math.sin((i * TURN) / 10), 0.036, 0.135 - 0.042 * Math.cos((i * TURN) / 10)]), 0.034, 7, 18, true);
  // The tongue that keeps it from slipping off, its spring, a tag with what it may pull.
  m.box(zinc, [-0.028, 0.04, -0.062], [0.138, 0.03, 0.006], [0, -0.584, 0], 0.002); m.rod(steel, [0.03, 0.01, -0.024], [0.03, 0.066, -0.024], 0.014, 0.014, 7); links(m, iron, [0, 0.03, 0.17], [0.01, 0.028, 0.44], 3, 0.019, 0.07); m.tube(steel, [[0.03, 0.05, 0.12], [0.06, 0.055, 0.14], [0.075, 0.03, 0.17]], 0.004, 4, 6); m.box(look('metal', 0xc0a040, { under: 0x8a8c8a, wear: 0.2 }), [0.088, 0.02, 0.195], [0.05, 0.003, 0.07], [0.1, 0.4, 0.1], 0.001);
};
/** One metre of heavy chain, hanging down from the origin. */
const towLength: Draw = (m) => links(m, look('metal', (x, y, z) => (noise(x * 5, y * 2, z * 5) > 0.2 ? 0x6e4a34 : 0x505254), { rough: 0.65, under: 0xa4a8aa, wear: 0.25 }), [0, 0, 0], [0, -1, 0], 11, 0.019, 0.066);

// ---- 6. What keeps eight people in and an army out. Fronts at -z
const penLock: Draw = (m) => {
  // A hasp over the bars, riveted, the staple through it, the lock in the staple, and the chain that goes round both gates.
  m.box(iron, [0.03, 0, -0.012], [0.42, 0.13, 0.014], [0, 0, 0], 0.005); for (const x of [-0.14, 0.09, 0.2]) for (const y of sides) m.ball(iron, [x, y * 0.04, -0.02], [0.02, 0.02, 0.012], [0, 0, 0], 7, 3); m.box(rust, [-0.13, 0, -0.028], [0.11, 0.16, 0.02], [0, 0, 0], 0.004);
  m.box(zinc, [0.02, 0, -0.022], [0.2, 0.07, 0.01], [0, 0, 0], 0.003); m.tube(steel, [[-0.03, 0, -0.018], [-0.03, 0, -0.05], [-0.018, 0, -0.064], [0.0, 0, -0.066], [0.018, 0, -0.064], [0.03, 0, -0.05], [0.03, 0, -0.018]].map(([x, , z]): Vec3 => [0.035, x, z]), 0.014, 6, 12); padlock(m, [0.035, -0.006, -0.05], [0, 0.5, 0.05], 1.45);
  for (const s of sides) { const x = s > 0 ? 0.05 : -0.05; links(m, rust, [x, -0.03, -0.045], [s * 0.45, -0.17, -0.03], 6, 0.013, 0.044); links(m, rust, [s * 0.45, -0.17, -0.03], [s * 1.0, -0.06, 0.005], 8, 0.013, 0.044); }
  // On a wire a board: how many are inside.
  m.box(look('wood', (x, y) => (Math.abs(y) < 0.03 && Math.abs(Math.sin(x * 60)) > 0.94 ? 0xdedacb : 0x3a3a34), { rough: 0.9 }), [-0.3, -0.27, -0.045], [0.2, 0.13, 0.012], [0.06, 0, 0.07], 0.003); for (const s of sides) m.rod(steel, [-0.3 + s * 0.06, -0.1175 + s * 0.021, -0.036], [-0.3 + s * 0.07, -0.215, -0.045], 0.004, 0.004, 4);
};
/** The fixed piece of a pen's front, 2.14 m along x: staves like those of its other three sides, tied on with cord, see tools/city/heroes/strahan/prison.mjs. */
const penFence: Draw = (m) => {
  const bark = (a: number, b: number) => look('wood', (x, y, z) => (Math.sin((x + z) * 60 + Math.sin(y * 4) * 2.4) > 0.3 ? a : b), { rough: 0.95, under: 0xb08050, wear: 0.12 }), dark = bark(0x5c3826, 0x68402c), light = bark(0x80522f, 0x905e39);
  for (let k = 0; k < 9; k++) {
    const u = ((k + 0.5) * 2.14) / 9 - 1.07, high = 2.58 + 0.13 * Math.sin(k * 11 + 2), lean = 0.02 * Math.sin(k * 1.7);
    m.box(k % 3 ? light : dark, [u, high / 2, 0], [0.115, high, k % 4 ? 0.09 : 0.132], [0, 0, lean], 0.006);
    if (k % 3 === 1) for (let j = 0; j < 3; j++) m.box(rope, [u, 2.27 + j * 0.05, 0], [0.162, 0.037, 0.24], [0, 0, 0], 0.008);
  }
  for (const y of [0.26, 2.32]) m.box(light, [0, y, 0], [2.14, 0.14, 0.19], [0, 0, 0], 0.008);
  for (const x of sides) for (const y of [0.22, 2.36]) m.box(iron, [x * 0.94, y, 0], [0.165, 0.057, 0.205], [0, 0, 0], 0.004);
};
/** The clock over a basket: a dark box with a window on three sides, its middle at the origin, the front at +z. The figures are put there by the stage. */
const shotClock: Draw = (m) => {
  const shell = paint(0x1d1f22, 0.2), glass = look('lacquer', 0x0b0c0d, { edge: 0 }), W = 1.16, H = 0.86, D = 0.9;
  m.box(shell, [0, 0, 0], [W, H, D], [0, 0, 0], 0.02);
  for (const [at, yaw, wide] of [[[0, 0, D / 2], 0, W], [[W / 2, 0, 0], HALF, D], [[-W / 2, 0, 0], -HALF, D]] as [Vec3, number, number][]) m.at(at, [0, yaw, 0], () => {
    m.box(glass, [0, 0, 0.004], [wide - 0.1, H - 0.1, 0.008], [0, 0, 0], 0);
    for (const s of sides) { m.box(steel, [0, s * (H / 2 - 0.025), 0.012], [wide, 0.05, 0.024], [0, 0, 0], 0.004); m.box(steel, [s * (wide / 2 - 0.025), 0, 0.012], [0.05, H - 0.1, 0.024], [0, 0, 0], 0.004); for (const t of sides) nut(m, [s * (wide / 2 - 0.025), t * (H / 2 - 0.025), 0.026], [HALF, 0, 0], 0.018); }
  });
  for (const s of sides) m.box(iron, [s * 0.3, -H / 2 - 0.02, -0.1], [0.06, 0.05, 0.5], [0, 0, 0], 0.004);
};
/** Twice through two handles, 1 m wide, the lock in the middle. Its ends go back to z = 0. */
const doorChain: Draw = (m) => {
  const l = look('metal', (x, y, z) => (noise(x * 5, y * 5, z * 5) > 0.4 ? 0x6a4c38 : 0x6a6e70), { rough: 0.55, under: 0xb8bcbe, wear: 0.2 });
  for (const s of sides) { links(m, l, [s * 0.5, 0.05, 0], [s * 0.42, 0.045, -0.07], 1, 0.012, 0.042); links(m, l, [s * 0.42, 0.045, -0.07], [0.005 * s, -0.02, -0.075], 6, 0.012, 0.042); links(m, l, [s * 0.5, -0.02, 0], [s * 0.43, -0.03, -0.07], 1, 0.012, 0.042); links(m, l, [s * 0.43, -0.03, -0.07], [s * 0.01, -0.21, -0.08], 7, 0.012, 0.042); links(m, l, [s * 0.5, 0.05, 0], [s * 0.5, -0.02, 0], 1, 0.012, 0.042); }
  padlock(m, [0, -0.012, -0.08], [0, 0.2, -0.04], 1.3); links(m, l, [0.05, -0.185, -0.085], [0.075, -0.43, -0.07], 4, 0.012, 0.042);
};
/** Four metres seventy of roof timber, along x. Iron at both ends, grips of rope for two. */
const longBar: Draw = (m) => {
  m.box(look('wood', (x, y, z) => (Math.sin((y + z) * 70 + Math.sin(x * 3) * 2.5) > 0.45 ? 0x74573a : 0x8a6a48), { under: 0xc8aa7c, wear: (x) => (Math.abs(Math.abs(x) - 1.15) < 0.25 ? 0.7 : 0.15) }), [0, 0, 0], [4.7, 0.15, 0.13], [0, 0, 0], 0.012);
  for (const s of sides) { m.box(iron, [s * 2.29, 0, 0], [0.13, 0.162, 0.142], [0, 0, 0], 0.005); for (const y of sides) nut(m, [s * 2.29, y * 0.045, -0.07], [-HALF, 0, 0], 0.024); for (let k = 0; k < 3; k++) m.tube(rope, [[0, 0.086, 0.07], [0, 0.086, -0.07], [0, -0.086, -0.07], [0, -0.086, 0.07]].map(([, y, z]): Vec3 => [s * (1.12 + k * 0.03), y, z]), 0.024, 5, 16, true); m.tube(rope, [[s * 1.1, 0.075, -0.07], [s * 1.05, 0.12, -0.1], [s * 1.15, 0.15, -0.11], [s * 1.25, 0.12, -0.1], [s * 1.2, 0.075, -0.07]], 0.024, 6, 14); }
  // Where the ram has been felt it is split, and a steel plate is screwed over the split.
  m.box(zinc, [0.18, 0.005, -0.068], [0.62, 0.11, 0.008], [0, 0, 0.015], 0.002); for (let i = 0; i < 8; i++) m.ball(steel, [-0.08 + Math.floor(i / 2) * 0.17, 0.035 - 0.065 * (i % 2), -0.073], [0.016, 0.016, 0.008], [0, 0, 0], 6, 3); for (let i = 0; i < 9; i++) m.box(look('wood', 0xc0a070), [-0.62 + 0.03 * i, 0.03 * w(i), -0.066], [0.05, 0.005, 0.01], [0.1, 0.12 * w(i), 0.15 * w(i, 2)], 0);
  for (let i = 0; i < 5; i++) m.box(look('scenic', 0xe0dccd, { edge: 0 }), [-1.75 + i * 0.05, 0.0, -0.0655], [0.008, 0.08, 0.001], [0, 0, i === 4 ? -1.1 : 0.05 * w(i)], 0);
  m.box(look('scenic', 0x9a3a2c, { edge: 0 }), [1.72, 0.0, -0.0655], [0.2, 0.09, 0.001], [0, 0, 0], 0);
};
/** A post with two hooks for bars, at 0.5 and at 1.25, and a strut into the floor on the inner side, at -z. */
const barStand: Draw = (m) => {
  m.box(paint(0x4c5558), [0, 0.7, 0.03], [0.1, 1.4, 0.06], [0, 0, 0], 0.006); m.box(iron, [0, 0.008, -0.02], [0.28, 0.016, 0.3], [0, 0, 0], 0.003); for (const x of sides) for (const z of [-0.12, 0.07]) nut(m, [x * 0.1, 0.014, z], [0, x, 0], 0.03);
  for (const y of [0.5, 1.25]) { m.box(iron, [0, y - 0.09, -0.08], [0.07, 0.014, 0.18], [0, 0, 0], 0.003); m.box(iron, [0, y - 0.03, -0.168], [0.07, 0.13, 0.014], [0.06, 0, 0], 0.004); m.box(iron, [0, y - 0.02, -0.004], [0.07, 0.2, 0.012], [0, 0, 0], 0.003); m.box(iron, [0, y - 0.16, -0.05], [0.012, 0.14, 0.09], [-0.6, 0, 0], 0.002); for (const k of sides) nut(m, [0, y - 0.02 + k * 0.08, -0.008], [-HALF, 0, 0], 0.022); }
  m.rod(zinc, [0.07, 0.95, 0.03], [0.07, 0.02, -0.72], 0.044, 0.044, 9); m.rod(steel, [0.03, 0.95, 0.03], [0.1, 0.95, 0.03], 0.022, 0.022, 7); m.box(iron, [0.07, 0.012, -0.73], [0.14, 0.024, 0.16], [0, 0, 0], 0.003); for (const x of sides) nut(m, [0.07 + x * 0.05, 0.022, -0.77], [0, x, 0], 0.024);
};

// ---- 14. Out of her workshop
const printed = look('plastic', (x, y, z) => (Math.sin(y * 900) > 0.2 ? 0xcfc9bb : 0xbdb6a6), { rough: 0.75, under: 0xe8e4da, wear: 0.15 });
/** One of theirs. It lies on its side along x with the muzzle at -x, 5 cm high. */
const pipeGun: Draw = (m) => {
  m.at([0, 0.046, 0], [-HALF, 0, 0], () => {
    // The stock is a banister, sawn by eye; y of this drawing points away from whoever has it lying before them.
    m.board(look('wood', (x, y) => (Math.sin(y * 170 + Math.sin(x * 9) * 2) > 0.4 ? 0x6a4526 : 0x7e5532), { under: 0xc49c68, wear: near([0.42, 0.02, 0], 0.14, 0.7) }), [[-0.3, -0.03], [-0.29, 0.004], [0.12, 0.006], [0.2, -0.004], [0.32, 0.012], [0.575, 0.014], [0.585, -0.12], [0.56, -0.13], [0.36, -0.075], [0.24, -0.075], [0.19, -0.105], [0.155, -0.1], [0.14, -0.04]], 0.038, { round: 0.008 });
  });
  const pipe = look('metal', (x, y, z) => (noise(x * 4, y * 4, z * 4) > 0.35 ? 0x4e4a46 : 0x5e6264), { rough: 0.5, under: 0xa6aaac, wear: 0.2 });
  m.rod(pipe, [0.13, 0.034, -0.02], [-0.66, 0.034, -0.02], 0.034, 0.034, 12); m.rod(tar, [-0.655, 0.034, -0.02], [-0.6615, 0.034, -0.02], 0.022, 0.022, 9); m.rod(pipe, [-0.62, 0.034, -0.02], [-0.655, 0.034, -0.02], 0.041, 0.041, 12); m.box(brass, [-0.63, 0.034, -0.044], [0.018, 0.005, 0.014], [0, 0, 0], 0.001);
  // Beads of weld, two clamps from a plumber with their screws, black tape where the left hand lies.
  for (const x of [-0.12, 0.05]) { m.tube(look('metal', 0x7a6a8a, { rough: 0.4 }), circle([x, 0.034, -0.02], 0.018, 8), 0.006, 4, 12, true); } for (const x of [-0.24, -0.06]) { m.box(zinc, [x, 0.032, -0.006], [0.014, 0.05, 0.066], [0, 0, 0], 0.003); m.rod(steel, [x, 0.054, 0.018], [x, 0.063, 0.018], 0.014, 0.014, 6); }
  m.rod(rubber, [-0.21, 0.033, -0.009], [-0.09, 0.033, -0.009], 0.062, 0.06, 11); for (let i = 0; i < 2; i++) m.tube(rubber, circle([-0.185 + i * 0.07, 0.033, -0.009], 0.0305, 8), 0.004, 3, 11, true);
  // The box, the printed trigger with its guard, layer upon layer, one corner melted.
  m.box(steel, [0.13, 0.034, -0.014], [0.13, 0.042, 0.052], [0, 0, 0], 0.004); for (const x of [0.085, 0.175]) m.ball(brass, [x, 0.055, -0.014], [0.012, 0.007, 0.012], [0, 0, 0], 6, 3); m.box(iron, [0.18, 0.045, -0.046], [0.014, 0.012, 0.03], [0, 0.5, 0], 0.003);
  m.tube(printed, [[0.075, 0.032, 0.03], [0.08, 0.032, 0.066], [0.105, 0.032, 0.083], [0.14, 0.032, 0.08], [0.158, 0.032, 0.06], [0.16, 0.032, 0.03]], 0.012, 5, 12); m.box(printed, [0.118, 0.032, 0.042], [0.01, 0.012, 0.045], [0, 0.25, 0], 0.003); m.box(printed, [0.118, 0.032, 0.018], [0.09, 0.03, 0.016], [0, 0, 0], 0.003);
  // Nine notches. Somebody has counted.
  for (let i = 0; i < 9; i++) m.box(look('wood', 0xd8bf8e, { edge: 0 }), [0.33 + i * 0.022, 0.0465, 0.05 + (i % 2) * 0.004], [0.005, 0.002, 0.045], [0, 0.14 + (i % 3) * 0.08, 0], 0);
  // A sling out of the belt of a car.
  m.sheet(look('cloth', (x, y, z) => (Math.sin(x * 260) > 0.6 ? 0x2c2e30 : 0x3c3f41), { edge: 0 }), 12, 1, (u, t) => [mix(-0.27, 0.53, u), 0.012 + 0.008 * Math.sin(u * 9) * Math.sin(u * Math.PI), 0.02 + 0.09 * u + 0.17 * Math.sin(u * Math.PI) + (t - 0.5) * 0.035]);
};
/** Whoever works at it stands at +z; at -z a board with the outlines of what hangs on it. */
const gunBench: Draw = (m) => {
  const top = look('wood', (x, y, z) => (noise(x * 2, y, z * 2) > 0.75 ? 0x2e2822 : Math.sin(z * 60 + Math.sin(x * 4) * 2) > 0.4 ? 0x6a5136 : 0x7d6244), { under: 0xb89a6e, wear: near([0.1, 0.8, 0.25], 0.35, 0.6) }), green = paint(0x4a5a4c);
  m.box(top, [0, 0.775, 0], [1.3, 0.05, 0.62], [0, 0, 0], 0.008); for (const x of sides) { for (const z of sides) m.box(green, [x * 0.58, 0.375, z * 0.25], [0.05, 0.75, 0.05], [0, 0, 0], 0.004); m.box(green, [x * 0.58, 0.16, 0], [0.036, 0.04, 0.46], [0, 0, 0], 0.003); } m.box(look('wood', 0x8a7452), [0, 0.19, 0], [1.14, 0.018, 0.5], [0, 0, 0], 0.003); m.box(green, [0.36, 0.68, 0.27], [0.36, 0.13, 0.02], [0, 0, 0], 0.004); m.box(green, [0.36, 0.69, 0.03], [0.34, 0.12, 0.46], [0, 0, 0], 0); m.rod(steel, [0.3, 0.68, 0.292], [0.42, 0.68, 0.292], 0.012, 0.012, 6); for (const x of [0.3, 0.42]) m.rod(steel, [x, 0.68, 0.278], [x, 0.68, 0.294], 0.01, 0.01, 6);
  // The board: a hammer, pliers, two spanners, and one outline with nothing in it.
  m.box(look('wood', (x, y) => (Math.sin(x * 120) > 0.86 && Math.sin(y * 120) > 0.86 ? 0x2a2622 : 0x9a8460), { edge: 0 }), [0, 1.13, -0.3], [1.2, 0.62, 0.014], [0, 0, 0], 0.002); for (const x of sides) m.box(old, [x * 0.57, 1.0, -0.318], [0.04, 0.9, 0.024], [0, 0, 0], 0.003);
  m.rod(oak, [-0.42, 0.95, -0.28], [-0.42, 1.25, -0.28], 0.026, 0.022, 7); m.rod(steel, [-0.48, 1.26, -0.275], [-0.37, 1.26, -0.275], 0.034, 0.028, 8); for (const [x, y, s] of [[-0.22, 1.12, 1], [-0.12, 1.1, 0.8]]) { m.box(zinc, [x, y, -0.287], [0.02, 0.24 * s, 0.008], [0, 0, 0.04], 0.002); for (const k of sides) m.turn(zinc, [x - k * 0.0048 * s, y + k * 0.125 * s, -0.291], [[0.02 * s, 0], [0.021 * s, 0.004], [0.02 * s, 0.009], [0.01 * s, 0.009]], 9, [HALF, 0, 0]); } for (const s of sides) m.rod(look('plastic', 0xa03428), [0.02 + s * 0.028, 0.96, -0.284], [0.02 + s * 0.006, 1.1, -0.284], 0.016, 0.014, 6); m.box(steel, [0.02, 1.13, -0.284], [0.03, 0.08, 0.012], [0, 0, 0], 0.004);
  m.at([0.3, 1.13, -0.2925], [0, Math.PI, 0], () => m.stroke(look('scenic', 0xe2ddd0, { edge: 0 }), [[-0.13, 0.1], [-0.12, -0.02], [-0.04, -0.08], [0.06, -0.09], [0.12, 0], [0.1, 0.12], [0, 0.16], [-0.13, 0.1]], 0.008, 0, 22));
  // A vice at the edge with a piece of pipe in it, and brass dust under it.
  const cast = paint(0x3a5a78, 0.3); m.turn(cast, [-0.42, 0.8, 0.16], [[0.075, 0], [0.075, 0.014], [0.045, 0.024], [0.042, 0.05]], 12); m.box(cast, [-0.42, 0.875, 0.13], [0.09, 0.06, 0.18], [0, 0, 0], 0.012); m.box(cast, [-0.42, 0.92, 0.17], [0.13, 0.055, 0.045], [0, 0, 0], 0.006); m.box(cast, [-0.42, 0.9, 0.262], [0.13, 0.095, 0.045], [0, 0, 0], 0.008); m.rod(steel, [-0.42, 0.872, 0.2], [-0.42, 0.872, 0.36], 0.026, 0.026, 8); m.rod(steel, [-0.5, 0.872, 0.35], [-0.34, 0.872, 0.35], 0.012, 0.012, 6); for (const x of sides) m.ball(steel, [-0.42 + x * 0.08, 0.872, 0.35], [0.02, 0.02, 0.02], [0, 0, 0], 6, 4);
  m.rod(iron, [-0.64, 0.945, 0.216], [-0.2, 0.945, 0.216], 0.046, 0.046, 10); for (let i = 0; i < 9; i++) m.box(brass, [-0.42 + 0.1 * w(i), 0.8008, 0.27 + 0.03 * w(i, 3)], [0.01, 0.003, 0.004], [0, i, 0], 0);
  // Three pipes, a file, a row of printed triggers on a rag, a tin of screws, a bottle, a notebook with a drawing.
  for (let i = 0; i < 3; i++) m.rod(i % 2 ? steel : iron, [-0.18, 0.817, -0.22 + i * 0.037], [0.42 - 0.06 * i, 0.817, -0.215 + i * 0.037], 0.034, 0.034, 9); m.box(steel, [-0.1, 0.805, 0.2], [0.2, 0.008, 0.02], [0, 0.25, 0], 0.002); m.rod(oak, [0.0, 0.812, 0.172], [0.09, 0.812, 0.149], 0.02, 0.026, 7);
  m.box(look('cloth', 0x6a4a3c, { edge: 0 }), [0.22, 0.802, 0.02], [0.42, 0.005, 0.17], [0, 0.06, 0], 0.001); for (let i = 0; i < 7; i++) { const x = 0.05 + i * 0.055; m.box(printed, [x, 0.811, 0.02 - i * 0.003], [0.024, 0.014, 0.07], [0, 0.05 * w(i), 0], 0.003); m.box(printed, [x + 0.008, 0.811, 0.065 - i * 0.003], [0.01, 0.012, 0.05], [0, 0.35, 0], 0.003); }
  m.turn(paint(0x9a7a2a), [0.53, 0.8, -0.05], [[0, 0], [0.045, 0], [0.045, 0.07], [0.042, 0.07], [0.041, 0.045], [0, 0.047]], 13); m.turn(look('glass', 0x6a4a22, { rough: 0.2 }), [0.55, 0.8, -0.2], [[0, 0], [0.034, 0], [0.035, 0.1], [0.014, 0.135], [0.014, 0.16], [0, 0.16]], 11); m.box(look('paper', (x, y, z) => (Math.abs(Math.hypot(x, z) - 0.04) < 0.003 || (Math.abs(z) < 0.0015 && x > 0) ? 0x2a4a8a : 0xe4dfcc)), [0.46, 0.803, 0.2], [0.21, 0.006, 0.15], [0, -0.2, 0], 0.001); m.rod(look('plastic', 0xc89a2a), [0.42, 0.81, 0.23], [0.53, 0.81, 0.2], 0.008, 0.008, 6);
  // Its lamp on two arms, and under it crates with what is finished.
  m.turn(tar, [0.5, 1.02 - 0.22, -0.26], [[0.05, 0], [0.05, 0.016], [0.02, 0.026], [0, 0.026]], 12); m.rod(zinc, [0.5, 0.82, -0.26], [0.42, 1.18, -0.22], 0.014, 0.014, 6); m.rod(zinc, [0.42, 1.175, -0.22], [0.23, 1.443, 0.12], 0.014, 0.014, 6); m.ball(tar, [0.42, 1.18, -0.22], [0.03, 0.03, 0.03], [0, 0, 0], 7, 5); m.turn(paint(0x7a2a24), [0.23, 1.33, 0.12], [[0.092, 0], [0.095, 0.004], [0.06, 0.08], [0.028, 0.11], [0, 0.116]], 14); m.turn(look('glass', 0xffe0b0, { glow: 60 }), [0.23, 1.395, 0.12], [[0.0, -0.05], [0.028, -0.035], [0.03, -0.01], [0.012, 0.02], [0.01, 0.05]], 9);
  for (const [x, c] of [[-0.32, 0x7a5a3a], [0.16, 0x86683f]]) { m.box(look('wood', c), [x, 0.27, 0], [0.4, 0.15, 0.34], [0, 0.03 * x, 0], 0.004); for (let i = 0; i < 4; i++) m.rod(i % 2 ? iron : oak, [x - 0.26 - 0.02 * i, 0.362, -0.1 + i * 0.07], [x + 0.26 - 0.03 * i, 0.362, -0.1 + i * 0.07], 0.036, 0.036, 7); }
};
/** The cuff lies at the origin, 1.5 m of chain run to a ring in the floor at -z. */
const legIron = (open: boolean): Draw => (m) => {
  const l = look('metal', (x, y, z) => (noise(x * 5, y * 5, z * 5) > 0.3 ? 0x6a4a36 : 0x54585a), { rough: 0.6, under: 0xb0b4b6, wear: 0.25 });
  // Two halves on a hinge, lined with a strip of a towel that somebody has pitied her with.
  const half = (from: number, to: number, swing: number): void => m.at([0, 0, 0.054], [0, swing, 0], () => m.at([0, 0, -0.054], [0, 0, 0], () => { for (const [y, r, a] of [[0.035, 0.05, l], [0.036, 0.044, look('cloth', 0xc4b8a4)]] as const) m.sheet(a, 9, 6, (u, t) => { const g = mix(from, to, u), k = t * TURN, thick = 0.0035, high = 0.017; return [(r - thick * Math.cos(k)) * Math.sin(g), y + high * Math.sin(k), (r - thick * Math.cos(k)) * -Math.cos(g)]; }, 'v'); }));
  half(0.12, 2.98, open ? -0.55 : 0); half(3.3, 6.16, open ? 0.55 : 0);
  m.box(l, [0, 0.035, 0.053], [open ? 0.046 : 0.03, 0.03, 0.016], [0, 0, 0], 0.003); m.rod(steel, [0, 0.014, 0.06], [0, 0.056, 0.06], 0.012, 0.012, 7); m.at([open ? 0.06 : 0, 0.022, -0.05], [HALF, 0, 0], () => padlock(m, [0, 0.0, 0], [0, 0, 0], 0.7));
  const way: Vec3[] = [open ? [0.06, 0.03, -0.036] : [0, 0.03, -0.055], [0.05, 0.02, -0.22], [-0.05, 0.02, -0.45], [-0.13, 0.02, -0.72], [0.0, 0.02, -0.98], [0.09, 0.02, -1.22], [0.0, 0.058, -1.495]]; for (let i = 0; i < 6; i++) links(m, l, way[i], way[i + 1], 4, 0.011, 0.038);
  // The plate has five bolts. The sixth never went in.
  m.box(iron, [0, 0.005, -1.52], [0.16, 0.01, 0.16], [0, 0.1, 0], 0.003); for (let i = 0; i < 3; i++) nut(m, [i > 1 ? 0.055 : -0.055, 0.008, -1.52 + (i ? 0.055 : -0.055)], [0, i, 0], 0.022); m.tube(iron, [[-0.03, 0.008, -1.52], [-0.028, 0.045, -1.51], [0, 0.066, -1.505], [0.028, 0.045, -1.51], [0.03, 0.008, -1.52]], 0.014, 6, 12);
};
/** It stands on the lid of a drum and looks to -z: pipe, valve, spout, a hose that goes down. */
const drumTap: Draw = (m) => {
  m.turn(tar, [0, 0, 0], [[0.045, 0], [0.045, 0.02], [0.03, 0.026], [0.024, 0.026]], 12); m.rod(zinc, [0, 0.01, 0], [0, 0.3, 0], 0.036, 0.036, 10); m.turn(steel, [0, 0.025, 0], [[0.032, 0], [0.034, 0.006], [0.034, 0.018], [0.02, 0.022]], 6);
  m.ball(brass, [0, 0.3, 0], [0.085, 0.09, 0.08], [0, 0, 0], 12, 8); m.rod(brass, [0, 0.3, 0.02], [0, 0.3, -0.075], 0.05, 0.036, 10); m.rod(steel, [0, 0.3, -0.07], [0, 0.3, -0.13], 0.014, 0.014, 7); for (const s of sides) m.rod(brass, [s * 0.036, 0.3, 0], [s * 0.066, 0.3, 0], 0.052, 0.052, 6);
  m.rod(zinc, [-0.06, 0.3, 0], [-0.13, 0.3, 0], 0.034, 0.034, 9); m.tube(zinc, [[-0.12, 0.3, 0], [-0.165, 0.295, 0], [-0.18, 0.26, 0], [-0.18, 0.2, 0]], 0.034, 8, 9); m.tube(look('rubber', (x, y) => (Math.sin(y * 200) > 0.8 ? 0x8a7a2a : 0x2a2c2a)), [[-0.18, 0.22, 0], [-0.182, 0.12, 0.0], [-0.24, 0.02, -0.03], [-0.3, -0.12, -0.06], [-0.305, -0.4, -0.07], [-0.29, -0.7, -0.08], [-0.34, -0.87, -0.16], [-0.46, -0.875, -0.3]], 0.042, 8, 26); m.rod(steel, [-0.1805, 0.185, 0], [-0.1805, 0.2, 0], 0.05, 0.05, 9);
  // On the other side a gauge, its needle where nobody wants it, and under the seat of the valve yellow crusts.
  m.rod(zinc, [0.06, 0.3, 0], [0.1, 0.3, 0], 0.02, 0.02, 7); m.rod(zinc, [0.095, 0.295, 0], [0.095, 0.36, 0], 0.016, 0.016, 7); m.at([0.095, 0.39, 0], [-HALF, 0, 0], () => m.turn(steel, [0, -0.012, 0], [[0, 0], [0.038, 0.002], [0.04, 0.02], [0.034, 0.024]], 14)); m.at([0.095, 0.39, -0.0105], [0, Math.PI, 0], () => { m.disc(look('paper', (x, y, z) => (Math.hypot(x, z) > 0.022 && Math.atan2(-z, -x) > 0 && Math.atan2(-z, -x) < 1 ? 0xb8302a : 0xe6e3d6)), [0, 0, 0], 0.034, 14, [HALF, 0, 0]); m.stroke(look('lacquer', 0x1a1b1c, { edge: 0 }), [[-0.004, 0], [0.012, 0.012], [0.024, 0.021]], 0.004, 0.0015, 3); });
  for (let i = 0; i < 7; i++) m.ball(look('earth', 0xb09a2a), [0.028 * Math.cos(i * 2.1), 0.262 + 0.006 * w(i), 0.028 * Math.sin(i * 2.1)], [0.022, 0.03, 0.02], [0, i, 0], 6, 4); m.box(look('metal', 0xc8a82a, { under: 0x9a9c9a, wear: 0.2 }), [0.03, 0.14, -0.022], [0.09, 0.06, 0.002], [0, 0.1, 0.12], 0.0005); m.rod(steel, [0.01, 0.16, -0.012], [0.0, 0.185, -0.02], 0.003, 0.003, 4);
};
/** Its wheel. Origin on the spindle, in front of the valve; it turns in `roll`. */
const drumTapWheel: Draw = (m) => {
  const red = look('lacquer', (x, y, z) => (noise(x * 9, y * 9, z * 9) > 0.7 ? 0x6e3a2c : 0xa63226), { under: 0x9a9c9c, underMetal: 0.9, wear: 0.35 });
  m.tube(red, Array.from({ length: 12 }, (_, i): Vec3 => [0.072 * Math.cos((i * TURN) / 12), 0.072 * Math.sin((i * TURN) / 12), 0]), 0.016, 7, 26, true); for (let i = 0; i < 5; i++) m.tube(red, [[0, 0, 0.006], [0.036 * Math.cos(i * 1.257), 0.036 * Math.sin(i * 1.257), 0.008], [0.07 * Math.cos(i * 1.257), 0.07 * Math.sin(i * 1.257), 0]], 0.01, 5, 6); m.rod(red, [0, 0, 0.014], [0, 0, -0.008], 0.028, 0.028, 9); m.rod(steel, [0, 0, -0.006], [0, 0, -0.016], 0.017, 0.017, 6);
};

export const bolts = {
  openHood: thing('stand', [1.34, 1.064, 1.173], openHood),
  gateWindlass: thing('stand', [1.8, 1.526, 1.738], gateWindlass),
  towHook: thing('hand', [0.233, 0.081, 0.691], towHook),
  towLength: thing('hand', [0.074, 1.027, 0.075], towLength),
  penLock: thing('stand', [2.017, 0.422, 0.13], penLock),
  penFence: thing('stand', [2.14, 2.706, 0.24], penFence),
  shotClock: thing('stand', [1.208, 0.925, 0.96], shotClock),
  doorChain: thing('stand', [1.049, 0.498, 0.124], doorChain),
  longBar: thing('stand', [4.71, 0.277, 0.223], longBar),
  barStand: thing('stand', [0.28, 1.4, 0.94], barStand),
  pipeGun: thing('hand', [1.246, 0.064, 0.315], pipeGun),
  gunBench: thing('stand', [1.3, 1.45, 0.69], gunBench),
  legIron: thing('stand', [0.249, 0.08, 1.673], legIron(false)),
  legIronOpen: thing('stand', [0.249, 0.08, 1.673], legIron(true)),
  drumTap: thing('stand', [0.611, 1.332, 0.359], drumTap),
  drumTapWheel: thing('hand', [0.16, 0.158, 0.03], drumTapWheel),
};
