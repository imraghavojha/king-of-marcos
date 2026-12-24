import type { Vec3 } from '../../../shared/types.ts';
import { look, mix, near, sides, thing, w, type Look, type Make, type P2 } from './make.ts';

// Mission 6, in and under a basketball hall. A treadmill that forty people a day have held on to for years, a ball
// that has been outside, and the head of a mascot. The treadmill's name and its keys are invented.

const frame = look('lacquer', 0x55585a, { under: 0x9a9a96, underMetal: 1 }), dark = look('plastic', 0x1d1f21, { under: 0x55565a }), chrome = look('metal', 0x8d9092, { rough: 0.25 }), foam = look('rubber', 0x232324, { under: 0x5c5a54, wear: 0.25 });
const orange = look('leather', (x, y, z) => (Math.sin(x * 41 + z * 17) * Math.sin(y * 37 + x * 9) > 0.7 ? 0x8a4420 : 0xa9582a), { rough: 0.62, under: 0xb98a5e, edge: 0 }), seam = look('rubber', 0x1c1713, { edge: 0 });

/** Two great circles and two that bend away, as on every ball. */
function seams(m: Make, r: number, d: number, n: number, l: Look = seam, corners = 4): void {
  const ring = (f: (a: number) => Vec3): void => m.tube(l, Array.from({ length: n }, (_, i): Vec3 => { const p = f((i / n) * Math.PI * 2), k = r / Math.hypot(...p); return [p[0] * k, p[1] * k, p[2] * k]; }), d, corners, n, true);
  ring((a) => [Math.cos(a), Math.sin(a), 0]); ring((a) => [Math.cos(a), 0, Math.sin(a)]);
  for (const s of sides) ring((a) => [s * (0.72 - 0.26 * Math.cos(2 * a)), 0.75 * Math.sin(a), 0.75 * Math.cos(a)]);
}
const FIGURES = [0x77, 0x24, 0x5d, 0x6d, 0x2e, 0x6b, 0x7b, 0x25, 0x7f, 0x6f];
/** Seven bars, 0.6 as wide as high, foot of the figure at x, y. */
function figures(m: Make, text: string, x: number, y: number, high: number, l: Look): void {
  const wide = high * 0.52, d = high * 0.13;
  for (const ch of text) {
    if (ch === '.' || ch === ':') { for (const k of ch === '.' ? [0] : [0.3, 0.7]) m.flat(l, [[x, y + k * high], [x + d, y + k * high], [x + d, y + k * high + d], [x, y + k * high + d]], 0); x += d * 2; continue; }
    const on = FIGURES[Number(ch)], bar = (k: number, a: P2, b: P2): void => { if (!(on & (1 << k))) return; const h = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]), o = d / 2, g = d * 0.55; m.flat(l, h ? [[a[0] + g, a[1] - o], [b[0] - g, b[1] - o], [b[0] - g, b[1] + o], [a[0] + g, a[1] + o]] : [[a[0] - o, a[1] + g], [a[0] + o, a[1] + g], [b[0] + o, b[1] - g], [b[0] - o, b[1] - g]], 0); };
    const X = x + wide, h = y + high / 2, Y = y + high;
    // Top, upper left, upper right, middle, lower left, lower right, foot.
    bar(0, [x, Y], [X, Y]); bar(1, [x, h], [x, Y]); bar(2, [X, h], [X, Y]); bar(3, [x, h], [X, h]); bar(4, [x, y], [x, h]); bar(5, [X, y], [X, h]); bar(6, [x, y], [X, y]); x += wide + d * 2.2;
  }
}
/** On the console: x to the right for whoever walks, y up along it, z out of it. */
const console_ = (m: Make, draw: () => void): void => m.at([0, 1.27, -0.74], [-0.62, 0, 0], draw);

