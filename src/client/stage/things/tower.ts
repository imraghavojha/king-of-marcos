import type { Vec3 } from '../../../shared/types.ts';
import { clamp, look, mix, near, sides, thing, w, type Look, type Make, type P2 } from './make.ts';

// Mission 9. An office that people left in a hurry in December, and what the army has found to do with it. Plastic that
// has gone yellow, dust on everything that lay under the ceiling, and hand marks on everything that is still used.

const shell = look('plastic', 0xb5afa0, { under: 0x8d8677, edge: 0.45 }), grey = look('plastic', 0x3c3e41, { under: 0x6f7073, edge: 0.6 }), pale = look('plastic', 0xcac5b8, { under: 0x938c7c });
const steel = look('metal', 0x8d8f90, { under: 0xc4c4c0 }), iron = look('metal', 0x3a3b3d, { under: 0x9a9894, rough: 0.55 }), rubber = look('rubber', 0x1b1b1c, { under: 0x4a4846 }), brass = look('metal', 0xa8823f, { under: 0xe0bb6c, wear: 0.4 });
const rope = look('cloth', 0x9a8a68, { edge: 0 }), line = look('cloth', 0xcfc7b0, { edge: 0 }), deal = look('wood', 0x8f7350, { under: 0xb79a6e });
const cream = look('snow', (x, y) => (y > 0.106 && Math.sin(x * 61) + Math.sin(x * 23 + 2) > 0.7 ? 0xb3a995 : 0xdccfb2), { rough: 0.62 }), sponge = look('earth', 0xb98a48), jam = look('glass', 0x5a1216, { rough: 0.3 });

const wool = look('cloth', (x, _y, z) => (Math.sin(z * 240 + Math.sin(x * 9) * 2) > 0.72 ? 0x5d5747 : 0x6b6452), { edge: 0 }), livery = look('cloth', (x, y, z) => (Math.abs(Math.abs(x) - 0.4) < 0.022 || Math.abs(z - 0.41) < 0.022 ? 0xa98b2f : Math.sin(x * 31 + z * 17) > 0.6 ? 0x2c5226 : 0x335d2c), { edge: 0 });
function laidCloak(m: Make): void {
  // Under him, brown, with folds. Behind his head it narrows to what two hands have gathered, and goes down over the edge.
  m.sheet(wool, 14, 26, (u, t) => {
    const z = mix(-0.95, 1.35, 1 - t), k = clamp((z - 0.86) / 0.49), x = mix(mix(-0.5, 0.5, u), mix(-0.47, -0.13, u), k * k * (3 - 2 * k));
    return [x + 0.012 * w(t * 26, 0.7), 0.012 + 0.006 * Math.sin(x * 15 + z * 3) * (1 - 0.4 * k) + 0.018 * k * (1 + Math.sin(u * 8)) - 0.1 * k * k, z];
  });
  // Over him from his feet to his chest, in the colour of his house with a yellow hem: it falls off him on both sides.
  m.sheet(livery, 20, 26, (u, t) => {
    const z = mix(-0.98, 0.43, 1 - t), x = mix(-0.45, 0.45, u), feet = clamp((-0.72 - z) / 0.12), high = mix(mix(0.2, 0.25, clamp((z + 0.75) / 0.7)), 0.27, clamp((z - 0.1) / 0.3)) + 0.07 * (feet > 0 && feet < 1 ? Math.sin(feet * Math.PI) : 0);
    const body = Math.exp(-((Math.abs(x) / mix(0.2, 0.29, clamp((z + 0.8) / 0.9))) ** 4)), legs = z < -0.15 ? 0.045 * Math.exp(-((x / 0.05) ** 2)) : 0, end = z < -0.86 ? clamp((z + 0.98) / 0.12) : 1;
    return [x, 0.016 + (high - legs) * body * end + 0.012 * Math.sin(x * 26 + z * 7) * (1 - 0.5 * body), z];
  });
  // His kettle helmet, where somebody has put it down beside his head.
  m.at([-0.34, 0.02, 0.62], [0.06, 0.4, -0.05], () => m.turn(steel, [0, 0, 0], [[0.172, 0], [0.176, 0.006], [0.118, 0.034], [0.112, 0.07], [0.094, 0.115], [0.055, 0.15], [0.001, 0.162]], 20));
}

/**
 * The corner of it that somebody holds: from the edge of the boot out to two fists, gathered and taut. Its origin is where it lifts off `laidCloak`. Where the fists are
 * follows from where he stands, PULLS in content/missions/09-top-down/drive.ts.
 */
function cloakCorner(m: Make): void {
  m.sheet(wool, 12, 14, (u, t) => {
    const s = u - 0.5, k = t * t * (3 - 2 * t), wide = mix(0.66, 0.3, k), x = mix(0, -0.43, 0.35 * t + 0.65 * k) + s * wide * mix(1, 0.874, k), z = -0.03 + 0.81 * t + s * wide * 0.485 * k;
    return [x, 0.004 - 0.045 * Math.sin(Math.PI * t) * (1 - s * s) + 0.02 * k * (1 + Math.sin(u * 19)) + 0.008 * Math.sin(u * 11 + t * 5) * (1 - k), z];
  });
}

