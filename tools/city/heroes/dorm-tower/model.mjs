import { Site, seq, sides, PI, sin, cos, black, steel, bone, oak, bronze, light, wine, tile } from '../theatre-center/kit.mjs';
import { bedroom, stair, reception, lifts, sofa, cream, gold, maple, navy, mat } from '../dorm-kit/interiors.mjs';
const s = new Site('dorm-tower'),
  sand = 'stucco#d2b99a',
  lace = 'concrete#e4e2d8',
  z = 0.34,
  h = 4.62;
const facades = [];
for (let i = 0; i < 2; i++) {
  const L = i ? h : z,
    H = i ? 9 : h;
  for (let t of sides) {
    for (let j = 0; j < 8; j++) {
      const x = -13.65 + j * 3.9,
        y = t > 0 ? 15.57 : -15.01,
        door = j === 3 || j === 5;
      let q = s.wall('lobby arcade', [x - t * 1.95, y], [x + t * 1.95, y], i ? L : -1, H, sand, i, {
        hole: door && !i ? [-1.26, 0.78, 1.26, 4.36] : [-1.55, L - (i ? L : -1) + 0.86, 1.55, L - (i ? L : -1) + 3.06],
        back: cream,
      });
      if (!door || i) s.glass(q, bronze, 'glass#435058', 3);
      if (!i) {
        for (let j = 0; j < 8; j++) {
          const a = -1.95 + j * 0.4875;
          q.rod([a, 0.18, 2.31], [a + 0.244, 0.18, 1.86], 0.061, lace, 4);
          q.rod([a + 0.244, 0.18, 1.86], [a + 0.4875, 0.18, 2.31], 0.061, lace, 4);
        }
      }
      facades.push(q);
    }
    for (let j = 0; j < 6; j++)
      facades.push(
        s.wall('end lobby', [15.6 * t, -15 + j * 5.1], [15.6 * t, -9.9 + j * 5.1], i ? L : -1, H, sand, i, { back: cream }),
      );
  }
}
for (let j of [-29, -23, -17, 17, 23, 29])
  for (let t of [-7, 0, 7])
    facades.push(s.wall('drive pier', [j - 0.38, t], [j + 0.38, t], -1, 9, sand, 0, { kind: 'column', t: 0.76 }));
const approach = s.ramp('threshold', [-1.95, -16.6, -0.09], [-1.95, -15.31, z], 2.7, tile);
const low = s.floor('lobby', -15.6, -15.35, 15.6, 15.57, z, tile, 0, { t: 1.51 });
const upper = [];
for (let [x, y, X, Y] of [
  [-15.6, -15, 15.6, -4],
  [-15.6, -4, -10.2, 3],
  [-7.8, -4, 7.8, 3],
  [10.2, -4, 15.6, 3],
  [-15.6, 3, 15.6, 15.59],
])
  upper.push(
    s.floor('residence', x, y, X, Y, h, 'tileFloor#b5bbab', 1, {
      inside: 1,
      supports: facades.filter((q) => q.props.storey === 0),
    }),
  );
for (let t of sides) stair(s, facades[0], 9 * t, -4, z, h, 'Stair ' + t);
for (let i of seq(7)) {
  const H = 9 + i * 3.69;
  for (let t of sides)
    for (let j = 0; j < 17; j++) {
      let x = (j - 8) * 3.6,
        y = t * 8.71;
      const q = s.wall('punched grid', [x - t * 1.8, y], [x + t * 1.8, y], H, H + 3.69, sand, i + 2, {
        hole: [-0.41, 1.34, 0.41, 2.26],
        back: cream,
      });
      s.glass(q, bronze, 'glass#39434c', 0);
      q.foot.box(0, 0.13, 1.31, 1.01, 0.22, 0.076, lace);
      if (i === 0 || i === 6) {
        const b = q.foot.at(0, 0.17, i === 0 ? 0.13 : 3.59);
        b.box(0, 0, 0, 3.6, 0.24, 0.72, lace);
        for (let j = 0; j < 4; j++) b.box(-1.35 + j * 0.9, 0.124, 0, 0.72, 0.015, 0.48, 'concrete#9e9588', 16);
      }
    }
  for (let t of sides)
    for (let j = 0; j < 5; j++) {
      let q = s.wall('gable end', [30.6 * t, j * 3.48 - 8.7], [30.6 * t, j * 3.48 - 5.22], H, H + 3.69, sand, i + 2, {
        hole: j === 2 ? [-0.47, 1.39, 0.47, 2.17] : null,
      });
      if (j === 2) s.glass(q, black, 'glass#404853', 0);
      if (i === 0 || i === 6) q.foot.box(0, 0, i === 0 ? 0.13 : 3.59, 3.51, 0.51, 0.72, lace);
    }
}
for (let j = 0; j < 9; j++) {
  let x = -30.6 + 6.8 * j;
  s.floor('transfer', x, -8.7, x + 6.8, 8.7, 9, lace, 2, { t: 0.48, under: sand });
  s.floor('roof', x, -8.7, x + 6.8, 8.7, 35.36, 'membrane#a3a091', 9, { kind: 'roof', t: 0.58 });
}
for (let t of sides)
  s.floor('lobby roof', -15.6, t > 0 ? 8.7 : -15.04, 15.6, t > 0 ? 15.57 : -8.7, 9, lace, 2, { kind: 'roof' });