export const sport = {
  /** 2.05 m long. The belt is 0.16 m up, 0.52 m wide, from z -0.6 to 0.94. Whoever walks on it looks towards -z, at the console. */
  treadmill: thing('stand', [0.9, 1.46, 2.06], (m) => {
    // Deck with its two steps, worn by forty people a day who got on and off beside the belt.
    m.box(dark, [0, 0.105, 0.17], [0.62, 0.07, 1.6], [0, 0, 0], 0.004); for (const z of [-0.85, 0.85]) for (const s of sides) m.rod(foam, [s * 0.33, 0, z], [s * 0.33, 0.07, z], 0.06, 0.05, 8);
    for (const s of sides) { m.box(frame, [s * 0.345, 0.115, 0.0], [0.13, 0.1, 2.0], [0, 0, 0], 0.012); m.box({ ...foam, wear: near([s * 0.345, 0.17, 0.35], 0.45, 0.8) }, [s * 0.345, 0.168, 0.12], [0.1, 0.008, 1.62], [0, 0, 0], 0.003); for (let i = 0; i < 9; i++) m.box(look('rubber', 0x121212, { wear: 0.4 }), [s * 0.345, 0.1725, -0.56 + i * 0.17], [0.08, 0.004, 0.012], [0, 0, 0], 0); m.box(dark, [s * 0.345, 0.11, 0.985], [0.142, 0.115, 0.07], [0, 0, 0], 0.016); }
    // The belt: paler where feet go, which is not in its middle. It turns round a roller behind.
    m.sheet(look('rubber', (x) => (Math.abs(Math.abs(x) - 0.245) < 0.02 ? 0x3a3a38 : 0x1b1b1c), { edge: 0, under: 0x56544f, wear: (x, _, z) => 0.75 * Math.exp(-(((Math.abs(x + 0.02) - 0.1) / 0.08) ** 2)) * Math.exp(-(((z - 0.25) / 0.5) ** 2)) }), 14, 14, (u, t) => { const s = mix(0, 1.66, t), x = mix(-0.26, 0.26, u); return s < 0.12 ? [x, 0.13 + 0.03 * Math.sin((s / 0.12) * Math.PI / 2 * 1.0) , 0.94 + 0.03 * Math.cos((s / 0.12) * Math.PI / 2)] : [x, 0.16, 0.94 - (s - 0.12)]; }); m.rod(chrome, [-0.275, 0.125, 0.942], [0.275, 0.125, 0.942], 0.055, 0.055, 10);
    // Over the motor, with a warning that nobody has read and a dent from a dumb-bell.
    m.at([0, 0, -0.6], [0, 0, 0], () => m.board(look('plastic', 0x34383b, { under: 0x6a6c6c, wear: 0.05 }), [[-0.41, 0.075], [0.41, 0.075], [0.41, 0.2], [0.35, 0.26], [-0.35, 0.26], [-0.41, 0.2]], 0.44, { round: 0.018 }));
    m.at([0.18, 0.2605, -0.8], [-Math.PI / 2, 0, 0], () => { m.flat(look('paper', 0xa8882c, { wear: 0.3, under: 0x4a4c4c }), [[-0.05, -0.025], [0.05, -0.025], [0.05, 0.025], [-0.05, 0.025]], 0.0004); for (let i = 0; i < 3; i++) m.flat(look('paper', 0x1c1a16), [[-0.04, 0.008 - i * 0.01], [0.04 - 0.02 * (i % 2), 0.008 - i * 0.01], [0.04 - 0.02 * (i % 2), 0.012 - i * 0.01], [-0.04, 0.012 - i * 0.01]], 0.0009); });
    // Posts, and rails whose foam is gone where hands hold on.
    for (const s of sides) {
      m.tube(frame, [[s * 0.4, 0.08, -0.86], [s * 0.405, 0.6, -0.84], [s * 0.4, 1.0, -0.79], [s * 0.37, 1.23, -0.74]], 0.058, 8, 10); m.box(frame, [s * 0.402, 0.12, -0.86], [0.085, 0.11, 0.13], [0, 0, 0], 0.01);
      m.tube({ ...foam, wear: near([s * 0.4, 0.96, -0.36], 0.2, 0.95) }, [[s * 0.4, 0.99, -0.79], [s * 0.405, 0.985, -0.6], [s * 0.4, 0.96, -0.36], [s * 0.395, 0.95, -0.2]], 0.042, 8, 9); m.ball(dark, [s * 0.395, 0.95, -0.195], [0.05, 0.05, 0.03], [0, 0, 0], 9, 5);
    }
    m.tube({ ...foam, wear: near([0.1, 1.1, -0.6], 0.25, 0.7) }, [[-0.385, 1.12, -0.765], [-0.3, 1.11, -0.64], [-0.12, 1.1, -0.6], [0.12, 1.1, -0.6], [0.3, 1.11, -0.64], [0.385, 1.12, -0.765]], 0.036, 7, 15);
    console_(m, () => {
      m.board(look('plastic', 0x2b2e31, { under: 0x696b6b, wear: 0.06 }), [[-0.38, -0.12], [-0.3, -0.16], [0.3, -0.16], [0.38, -0.12], [0.4, 0.1], [0.3, 0.2], [-0.3, 0.2], [-0.4, 0.1]], 0.06, { round: 0.012 });
      m.board(look('plastic', 0x7c8486, { under: 0x3c4043, wear: near([0, -0.09, 0], 0.16, 0.5) }), [[-0.25, -0.135], [0.25, -0.135], [0.27, 0.165], [-0.27, 0.165]], 0.006, { round: 0.002 });
      // Two windows, the left one for miles.
      m.at([0, 0, 0.0065], [0, 0, 0], () => { m.box(look('glass', 0x07090a), [-0.105, 0.09, 0], [0.24, 0.1, 0.004], [0, 0, 0], 0.0015); m.box(look('glass', 0x07090a), [0.135, 0.09, 0], [0.2, 0.1, 0.004], [0, 0, 0], 0.0015); });
      const key = (x: number, y: number, c: number, wide: number, high: number, wear: number): void => m.box(look('plastic', c, { under: 0xb9b3a4, wear }), [x, y, 0.008], [wide, high, 0.008], [0, 0, 0], 0.003);
      key(-0.12, -0.02, 0x2f6b3c, 0.09, 0.05, 0.35); key(0.12, -0.02, 0x8f2a24, 0.09, 0.05, 0.6); for (const [x, c] of [[-0.19, 0x3d5566], [0.19, 0x3d5566]]) for (const y of [-0.075, -0.108]) key(x, y, c, 0.045, 0.024, 0.55); for (let i = 0; i < 6; i++) key(-0.1 + i * 0.04, -0.092, 0x4a4e50, 0.03, 0.03, 0.2 + 0.1 * (i % 3));
      // Two hollows for bottles, one with a towel's corner in it, and the red cord that stops everything.
      for (const s of sides) m.at([s * 0.33, -0.02, 0.0], [0, 0, 0], () => { m.turn(dark, [0, 0, 0], [[0, 0.001], [0.036, 0.001]], 12, [Math.PI / 2, 0, 0]); m.tube(look('plastic', 0x4a4e50, { wear: 0.3 }), Array.from({ length: 10 }, (_, i): Vec3 => [0.038 * Math.cos(i * 0.628), 0.038 * Math.sin(i * 0.628), 0.002]), 0.01, 4, 16, true); });
      m.box(look('plastic', 0x9a2620, { wear: 0.4 }), [0, -0.125, 0.012], [0.03, 0.018, 0.024], [0, 0, 0], 0.004); m.tube(look('cloth', 0x8a2a24, { edge: 0 }), [[0, -0.13, 0.022], [0.02, -0.2, 0.05], [0.07, -0.3, 0.04], [0.1, -0.36, 0.0], [0.13, -0.3, 0.03]], 0.005, 5, 14); m.box(dark, [0.132, -0.29, 0.032], [0.014, 0.036, 0.012], [0, 0, 0.3], 0.003);
    });
  }),
  /** What is printed on the belt, four times, 0.36 m apart. Put at the treadmill and moved from 0 to 0.36 m towards +z, then again from 0. */
  treadMarks: thing('stand', [0.34, 0.002, 1.16], (m) => {
    const white = look('paper', 0x9d9a90, { under: 0x2a2a2a, wear: 0.5, edge: 0 });
    for (let i = 0; i < 4; i++) m.at([0, 0.1612, -0.56 + i * 0.36], [-Math.PI / 2, 0, 0], () => { m.flat(white, [[-0.17, -0.012], [0.17, -0.012], [0.17, 0.006], [-0.17, 0.006]], 0); m.flat(white, [[-0.03, 0.02], [0, 0.05], [0.03, 0.02], [0, 0.032]], 0); });
  }),
  /** The lit figures on its console, on the way. The treadmill's own place. */
  treadFigures: thing('hand', [0.41, 0.06, 0.05], (m) => console_(m, () => { const l = look('glass', 0x8dffa8, { glow: 60, edge: 0 }); m.at([0, 0, 0.0092], [0, 0, 0], () => { figures(m, '25.9', -0.2, 0.058, 0.064, l); figures(m, '8:14', 0.062, 0.066, 0.048, l); }); })),
  /** The same when he has arrived: a marathon. */
  treadFiguresDone: thing('hand', [0.41, 0.06, 0.05], (m) => console_(m, () => { const l = look('glass', 0xff6a3c, { glow: 60, edge: 0 }); m.at([0, 0, 0.0092], [0, 0, 0], () => { figures(m, '26.2', -0.2, 0.058, 0.064, l); figures(m, '0:00', 0.062, 0.066, 0.048, l); }); })),

  /** 0.24 m, played outside until its pebbles were gone on one side. Origin in its middle. */
  basketball: thing('hand', [0.244, 0.244, 0.244], (m) => { m.ball({ ...orange, wear: near([0.09, -0.05, 0.06], 0.11, 0.8) }, [0, 0, 0], [0.241, 0.241, 0.241], [0, 0, 0], 22, 13); seams(m, 0.1185, 0.007, 22); m.rod(seam, [0.03, 0.03, -0.112], [0.0305, 0.0305, -0.1145], 0.008, 0.007, 6); }),
  /** The same ball with a third of the triangles, for a cage full of them. */
  basketballPlain: thing('hand', [0.243, 0.243, 0.243], (m) => { m.ball({ ...orange, wear: near([0.09, -0.05, 0.06], 0.11, 0.8) }, [0, 0, 0], [0.241, 0.241, 0.241], [0, 0, 0], 14, 8); seams(m, 0.1175, 0.008, 12, seam, 3); }),
  /** Thirty kilos: a knurled bar, two heads, paint gone where they knock together. Origin underneath. */
  dumbbell: thing('hand', [0.4, 0.17, 0.17], (m) => {
    const head = look('rubber', (x, y, z) => (Math.sin(x * 60 + y * 20) * Math.sin(z * 50) > 0.6 ? 0x2c2c2b : 0x1c1d1e), { under: 0x6c6a64, wear: 0.12, edge: 0.8 });
    m.at([0, 0.085, 0], [0, 0, -Math.PI / 2], () => {
      for (const s of sides) { const p: P2[] = [[0.013, 0.068], [0.03, 0.068], [0.078, 0.07], [0.085, 0.08], [0.085, 0.185], [0.078, 0.196], [0.05, 0.198], [0.045, 0.194], [0, 0.194]]; m.turn(head, [0, 0, 0], s > 0 ? p : p.map(([r, y]): P2 => [r, -y]).reverse(), 18); m.turn(look('paper', 0xb4aa92, { wear: 0.4, under: 0x2c2c2b }), [0, 0, 0], s > 0 ? [[0.036, 0.1948], [0.024, 0.1948]] : [[0.024, -0.1948], [0.036, -0.1948]], 18); }
      m.turn({ ...chrome, wear: near([0, 0, 0], 0.07, 0.5), under: 0x5a5148 }, [0, 0, 0], [[0.015, -0.075], [0.0175, -0.03], [0.0185, 0], [0.0175, 0.03], [0.015, 0.075]], 12);
    });
  }),
  /** The head of the hall's mascot: a ball of foam and cloth, half a metre across, with a grin sewn on and a hole for the neck. Origin in its middle, face towards -z. */
  mascotHead: thing('stand', [0.57, 0.565, 0.58], (m) => {
    const cloth = look('cloth', (x, y, z) => (Math.sin(x * 21 + z * 7) * Math.sin(y * 17 + x * 5) > 0.72 ? 0x8f4a22 : y < -0.19 ? 0x8a4a28 : 0xb0602c), { edge: 0, under: 0xc79a72, wear: (x, y, z) => 0.5 * near([0.2, -0.1, -0.12], 0.13)(x, y, z) + 0.5 * near([-0.22, -0.08, -0.1], 0.13)(x, y, z) });
    // Open below, where it has been pulled over a head four hundred times.
    m.sheet(cloth, 30, 16, (u, t) => { const a = -u * Math.PI * 2, b = mix(-1.02, Math.PI / 2, t), k = 1 + 0.008 * Math.sin(a * 5 + t * 9) - 0.03 * Math.exp(-(((b - 0.9) / 0.25) ** 2) - ((Math.cos(a) - 0.7) / 0.3) ** 2); return [0.28 * k * Math.cos(b) * Math.cos(a), 0.28 * k * Math.sin(b), 0.28 * k * Math.cos(b) * Math.sin(a)]; }, 'u');
    m.sheet(look('rubber', 0x3a3428, { edge: 0 }), 20, 8, (u, t) => { const a = u * Math.PI * 2, b = mix(-1.02, Math.PI / 2, t); return [0.262 * Math.cos(b) * Math.cos(a), 0.262 * Math.sin(b) - (t ? 0 : 0.015), 0.262 * Math.cos(b) * Math.sin(a)]; }, 'u');
    m.tube(look('cloth', 0x2a2522, { edge: 0, wear: 0.35, under: 0x7a6a58 }), Array.from({ length: 16 }, (_, i): Vec3 => [0.143 * Math.cos(i * 0.3927), -0.24, 0.143 * Math.sin(i * 0.3927)]), 0.026, 6, 30, true);
    seams(m, 0.2815, 0.013, 30, look('cloth', 0x1d1815, { edge: 0, wear: 0.15, under: 0x6a5648 }));
    // Felt on the round of it. x to the right for whoever looks at him.
    const on = (x: number, y: number, out: number): Vec3 => { const k = 0.2815 + out, X = -x, d = Math.sqrt(Math.max(0, k * k - x * x - y * y)); return [X, y, -d]; };
    const patch = (l: Look, n: number, k: number, out: number, f: (u: number, t: number) => P2): void => m.sheet(l, n, k, (u, t) => { const [x, y] = f(u, t); return on(x, y, out); });
    for (const s of sides) {
      patch(look('cloth', 0xc9c2b0, { edge: 0, under: 0x9a8a72, wear: 0.2 }), 18, 2, 0.007, (u, t) => { const a = u * Math.PI * 2; return [s * 0.085 + 0.05 * t * Math.cos(a), 0.07 + 0.066 * t * Math.sin(a)]; });
      // He sees through these. Black gauze.
      patch(look('cloth', 0x0f0f10, { edge: 0 }), 14, 2, 0.0095, (u, t) => { const a = u * Math.PI * 2; return [s * 0.076 + 0.026 * t * Math.cos(a), 0.055 + 0.037 * t * Math.sin(a)]; });
      m.tube(look('cloth', 0x1d1815, { edge: 0 }), Array.from({ length: 5 }, (_, i) => on(s * (0.045 + 0.022 * i), 0.15 + 0.013 * Math.sin(i * 0.8) + 0.004 * i * s, 0.004)), 0.014, 5, 8);
    }
    patch(look('cloth', 0x24110f, { edge: 0 }), 22, 3, 0.007, (u, t) => { const x = mix(-0.155, 0.155, u), k = 1 - (x / 0.155) ** 2; return [x, -0.055 - 0.035 * k - 0.075 * k * (1 - t)]; });
    patch(look('cloth', 0xcfc8b6, { edge: 0, under: 0x8c7a60, wear: 0.25 }), 22, 1, 0.0095, (u, t) => { const x = mix(-0.14, 0.14, u), k = 1 - (x / 0.155) ** 2; return [x, -0.058 - 0.035 * k - 0.026 * k * (1 - t)]; });
    // One stitch of the grin has gone, and the patch where he fell down the stairs.
    for (let i = 0; i < 7; i++) if (i !== 4) m.rod(look('cloth', 0xb9a98a, { edge: 0 }), on(-0.12 + 0.04 * i, -0.058 - 0.11 * (1 - ((-0.12 + 0.04 * i) / 0.155) ** 2), 0.007), on(-0.12 + 0.04 * i + 0.006, -0.075 - 0.11 * (1 - ((-0.12 + 0.04 * i) / 0.155) ** 2), 0.0035), 0.004, 0.004, 4);
    m.at([0.19, 0.16, 0.139], [-0.6, 0.94, 0.2], () => { m.board(look('cloth', 0x6a5a34, { edge: 0 }), [[-0.05, -0.04], [0.045, -0.045], [0.05, 0.035], [-0.04, 0.045]], 0.014, { round: 0.002 }); });
  }),
  /** Tin, chewed at the rim, with water in it. */
  dogBowl: thing('hand', [0.24, 0.063, 0.24], (m) => {
    const tin = look('metal', 0x7d7f7e, { wear: 0.3 }), red = look('lacquer', 0x7a2420, { under: 0x9a9a96, underMetal: 1, wear: 0.25 });
    m.turn(red, [0, 0, 0], [[0.108, 0], [0.12, 0.004], [0.104, 0.05], [0.1, 0.06]], 20); m.turn(tin, [0, 0, 0], [[0.1, 0.06], [0.096, 0.061], [0.086, 0.05], [0.075, 0.015], [0, 0.013]], 20); m.disc(look('glass', 0x4c5650, { rough: 0.05 }), [0, 0.036, 0], 0.0815, 20);
    m.tube({ ...tin, wear: 0.6 }, Array.from({ length: 14 }, (_, i): Vec3 => [0.099 * Math.cos(i * 0.4488), 0.0605 - 0.004 * Math.max(0, Math.sin(i * 2.2)), 0.099 * Math.sin(i * 0.4488)]), 0.005, 5, 26, true);
  }),
  /** Clothes-line round a post, and down to a collar 0.75 m in front of it. Origin at the knot. Goes when he is free. */
  dogLeash: thing('hand', [0.16, 0.544, 0.932], (m) => {
    const line = look('cloth', (x, y, z) => (Math.sin((x + y + z) * 160) > 0.2 ? 0x9a8f76 : 0x7a4038), { edge: 0 });
    for (const y of [0, 0.013, 0.026]) m.tube(line, Array.from({ length: 8 }, (_, i): Vec3 => [0.048 * Math.cos(i * 0.785), y + 0.004 * Math.sin(i), 0.048 * Math.sin(i * 0.785)]), 0.012, 5, 16, true);
    m.ball(line, [0, 0.01, -0.055], [0.036, 0.042, 0.03], [0, 0, 0.4], 7, 5); m.tube(line, [[0, 0.005, -0.06], [0.02, -0.2, -0.14], [0.03, -0.44, -0.3], [-0.01, -0.5, -0.5], [0, -0.33, -0.67], [0, -0.216, -0.731]], 0.012, 5, 22); m.tube(line, [[0.008, 0.0, -0.062], [0.03, -0.05, -0.075], [0.026, -0.12, -0.07]], 0.011, 5, 6);
    m.tube(look('leather', 0x4a2c1a, { wear: 0.4 }), Array.from({ length: 10 }, (_, i): Vec3 => [0.072 * Math.cos(i * 0.628), -0.235 + 0.02 * Math.sin(i * 0.628), -0.8 + 0.07 * Math.sin(i * 0.628)]), 0.02, 5, 20, true);
  }),
  /** Two ends and two loops, as you show it to somebody who has never learnt it. Origin at the knot. */
  shoeLace: thing('hand', [0.203, 0.185, 0.018], (m) => {
    const lace = look('cloth', (x, y) => (Math.sin((x + y) * 420) > 0 ? 0xc4beae : 0x9b5a3a), { edge: 0 }), end = look('plastic', 0x8f989c);
    m.ball(lace, [0, 0, 0], [0.02, 0.017, 0.016], [0, 0, 0], 7, 5);
    for (const s of sides) { m.tube(lace, [[0, 0, 0], [s * 0.05, 0.035, 0.004], [s * 0.09, 0.03, 0.008], [s * 0.1, 0.005, 0.004], [s * 0.06, -0.012, 0], [0, 0, -0.002]], 0.006, 5, 16); const e: Vec3 = [s * 0.075, -0.115 + 0.012 * s, 0.006]; m.tube(lace, [[0, 0, 0], [s * 0.03, -0.03, 0.006], [s * 0.05, -0.08, -0.004], e], 0.006, 5, 9); m.rod(end, e, [e[0] + s * 0.006, e[1] - 0.018, e[2] + 0.002], 0.0055, 0.005, 6); }
  }),
};
