// Scenic stock, wardrobe and stage equipment. All dimensions in metres.
import { seq, sides, PI, sin, cos, black, steel, bone, oak, bronze, wine, light } from './kit.mjs';
const hemp = 'canvas#bd905f',
  chalk = 'paint#e3d7b6',
  gold = 'paint#d69f46',
  gaff = 'paint#d5a52e',
  iron = 'paint#393c40';
const palette = [wine, 'paint#386779', 'paint#bc7839', 'paint#415b48', 'paint#88749d', 'canvas#cead87', 'paint#324059'];

export function cable(q, r, m = black) {
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 12; i++) {
      const p = (a) => [(r + j * 0.035) * cos((a * PI) / 6), 0.036 * j, (r + j * 0.035) * 1.44 * sin((a * PI) / 6)];
      q.rod(p(i), p(i + 1), 0.022, m, 4, 0.022, false);
    }
  q.box(0, 0.02, r * 1.48, 0.084, 0.119, 0.069, gaff);
}
export function caseBox(q, w = 1.09) {
  q.box(0, 0, 0.47, w, 0.64, 0.72, 'paint#354048');
  for (const t of sides) {
    q.box(t * (w / 2 - 0.018), 0, 0.47, 0.043, 0.666, 0.723, steel);
    for (const k of sides)
      q.rod(
        [t * (w * 0.5 - 0.11), 0.214 * k - 0.037, 0.071],
        [t * (w * 0.5 - 0.11), 0.214 * k + 0.037, 0.071],
        0.074,
        black,
        7,
      );
    q.box(t * w * 0.28, -0.332, 0.63, 0.11, 0.033, 0.136, steel);
  }
  for (const h of [0.119, 0.63, 0.832]) q.box(0, 0, h, w + 0.02, 0.67, 0.036, steel);
  q.box(0, -0.34, 0.43, 0.34, 0.02, 0.105, bone);
  q.box(0, -0.354, 0.43, 0.18, 0.02, 0.032, black);
}
export function papers(q, m = bone) {
  q.box(0, 0, 0.021, 0.24, 0.306, 0.042, m);
  q.box(0, -0.02, 0.045, 0.192, 0.218, 0.01, bone);
  for (let j = 0; j < 6; j++) q.box(-0.011, 0.04 - j * 0.022, 0.051, j === 5 ? 0.081 : 0.153, 0.005, 0.003, iron, 2);
}
function bag(q, h) {
  q.rod([0, 0, 0], [0, 0, 0.09], 0.102, hemp, 8, 0.195);
  q.rod([0, 0, 0.09], [0, 0, h - 0.17], 0.195, hemp, 8, 0.139);
  q.rod([0, 0, h - 0.17], [0, 0, h], 0.139, hemp, 8, 0.04);
  q.box(0, -0.17, 0.27, 0.049, 0.09, 0.31, 'canvas#355443');
  q.rod([0, 0, h - 0.03], [0, 0, h + 0.04], 0.052, bronze, 6, 0.065);
}
function lantern(q) {
  q.box(0, 0, 0.31, 0.32, 0.069, 0.058, iron);
  for (let t of sides) q.box(0.14 * t, 0, 0.16, 0.046, 0.059, 0.33, iron);
  q.rod([0, 0.14, 0.04], [0, -0.14, -0.14], 0.163, black, 10, 0.116);
  q.rod([0, -0.14, -0.14], [0, -0.16, -0.15], 0.104, 'paint#ffddb1!0.08', 9);
}
function curtain(q, w, h, count, m, edge = false) {
  const step = w / count;
  for (let j = 0; j < count * 6; j++) {
    const p = (k, z) => [
      -w / 2 + (k * step) / 6,
      0.141 * cos((k * PI) / 3) + 0.024 * sin(k * 0.383),
      z + 0.032 * sin(0.49 * k),
    ];
    const band = (a, b, c) => {
      q.face(c, p(j, a), p(j + 1, a), p(j + 1, b), p(j, b));
      q.face(c, p(j + 1, a), p(j, a), p(j, b), p(j + 1, b));
    };
    if (edge) {
      band(0, 0.094, m);
      band(0.094, 0.142, gold);
      band(0.142, 0.212, m);
      band(0.212, 0.233, gold);
    }
    band(edge ? 0.233 : 0, h, m);
  }
}
export function stageDressing(s, g, z) {
  const velvet = 'canvas#94162a',
    blackout = 'canvas#322e38';
  for (const t of sides) {
    s.lamp(t * 3, -6.1, 5.4, 1580, 7, 0xffb16d);
    curtain(g.at(t * 6.54, -2.51, z), 1.58, 7.94, 6, velvet, true);
    for (let i of [1.1, 6.32]) curtain(g.at(t * 7.77, i, 0.27), 1.86, 8.84, 5, blackout);
    const q = g.at(t * 8.99, 3.74, 0.26, (t * PI) / 2);
    q.box(0, 0, 1.14, 4.41, 0.27, 0.14, oak);
    for (let i = 0; i < 8; i++) q.box(-1.52 + i * 0.44, 0.14, 1.13, 0.21, 0.058, 0.081, i % 2 ? bone : gaff);

    for (let k of sides) q.box(k * 1.93, 0, 0.52, 0.14, 0.23, 1.04, bronze);
    for (let i = 0; i < 10; i++) {
      const u = q.at(i * 0.42 - 1.89, 0, 0);
      u.rod([0, 0, 0.82], [0, 0, 1.39], 0.032, oak, 6);
      u.rod([0, 0, 1.25], [0, 0, 10.3], 0.017, hemp, 4, 0.017, false);
      if (i % 2) cable(u.at(0, 0.136, 0.83), 0.162, hemp);
      else bag(u.at(0, 0, 2.28 + 0.7 * sin(i)), 0.69);
    }
    const p = g.at(7.92 * t, -2.93, 0.26, (t * PI) / 2);
    caseBox(p);
    caseBox(p.at(0, 0, 0.86), 0.98);
    papers(p.at(0, 0, 1.72, 0.16), wine);
    p.rod([-0.29, 0, 1.7], [-0.29, 0, 2.17], 0.016, steel);
    p.rod([-0.29, 0, 2.17], [-0.12, 0, 2.17], 0.024, black);
    for (let i = 0; i < 4; i++) lantern(g.at((i + 0.5) * t * 1.8, -3.24, 9.77));
    for (let i = 0; i < 4; i++) {
      const q = g.at((1.24 + i * 1.46) * t, -2.93, z);
      q.box(0, 0, 0.107, 0.41, 0.129, 0.212, black);
      q.box(0, -0.061, 0.16, 0.29, 0.022, 0.071, 'paint#ffd39c!0.09');
    }
  }
  curtain(g.at(0, -2.55, 8.73), 14.8, 1.54, 39, velvet, true);
  for (let i of [-1, 1]) curtain(g.at(0, 3 * i + 3, 9.48), 14, 1, 23, blackout);
  for (let i = 0; i < 76; i++) {
    const x = s.random() * 13 - 6.5,
      y = s.random() * 9.2 - 2.6,
      q = g.at(x, y, z + 0.005, s.random() * 0.19);
    q.box(0, 0, 0, 0.12 + s.random() * 0.58, 0.021, 0.004, 'paint#554f49', 2);
    if (i % 7 === 0) {
      q.box(0, 0, 0.006, 0.16, 0.038, 0.006, gaff, 2);
      q.box(0, 0, 0.006, 0.038, 0.16, 0.006, gaff, 2);
    }
  }
  // A stitched medieval skyline on the upstage drop. The centre remains a cross passage.
  for (let t of sides) {
    const b = g.at(3.79 * t, 9.91, 2.88);
    b.box(0, 0, 2.85, 6.73, 0.08, 5.69, 'canvas#283d54');
    for (let j = 0; j < 22; j++) {
      const x = -3.18 + j * 0.301;
      for (let z of [0.22, 5.47]) b.face(gold, [x, -0.06, z - 0.14], [x + 0.28, -0.06, z - 0.14], [x + 0.139, -0.06, z + 0.15]);
    }
    for (let j = 0; j < 6; j++) {
      const h = 1.3 + 0.37 * ((j * 7 + 2) % 5),
        x = j - 2.5;
      b.box(x, -0.08, 0.67 + h / 2, 0.83, 0.08, h, 'canvas#c48341', 4);
      b.face(wine, [x - 0.52, -0.13, h + 0.66], [x + 0.52, -0.13, h + 0.66], [x, -0.13, h + 1.34]);
      for (let u of sides) b.box(x + u * 0.18, -0.14, h + 0.19, 0.16, 0.02, 0.43, black, 4);
    }
    for (let j = 0; j < 16; j++) {
      const pt = (k) => [0.69 * cos((k * PI) / 8), -0.14, 4.21 + 0.69 * sin((k * PI) / 8)];
      b.face(gold, [0, -0.14, 4.21], pt(j), pt(j + 1));
    }
  }
  s.shot('gallery', [1.2, 2.4, 3.74], [0, -9, 3.72], 60);
  s.shot('ropes', [-7.14, 3.37, 1.91], [-9.25, 3.95, 1.94], 66);
}
export function brush(q, j, s) {
  // Brush dabs on the front and a timber stretcher with gussets on the reverse.
  for (let i = 0; i < 210; i++) {
    const x = s.random() * 3.88 - 1.94,
      z = s.random() * 3.13;
    const pane = Math.abs(Math.abs(x) - 1.07) < 0.46 && Math.abs(((z + 0.87) % 1.03) - 0.5) < 0.3;
    if (Math.abs(x) < 0.41 && z < 2.09) continue;
    const y = pane ? 0.089 : 0.061;
    q.face(
      pane ? 'canvas#556479' : i % 2 ? 'canvas#d19075' : 'canvas#a26553',
      [x, y, z],
      [x + 0.027, y, z + 0.07],
      [x + 0.04, y, z],
      [x + 0.018, y, z - 0.117],
    );
  }
  for (let t of sides) q.box(1.91 * t, -0.12, 1.82, 0.108, 0.13, 3.62, oak);
  for (let i of seq(3)) q.box(0, -0.12, i * 1.72 + 0.11, 3.74, 0.11, 0.093, oak);
  q.rod([-1.84, -0.18, 0.18], [1.84, -0.18, 3.42], 0.07, oak, 4);
  for (let t of sides)
    for (let i of seq(3)) {
      q.box(t * 1.07, 0.094, i * 1.03 + 0.66, 0.043, 0.021, 0.68, hemp);
      q.box(t * 1.07, 0.094, i * 1.03 + 0.66, 0.97, 0.021, 0.043, hemp);
    }
}
export function workroom(s, g, z) {
  const colour = (i) => palette[Math.abs(i) % palette.length];
  for (let k of sides) {
    const shop = g.at(k * 4.9, 16, z);
    shop.box(0, 2.86, 2.56, 4.8, 0.08, 3.92, 'osb#9d835e');
    for (let i = 0; i < 10; i++) {
      const t = shop.at(-2.18 + i * 0.47, 2.73, 3.7);
      t.box(0, 0, -0.19, 0.074, 0.14, 0.53, i % 3 === 0 ? gold : oak);
      t.box(0, -0.03, 0, i % 2 ? 0.36 : 0.21, 0.134, i % 2 ? 0.12 : 0.24, i % 3 ? steel : iron);
      t.box(0, -0.06, -0.51, 0.09, 0.14, 0.12, black);
    }
    for (let i = 0; i < 12; i++) {
      const h = 0.13 + s.random() * 0.22,
        u = shop.at(-1.44 + i * 0.264, -0.38, z - 0.26 + 0.968);
      u.rod([0, 0, 0], [0, 0, h], 0.109, steel, 9);
      u.rod([0, 0, 0.025], [0, 0, h - 0.024], 0.112, colour(i), 9);
      u.rod([0, 0, h], [0, 0, h + 0.012], 0.093, colour(i + 1), 9);
      u.box(0.036, -0.098, h / 2, 0.062, 0.018, h * 0.42, bone);
      shop.box(-1.42 + i * 0.247, -0.606, 0.891, 0.046, 0.02, 0.08 + s.random() * 0.16, colour(i));
    }
    for (let i = 0; i < 220; i++)
      shop.box(
        s.random() * 3.14 - 1.57,
        s.random() * 1.12 - 0.56,
        0.964,
        0.014 + s.random() * 0.078,
        0.03,
        0.005,
        colour(i),
        2,
      );
    for (let i = 0; i < 7; i++) {
      const t = shop.at(-2.42 + s.random() * 0.29, 0.73 + i * 0.17, 0, s.random() * 0.38);
      t.box(0, 0, 1.59, 1.36, 0.087, 3.18, colour(i));
      for (let u of sides) t.box(0.64 * u, 0, 1.6, 0.062, 0.119, 3.22, oak);
      t.rod([-0.6, -0.07, 0.04], [0.6, -0.07, 3.14], 0.047, oak, 4);
    }
    for (let j = 0; j < 6; j++) {
      const a = shop.at(j * 0.46 - 1.03, 0.87, 0, j * 0.01);
      a.box(0, 0, 1.48 + j * 0.04, 0.408, 0.068, 2.96 + j * 0.08, colour(j + 1));
      for (let n = 0; n < 28; n++)
        a.box(
          s.random() * 0.35 - 0.19,
          -0.041,
          1.4 + s.random() * 1.51,
          0.04 + s.random() * 0.074,
          0.012,
          0.016 + s.random() * 0.096,
          colour(n % 3),
          4,
        );
      for (let x of sides) a.box(x * 0.206, -0.044, 1.58, 0.045, 0.06, 3.16, oak);
    }
    for (let i = 0; i < 7; i++) {
      const j = shop.at(i * 0.36 - 1.25, 0.26, 0.971);
      j.rod([0, 0, 0], [0, 0, 0.31], 0.14, bone, 12);
      j.rod([0, 0, 0.07], [0, 0, 0.237], 0.144, colour(i - 1), 12);
      j.box(0, -0.129, 0.16, 0.096, 0.064, 0.08, bone);
      j.rod([0, 0, 0.31], [0, 0, 0.34], 0.149, steel, 12);
    }
    for (let i of seq(3)) caseBox(shop.at(-1 + i * 1.43, -3.39, 0, i * 0.13));
    for (let i of seq(3)) cable(shop.at(k * 2.58, 1.23 + i * 0.56, 1.88, PI / 2), 0.26);
    for (let i of seq(3)) {
      const x = k * (2 + i * 2.3);
      g.rod([x, 15, 4.78], [x, 15, 6.3], 0.02, black);
      g.rod([x, 15, 4.51], [x, 15, 4.88], 0.39, iron, 10, 0.106);
      g.rod([x, 15, 4.47], [x, 15, 4.51], 0.345, light, 10);
      s.lamp(x, 15, 4.38, 1180, 5.9);
    }
  }
  for (let i = 0; i < 4; i++) {
    const q = g.at(-4.2 + i * 2.8, -10.65, 6.93);
    q.box(0, -0.079, 0, 1.76, 0.57, 0.11, iron);
    for (let j = 0; j < 18; j++) {
      const r = q.at((j - 8.5) * 0.091, 0, 0.067);
      r.box(0, -0.12, 0, 0.024, 0.24, 0.01, black);
      r.box(0, -0.22 + s.random() * 0.19, 0.016, 0.066, 0.045, 0.041, j % 4 ? steel : wine);
      for (let k of seq(3))
        r.box(0, 0.044 + k * 0.046, 0.019, 0.058, 0.03, 0.021, k === 1 ? 'paint#55ba9a!0.04' : 'paint#ee943b!0.04');
    }
    papers(q.at(1.04, -0.26, 0, 0.14));
  }
}
export function wardrobe(s, q) {
  // Facing +Y from the mirror. In front of the audience-side wall are rolling costume racks.
  q.box(0, 4.51, 1.79, 4.91, 0.18, 3.6, 'block#bdb49a');
  for (let t of sides) {
    q.rod([t * 1.86, 3.81, 0.16], [t * 1.86, 3.81, 2.04], 0.042, steel);
    q.box(t * 1.86, 3.81, 0.12, 0.09, 0.74, 0.108, steel);
  }
  q.rod([-1.9, 3.81, 2], [1.9, 3.81, 2], 0.045, steel);
  for (let i of seq(13)) {
    const h = 0.55 + s.random() * 0.62,
      u = q.at(i * 0.269 - 1.61, 3.83, 1.82, i * 0.14);
    u.rod([0, 0, 0.17], [0, 0, 0], 0.022, steel);
    u.rod([0, 0, 0], [0, 0, -0.29], 0.087, palette[i % 7], 8, 0.266);
    u.rod([0, 0, -0.29], [0, 0, -0.29 - h], 0.241, palette[i % 7], 8, 0.29);
    u.box(0, -0.15, -0.49, 0.043, 0.25, 0.87, hemp);
  }
  for (let j of [-1, 0, 1]) {
    const f = q.at(j * 1.31, 0, 0);
    f.chair(0, 0.94, 0, 0, black);
    f.box(0, 0.29, 0.81, 1.31, 0.64, 0.21, 'lumber#b8946d');
    for (let k of sides) {
      f.box(k * 0.59, 0.186, 1.72, 0.112, 0.136, 1.55, bone);
      for (let i = 0; i < 6; i++)
        f.rod([k * 0.59, 0.22, 1.1 + i * 0.235], [k * 0.59, 0.348, 1.1 + i * 0.235], 0.053, 'paint#fff1db!0.24', 10, 0.069);
      f.box(0, 0.198, 1.71 + k * 0.72, 1.2, 0.15, 0.1, bone);
    }
    for (let i = 0; i < 5; i++)
      f.rod([i * 0.241 - 0.48, 0.26, 2.44], [i * 0.241 - 0.48, 0.385, 2.44], 0.056, 'paint#ffe8cf!0.27', 9, 0.067);
    for (let i = 0; i < 6; i++)
      f.rod([-0.51 + 0.076 * i, 0.29, 0.98], [-0.51 + 0.076 * i, 0.29, 1.04 + s.random() * 0.14], 0.034, palette[i], 7);
    papers(f.at(0.023, 0.32, 0.975, 0.17));
    const bust = f.at(0.38, 0.32, 0.97);
    bust.rod([0, 0, 0], [0, 0, 0.27], 0.083, bone, 8, 0.06);
    bust.rod([0, 0, 0.2], [0, 0, 0.46], 0.095, 'paint#d59e76', 9, 0.141);
    const hair = ['canvas#bc863e', 'canvas#552e2a', 'canvas#e2cca9'][j + 1];
    bust.rod([0, -0.028, 0.38], [0, -0.028, 0.54], 0.164, hair, 10, 0.081);
    for (let i = 0; i < 8; i++)
      bust.rod(
        [0.14 * cos(i * 0.45), -0.15 * sin(i * 0.45), 0.43],
        [0.17 * cos(i * 0.45), -0.14 * sin(i * 0.45), 0.16],
        0.045,
        hair,
        5,
      );
  }
}
export function studio(s, q) {
  for (let t of sides) {
    curtain(q.at(t * 4, 0, 0, PI / 2), 5.5, 5.27, 17, 'canvas#302e32');
    caseBox(q.at(t * 3, 1.98, 0));
    for (let j of seq(4)) lantern(q.at(t * 2.71, j - 1.5, 4.61));
  }
  for (let j = 0; j < 6; j++) {
    q.box(0, j - 2.5, 5.13, 8.2, 0.08, 0.09, steel);
    q.box(-2.3 + j * 0.86, 0, 5.03, 0.051, 5.89, 0.082, steel);
    q.box(j - 2.48, 0, 4.89, 0.078, 0.91, 0.08, 'paint#ffe2bf!0.12');
  }
  for (let k of sides)
    for (let t of sides) {
      q.box(k * 2.03, 1.72 + t * 0.6, 0.251, 0.58, 0.037, 0.008, gaff);
      q.box(k * 2.28, 1.72 + t * 0.47, 0.251, 0.039, 0.37, 0.008, gaff);
    }
  q.box(0, 1.6, 0.97, 1.12, 0.66, 0.072, oak);
  for (let j of seq(7)) {
    const w = q.at(-2.36 + j * 0.82, 1.21, 4.95);
    w.rod([0, 0, 0], [0, 0, -0.4], 0.047, steel, 4);
    lantern(w.at(0, 0, -0.69));
  }
  for (let t of sides) q.box(t * 1.5, 0.13, 0.03, 0.073, 1.65, 0.018, gaff);

  for (let k of sides) q.box(k * 0.39, 1.6, 0.62, 0.063, 0.51, 0.71, steel);
  papers(q.at(0, 1.56, 1.008));
}
