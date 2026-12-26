// What stands and hangs in the offices close to the player: garland, whiteboard, water cooler, sign. Metres, z up, in the axes of kit.mjs.
import { seq, sides, black, bronze, steel, bone, wine, PI, cos, sin, hypot } from '../theatre-center/kit.mjs';

const dice = (n) => { const x = sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const unit = (v) => { const l = hypot(...v) || 1; return v.map((k) => k / l); };
/** Smooth all round: rings of [radius, height], `ring(a)` its outline. face() only knows flat sides. */
export function lathe(q, m, profile, n = 20, ring = (a) => [cos(a), sin(a)], caps = true) {
  const at = ([r, z], i) => { const [x, y] = ring((i / n) * 2 * PI); return [x * r, y * r, z]; };
  for (let k = 0; k + 1 < profile.length; k++) for (let i = 0; i < n; i++) {
    const a = profile[k], b = profile[k + 1], own = q.channels[m]?.n.length ?? 0;
    q.face(m, at(a, i), at(a, i + 1), at(b, i + 1), at(b, i));
    const g = q.channels[m]; if (!g || g.n.length === own) continue;
    // The normals of the round surface instead of the one of this side.
    [[a, i], [a, i + 1], [b, i + 1], [b, i]].forEach(([p, j], c) => {
      const t = (j / n) * 2 * PI, [x0, y0] = ring(t - 0.01), [x1, y1] = ring(t + 0.01), [x, y] = unit([y1 - y0, x0 - x1]), dz = b[1] - a[1], dr = b[0] - a[0], out = unit([x * dz, y * dz, -dr]), o = at(p, j), from = q.point(o), to = q.point(o.map((v, d) => v + out[d])), d = to.map((v, e) => v - from[e]);
      g.n.splice(own + c * 3, 3, d[0], d[2], -d[1]);
    });
  }
  if (caps) { const low = profile[0], high = profile.at(-1); if (low[0] > 0.001) q.face(m, ...seq(n).map((i) => at(low, n - 1 - i))); if (high[0] > 0.001) q.face(m, ...seq(n).map((i) => at(high, i))); }
}
/** A square with round corners, half as wide as 1. */
const soft = (a) => { const c = cos(a), s = sin(a), k = (Math.abs(c) ** 6 + Math.abs(s) ** 6) ** (-1 / 6); return [c * k, s * k]; };
/** A flat shape in the plane y, seen from +y, whichever way round it was written. */
function flat(q, m, y, points) {
  const area = points.reduce((t, [x, z], i) => { const [X, Z] = points[(i + 1) % points.length]; return t - (x * Z - X * z); }, 0);
  q.face(m, ...(area > 0 ? points : [...points].reverse()).map(([x, z]) => [x, y, z]));
}
function ribbon(q, m, y, line, wide) {
  for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [((a[1] - b[1]) / l) * wide / 2, ((b[0] - a[0]) / l) * wide / 2], e = [((b[0] - a[0]) / l) * wide * 0.3, ((b[1] - a[1]) / l) * wide * 0.3]; flat(q, m, y, [[a[0] + u[0] - e[0], a[1] + u[1] - e[1]], [b[0] + u[0] + e[0], b[1] + u[1] + e[1]], [b[0] - u[0] + e[0], b[1] - u[1] + e[1]], [a[0] - u[0] - e[0], a[1] - u[1] - e[1]]]); }
}