/** The cake from angle `a` to angle `b`. Its middle is the origin, its foot at y = 0; the cut faces show what is in it. */
function cakePiece(m: Make, a: number, b: number, whole = false): void {
  const R = 0.135, H = 0.108, n = Math.max(4, Math.round((b - a) / 0.2)), at = (t: number, r: number, y: number): Vec3 => [r * Math.cos(mix(b, a, t)), y, r * Math.sin(mix(b, a, t))], ring = whole ? 'u' as const : '' as const;
  // Icing put on with a knife, so it is never quite round.
  m.sheet(cream, n, 6, (u, t) => { const y = [0, 0.03, 0.062, 0.094, 0.104, H, H + 0.001][Math.round(t * 6)], r = [1, 1.012, 0.996, 1.004, 0.985, 0.93, 0.02][Math.round(t * 6)], k = mix(b, a, u); return at(u, R * r * (1 + 0.012 * Math.sin(k * 9 + y * 40)), y + (t > 0.7 ? 0.002 * Math.sin(k * 5) : 0)); }, ring);
  const shells = Math.round((b - a) / 0.262);
  for (let i = 0; i < shells; i++) { const k = a + ((i + 0.5) / shells) * (b - a); m.ball(look('snow', i % 2 ? 0x7a2226 : 0xe2d6bb, { rough: 0.6 }), [0.119 * Math.cos(k), H + 0.004, 0.119 * Math.sin(k)], [0.026, 0.02, 0.032], [0, -k + 0.5, 0], 6, 4); m.ball(look('snow', 0xe2d6bb, { rough: 0.6 }), [0.137 * Math.cos(k), 0.007, 0.137 * Math.sin(k)], [0.024, 0.017, 0.03], [0, -k, 0], 6, 3); }
  if (whole) return;
  for (const [k, turn] of [[a, 1], [b, -1]] as const) m.at([0, 0, 0], [0, -k, 0], () => {
    // Seen from the front of the cut, x runs outwards.
    const layer = (l: Look, y0: number, y1: number, z: number): void => m.sheet(l, 5, 1, (u, t) => { const x = (turn > 0 ? 1 - u : u) * R * 0.985; return [x, mix(y0, y1, t) + 0.0015 * Math.sin(x * 160 + y0 * 90), z + 0.0012 * Math.sin(x * 220 + t * 5)]; });
    layer(sponge, 0, 0.046, 0); layer(jam, 0.046, 0.051, 0); layer(cream, 0.051, 0.057, 0); layer(sponge, 0.057, 0.1, 0); layer(cream, 0.1, H, 0);
  });
}
/** A spiral cord from point to point, sagging. */
function coil(m: Make, a: Vec3, b: Vec3, sag: number, turns: number, wide = 0.011): void {
  const n = turns * 6, away = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, side = [-(b[2] - a[2]) / away, (b[0] - a[0]) / away];
  const points = Array.from({ length: n + 1 }, (_, i): Vec3 => { const t = i / n, k = t * turns * Math.PI * 2, r = (wide / 2) * Math.min(1, t * 9, (1 - t) * 9); return [mix(a[0], b[0], t) + side[0] * r * Math.cos(k), mix(a[1], b[1], t) - sag * 4 * t * (1 - t) + r * Math.sin(k), mix(a[2], b[2], t) + side[1] * r * Math.cos(k)]; });
  m.tube(look('rubber', (x) => (Math.sin(x * 70) > 0.5 ? 0x3a3836 : 0x1d1d1e)), points, 0.0032, 3, n);
}
const round = (r: number, n = 14, x = 0, y = 0): P2[] => Array.from({ length: n }, (_, i): P2 => [x + r * Math.cos((i / n) * 6.2832), y + r * Math.sin((i / n) * 6.2832)]);
/** A straight pull of chalk along x, `long` metres, lying on whatever is under it: broken where the ground was rough. */
export const chalk = (m: Make, long: number, wide: number, seed: number): void => {
  const n = Math.max(6, Math.round(long / wide / 2)), dust = look('snow', (x) => (Math.sin(x * 190 + seed) > 0.6 ? 0x9a9a94 : 0xc9c8c0), { rough: 1, under: 0x84847e, wear: 0.35 });
  m.at([0, 0.0015, 0], [-Math.PI / 2, 0, 0], () => m.stroke(dust, Array.from({ length: 5 }, (_, i): P2 => [(i / 4 - 0.5) * long, wide * 0.12 * w(i + seed)]), (t) => wide * (0.72 + 0.2 * w(Math.round(t * n) + seed) + 0.25 * Math.sin(Math.PI * t)), 0, n));
};

