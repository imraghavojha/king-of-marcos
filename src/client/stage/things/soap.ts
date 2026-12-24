import type { Vec3 } from '../../../shared/types.ts';
import { blend, clamp, look, mix, near, sides, thing, w, type Draw, type Look, type Make, type P2 } from './make.ts';

// Mission 3, the ride: the sign on the roof of the delivery car, the car wash nobody has switched off, and the washing of
// a man who has found out what a car wash is for.

const HALF = Math.PI / 2;
/** A strap or a rag: `way` is its middle, `wide` half its breadth. Two faces, a hair apart, so that light falls on either as it should. */
function strap(m: Make, l: Look, n: number, way: (t: number) => Vec3, wide: (t: number) => Vec3, off: Vec3): void {
  for (const f of sides) m.sheet(l, 1, n, (u, t) => { const p = way(t), q = wide(t), b = (u * 2 - 1) * f; return [0, 1, 2].map((k) => p[k] + q[k] * b + off[k] * f * 0.0012) as Vec3; });
}
const zinc = look('metal', (x, y, z) => { const n = Math.sin(x * 31 + y * 17) * Math.sin(z * 27 - y * 23); return n > 0.5 ? 0x8a8f8e : n < -0.6 ? 0x646a69 : 0x767c7b; }, { rough: 0.5, under: 0x6a4a34, wear: 0.05 });
const black = look('plastic', 0x24262a, { under: 0x6b6d70, wear: 0.1 }), steel = look('metal', 0x7d8284, { under: 0xb4b8ba, wear: 0.15 });

/** A lamp of violet plastic on a black foot, with a bowl of soup on both sides. Nothing is written on it. */
const sign = (lit: boolean): Draw => (m) => {
  const shell = look('plastic', (x, y) => { const mid = clamp(1.25 - Math.hypot(x * 1.7, (y - 0.24) * 3)); return lit ? blend(0x5a20b8, 0xb27aff, mid) : blend(0x33264a, 0x4b3a68, mid); }, { glow: lit ? 11 : 0, edge: 0, under: 0xa79bbd, wear: (x, y) => (lit ? 0 : 0.25 * clamp(Math.abs(x) * 6 - 2.4) + (y > 0.41 ? 0.25 : 0)) });
  const ink = look('plastic', lit ? 0xfff0dc : 0xb9b2c4, { glow: lit ? 30 : 0, edge: 0 }), warm = look('plastic', lit ? 0xffb45c : 0x9a7a58, { glow: lit ? 30 : 0, edge: 0 });
  const rows: [number, number, number][] = [[0.055, 0.485, 0.148], [0.075, 0.495, 0.155], [0.2, 0.485, 0.147], [0.34, 0.455, 0.131], [0.4, 0.43, 0.115], [0.43, 0.39, 0.085], [0.438, 0, 0]];
  const bend = (c: number, e: number) => Math.sign(c) * Math.abs(c) ** e;
  m.sheet(shell, 28, rows.length - 1, (u, t) => { const [y, a, b] = rows[Math.round(t * (rows.length - 1))], k = -u * Math.PI * 2; return [a * bend(Math.cos(k), 0.5), y, b * bend(Math.sin(k), 0.36)]; }, 'u');
  // Foot, a seam with screws, four magnets with felt under them, and the strap for days with wind.
  m.box(black, [0, 0.04, 0], [0.97, 0.042, 0.31], [0, 0, 0], 0.014);
  for (const x of sides) for (const z of sides) { m.turn(black, [x * 0.38, 0, z * 0.11], [[0.036, 0], [0.04, 0.004], [0.04, 0.022], [0.034, 0.03]], 12); m.rod(steel, [x * 0.44, 0.04, z * 0.15], [x * 0.44, 0.04, z * 0.161], 0.016, 0.016, 6); }
  for (const s of sides) m.at([0, 0, 0], [0, s > 0 ? 0 : Math.PI, 0], () => m.at([0, 0.235, 0.1415], [-0.115, 0, 0], () => {
    const bowl: P2[] = Array.from({ length: 11 }, (_, i): P2 => { const a = Math.PI + (i / 10) * Math.PI; return [0.17 * Math.cos(a), -0.02 + 0.115 * Math.sin(a)]; });
    m.flat(ink, bowl, 0.0035); m.stroke(ink, [[-0.2, -0.008], [0, -0.004], [0.2, -0.008]], 0.018, 0.0045, 4); m.stroke(ink, [[-0.075, -0.138], [0.075, -0.138]], 0.014, 0.0035, 1);
    for (const k of [-1, 0, 1]) m.stroke(warm, [[k * 0.075, 0.03], [k * 0.075 + 0.018, 0.058], [k * 0.075 - 0.016, 0.09], [k * 0.075 + 0.008, 0.122]], (t) => 0.017 * Math.sin(0.35 + t * 2.5), 0.0035, 8);
    m.stroke(ink, [[0.12, 0.012], [0.21, 0.066], [0.265, 0.092]], (t) => 0.013 + (t > 0.8 ? 0.02 : 0), 0.0045, 7);
  }));
  // The tail of the wire that goes to the socket in the car.
  m.tube(black, [[0.47, 0.045, 0.05], [0.505, 0.04, 0.06], [0.52, 0.012, 0.09], [0.5, 0.006, 0.15]], 0.009, 5, 8);
};