// Capitals as a hand with a thick marker writes them. Strokes of points, x 0 to 4, up 0 to 6.
const HAND = Object.fromEntries(
  `A 00 26 40|13 33;B 00 06 26 35 33 03|33 42 41 30 00;C 45 26 05 01 20 41;D 00 06 26 44 42 20 00;E 40 00 06 46|03 33;F 00 06 46|03 33;G 45 26 05 01 20 41 43 23;H 00 06|40 46|03 43;I 20 26;J 16 46|36 31 20 01;K 00 06|46 03 40;L 06 00 40;M 00 06 23 46 40;N 00 06 40 46;O 20 02 04 26 44 42 20;P 00 06 36 45 43 33 03;R 00 06 36 45 44 33 03|23 40;S 45 26 05 14 33 41 20 01;T 20 26|06 46;U 06 01 20 41 46;V 06 20 46;W 06 10 23 30 46;X 00 46|06 40;Y 23 20|06 23 46;1 14 26 20;2 05 26 45 43 00 40;3 05 26 45 33 42 20 01;4 30 36 02 42;5 46 06 04 34 42 20 01;7 06 46 10;9 44 23 04 26 44 30;0 20 02 04 26 44 42 20;: 24 25|21 22;- 13 33;! 26 22|20 21`
    .split(';').map((l) => { const [c, ...rest] = l.split(' '); return [c, rest.join(' ').split('|').map((s) => s.split(' ').map((p) => [+p[0] / 6, +p[1] / 6]))]; }),
);
/** Written from left to right on the plane y, seen from +y, where x runs to the left. */
function write(q, m, y, text, x, z, high, seed) {
  let at = x;
  [...text].forEach((c, i) => {
    const r = (k) => dice(seed * 31 + i * 7 + k) - 0.5, tall = high * (1 + 0.16 * r(1)), lean = 0.12 * r(2) + 0.06, up = z + high * (0.1 * r(3) + 0.05 * sin(i * 0.7 + seed));
    for (const stroke of HAND[c] ?? []) ribbon(q, m, y, stroke.map(([u, v], k) => [at - (u + lean * v + 0.03 * r(k + 5)) * tall, up + (v + 0.03 * r(k + 9)) * tall]), high * 0.085);
    at -= high * (c === ' ' ? 0.42 : c === 'I' || c === '1' || c === ':' || c === '!' ? 0.55 : 0.82);
  });
}
const BLUE = 'paint#27406e', RED = 'paint#96332c', INK = 'paint#2a2b2d', SHEET = 'paint#e9e8e2', ALU = 'steel#b9b8b2';
const NOTES = [
  ['STAND UP 9:15', ['PRINTER: CALL AGAIN', 'KEYS TO 4TH FLOOR', 'WHO HAS THE LADDER'], 'BACK JAN 5!'],
  ['BEFORE BREAK', ['WATER THE PLANTS', 'FRIDGE OUT BY FRI', 'LIGHTS OFF - YOU TOO'], 'SEE YOU IN 2027'],
  ['WEEK 53', ['FORMS FOR SPRING', 'ROOM 7 IS TAKEN', 'ASK DOWNSTAIRS'], 'NO FOOD IN HERE'],
];
/** On castors, one side written on. 2.2 wide, stands on z 0, its front is -y. */
export function whiteboard(q, i) {
  const f = q.at(0, 0, 0, PI), [title, list, last] = NOTES[i % NOTES.length], y = 0.0275;
  f.box(0, 0, 1.49, 2.14, 0.04, 1.19, 'paint#cfcec8'); f.box(0, 0.022, 1.49, 2.08, 0.006, 1.13, SHEET);
  for (const z of [0.885, 2.095]) f.box(0, 0.004, z, 2.2, 0.056, 0.035, ALU);
  for (const x of sides) { f.box(x * 1.085, 0.004, 1.49, 0.032, 0.056, 1.21, ALU); for (const z of [0.885, 2.095]) f.box(x * 1.083, 0.004, z, 0.05, 0.066, 0.05, 'paint#55585a'); }
  // The tray, what lies in it, and what was there last week and did not quite come off.
  f.box(0, 0.06, 0.862, 1.5, 0.09, 0.01, ALU); f.box(0, 0.102, 0.872, 1.5, 0.006, 0.026, ALU);
  [[0.42, BLUE], [0.23, RED], [-0.1, INK]].forEach(([x, m], k) => { f.rod([x, 0.062 + 0.01 * k, 0.876], [x + 0.115, 0.055, 0.876], 0.008, bone, 8); f.rod([x + 0.115, 0.055, 0.876], [x + 0.145, 0.053, 0.876], 0.0088, m, 8); });
  f.box(-0.42, 0.06, 0.885, 0.13, 0.05, 0.035, 'canvas#3c4248');
  for (let k = 0; k < 7; k++) { const x = -0.75 + 0.2 * k, z = 1.02 + 0.03 * sin(k * 2.3 + i); ribbon(f, 'paint#dddcd6', y - 0.001, seq(9).map((n) => [x + 0.028 * n, z + 0.035 * sin(n * 0.8 + k)]), 0.05); }
  write(f, i % 2 ? RED : BLUE, y, title, 0.94, 1.86, 0.125, i);
  ribbon(f, i % 2 ? RED : BLUE, y, seq(7).map((k) => [0.95 - k * 0.17, 1.815 + 0.008 * sin(k * 2 + i)]), 0.01);
  list.forEach((l, k) => { const z = 1.62 - k * 0.155; ribbon(f, INK, y, [[0.93, z + 0.01], [0.93, z + 0.066], [0.875, z + 0.068], [0.873, z + 0.008], [0.93, z + 0.01]], 0.007); if ((k + i) % 2) ribbon(f, RED, y + 0.0005, [[0.95, z + 0.05], [0.905, z + 0.004], [0.83, z + 0.125]], 0.011); write(f, INK, y, l, 0.82, z, 0.082, i * 5 + k); });
  write(f, BLUE, y, last, 0.6, 1.06, 0.1, i + 40);
  // A curve that somebody explained to somebody.
  const o = [-0.42, 1.2]; ribbon(f, INK, y, [[o[0], 1.72], o, [-0.98, 1.2]], 0.009); ribbon(f, INK, y, [[o[0] + 0.025, 1.69], [o[0], 1.725], [o[0] - 0.025, 1.69]], 0.008);
  ribbon(f, RED, y, seq(13).map((k) => [o[0] - 0.02 - k * 0.042, 1.24 + 0.4 * (k / 12) ** 2 + 0.03 * sin(k * 1.7 + i)]), 0.012);
  ribbon(f, BLUE, y, seq(17).map((k) => { const a = (k / 16) * 6.6; return [-0.88 + 0.075 * cos(a), 1.6 + 0.055 * sin(a)]; }), 0.009);
  for (const x of sides) { f.rod([x * 0.86, 0, 0.12], [x * 0.86, 0, 0.88], 0.019, ALU, 10); f.rod([x * 0.86, -0.3, 0.1], [x * 0.86, 0.3, 0.1], 0.02, ALU, 10); for (const y of sides) { f.rod([x * 0.86 - 0.014, y * 0.28, 0.038], [x * 0.86 + 0.014, y * 0.28, 0.038], 0.037, black, 12); f.box(x * 0.86, y * 0.28, 0.075, 0.034, 0.03, 0.035, steel); } }
  f.rod([-0.86, 0, 0.45], [0.86, 0, 0.45], 0.014, ALU, 8, 0.014, false);
}
/** 1.45 high, its front is -y. */
export function cooler(q) {
  const f = q.at(0, 0, 0, PI), white = 'paint#dcdad1', grey = 'paint#8f938f', water = 'paint#7fa3b4', rib = 'paint#93b6c4';
  lathe(f, black, [[0.158, 0], [0.158, 0.035]], 20, soft); lathe(f, white, [[0.166, 0.035], [0.17, 0.05], [0.17, 0.72]], 20, soft, false);
  lathe(f, white, [[0.17, 0.72], [0.17, 1.0], [0.163, 1.02], [0.14, 1.03]], 20, soft);
  // The niche with its two taps, a grid under them, and what somebody drank from.
  f.box(0, 0.166, 0.83, 0.23, 0.012, 0.25, 'paint#3b3f41'); f.box(0, 0.195, 0.715, 0.225, 0.07, 0.018, grey); for (const x of seq(7)) f.box(-0.09 + x * 0.03, 0.197, 0.7255, 0.012, 0.055, 0.004, black);
  for (const [x, m] of [[-0.052, RED], [0.052, BLUE]]) { f.rod([x, 0.17, 0.875], [x, 0.215, 0.875], 0.014, grey, 10); f.rod([x, 0.206, 0.84], [x, 0.206, 0.88], 0.011, grey, 10); f.box(x, 0.207, 0.897, 0.026, 0.038, 0.012, m); }
  f.box(0, 0.1705, 0.38, 0.27, 0.004, 0.55, 'paint#cfcdc4'); f.box(0.1, 0.174, 0.4, 0.012, 0.012, 0.09, grey); f.box(0, 0.1725, 0.978, 0.12, 0.004, 0.026, 'paint#3f6a86');
  f.rod([-0.05, 0.2, 0.726], [-0.05, 0.2, 0.806], 0.024, bone, 12, 0.033, false);
  f.rod([0.205, 0, 0.55], [0.205, 0, 0.93], 0.041, 'paint#c4c8c6', 14); f.box(0.18, 0, 0.75, 0.04, 0.03, 0.3, grey);
  // The bottle stands on its neck: shoulder, three ribs, a rounded bottom on top.
  lathe(f, grey, [[0.088, 1.028], [0.082, 1.05]], 20);
  lathe(f, water, [[0.036, 1.03], [0.05, 1.06], [0.1, 1.09], [0.132, 1.12], [0.137, 1.15]], 18, undefined, false);
  for (const z of [1.15, 1.24, 1.33]) { lathe(f, water, [[0.137, z], [0.137, z + 0.055]], 18, undefined, false); lathe(f, rib, [[0.137, z + 0.055], [0.13, z + 0.066], [0.13, z + 0.079], [0.137, z + 0.09]], 18, undefined, false); }
  lathe(f, rib, [[0.137, 1.42], [0.137, 1.44], [0.128, 1.462], [0.108, 1.474], [0.06, 1.468]], 18);
}
const HOUSES = [
  { name: 'STUDIO', about: 'DESIGN AND PRINT LAB', when: 'OPEN TO EVERYBODY', where: 'MON TO THU  10 TO 6' },
  { name: 'ORBIT', about: 'STUDENT ASTRONOMY CLUB', when: 'ROOF NIGHT EVERY THURSDAY', where: 'BRING A COAT  8 PM' },
];
/** A stand with a printed sheet in a frame that clicks shut, 1.05 wide and 2.2 high, its front is +y. */
export function totem(p, i) {
  const { name, about, when, where } = HOUSES[i % 2], night = i % 2 ? 'paint#1f3a52' : 'paint#7a3d2c', pale = 'paint#d9d2bd', warm = 'paint#c98d3f', y = 0.0335;
  p.box(0, 0, 0.012, 1.02, 0.44, 0.024, 'paint#34373a'); p.box(0, 0, 0.027, 0.96, 0.38, 0.008, 'paint#44484b');
  p.box(0, 0, 1.12, 0.98, 0.05, 2.14, 'paint#2c2f31'); p.box(0, 0.027, 1.12, 0.94, 0.006, 2.08, 'paint#cfccc0'); p.box(0, 0.0285, 1.12, 0.9, 0.008, 2.03, night);
  for (const x of sides) { p.box(x * 0.485, 0.012, 1.12, 0.026, 0.062, 2.16, ALU); p.box(x * 0.47, 0.041, 1.12, 0.01, 0.006, 2.14, ALU); for (const z of [0.045, 2.195]) p.box(x * 0.485, 0.012, z, 0.034, 0.068, 0.034, 'paint#5a5d5f'); }
  for (const z of [0.045, 2.195]) p.box(0, 0.012, z, 0.95, 0.062, 0.026, ALU);
  const ring = (cx, cz, rx, rz, tilt, a0 = 0, a1 = 2 * PI, n = 44) => seq(n + 1).map((k) => { const a = a0 + ((a1 - a0) * k) / n, x = rx * cos(a), z = rz * sin(a); return [cx + x * cos(tilt) - z * sin(tilt), cz + x * sin(tilt) + z * cos(tilt)]; });
  const disc = (x, z, r, m, up = 0) => flat(p, m, y + up, ring(x, z, r, r, 0, 0, 2 * PI, 28).slice(1));
  if (i % 2) {
    for (const [rx, rz, w] of [[0.17, 0.06, 0.006], [0.27, 0.1, 0.006], [0.37, 0.142, 0.009]]) ribbon(p, rx > 0.3 ? warm : pale, y, ring(0, 1.16, rx, rz, -0.42), w);
    disc(0, 1.16, 0.085, warm, 0.0006); disc(0.012, 1.172, 0.066, 'paint#dba55a', 0.0012);
    [[2.4, 0.17, 0.06, 0.017, pale], [0.5, 0.27, 0.1, 0.025, 'paint#8fa9ad'], [3.9, 0.37, 0.142, 0.036, 'paint#a9583e']].forEach(([a, rx, rz, r, m]) => { const x = rx * cos(a), z = rz * sin(a); disc(x * cos(-0.42) - z * sin(-0.42), 1.16 + x * sin(-0.42) + z * cos(-0.42), r, m, 0.0018); });
    for (let k = 0; k < 46; k++) { const x = (dice(k) - 0.5) * 0.84, z = 0.62 + dice(k + 99) * 1.0, r = 0.0018 + 0.003 * dice(k + 7) ** 3; if (hypot(x, z - 1.16) > 0.12) flat(p, pale, y, [[x - r, z], [x, z + r], [x + r, z], [x, z - r]]); }
  } else {
    // Overlapping prints: a circle, a slanted sheet, and lines of a roller that ran dry.
    disc(0.12, 1.26, 0.24, warm); flat(p, pale, y + 0.0006, [[-0.36, 0.86], [0.1, 0.8], [0.2, 1.26], [-0.27, 1.34]]); disc(-0.12, 1.1, 0.13, 'paint#2f5a63', 0.0012);
    for (let k = 0; k < 6; k++) ribbon(p, 'paint#2c2320', y + 0.0018, seq(5).map((n) => [0.33 - n * (0.1 + 0.03 * dice(k)), 0.94 + k * 0.028 + 0.004 * sin(n * 2 + k)]), 0.007 + 0.008 * dice(k + 3));
  }
  p.text(name, 0, y + 0.001, 1.85, name.length * 0.125, 0.25, pale); p.text(about, 0, y + 0.001, 1.655, about.length * 0.0275, 0.052, warm);
  p.text(when, 0, y + 0.001, 0.5, when.length * 0.0285, 0.062, pale); p.text(where, 0, y + 0.001, 0.395, where.length * 0.0275, 0.052, warm); ribbon(p, warm, y, [[0.36, 0.585], [-0.36, 0.585]], 0.004);
  // Last week's notices on it, and a corner that has come loose.
  p.at(-0.3, 0.036, 0.72, 0).box(0, 0, 0, 0.15, 0.0015, 0.2, 'paint#cfc8b4', 32); flat(p, 'paint#e2dfd4', y + 0.003, [[0.44, 2.13], [0.35, 2.13], [0.44, 2.05]]);
}
/**
 * A garland of thin needles on a wire, 5 m along x. It hangs from the ceiling `top` by four threads and belongs to whatever that is, so it
 * comes down with it.
 */