/** A torn line from its foot at `from`, `long` metres upwards and `lean` metres aside: short straight pieces that change their mind, `wide` at the foot and nothing at the tip. */
function torn(from: P2, long: number, lean: number, wide: number, seed: number, ragged = 0.3): P2[] {
  const n = Math.max(4, Math.round(long / 0.085)), left: P2[] = [], right: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = from[0] + lean * t + (i ? 0.034 * w(i + seed) * Math.min(1, 6 * (1 - t) + 0.4) : 0), y = from[1] + long * (t + (i && i < n ? (0.3 * w(i * 3 + seed)) / n : 0)), r = (wide / 2) * (1 - t) ** 0.7 * (1 + ragged * w(i * 5 + seed, 1.7)) + 0.0005;
    left.push([x - r, y]); right.push([x + r, y]);
  }
  return [...left, ...right.reverse()];
}
export const tower = {
  /** A crack in plaster, two metres long: a dark line as wide as a finger that thins out, three that leave it, and along it the paint has come off. Lies flat, looks towards +z, its foot at the origin; it hangs on nothing, so put it on the wall. */
  wallCrack: thing('stand', [0.5, 2, 0.002], (m) => {
    const inside = look('earth', (x, y) => (Math.sin(y * 31 + x * 17) > 0.4 ? 0x1d1915 : 0x0c0a09), { rough: 1 }), bare = look('earth', (x, y) => (Math.sin(y * 57 + x * 23) > 0 ? 0xa69c8b : 0x8e8474), { rough: 1 });
    m.flat(bare, torn([0.002, 0], 1.25, 0.05, 0.034, 3, 0.9), 0); m.flat(bare, torn([0.03, 1.22], 0.4, 0.02, 0.02, 8, 0.9), 0);
    m.flat(inside, torn([0, 0], 2, 0.12, 0.015, 3), 0.002);
    for (const [y, long, lean, wide, seed] of [[0.36, 0.42, 0.33, 0.007, 11], [0.83, 0.52, -0.27, 0.008, 23], [1.34, 0.34, 0.24, 0.005, 31]] as const) m.flat(inside, torn([0.06 * y - 0.03 * Math.sign(lean), y], long, lean, wide, seed), 0.002);
  }),
  /** Two layers, jam, and dust from the ceiling. Nobody was there to eat it. Origin under its middle, on its board. */
  birthdayCake: thing('stand', [0.36, 0.13, 0.36], (m) => {
    m.turn(look('paper', 0xb8a24e, { rough: 0.4, under: 0x8d8168 }), [0, 0, 0], [[0, 0], [0.172, 0], [0.18, 0.003], [0.172, 0.006], [0, 0.006]], 24);
    m.at([0, 0.006, 0], [0, 0, 0], () => { cakePiece(m, 0, Math.PI * 2, true); flourish(m); });
  }),
  /** What is left once it has been cut: one half of it, the board, crumbs, and the knife. */
  birthdayCakeCut: thing('stand', [0.37, 0.13, 0.36], (m) => {
    m.turn(look('paper', 0xb8a24e, { rough: 0.4, under: 0x8d8168 }), [0, 0, 0], [[0, 0], [0.172, 0], [0.18, 0.003], [0.172, 0.006], [0, 0.006]], 24);
    m.at([0, 0.006, 0], [0, 0, 0], () => cakePiece(m, Math.PI, Math.PI * 2));
    for (let i = 0; i < 16; i++) m.ball(i % 4 ? sponge : cream, [0.11 * w(i, 3), 0.008, 0.02 + 0.055 * (1 + w(i))], [0.011, 0.008, 0.009], [i, i, 0], 5, 3);
    m.at([0.06, 0.009, 0.075], [0, 0.35, 0], () => { m.at([0, 0, 0], [-Math.PI / 2, 0, 0], () => m.board(look('metal', 0x9c9d9c, { under: 0xc9c9c5, wear: 0.4 }), [[-0.19, -0.012], [0.02, -0.013], [0.02, 0.013], [-0.15, 0.013], [-0.18, 0.004]], 0.002)); m.box(look('plastic', 0x26231f, { wear: 0.4, under: 0x6a6258 }), [0.075, 0.001, 0], [0.115, 0.014, 0.022], [0, 0, 0], 0.005); m.ball(cream, [-0.12, 0.001, 0.004], [0.09, 0.006, 0.022], [0, 0.1, 0], 7, 3); });
  }),
  /** A sixth of it on a paper plate. */
  cakeSlice: thing('hand', [0.18, 0.13, 0.18], (m) => {
    m.turn(look('paper', 0xc9c4b6, { under: 0x8a8272 }), [0, 0, 0], [[0, 0.001], [0.06, 0.001], [0.074, 0.008], [0.09, 0.013], [0.088, 0.0145], [0.072, 0.0095], [0.058, 0.003], [0, 0.003]], 20);
    m.at([-0.062, 0.003, 0], [0, 0, 0], () => cakePiece(m, -Math.PI / 6, Math.PI / 6));
  }),
  /** The carton of birthday candles that was still waiting to be put on it, one of them already out. */
  cakeCandles: thing('hand', [0.12, 0.02, 0.1], (m) => {
    const card = look('paper', (x) => (Math.abs(x) < 0.012 ? 0xc2b89c : 0x3c5a68), { under: 0xbfb49a });
    m.box(card, [0, 0.001, 0], [0.058, 0.002, 0.075], [0, 0, 0], 0); for (const s of sides) m.box(card, [s * 0.0285, 0.007, 0], [0.0015, 0.013, 0.075], [0, 0, 0], 0); m.box(card, [0, 0.007, 0.0372], [0.058, 0.013, 0.0015], [0, 0, 0], 0); m.box(card, [0, 0.0035, -0.045], [0.056, 0.0015, 0.018], [-0.25, 0, 0], 0);
    const one = (at: Vec3, turn: number, c: number): void => m.at(at, [0, turn, 0], () => { m.rod(look('snow', (_, y) => (Math.sin(y * 420) > 0.3 ? 0xd9cba6 : c), { rough: 0.45 }), [0, 0, 0.032], [0, 0, -0.03], 0.0055, 0.0055, 6); m.rod(line, [0, 0, -0.03], [0.001, 0.001, -0.037], 0.0012, 0.0012, 3); });
    for (let i = 0; i < 6; i++) one([(i - 2.5) * 0.0078, 0.0048 + 0.003 * (i % 2), 0.002 * w(i)], 0.06 * w(i), [0x9a3034, 0x3a6276, 0xb58a30][i % 3]);
    m.rod(look('snow', (_, y) => (Math.sin(y * 420) > 0.3 ? 0xd9cba6 : 0x9a3034), { rough: 0.45 }), [0.026, 0.0165, -0.004], [0.08, 0.003, 0.024], 0.0055, 0.0055, 6); m.rod(line, [0.08, 0.003, 0.024], [0.087, 0.0015, 0.0275], 0.0012, 0.0012, 3);
  }),
  /** A household candle, whole, on a saucer. Its wick is 0.165 m up. */
  nightCandle: thing('hand', [0.09, 0.166, 0.09], (m) => candle(m, 0.148)),
  /** The same after a night. */
  nightCandleBurnt: thing('hand', [0.09, 0.042, 0.09], (m) => candle(m, 0.024)),

  /** An office telephone without its receiver. Origin on the desk, keys towards -z. */
  deskPhone: thing('hand', [0.205, 0.09, 0.235], (m) => {
    // A wedge: low in front, high behind.
    const prof: P2[] = [[-0.112, 0.004], [0.112, 0.004], [0.112, 0.062], [0.098, 0.07], [-0.1, 0.03], [-0.112, 0.022]], slope = 0.199;
    m.at([-0.1, 0, 0], [0, -Math.PI / 2, 0], () => m.board({ ...grey, wear: 0.05 }, prof.map(([z, y]) => [z, y] as P2), 0.2));
    // Everything on top lies on the slope.
    m.at([0, 0.0505, 0], [-slope, Math.PI, 0], () => {
      const on = (x: number, z: number, l: Look, wide: number, deep: number, high = 0.004): void => m.box(l, [x, high / 2, z], [wide, high, deep], [0, 0, 0], 0.0012);
      // Turned by half a circle: -x is the left as one sits in front of it, +z the front.
      for (const z of [-0.076, 0.076]) { m.box(grey, [-0.058, 0.004, z], [0.064, 0.018, 0.044], [0, 0, 0], 0.005); m.box(look('plastic', 0x17181a, { wear: 0.35, under: 0x55565a }), [-0.058, 0.012, z], [0.046, 0.004, 0.03], [0, 0, 0], 0.003); }
      m.box(steel, [-0.058, 0.0145, -0.056], [0.012, 0.01, 0.008], [0, 0, 0], 0.002);
      on(0.038, -0.066, look('plastic', 0x202224), 0.096, 0.042, 0.007); on(0.038, -0.066, look('glass', 0x7a8a78, { glow: 3 }), 0.08, 0.026, 0.0082);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) on(0.012 + c * 0.0185, -0.014 + r * 0.0185, look('plastic', 0xbab5a8, { under: 0x6e685c, wear: r === 3 && c === 1 ? 0.9 : 0.42 }), 0.0135, 0.0125, 0.0058);
      for (let i = 0; i < 5; i++) { on(0.079, -0.02 + i * 0.0185, look('plastic', i === 0 ? 0x8a2a26 : 0x7e8286, { wear: 0.3 }), 0.014, 0.0085, 0.005); }
      on(0.038, 0.074, look('paper', 0xc9c0a6), 0.066, 0.02, 0.0012);
    });
    for (const x of sides) for (const z of sides) m.ball(rubber, [x * 0.08, 0.004, z * 0.09], [0.018, 0.008, 0.018], [0, 0, 0], 6, 4);
  }),
  /** Its receiver. Origin in the middle of the side that lies down; the cord comes out at the end towards -z. */
  phoneReceiver: thing('hand', [0.05, 0.047, 0.215], (m) => {
    const black = look('plastic', 0x34363a, { under: 0x74757a, wear: near([0, 0.035, 0], 0.07, 0.75) });
    m.sheet(black, 14, 12, (u, t) => { const a = -u * Math.PI * 2, z = (t - 0.5) * 0.208, e = Math.abs(t - 0.5) * 2, cup = clamp((e - 0.52) / 0.2), r = (0.0135 + 0.011 * cup) * (t === 0 || t === 1 ? 0 : e > 0.9 ? 0.8 : 1), y = 0.032 - 0.0105 * cup * cup - 0.004 * e; const c = Math.cos(a), s = Math.sin(a); return [r * Math.sign(c) * Math.abs(c) ** 0.7, y + Math.max(-y + 0.001, 0.0135 * Math.sign(s) * Math.abs(s) ** 0.7 * (1 + 0.45 * cup * (s < 0 ? 1.1 : 0.15)) * (t === 0 || t === 1 ? 0 : 1)), z]; }, 'u');
    for (const s of sides) { m.at([0, 0.0012, s * 0.079], [Math.PI, 0, 0], () => { m.disc(look('plastic', 0x1c1d1f), [0, 0, 0], 0.016, 12); for (let i = 0; i < 7; i++) m.disc(look('glass', 0x040404), [i ? 0.008 * Math.cos(i * 1.047) : 0, 0.0004, i ? 0.008 * Math.sin(i * 1.047) : 0], 0.0018, 5); }); }
    m.box(rubber, [0, 0.017, -0.1055], [0.011, 0.009, 0.01], [0, 0, 0], 0.002);
  }),
  /** The cord while the receiver lies in its place. Same origin as the telephone. */
  phoneCord: thing('hand', [0.045, 0.057, 0.143], (m) => coil(m, [0.1, 0.018, 0.03], [0.058, 0.057, -0.111], 0.026, 20)),
  /** To a receiver that lies beside it: `f.at(phone, 0.22, 0, -0.03, yaw)`, turned by 0.5. Same origin as the telephone. */
  phoneCordAside: thing('hand', [0.072, 0.016, 0.154], (m) => coil(m, [0.1, 0.018, 0.03], [0.169, 0.017, -0.122], 0.003, 24, 0.012)),
  /** To one that somebody holds to his ear, 0.72 m away and 0.67 m up. */
  phoneCordLifted: thing('hand', [0.642, 0.586, 0.083], (m) => coil(m, [0.06, 0.02, 0.02], [0.7, 0.6, 0.1], 0.16, 38, 0.01)),

  /** A copier for a whole floor. Its glass is 1.04 m up. Lid, light and paper are things of their own. Front, with the buttons, towards -z. */
  copier: thing('stand', [0.86, 1.08, 0.79], (m) => {
    m.box(shell, [0, 0.36, 0.02], [0.62, 0.6, 0.64], [0, 0, 0], 0.012); m.box(grey, [0, 0.045, 0.02], [0.58, 0.05, 0.6], [0, 0, 0], 0.006);
    for (const x of sides) for (const z of sides) { m.at([x * 0.25, 0.026, 0.02 + z * 0.25], [0, 0, Math.PI / 2], () => m.turn(rubber, [0, -0.012, 0], [[0, 0], [0.024, 0.002], [0.026, 0.012], [0.024, 0.022], [0, 0.024]], 10)); m.box(iron, [x * 0.25, 0.045, 0.02 + z * 0.25], [0.034, 0.03, 0.03]); }
    // Four drawers. The one everybody takes paper from no longer closes.
    for (let i = 0; i < 4; i++) {
      const y = 0.13 + 0.148 * i, out = i === 2 ? 0.035 : 0;
      m.box({ ...pale, wear: near([0, 0.03, -0.02], 0.12, 0.7) }, [0, y, -0.312 - out], [0.6, 0.138, 0.032], [0, out * 0.3, 0], 0.006);
      if (out) { m.box(grey, [0, y - 0.01, -0.28], [0.56, 0.1, 0.09], [0, 0, 0], 0.003); m.box(look('paper', 0xd8d4c6), [0, y + 0.046, -0.285], [0.42, 0.012, 0.08], [0, 0, 0], 0.001); }
      m.box(look('plastic', 0x232426, { wear: 0.5, under: 0x6a6b6e }), [0, y + 0.036, -0.3285 - out], [0.2, 0.028, 0.006], [0, 0, 0], 0.003); m.box(look('paper', 0xc4bda8), [-0.24, y + 0.04, -0.3285 - out], [0.05, 0.022, 0.002], [0, 0, 0], 0);
    }
    // The gap where the copies come out, the column behind it, and the part with the glass.
    m.box(shell, [0, 0.7, 0.03], [0.62, 0.09, 0.62], [0, 0, 0], 0.01); m.box(shell, [0, 0.83, 0.25], [0.62, 0.2, 0.18], [0, 0, 0], 0.008); m.box(shell, [0.25, 0.83, 0.03], [0.12, 0.2, 0.6], [0, 0, 0], 0.01); m.box(look('plastic', 0x1c1d1f), [-0.06, 0.83, 0.158], [0.5, 0.17, 0.006], [0, 0, 0], 0);
    m.box(look('plastic', 0x55585c, { wear: 0.35 }), [-0.06, 0.751, -0.06], [0.48, 0.012, 0.42], [0, 0, 0.05], 0.004); for (let i = 0; i < 6; i++) m.box(grey, [-0.06 - 0.2 + i * 0.08, 0.757 + (i - 2.5) * 0.004, -0.06], [0.006, 0.006, 0.4], [0, 0, 0], 0);
    m.box(shell, [0, 0.98, 0.03], [0.66, 0.11, 0.66], [0, 0, 0], 0.014);
    m.box(look('plastic', 0x505356, { wear: 0.25 }), [0, 1.0335, 0.03], [0.6, 0.007, 0.54], [0, 0, 0], 0.002); m.box(look('glass', 0x18211f), [0.02, 1.0355, 0.02], [0.45, 0.009, 0.32], [0, 0, 0], 0.0015); m.box(look('glass', 0x18211f), [-0.255, 1.0355, 0.02], [0.02, 0.009, 0.32], [0, 0, 0], 0.0015); m.box(look('paper', 0xd2ccba), [0.02, 1.0365, 0.19], [0.45, 0.008, 0.012], [0, 0, 0], 0);
    // Buttons on a sloping desk in front, with the big green one that is worn white.
    m.box(shell, [0.03, 1.005, -0.335], [0.58, 0.05, 0.12], [-0.3, 0, 0], 0.012);
    m.at([0.03, 1.0315, -0.343], [-0.3, 0, 0], () => {
      m.box(grey, [0, 0, 0], [0.55, 0.004, 0.096], [0, 0, 0], 0.001); m.box(look('glass', 0x3b6a72, { glow: 24 }), [0.08, 0.003, 0], [0.13, 0.003, 0.072], [0, 0, 0], 0);
      for (let i = 0; i < 4; i++) m.box(look('glass', i ? 0x9ab4b0 : 0xd8b04a, { glow: 30 }), [0.032 + 0.032 * i, 0.0045, 0.014], [0.024, 0.002, 0.014], [0, 0, 0], 0);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) m.box(look('plastic', 0xa9a598, { wear: 0.4, under: 0x6a665c }), [-0.055 - c * 0.02, 0.004, 0.027 - r * 0.018], [0.014, 0.006, 0.011], [0, 0, 0], 0.0015);
      m.turn(look('plastic', 0x2f7a46, { under: 0xc9d6c4, wear: 0.62 }), [-0.17, 0.001, -0.005], [[0.02, 0], [0.019, 0.007], [0.013, 0.0095], [0, 0.0095]], 14); m.turn(look('plastic', 0x9a332a, { wear: 0.3 }), [-0.218, 0.001, 0.02], [[0.011, 0], [0.01, 0.006], [0, 0.007]], 10); m.box(look('paper', 0xd6c25a, { under: 0xa8964a }), [0.235, 0.0035, 0.004], [0.066, 0.002, 0.066], [0, 0.12, 0], 0);
    });
    // The side tray for odd paper, folded out for ever; air vents; the lead.
    m.box(grey, [0.365, 0.52, 0.02], [0.13, 0.014, 0.34], [0, 0, 0.35], 0.004); m.box(shell, [0.318, 0.5, 0.02], [0.02, 0.1, 0.4], [0, 0, 0], 0.005);
    for (let i = 0; i < 9; i++) m.box(look('plastic', 0x1a1b1c), [-0.3105, 0.42 + i * 0.018, 0.16], [0.003, 0.007, 0.2], [0, 0, 0], 0);
    m.tube(rubber, [[-0.2, 0.12, 0.338], [-0.24, 0.04, 0.38], [-0.32, 0.008, 0.36], [-0.42, 0.006, 0.4]], 0.012, 5, 10);
  }),
  /** The lid. Origin at its hinge: `f.at(copier, 0, 1.045, 0.3, yaw)`. `pitch` 0 is closed, 1.35 is as far as it goes. */
  copierLid: thing('stand', [0.62, 0.105, 0.6], (m) => {
    m.box(shell, [0, 0.034, -0.27], [0.6, 0.05, 0.56], [0, 0, 0], 0.014); m.box(look('paper', 0xd8d4c8, { under: 0x8c867a, wear: 0.15 }), [0, 0.007, -0.27], [0.5, 0.006, 0.42], [0, 0, 0], 0.002);
    m.box(shell, [-0.13, 0.066, -0.27], [0.27, 0.05, 0.5], [0, 0, 0.05], 0.014); m.box(grey, [0.13, 0.062, -0.27], [0.24, 0.008, 0.36], [0, 0, 0.12], 0.003);
    m.box({ ...grey, wear: 0.6 }, [0, 0.026, -0.555], [0.2, 0.02, 0.03], [0, 0, 0], 0.007);
    for (const s of sides) { m.box(iron, [s * 0.2, 0.024, 0.008], [0.06, 0.036, 0.05], [0, 0, 0], 0.006); m.rod(steel, [s * 0.2 - 0.035, 0.008, 0.012], [s * 0.2 + 0.035, 0.008, 0.012], 0.016); }
  }),
  /** The bar of light under the glass. Origin in its middle: moves from x = -0.2 to 0.24 along `f.at(copier, x, 1.041, 0.02, yaw)`. */
  copierBar: thing('hand', [0.18, 0.002, 0.31], (m) => {
    for (const [i, [x, wide, g]] of ([[0, 0.018, 420], [-0.019, 0.02, 90], [0.019, 0.02, 90], [-0.043, 0.028, 26], [0.043, 0.028, 26], [-0.073, 0.034, 7], [0.073, 0.034, 7]] as const).entries()) m.box(look('glass', i ? 0xa8dccf : 0xe2fff4, { glow: g, edge: 0 }), [x, i ? 0 : 0.0003, 0], [wide, 0.0014, 0.31], [0, 0, 0], 0);
  }),
  /** What comes out of it: the seat of somebody's trousers, again. Printed side up, upper edge towards -z. */
  copierSheet: thing('hand', [0.216, 0.005, 0.28], (m) => {
    const lift = (x: number, z: number): number => 0.0015 + 0.0035 * Math.abs(Math.sin(x * 11)) * (0.5 + z * 2);
    m.sheet(look('paper', 0xd3cfc2, { edge: 0 }), 8, 6, (u, t) => { const x = (u - 0.5) * 0.216, z = (0.5 - t) * 0.279; return [x, lift(x, z), z]; });
    const ink = (c: number, x0: number, x1: number, z0: number, z1: number, h: number): void => m.sheet(look('paper', c, { edge: 0, wear: 0.25, under: 0x8a877e }), 5, 3, (u, t) => { const x = mix(x0, x1, u), z = mix(z1, z0, t); return [x, lift(x, z) + h, z]; });
    ink(0x4a4a4a, -0.096, 0.096, -0.105, 0.12, 0.0006); ink(0x242424, -0.096, 0.096, -0.11, -0.09, 0.001); ink(0x1b1b1b, -0.002, 0.002, -0.09, 0.12, 0.001);
    for (const s of sides) { ink(0x686866, s * 0.05 - 0.028, s * 0.05 + 0.028, -0.066, 0.004, 0.001); for (const z of [-0.066, 0.004]) ink(0x1e1e1e, s * 0.05 - 0.028, s * 0.05 + 0.028, z - 0.0012, z + 0.0012, 0.0014); for (const k of sides) ink(0x1e1e1e, s * 0.05 + k * 0.028 - 0.001, s * 0.05 + k * 0.028 + 0.001, -0.066, 0.004, 0.0014); }
  }),

  /** Still on the timer somebody set in December. Its bumper is in front, towards -z. */
  sweepRobot: thing('hand', [0.35, 0.1, 0.35], (m) => {
    m.turn(look('plastic', 0x2c2e31, { under: 0x6b6d70, wear: 0.12 }), [0, 0, 0], [[0, 0.012], [0.15, 0.012], [0.166, 0.018], [0.17, 0.03], [0.17, 0.066], [0.163, 0.076], [0.15, 0.079], [0, 0.081]], 30);
    // Dust lies on it wherever nobody has put a finger.
    m.sheet(look('plastic', 0x8f8b82, { under: 0x35373a, wear: near([0.02, 0.081, -0.07], 0.07, 1) }), 20, 2, (u, t) => { const a = -u * Math.PI * 2, r = mix(0.146, 0.05, t); return [r * Math.cos(a), 0.0806 + 0.001 * t, r * Math.sin(a)]; }, 'u');
    m.sheet(look('rubber', 0x17181a, { under: 0x8a8780, wear: 0.4 }), 18, 3, (u, t) => { const a = -u * Math.PI - 0.0, r = [0.171, 0.1755, 0.1755, 0.171][Math.round(t * 3)]; return [r * Math.cos(a), [0.02, 0.026, 0.06, 0.066][Math.round(t * 3)], r * Math.sin(a)]; });
    m.turn(look('plastic', 0x1d1e20, { wear: 0.2 }), [0, 0.08, 0.05], [[0.04, 0], [0.04, 0.012], [0.037, 0.0185], [0.03, 0.02], [0, 0.02]], 18); m.sheet(look('glass', 0x0a0c0d), 18, 1, (u, t) => { const a = -u * Math.PI * 2; return [0.0407 * Math.cos(a), mix(0.0835, 0.0905, t), 0.05 + 0.0407 * Math.sin(a)]; }, 'u');
    for (const [x, r, c] of [[0, 0.015, 0x9fb6c4], [-0.036, 0.009, 0x7f8286], [0.036, 0.009, 0x7f8286]] as const) m.turn(look('plastic', c, { wear: 0.4 }), [x, 0.0805, -0.076], [[r, 0], [r * 0.93, 0.003], [0, 0.0035]], 12);
    for (const s of sides) { m.box(rubber, [s * 0.112, 0.022, 0.01], [0.022, 0.044, 0.066], [0, 0, 0], 0.008); }
    m.ball(rubber, [0, 0.013, -0.12], [0.026, 0.026, 0.026], [0, 0, 0], 8, 5);
    // The little broom at the corner, and what has wound itself round it.
    m.rod(grey, [0.11, 0.003, -0.105], [0.11, 0.016, -0.105], 0.016); for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) { const a = i * 2.094 + 0.4 + (k - 1.5) * 0.11; m.rod(look('cloth', 0xb9b3a4, { edge: 0 }), [0.11, 0.006, -0.105], [0.11 + 0.075 * Math.cos(a), 0.0015, -0.105 + 0.075 * Math.sin(a) * 0.9], 0.0022, 0.0014, 3); }
    m.ball(look('cloth', 0x8b867c, { edge: 0 }), [0.125, 0.006, -0.095], [0.04, 0.012, 0.03], [0, 0.6, 0], 7, 4, (x, _, z) => 1 + 0.25 * Math.sin(x * 9 + z * 7));
  }),

  /** Brass, a pound and a half, with a steel point. Origin where the line goes in; it hangs below. */
  plumbBob: thing('hand', [0.042, 0.135, 0.042], (m) => bob(m, 0)),
  /** The bob on 2.94 m of mason's line. Origin at the nail; `roll` and `pitch` let it swing. */
  plumbLine: thing('hand', [0.042, 2.985, 0.042], (m) => { m.rod(line, [0, 0, 0], [0, -2.85, 0], 0.0028, 0.0028, 4); for (let i = 0; i < 3; i++) m.ball(line, [0, -2.846 + 0.006 * i, 0], [0.008, 0.006, 0.008], [0, i, 0], 5, 3); bob(m, -2.85); }),
  /** The nail it hangs from, in a block that somebody has wedged under the ceiling, with a turn of line left on it. Origin at the nail. */
  plumbNail: thing('hand', [0.18, 0.11, 0.08], (m) => {
    m.box(deal, [0, 0.055, 0.004], [0.18, 0.045, 0.07], [0, 0.05, 0.02], 0.004); m.box(look('wood', 0xa98a5e), [0.03, 0.084, 0.002], [0.1, 0.016, 0.05], [0, 0.1, 0.07], 0.002);
    m.rod(iron, [0.002, 0.036, 0], [0, -0.01, 0], 0.005, 0.0045, 5); m.ball(iron, [0, -0.0105, 0], [0.012, 0.005, 0.012], [0, 0, 0], 7, 3); for (let i = 0; i < 3; i++) m.ball(line, [0, 0.002 + i * 0.003, 0], [0.011, 0.0045, 0.011], [0, i, 0], 6, 3);
    m.tube(line, [[0.004, 0.004, 0], [0.03, 0.006, -0.012], [0.05, -0.012, -0.006], [0.047, -0.02, 0]], 0.0026, 3, 8);
  }),
  /** Somebody of the army has been laid on his own cloak, and half of it over him. The floor he lies on is y = 0, his middle the origin, his head towards +z; there one corner of the cloth goes over an edge, to whoever pulls at it. */
  laidCloak: thing('stand', [1.02, 0.38, 2.33], laidCloak),
  cloakCorner: thing('stand', [0.9, 0.1, 0.9], cloakCorner),
  /** A tenth of a metre of chalk on a floor. It does not shine. Origin in its middle. */
  chalkTick: thing('hand', [0.12, 0.002, 0.013], (m) => chalk(m, 0.12, 0.012, 1)),

  /** Two and a half metres of deck for one man and his bucket. Origin in the middle of the deck; the open side, towards the glass, is -z. */
  windowCradle: thing('stand', [2.62, 1.52, 0.68], (m) => {
    const alu = look('metal', 0x9b9d9d, { under: 0xcbcbc8, wear: 0.25, rough: 0.45 }), board = (i: number): Look => ({ ...deal, wear: near([i * 0.1, 0.02, 0], 0.7, 0.75), under: 0x6b563c });
    for (let i = 0; i < 4; i++) m.box(board(i - 1.5), [0, -0.018, (i - 1.5) * 0.15], [2.44, 0.034, 0.142], [0, 0.002 * w(i), 0], 0.004);
    for (const x of [-1.1, 0, 1.1]) m.box(alu, [x, -0.055, 0], [0.05, 0.04, 0.62], [0, 0, 0], 0.005);
    for (const z of [-0.31, 0.31]) m.box(alu, [0, -0.045, z], [2.5, 0.06, 0.03], [0, 0, 0], 0.005);
    // Toe boards, the knee rail towards the glass, and two rails behind his back.
    m.box(look('lacquer', 0xb58a2c, { under: 0x8f8f8c, underMetal: 1, wear: 0.35 }), [0, 0.07, 0.315], [2.46, 0.13, 0.014], [0, 0, 0], 0.003); m.box(look('lacquer', 0xb58a2c, { under: 0x8f8f8c, underMetal: 1, wear: 0.35 }), [0, 0.04, -0.315], [2.46, 0.07, 0.014], [0, 0, 0], 0.003);
    for (const [y, z] of [[0.52, 0.315], [1.02, 0.315], [0.68, -0.315]]) m.rod({ ...alu, wear: y > 0.6 ? 0.75 : 0.3 }, [-1.25, y, z], [1.25, y, z], 0.036, 0.036, 8);
    for (const x of [-1.24, -0.42, 0.42, 1.24]) { m.rod(alu, [x, -0.05, 0.315], [x, 1.03, 0.315], 0.032); if (Math.abs(x) > 1) m.rod(alu, [x, -0.05, -0.315], [x, 0.69, -0.315], 0.032); }
    // The end frames the ropes hold, each with its block.
    for (const s of sides) {
      m.tube(look('lacquer', 0x8a2f28, { under: 0x8f8f8c, underMetal: 1, wear: 0.4 }), [[s * 1.27, -0.07, -0.3], [s * 1.27, 0.6, -0.27], [s * 1.27, 1.24, -0.13], [s * 1.27, 1.33, 0], [s * 1.27, 1.24, 0.13], [s * 1.27, 0.6, 0.29], [s * 1.27, -0.07, 0.3]], 0.034, 7, 24);
      m.box(iron, [s * 1.27, 1.375, 0], [0.03, 0.12, 0.06], [0, 0, 0], 0.006); m.at([s * 1.27, 1.41, 0], [0, 0, Math.PI / 2], () => m.turn({ ...steel, wear: 0.6 }, [0, -0.012, 0], [[0, 0], [0.042, 0.001], [0.032, 0.012], [0.042, 0.023], [0, 0.024]], 12));
      m.tube(iron, [[s * 1.27, 1.42, -0.012], [s * 1.27, 1.455, -0.02], [s * 1.27, 1.445, 0.018], [s * 1.27, 1.41, 0.012]], 0.012, 5, 9);
      // A cleat with the tail of the rope made fast on it, by a man who checks it every time.
      m.box(deal, [s * 1.24, 0.82, 0.29], [0.035, 0.2, 0.03], [0, 0, 0], 0.006); for (let i = 0; i < 4; i++) m.tube(rope, [[s * 1.24 - 0.03, 0.78 + i * 0.026, 0.27], [s * 1.24, 0.79 + i * 0.026, 0.262], [s * 1.24 + 0.03, 0.8 + i * 0.026, 0.27], [s * 1.24, 0.79 + i * 0.026, 0.316]], 0.018, 5, 9, true);
    }
    for (const x of [-1.24, 1.24]) m.ball(rubber, [x, -0.02, -0.33], [0.09, 0.09, 0.05], [0, 0, 0], 8, 5);
  }),
  /** The two ropes, 3 m from its blocks up to the sill they are hooked to. The cradle's origin; both falls are drawn, and the hooks. */
  cradleRopes: thing('stand', [2.574, 3.782, 0.426], (m) => {
    for (const s of sides) {
      for (const z of sides) m.tube(rope, [[s * 1.27, 1.41, z * 0.041], [s * 1.27 + 0.004, 2.4, z * 0.036], [s * 1.27, 3.4, z * 0.03], [s * 1.27, 4.36, z * 0.024]], 0.016, 5, 6);
      m.at([s * 1.27, 4.38, 0], [0, 0, Math.PI / 2], () => m.turn(steel, [0, -0.012, 0], [[0, 0], [0.036, 0.001], [0.027, 0.012], [0.036, 0.023], [0, 0.024]], 12)); m.box(iron, [s * 1.27, 4.42, 0], [0.034, 0.12, 0.05], [0, 0, 0], 0.006);
      m.tube(iron, [[s * 1.27, 4.46, 0], [s * 1.27, 4.55, -0.01], [s * 1.27, 4.64, -0.05], [s * 1.27, 4.61, -0.12], [s * 1.27, 4.53, -0.12]], 0.018, 6, 12);
      m.tube(rope, [[s * 1.27, 1.41, 0.045], [s * 1.275, 1.15, 0.2], [s * 1.262, 0.93, 0.27], [s * 1.24, 0.87, 0.285]], 0.016, 5, 8);
    }
  }),
  /** Brass and rubber, 0.36 m wide, on a short handle. Origin at the hand; the blade is up and towards -z. */
  squeegee: thing('hand', [0.36, 0.23, 0.05], (m) => {
    m.rod({ ...look('wood', 0x7d5a38), under: 0x3a2c20, wear: 0.7 }, [0, -0.07, 0], [0, 0.075, -0.006], 0.03, 0.024, 8); m.box(brass, [0, 0.09, -0.01], [0.034, 0.07, 0.016], [-0.15, 0, 0], 0.004); m.box(brass, [0, 0.128, -0.018], [0.355, 0.018, 0.012], [-0.4, 0, 0], 0.003); m.box({ ...rubber, edge: 0.8 }, [0, 0.1455, -0.0255], [0.36, 0.026, 0.004], [-0.4, 0, 0], 0.001);
  }),
};
function flourish(m: Make): void {
  const wine = look('snow', 0x6d1a20, { rough: 0.55 });
  // Not a word any more: the ceiling has come down on it.
  m.tube(wine, Array.from({ length: 13 }, (_, i): Vec3 => [-0.07 + i * 0.0115, 0.112, -0.012 + 0.018 * Math.sin(i * 2.1)]), 0.006, 4, 40); m.tube(wine, Array.from({ length: 7 }, (_, i): Vec3 => [-0.05 + i * 0.016, 0.1115, 0.045 + 0.007 * Math.sin(i * 1.4)]), 0.005, 4, 16);
  for (let i = 0; i < 5; i++) m.box(look('earth', 0x8d8a83), [0.085 * w(i, 3), 0.113, 0.07 * w(i, 7)], [0.02 + 0.008 * w(i), 0.007, 0.016], [0.2 * w(i), i, 0.15], 0.002);
}
function candle(m: Make, high: number): void {
  const wax = look('snow', 0xd6cbb0, { rough: 0.45 }), foot = 0.006;
  m.turn(look('lacquer', 0xc9c3b4, { under: 0x9a4a3a }), [0, 0, 0], [[0, 0.001], [0.024, 0.001], [0.044, 0.01], [0.043, 0.0115], [0.024, 0.004], [0, 0.0035]], 16);
  const flat = high < 0.05;
  m.turn(wax, [0, 0.003, 0], flat ? [[0.026, 0], [0.018, 0.006], [0.013, 0.012], [0.012, high], [0.006, high - 0.004], [0, high - 0.005]] : [[0.017, 0], [0.0125, 0.006], [0.0115, high * 0.6], [0.011, high], [0.004, high + foot], [0, high + foot]], 10);
  for (let i = 0; i < 4; i++) { const h = Math.min(high * 0.7, 0.014 + 0.02 * Math.abs(w(i))), a = i * 1.7; m.ball(wax, [0.0125 * Math.cos(a), (flat ? 0.022 : high) - h / 2, 0.0125 * Math.sin(a)], [0.008, h, 0.008], [0, 0, 0], 5, 4); }
  m.rod(look('cloth', 0x15100c, { edge: 0 }), [0, high - 0.003, 0], [0.002, high + 0.017, 0.001], 0.0022, 0.0018, 4);
}
function bob(m: Make, y: number): void {
  m.turn(brass, [0, y, 0], [[0, -0.112], [0.0065, -0.111], [0.013, -0.082], [0.0195, -0.05], [0.021, -0.036], [0.019, -0.026], [0.011, -0.021], [0.0095, -0.016], [0.012, -0.012], [0.0125, -0.004], [0.005, 0], [0, 0]], 14);
  m.turn({ ...steel, wear: 0.6 }, [0, y, 0], [[0, -0.135], [0.0062, -0.111]], 8);
}