const g = low.global.at(0, 0, z);
reception(s, g.at(0, 7), 'Tower');
for (let k of sides) {
  g.box(k * 7.12, 1, 1.95, 0.34, 16.9, 3.9, cream);
  g.box(k * 7.12, 1, 3.46, 0.62, 16.91, 0.51, wine);
  g.box(k * 7.12, 1, 1.06, 0.43, 16.91, 0.16, wine);
  g.box(k * 4.81, 8.42, 1.96, 4.45, 0.29, 3.89, cream);
}
for (let x of [-2, -0.66, 0.66, 2]) s.lamp(x, 6.17, 3.27, 460, 3.9, 0xffdfaa);
g.box(0, 0, 0.02, 12.5, 9, 0.04, mat);
for (let t of sides) {
  lifts(g.at(13 * t, 1, 0, (t * PI) / 2));
  for (let j of seq(3)) {
    const q = g.at(t * 3.8, j * 2.83 - 3, 0, (-t * PI) / 2);
    sofa(q, 'canvas#633f30');
    q.box(0, -1.24, 0.46, 1.25, 0.72, 0.09, maple);
    for (let k of sides) q.box(0.51 * k, -1.24, 0.23, 0.11, 0.68, 0.46, bronze);
  }
  for (let y of [-12, -6, 0, 6, 12]) {
    g.box(0, y, 3.78, 31, 0.39, 0.47, wine);
    for (let x of [-5, 0, 5]) {
      g.box(x, y + 1.08, 3.96, 1.21, 0.61, 0.094, light);
      s.lamp(x, y + 1.08, z + 3.56, 460);
    }
  }
  for (let j of seq(6)) g.chair(6 * t, -9 + j * 1.5, 0, (-t * PI) / 2, bronze);
}
g.at(4.2, 16.52, 0).sign('Towel Hall');
const u = upper.at(-1).global.at(0, 0, h);
u.box(0, 7.6, 3.28, 30, 6, 0.14, 'ceilingTile#dddad1');
for (let x of [-13, -8, 0, 8, 13]) s.lamp(x, 7, h + 3.04, 540, 7);
u.box(0, 8.7, 0.018, 30, 3.12, 0.036, 'tileFloor#9ba598');
for (let j of seq(15)) u.box(-14 + j * 2, 7.37, 0.044, 1.82, 0.64, 0.022, j % 2 ? mat : 'tileFloor#58706c');
lifts(u.at(-4, 4));
sofa(u.at(5, 5, 0, PI), 'canvas#a39274');
for (let i of seq(4)) {
  const x = -9.75 + i * 6.5;
  bedroom(s, upper.at(-1), 'Tower', i, x, 11.79, h, 0);
  if (i % 2 === 0) {
    const q = u.at(x + 3.25, 13.5);
    q.box(0, 1.6, 1.5, 3.75, 0.13, 3, cream);
    s.lamp(x + 3.25, 13.1, h + 2.56, 310, 3.2);
    q.box(0, 0, 0.035, 3.74, 3.34, 0.07, 'tileFloor#5b7e97');
    q.box(0, 1, 0.8, 2.8, 0.59, 0.13, bone);
    for (let j of sides) {
      q.box(j * 0.69, 1.37, 1.65, 0.97, 0.07, 1.21, 'steel#b6c7c7');
      q.box(j * 0.69, 0.89, 0.91, 0.65, 0.39, 0.05, tile);
    }
    s.place('Suite bath ' + i, x + 3.25, 13.5, h);
    s.shot('bath' + i, [x + 3.25, 12, h + 1.6], [x + 3.25, 14.64, h + 1.24], 68);
  }
}
s.place('Reception', 0, 5, z);
s.place('Lounge', 0, 8, h);
s.place('Drive', 24, 3, 0.12);
s.route('Lounge', [-13, 9, h], [13, 9, h]);
s.route('Entrance', [-1.95, -16.6, -0.09], [-1.95, -15.28, z], [-1.95, 4, z]);
s.shot('tower5', [-17, 30, 4.9], [0, 0, 16.1], 79);
s.shot('tower8', [44, 19, 4], [22, 0, 8], 62);
s.shot('west', [11, 31, 5.44], [-1, 0, 16], 79);
s.shot('east', [-37, -65, 1], [0, 0, 17], 44);
s.shot('desk', [0, 1, 1.94], [0, 7, 2.04], 48);
s.shot('lobby', [1, -7, 1.94], [0, 3, 1.87]);
s.shot('lounge', [-12, 8, h + 1.54], [-3, 5, h + 1.41]);
s.far.box(0, 0, 4.5, 31.2, 30.4, 9, sand);
s.far.box(0, 0, 22.1, 61.22, 17.5, 26.24, sand);
for (let h of [9.2, 35]) s.far.box(0, 0, h, 61.4, 17.77, 0.71, lace);
s.banner(2.71, 5, 3.88, PI);
s.extra = {
  probes: [
    [-10, -10, 0.5],
    [10, 11, 8.7],
  ],
};
await s.save(
  'Two public levels and four doubles in two adjoined pairs. The grid, piers and desk follow the photos. The east elevation, landing positions, corridor and bathroom connections are inferred. Other storeys use a shell. The garage under the drive belongs to terrain.',
);