/** Wet cloth of the car wash: blue and red by turns, darker towards its tip, where the dirt of ten years is. */
const wet = (c: number): Look => look('cloth', (x, y, z) => { const n = Math.sin(x * 23 + y * 7) * Math.sin(z * 19 + y * 11); return blend(c, 0x1c2024, 0.12 + 0.3 * clamp(n) + 0.4 * clamp((Math.hypot(x, z) - 0.36) * 2.4)); }, { rough: 0.42, edge: 0, under: 0xb8bcc0, wear: 0.08 });
const blue = wet(0x2f5c9a), red = wet(0x9c3a34);

export const soap = {
  /** The sign on the roof of the delivery car, dark. Origin on the roof under its middle; its long side is x. */
  carSign: thing('stand', [1.019, 0.438, 0.323], sign(false)),
  /** The same, lit. The light it throws comes from the mission. */
  carSignLit: thing('stand', [1.019, 0.438, 0.323], sign(true)),
  /** One upright brush of the car wash in full turn: bundles of nylon bristles, split at their tips, blue with a red band that winds round.
   * Made for eyes half a metre away. Turn it with `yaw`; the bristles lag behind a turn to the right (`yaw` falling). */
  washBrush: thing('stand', [1.266, 2.235, 1.259], (m) => {
    m.turn(steel, [0, 0, 0], [[0.13, 0], [0.13, 0.03], [0.05, 0.045], [0.05, 0.12]], 12); m.turn(steel, [0, 0, 0], [[0.05, 2.1], [0.05, 2.16], [0.1, 2.17], [0.1, 2.23], [0, 2.235]], 12);
    // Dark inside: so many that nobody sees through to the post.
    m.sheet(look('bristle', (x, y, z) => (Math.sin(Math.atan2(z, x) * 14 + y * 23) > 0 ? 0x10151c : 0x1b222b), { rough: 0.6, edge: 0 }), 14, 10, (u, t) => { const a = -u * Math.PI * 2, r = 0.2 + 0.05 * w(Math.round(u * 14) % 14 * 3 + Math.round(t * 10) * 7); return [r * Math.cos(a), 0.12 + 1.98 * t, r * Math.sin(a)]; }, 'u');
    for (const y of [0.12, 2.1]) m.disc(black, [0, y, 0], 0.19, 12, [y > 1 ? 0 : Math.PI, 0, 0]);
    const N = 16, ROWS = 12;
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < N; i++) {
      const k = i + j * N, a = ((i + (j % 2) / 2) / N) * Math.PI * 2 + 0.09 * w(k), y = 0.2 + j * 0.165 + 0.025 * w(k * 3), long = 0.6 + 0.03 * w(k * 7), turn = 0.95 * w(k * 5), wide = 0.085 + 0.015 * w(k * 11), lift = 0.05 * w(k * 13) - 0.045;
      const c = ((i + j * 1.4) % N) < 3.6 ? 0xa8342c : 0x2c5fae, side: Vec3 = [-Math.sin(a) * Math.sin(turn), Math.cos(turn), Math.cos(a) * Math.sin(turn)], n: Vec3 = [Math.sin(a) * Math.cos(turn), Math.sin(turn), -Math.cos(a) * Math.cos(turn)];
      const l = look('bristle', (x, py, z) => { const r = Math.hypot(x, z), f = Math.sin(x * 211 + py * 157 + z * 263); return r < 0.3 ? blend(c, 0x0c1016, 0.72) : r > 0.5 ? blend(c, f > 0 ? 0x9fb4c8 : 0x2a3138, 0.2 + 0.2 * Math.abs(f)) : blend(c, 0x141a22, 0.25 + 0.2 * f); }, { edge: 0, under: 0x8fa0ae, wear: 0.05 });
      // Four bundles side by side, every second tip shorter, on two faces a hair apart.
      for (const f of sides) m.sheet(l, 1, 4, (u, t) => {
        const q = Math.round(t * 4), out = u * (q % 2 ? 0.87 : 1), r = mix(0.14, long, out), v = (t - 0.5) * 2 * mix(0.022, wide, out) * f, b = a - 0.16 * out * out, d = 0.0015 * f;
        return [r * Math.cos(b) + side[0] * v + n[0] * d, y + lift * out + side[1] * v + n[1] * d, r * Math.sin(b) + side[2] * v + n[2] * d];
      });
    }
  }),
  /** Strips of cloth on a bar, the ones that slap the roof. Origin in the middle of the bar, the strips hang down; swing it with `pitch`. */
  washCurtain: thing('stand', [0.8, 1.306, 0.115], (m) => {
    m.box(steel, [0, 0, 0], [0.8, 0.05, 0.05], [0, 0, 0], 0.008); for (const s of sides) m.box(black, [s * 0.36, 0.005, 0], [0.035, 0.066, 0.066], [0, 0, 0], 0.006);
    for (let k = 0; k < 2; k++) for (let i = 0; i < 7 - k; i++) {
      const x = -0.336 + 0.112 * (i + k * 0.5), z = k ? 0.028 : -0.028, long = 1.24 + 0.06 * w(i * 5 + k * 11), p = i * 1.7 + k;
      strap(m, look('cloth', (px, y) => blend((i + k) % 3 ? 0x2f5c9a : 0x9c3a34, 0x1c2024, 0.12 + 0.35 * clamp(-y - 0.7) + 0.2 * clamp(Math.sin(px * 60 + y * 9))), { rough: 0.42, edge: 0, under: 0xb8bcc0, wear: 0.08 }), 7, (t) => [x + 0.012 * Math.sin(t * 6 + p), 0.015 - long * t, z + 0.02 * Math.sin(t * 5 + p) * t], (t) => [0.05 * (1 - 0.1 * t), 0, 0.012 * Math.sin(t * 4 + p) * t], [0, 0, 1]);
    }
  }),
  /** A soldier's shirt, wrung out and hung up by the shoulders with two pegs. Origin at the line; it swings with `pitch`. */
  wetShirt: thing('stand', [0.575, 0.802, 0.099], (m) => {
    const linen = look('cloth', (x, y, z) => { const n = Math.sin(x * 29 + y * 9) * Math.sin(y * 17 - x * 5); return Math.hypot(x - 0.07, y + 0.36) < 0.075 + 0.02 * n ? 0x8a6a64 : y < -0.66 ? 0x8f897a : n > 0.4 ? 0xb9b2a0 : n < -0.6 ? 0x9a9382 : 0xaaa391; }, { edge: 0, rough: 0.75, under: 0xd0cab8, wear: 0.06 });
    const seam = look('cloth', 0x8d8674, { edge: 0 }), peg = look('wood', 0x9a7a4e, { under: 0xc4a372 });
    // Body, flat as it hangs, with folds that grow downwards.
    const body = (y: number) => (y > -0.12 ? mix(0.2, 0.238, -y / 0.12) : 0.238 + 0.03 * clamp((-y - 0.3) * 2));
    m.sheet(linen, 28, 11, (u, t) => { const a = -u * Math.PI * 2, y = -0.012 - 0.735 * t, c = Math.cos(a), s = Math.sin(a), x = body(y) * Math.sign(c) * Math.abs(c) ** 0.75; return [x, y - 0.05 * clamp(1 - t * 7) * clamp(1 - Math.abs(x) * 9) + 0.012 * Math.sin(x * 21) * t, s * (0.008 + 0.02 * Math.min(1, t * 3)) + t * 0.022 * Math.sin(x * 34 + 1 + t)]; }, 'u');
    for (const s of sides) {
      m.tube(linen, [[s * 0.17, -0.035, 0], [s * 0.225, -0.09, 0.004], [s * 0.25, -0.24, 0.012 * s], [s * 0.254, -0.42, 0.004], [s * 0.247, -0.57, -0.006]], (t) => 0.082 - 0.032 * t + 0.006 * Math.sin(t * 19), 8, 12);
      m.tube(seam, [[s * 0.247, -0.55, -0.005], [s * 0.247, -0.605, -0.008]], 0.058, 8, 2);
      m.at([s * 0.14, 0.008, 0], [0, 0, s * 0.06], () => { for (const z of sides) m.box(peg, [0, -0.008, z * 0.013], [0.013, 0.085, 0.009], [z * 0.09, 0, 0], 0.003); m.rod(steel, [-0.008, 0.004, 0], [0.008, 0.004, 0], 0.016, 0.016, 6); });
    }
    // Collar, open, and the placket with two laces.
    m.tube(seam, [[-0.09, -0.018, -0.012], [-0.055, -0.05, -0.028], [0, -0.115, -0.032], [0.055, -0.05, -0.028], [0.09, -0.018, -0.012]], 0.018, 6, 12);
    m.tube(seam, [[0, -0.115, -0.032], [0.004, -0.19, -0.034], [0, -0.26, -0.034]], 0.013, 5, 5); for (const s of sides) m.tube(look('cloth', 0x6a4d38, { edge: 0 }), [[0, -0.13, -0.036], [s * 0.02, -0.19, -0.044], [s * 0.014, -0.27 - 0.03 * s, -0.042]], 0.005, 4, 5);
  }),
  /** The line between the two posts, 2.6 m, tied with two turns at each end. Origin in the middle, at the height of the knots; it sags 5 cm. */
  washLine: thing('stand', [2.744, 0.186, 0.144], (m) => {
    const cord = look('cloth', (x) => (Math.sin(x * 160) > 0 ? 0xa79a7c : 0x7f7358), { edge: 0, under: 0xc8bea2, wear: 0.15 });
    m.tube(cord, Array.from({ length: 9 }, (_, i): Vec3 => { const x = -1.3 + i * 0.325; return [x, -0.05 * (1 - (x / 1.3) ** 2), 0]; }), 0.009, 5, 16);
    for (const s of sides) { for (const y of [-0.006, 0.008]) m.tube(cord, Array.from({ length: 8 }, (_, i): Vec3 => [s * 1.3 + 0.068 * Math.cos(i * 0.785), y + 0.003 * Math.sin(i * 1.6), 0.068 * Math.sin(i * 0.785)]), 0.01, 5, 20, true); m.ball(cord, [s * 1.235, 0, 0], [0.028, 0.026, 0.028], [0, 0, 0], 7, 5); m.tube(cord, [[s * 1.235, -0.005, 0.006], [s * 1.222, -0.07, 0.014], [s * 1.23, -0.17, 0.008]], 0.008, 5, 6); }
  }),
  /** A zinc tub with grey water, foam, and what is still to be done over its rim. */
  washTub: thing('stand', [0.808, 0.326, 0.512], (m) => {
    const oval = (l: Look, rows: readonly (readonly [number, number])[], flip = false) => m.sheet(l, 26, rows.length - 1, (u, t) => { const [r, y] = rows[Math.round(t * (rows.length - 1))], a = (flip ? 1 : -1) * u * Math.PI * 2; return [r * 1.36 * Math.cos(a), y, r * Math.sin(a)]; }, 'u');
    oval(zinc, [[0, 0.012], [0.2, 0.012]], true); oval(zinc, [[0.2, 0.012], [0.2, 0], [0.206, 0], [0.216, 0.09], [0.222, 0.1], [0.219, 0.11], [0.229, 0.19], [0.235, 0.2], [0.232, 0.21], [0.24, 0.29], [0.25, 0.294], [0.252, 0.303], [0.246, 0.31], [0.236, 0.307]]); oval(zinc, [[0.236, 0.307], [0.228, 0.22]].map(([r, y]) => [r, y] as const).reverse(), true);
    oval(look('glass', (x, _, z) => (Math.sin(x * 23 + z * 9) * Math.sin(z * 31) > 0.3 ? 0x7d8078 : 0x565b56), { rough: 0.16 }), [[0.232, 0.245], [0.15, 0.246], [0, 0.247]]);
    const suds = look('snow', (x, y, z) => (Math.sin(x * 90) * Math.sin(z * 80 + y * 60) > 0.2 ? 0xe4e6e2 : 0xc6cbc8), { rough: 0.55 });
    for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.055 + 0.15 * ((i * 0.37) % 1); m.ball(suds, [r * 1.3 * Math.cos(a), 0.25, r * Math.sin(a)], [0.075 + 0.03 * w(i), 0.05 + 0.02 * w(i + 5), 0.07 + 0.025 * w(i + 9)], [0, i, 0], 8, 5); }
    for (const s of sides) { for (const z of sides) m.box(zinc, [s * 0.325, 0.255, z * 0.045], [0.014, 0.05, 0.028], [0, 0, -s * 0.12], 0.004); m.tube({ ...steel, wear: 0.4 }, [[s * 0.335, 0.255, -0.045], [s * 0.355, 0.262, -0.052], [s * 0.392, 0.268, -0.034], [s * 0.392, 0.268, 0.034], [s * 0.355, 0.262, 0.052], [s * 0.335, 0.255, 0.045]], 0.011, 6, 14); }
    const cloth = look('cloth', (x, y, z) => (Math.sin(x * 40 + z * 13) > 0.3 ? 0x5a6274 : 0x47506a), { rough: 0.6, edge: 0 });
    for (const f of sides) m.sheet(cloth, 9, 9, (u, t) => { const x = -0.12 + 0.19 * (f > 0 ? u : 1 - u) + 0.015 * Math.sin(t * 5), k = t * Math.PI * 1.05, over = t < 0.35 ? [mix(0.15, 0.216, t / 0.35), mix(0.262, 0.312, t / 0.35)] : t < 0.55 ? [mix(0.216, 0.252, (t - 0.35) / 0.2), 0.318] : [0.252 - 0.006 * (t - 0.55), mix(0.314, 0.13 + 0.02 * Math.sin(u * 9), (t - 0.55) / 0.45)]; return [x, over[1] + 0.004 * f * (t < 0.55 ? 1 : 0) + 0.004 * Math.sin(u * 14 + k), over[0] + 0.006 * Math.sin(u * 17) + (t > 0.5 ? 0.004 * f : 0)]; });
  }),
  /** Two halves of a cable that lie beside each other and ought to be one. Three blades, three slots, and a small lamp that is on: this side has power. */
  cableEnds: thing('hand', [0.676, 0.048, 0.242], (m) => {
    const rubber = look('rubber', (x, _, z) => (Math.sin(x * 60 + z * 40) > 0.7 ? 0x6d3416 : 0xa04a18), { under: 0x3a3a38, wear: 0.12 }), grip = look('rubber', 0x26282a, { under: 0x6a6a66, wear: near([0.1, 0.02, 0], 0.2, 0.4) }), brass = look('metal', 0xa88a48, { under: 0xd8c078, wear: 0.3 });
    // The plug.
    m.at([-0.03, 0.024, 0.03], [0, 0.35, 0], () => {
      m.turn(grip, [0, 0, 0], [[0.006, -0.115], [0.009, -0.075], [0.012, -0.072], [0.012, -0.063], [0.01, -0.061], [0.014, -0.05], [0.017, -0.047], [0.017, -0.03], [0.022, -0.015], [0.022, 0], [0, 0.0005]], 12, [0, 0, -HALF]);
      for (const z of sides) m.box(brass, [0.009, 0.004, z * 0.0065], [0.02, 0.0068, 0.0017], [0, 0, 0], 0.0005); m.rod(brass, [0, -0.008, 0], [0.022, -0.008, 0], 0.0048, 0.0044, 7);
      m.tube(rubber, [[-0.108, 0, 0], [-0.16, -0.012, 0.006], [-0.23, -0.018, 0.03], [-0.31, -0.0185, 0.02]], 0.0095, 6, 12);
    });
    // The socket, turned away from it. The cables lie across each other.
    m.at([0.045, 0.024, -0.03], [0, -0.3, 0], () => {
      m.turn(grip, [0, 0, 0], [[0, -0.0005], [0.021, 0], [0.023, 0.003], [0.023, 0.03], [0.018, 0.045], [0.018, 0.062], [0.013, 0.067], [0.013, 0.076], [0.008, 0.08], [0.006, 0.115]], 12, [0, 0, -HALF]);
      for (const z of sides) m.box(look('plastic', 0x08090a, { edge: 0 }), [-0.0004, 0.004, z * 0.0065], [0.002, 0.0085, 0.003], [0, 0, 0], 0); m.rod(look('plastic', 0x08090a, { edge: 0 }), [-0.0014, -0.008, 0], [0.001, -0.008, 0], 0.0065, 0.0065, 8);
      m.box(look('glass', 0xffc070, { glow: 45, edge: 0 }), [0.016, 0.0225, 0], [0.01, 0.004, 0.006], [0, 0, 0], 0.001);
      m.tube(rubber, [[0.108, 0, 0], [0.16, -0.012, -0.004], [0.24, -0.018, 0.02], [0.33, -0.0185, 0]], 0.0095, 6, 12);
    });
    // A loop that somebody dropped joins the two where they lie.
    m.tube(rubber, [[-0.12, 0.0065, -0.02], [-0.03, 0.006, -0.062], [0.08, 0.0065, -0.075], [0.24, 0.0065, 0.022], [0.1, 0.0065, 0.05], [0, 0.007, 0.07], [-0.1, 0.0065, 0.05]], 0.0095, 6, 26, true);
  }),
};
