import type { Vec3 } from '../../../shared/types.ts';
import { blend, clamp, look, sides, thing, w, type Draw, type Look } from './make.ts';
import { iron, noise, nut, oak, paint, rope, steel, tar } from './grips.ts';

// Mission 6, the big moment: the lights under the roof that swing and burst, what their army carries in and drops, and a seat that flies.

const HALF = Math.PI / 2;
/** Four lights in one frame of angle iron, 2.75 m along x, on four chains. Origin at the hooks, the glass 0.6 below. */
const lights = (lit: boolean): Draw => (m) => {
  const frame = paint(0x34393b, 0.2), tray = paint(0x8f938c, 0.12), glass = look('glass', lit ? 0xfff3d8 : 0x59605d, { glow: lit ? 260 : 0, rough: 0.2 }), wire = { ...steel, wear: 0.35 };
  for (const x of sides) for (const z of sides) { m.rod(wire, [x * 1.17, 0, z * 0.25], [x * 1.2, -0.47, z * 0.31], 0.01, 0.01, 5); nut(m, [x * 1.2, -0.468, z * 0.31]); }
  for (const z of sides) m.box(frame, [0, -0.49, z * 0.31], [2.75, 0.05, 0.03], [0, 0, 0], 0.004);
  for (let i = 0; i < 5; i++) m.box(frame, [-1.36 + i * 0.68, -0.49, 0], [0.03, 0.05, 0.62], [0, 0, 0], 0.004);
  for (let k = 0; k < 4; k++) {
    const x = -1.02 + k * 0.68, dead = !lit && k % 2 === 1;
    // The tray is open below. In it lie two tubes on their sockets, behind crossed wire.
    m.box(tray, [x, -0.515, 0], [0.58, 0.02, 0.54], [0, 0, 0], 0.004);
    for (const s of sides) { m.box(tray, [x + s * 0.285, -0.565, 0], [0.014, 0.1, 0.54], [0, 0, s * 0.12], 0.003); m.box(tray, [x, -0.565, s * 0.268], [0.58, 0.1, 0.014], [0, 0, 0], 0.003); }
    for (const z of [-0.12, 0.12]) {
      for (const s of sides) m.box(tar, [x + s * 0.255, -0.55, z], [0.03, 0.08, 0.05], [0, 0, 0], 0.004);
      if (dead && z > 0) { m.rod(glass, [x - 0.24, -0.565, z], [x - 0.09, -0.565, z], 0.036, 0.03, 8); continue; }
      m.rod(glass, [x - 0.24, -0.565, z], [x + 0.24, -0.565, z], 0.036, 0.036, 8);
    }
    for (let i = 0; i < 5; i++) { const u = -0.24 + i * 0.12, bent = dead ? 0.05 * w(i + k) : 0; m.rod(wire, [x + u, -0.615, -0.265], [x + u + bent, -0.62 - Math.abs(bent), 0.265], 0.006, 0.006, 4); m.rod(wire, [x - 0.28, -0.619, u], [x + 0.28, -0.619 - Math.abs(bent), u + bent], 0.006, 0.006, 4); }
    m.box(look('paper', (a, b) => (b > 0.012 ? 0xb8892a : Math.sin(a * 260) > 0 ? 0x3a3a36 : 0xd9d2ba), { edge: 0 }), [x - 0.12, -0.565, -0.2765], [0.12, 0.06, 0.001], [0, 0, 0.03 * w(k)], 0);
    m.box(frame, [x, -0.501, 0], [0.05, 0.014, 0.62], [0, 0, 0], 0.003);
  }
  m.box(tar, [1.12, -0.45, 0], [0.2, 0.09, 0.14], [0, 0, 0], 0.01);
  m.tube(tar, [[1.12, -0.41, 0], [1.16, -0.24, 0.04], [1.08, -0.1, 0.02], [1.12, 0, 0]], 0.018, 6, 12);
};
/** A roof beam with a boot of iron, and rope loops for eight hands. 4.6 m along z, the head at -z. Origin in its middle. */
const ram: Draw = (m) => {
  const bark = look('wood', (x, y, z) => (Math.sin(Math.atan2(y, x) * 9 + Math.sin(z * 2.2) * 1.4) > 0.55 ? 0x4d3a28 : noise(x * 4, y * 4, z) > 0.8 ? 0x8a6f4c : 0x6a5036), { rough: 0.92, under: 0xb8966a, wear: 0.1 });
  m.rod(bark, [0, 0, -2.1], [0.02, 0.01, 2.3], 0.34, 0.29, 14);
  m.at([0, 0, -2.1], [HALF, 0, 0], () => m.turn({ ...iron, wear: 0.45 }, [0, 0, 0], [[0.15, 0.31], [0.183, 0.3], [0.186, 0], [0.17, -0.07], [0.1, -0.13], [0, -0.145]], 14));
  for (const z of [-1.55, -0.3, 1, 2.05]) m.at([0, 0, z], [HALF, 0, 0], () => m.turn(iron, [0, 0, 0], [[0.146, -0.03], [0.181 - 0.005 * z, -0.028], [0.181 - 0.005 * z, 0.028], [0.146, 0.03]], 14));
  for (const z of [-1.2, -0.1, 0.9, 1.8]) for (const s of sides) m.tube(rope, [[s * 0.05, 0.146, z], [s * 0.17, 0.09, z], [s * 0.25, -0.02 - 0.03 * w(z * 7), z + 0.03], [s * 0.19, -0.13, z], [s * 0.04, -0.146, z]], 0.026, 6, 14);
};
/** The shell of a seat off its bracket, 0.46 wide. Origin in its middle. */
const shell: Draw = (m) => {
  const red: Look = look('plastic', (x, y, z) => (noise(x * 5, y * 5, z * 5) > 0.9 ? 0x7c3a4a : 0x5e2236), { rough: 0.45, under: 0xb08a92, wear: (x) => 0.08 + 0.4 * clamp((Math.abs(x) - 0.18) * 14) });
  for (const back of [0, 1]) m.at([0, back ? 0.02 : -0.1, back ? 0.16 : -0.04], [back ? -0.2 : 0.06, 0, 0], () => {
    // Once round it: over the front and back behind it.
    m.sheet(red, 16, 7, (t, v) => {
      const over = t < 0.5, u = over ? t * 2 : 2 - t * 2, x = (u - 0.5) * 0.46, y = (v - 0.5) * 0.42, dish = 0.05 * (1 - (2 * u - 1) ** 2) * (1 - (2 * v - 1) ** 2), k = over ? -0.007 : 0.007;
      return back ? [x, y + 0.14, dish + k] : [x, -dish - k, y];
    }, 'u');
  });
  m.box(steel, [0, -0.07, 0.155], [0.36, 0.13, 0.03], [-0.2, 0, 0], 0.004); m.box(steel, [0, -0.15, 0.02], [0.3, 0.02, 0.06], [0, 0, 0.05], 0.003); m.tube(steel, [[0.1, -0.15, 0.02], [0.11, -0.21, 0.03], [0.16, -0.25, 0.02]], 0.018, 6, 6);
};
/** A torch on the ground or in a fist: 0.75 m of ash wood with a pitched rag. Origin where the hand is, the rag at y 0.45. */
const brand: Draw = (m) => {
  m.rod(oak, [0, -0.3, 0], [0.01, 0.42, 0], 0.036, 0.044, 8);
  const pitch = look('cloth', (x, y, z) => blend(0x15110d, 0x4a2c16, clamp(0.5 + 0.5 * noise(x * 6, y * 6, z * 6))), { rough: 1, edge: 0 });
  m.turn(pitch, [0.01, 0.3, 0], [[0.026, 0], [0.05, 0.03], [0.058, 0.1], [0.047, 0.16], [0.014, 0.19]], 10); for (const y of [0.34, 0.4]) m.at([0.01, y, 0], [0.2, 0, 0.1], () => m.turn(iron, [0, 0, 0], [[0.053, -0.006], [0.06, 0], [0.053, 0.006]], 10));
};
/** Four seats still bolted to their rail, and what the rail has torn out of the stand with it. 2.1 m along x. Origin in the middle of the rail. */
const rowTorn: Draw = (m) => {
  const bent = (x: number) => 0.1 * Math.cos(x * 1.5) - 0.07, rail = { ...steel, wear: 0.3 };
  m.tube(rail, [-1.04, -0.7, -0.3, 0.15, 0.6, 1.04].map((x): Vec3 => [x, bent(x), 0.02]), 0.032, 6, 16);
  // One of them has gone, and its bracket stands there empty.
  [-0.78, -0.26, 0.26, 0.78].forEach((x, i) => {
    m.box(rail, [x, bent(x) + 0.045, 0.02], [0.1, 0.09, 0.05], [0, 0, 0], 0.004); m.box(rail, [x, bent(x) + 0.095, 0.02], [0.4, 0.014, 0.09], [0, 0, 0], 0.003);
    if (i !== 2) m.at([x, bent(x) + (i === 3 ? 0.35 : 0.33), 0.02], [i === 3 ? 0.25 : 0, i ? 0 : 0.12, 0.05 * w(i)], () => shell(m));
  });
  // Two feet, and the boards they were screwed to: snapped across, white inside.
  const board = look('wood', (x, y, z) => blend(0x7a5c3a, 0x5b442c, clamp(0.5 + 0.5 * noise(x * 3, y * 9, z * 9))), { rough: 0.8, under: 0xd9b98a, wear: (x) => clamp((Math.abs(x) - 0.62) * 3) });
  for (const x of [-0.52, 0.52]) { m.rod(rail, [x, bent(x), 0.02], [x + 0.05 * w(x * 9), -0.36, 0.05], 0.024, 0.024, 6); m.box(rail, [x, -0.36, 0.05], [0.14, 0.012, 0.12], [0, 0, 0], 0.002); }
  m.box(board, [-0.06, -0.385, -0.01], [1.62, 0.036, 0.2], [0, 0.03, 0.01], 0.004); m.box(board, [0.16, -0.383, 0.2], [1.2, 0.034, 0.18], [0, -0.05, -0.015], 0.004);
};
/** A sheet off the housing of the scoreboard, 1.6 by 1.1 m, buckled, with a strip of its lamps. Lies in x and y, the painted side to +z. */
const skin: Draw = (m) => {
  const paintOf = look('metal', (x, y) => (Math.abs(y - 0.36) < 0.05 ? 0xa88a3c : noise(x * 3, y * 3, 2) > 0.72 ? 0x2c2a29 : 0x191a1c), { rough: 0.5, under: 0x9aa0a2, wear: (x, y) => clamp((Math.max(Math.abs(x) - 0.7, Math.abs(y) - 0.46)) * 9) });
  // A fold from corner to corner, and one end curled over.
  const bend = (x: number, y: number) => 0.13 * Math.abs(x * 0.6 + y * 0.8) + 0.17 * clamp((x - 0.3) / 0.5) ** 2;
  // Its two sides, which meet in the rim.
  for (const s of sides) m.sheet(paintOf, 9, 10, (u, v) => { const x = (u - 0.5) * 1.6 * s, y = (v - 0.5) * 1.1; return [x, y, bend(x, y) + 0.008 * s * Math.min(1, 9 * Math.min(u, 1 - u, v, 1 - v))]; });
  const socket = paint(0x2b2b2b, 0.2), bulb = look('glass', 0xd8c9a0, { rough: 0.15 }), dead = look('glass', 0x3b3a36, { rough: 0.3 });
  for (let i = 0; i < 9; i++) { const x = -0.7 + i * 0.13, y = -0.12 + 0.012 * w(i), z = bend(x, y); m.rod(socket, [x, y, z - 0.03], [x, y, z + 0.03], 0.034, 0.03, 8); if (i % 3 !== 1) m.turn(i % 2 ? bulb : dead, [x, y, z + 0.028], [[0.02, -0.02], [0.034, 0], [0.03, 0.02], [0, 0.034]], 8); }
  m.tube(tar, [[-0.68, -0.2, bend(-0.68, -0.2)], [-0.5, -0.5, 0.2], [-0.2, -0.72, 0.26], [-0.05, -0.8, 0.12]], 0.014, 5, 12);
};
/** What is behind such a sheet: a ladder of angle iron, bent, with torn wires in it. 2.3 m along y. */
const rib: Draw = (m) => {
  const steelOf = paint(0x4a4f50, 0.4), at = (y: number, s: number): Vec3 => [s * 0.3 + 0.16 * clamp((y - 0.3) / 0.85) ** 2, y, 0.22 * clamp((y - 0.1) / 1.05) ** 2];
  for (const s of sides) for (let i = 0; i < 6; i++) m.rod(steelOf, at(-1.15 + i * 0.38, s), at(-1.15 + (i + 1) * 0.38, s), 0.026, 0.026, 4);
  for (let i = 0; i < 6; i++) { m.rod(steelOf, at(-1 + i * 0.38, -1), at(-1 + i * 0.38, 1), 0.018, 0.018, 4); if (i < 5) m.rod(steelOf, at(-1 + i * 0.38, i % 2 ? -1 : 1), at(-1 + (i + 1) * 0.38, i % 2 ? 1 : -1), 0.014, 0.014, 4); }
  for (let i = 0; i < 5; i++) { const y = -0.62 + i * 0.38, p = at(y, i % 2 ? 1 : -1); m.tube(i % 2 ? tar : rope, [p, [p[0] + 0.1 * w(i), y - 0.2, 0.12 + 0.05 * w(i + 3)], [p[0] + 0.2 * w(i + 5), y - 0.42, 0.2]], 0.011, 5, 8); }
};
/** A length of the bridge under the roof, 2.66 m along x: its plate from z -1.6 to 0, and its rail, which has folded down flat beyond that. Origin in the edge between them. */
const deckBit: Draw = (m) => {
  const plate = look('metal', (x, _, z) => (noise(x * 5, 1, z * 5) > 0.75 ? 0x6b5238 : 0x565c5e), { rough: 0.6, under: 0x9aa0a2, wear: (x, _, z) => 0.1 + 0.6 * clamp(0.3 - Math.abs(z + 0.8)) }), bar = paint(0x6d6f66, 0.35);
  m.box(plate, [0, -0.02, -0.8], [2.62, 0.03, 1.58], [0, 0, 0], 0.004);
  for (const z of [-1.55, -0.04]) m.box(bar, [0, -0.06, z], [2.62, 0.07, 0.05], [0, 0, 0], 0.004);
  for (let i = 0; i < 5; i++) m.box(bar, [-1.2 + i * 0.6, -0.055, -0.8], [0.04, 0.05, 1.5], [0, 0, 0], 0.003);
  for (let k = 0; k < 4; k++) { const z = 0.5 + k * 0.5, sag = 0.05 * w(k + 2); m.tube(bar, [[-1.33, -0.03, z], [-0.5, -0.03 + sag, z + 0.5 * sag], [0.4, -0.03 - 0.4 * sag, z - sag], [1.3, -0.03, z]], 0.022, 6, 10); }
  m.rod(bar, [-0.95, -0.03, -0.04], [-0.95, -0.03, 2.05], 0.026, 0.026, 6); m.rod(bar, [0.85, -0.03, -0.04], [0.85, -0.03, 2.05], 0.026, 0.026, 6);
};

export const hall = {
  bridgeBit: thing('stand', [2.641, 0.09, 3.64], deckBit),
  seatRow: thing('stand', [2.084, 1.135, 0.575], rowTorn),
  boardSkin: thing('stand', [1.6, 1.356, 0.308], skin),
  boardRib: thing('stand', [0.822, 2.283, 0.236], rib),
  roofLights: thing('stand', [2.75, 0.627, 0.65], lights(true)),
  roofLightsDead: thing('stand', [2.75, 0.67, 0.65], lights(false)),
  handRam: thing('stand', [0.524, 0.368, 4.546], ram),
  seatShell: thing('hand', [0.46, 0.621, 0.447], shell),
  pitchTorch: thing('hand', [0.119, 0.79, 0.113], brand),
};