export function garland(q, low, top, green = ['paint#2f4d33', 'paint#3f6340', 'paint#24402b']) {
  const hooks = [-2.48, -0.92, 0.78, 2.48], sag = [0.27, 0.36, 0.24], line = [];
  for (let s = 0; s < 3; s++) for (let k = 0; k < 16; k++) { const u = k / 16; line.push([hooks[s] + (hooks[s + 1] - hooks[s]) * u, 0.02 * sin(k * 1.3 + s), low - 4 * sag[s] * u * (1 - u) + 0.012 * sin(k * 2.7 + s)]); }
  line.push([hooks[3], 0, low]);
  hooks.forEach((x) => q.box(x, 0, (low + top) / 2, 0.004, 0.004, top - low, 'paint#b8b4a4', 60));
  line.forEach((a, i) => {
    const b = line[i + 1]; if (!b) return;
    q.rod(a, b, 0.005, 'paint#33402c', 4, 0.005, false);
    const along = unit(b.map((v, k) => v - a[k])), side = unit([0, along[2], -along[1]]), up = [along[1] * side[2] - along[2] * side[1], along[2] * side[0] - along[0] * side[2], along[0] * side[1] - along[1] * side[0]];
    // Needles in tufts all round, longer below, bent forwards along the wire. Two sides each: they are seen from everywhere.
    for (let k = 0; k < 13; k++) {
      const n = i * 13 + k, t = (k + dice(n)) / 13, w = k * 2.4 + dice(n + 500) * 0.9, long = 0.045 + 0.04 * dice(n + 900) + 0.012 * -sin(w), c = cos(w), s = sin(w), o = a.map((v, e) => v + (b[e] - v) * t), out = side.map((v, e) => v * c + up[e] * s), wide = out.map((_, e) => (side[e] * -s + up[e] * c) * 0.0058 + along[e] * 0.003), tip = o.map((v, e) => v + out[e] * long + along[e] * long * (0.35 + 0.4 * dice(n + 77)));
      const l = o.map((v, e) => v + wide[e]), r = o.map((v, e) => v - wide[e]), m = green[n % 3];
      q.face(m, l, r, tip); q.face(m, r, l, tip);
    }
    // Glass balls, few and of two sizes, each on its cap.
    if (i % 5 === 1 || i % 17 === 9) { const r = 0.021 + 0.011 * dice(i), z = a[2] - 0.03 - r, m = [wine, 'steel#b28a3a', 'paint#8f2f2a', 'steel#a9abad'][Math.floor(dice(i + 60) * 4)]; q.rod([a[0], a[1], a[2]], [a[0], a[1], z + r], 0.0015, 'steel#b28a3a', 3, 0.0015, false); lathe(q.at(a[0], a[1], z), m, seq(7).map((k) => { const e = (k / 6 - 0.5) * PI; return [r * cos(e), r * sin(e)]; }), 9, undefined, false); q.rod([a[0], a[1], z + r * 0.93], [a[0], a[1], z + r * 1.22], r * 0.3, 'steel#b28a3a', 8); }
  });
}
