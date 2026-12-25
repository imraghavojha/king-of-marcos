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

export const hall = {
  roofLights: thing('stand', [2.75, 0.627, 0.65], lights(true)),
  roofLightsDead: thing('stand', [2.75, 0.67, 0.65], lights(false)),
  handRam: thing('stand', [0.524, 0.368, 4.546], ram),
  seatShell: thing('hand', [0.46, 0.621, 0.447], shell),
  pitchTorch: thing('hand', [0.119, 0.79, 0.113], brand),
};
