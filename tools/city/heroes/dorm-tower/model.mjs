import {vanity} from '../dorm-kit/wash.mjs'
import { notices, striped } from '../dorm-kit/interiors.mjs';
import { cart } from '../dorm-kit/interiors.mjs';
import { ceiling } from '../theatre-center/lighting.mjs';
import { Site, seq, sides, PI, sin, cos, black, steel, bone, oak, bronze, light, wine, tile } from '../theatre-center/kit.mjs';
import { bedroom, stair, reception, lifts, sofa, cream, gold, maple, navy, mat } from '../dorm-kit/interiors.mjs';
const abs = Math.abs;
// What hangs under a ceiling belongs to the slab above it, not to the floor below, or it stays in the sky when that slab has gone.
const near = (list) => (x, y) => list.reduce((a, b) => { const d = (q) => Math.max(0, abs(x - q.p[0]) - q.props.size[0] / 2) + Math.max(0, abs(y - q.p[1]) - q.props.size[1] / 2); return d(b) < d(a) - 1e-6 ? b : a; });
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
const transfer = [];
for (let j = 0; j < 9; j++) {
  let x = -30.6 + 6.8 * j;
  transfer.push(s.floor('transfer', x, -8.7, x + 6.8, 8.7, 9, lace, 2, { t: 0.48, under: sand }));
  s.floor('roof', x, -8.7, x + 6.8, 8.7, 35.36, 'membrane#a3a091', 9, { kind: 'roof', t: 0.58 });
}
for (let t of sides)
  transfer.push(s.floor('lobby roof', -15.6, t > 0 ? 8.7 : -15.04, 15.6, t > 0 ? 15.57 : -8.7, 9, lace, 2, { kind: 'roof' }));
const overLobby = near(upper), overLounge = near(transfer);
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
    // The two stairs come up through the middle beam's line: it ends at their wells, or one climbs through it at the height of the chest.
    if (t > 0) for (const [a, b] of y ? [[-15.5, 15.5]] : [[-15.5, -10.2], [-7.8, 7.8], [10.2, 15.5]]) overLobby((a + b) / 2, y).global.box((a + b) / 2, y, z + 3.83, b - a, 0.39, 0.47, wine);
    for (let x of [-5, 0, 5]) {
      if (t > 0) { const o = overLobby(x, y + 1.08).global; o.box(x, y + 1.08, z + 3.96, 1.21, 0.61, 0.094, light); for (const k of sides) o.box(x + k * 0.5, y + 1.08, z + 4.04, 0.012, 0.012, 0.09, bronze, 60); }
    }
  }
  for (let j of seq(6)) g.chair(6 * t, -9 + j * 1.5, 0, (-t * PI) / 2, bronze);
}
g.at(4.2, 16.52, 0).sign('Tower Hall');
const u = upper.at(-1).global.at(0, 0, h);
// The false ceiling of the lounge, in as many pieces as there are slabs over it, on rods.
const lounge = [];
for (const [a, b] of [[-15, -10.2], [-10.2, -3.4], [-3.4, 3.4], [3.4, 10.2], [10.2, 15]]) for (const [y, Y, top] of [[4.6, 8.7, 8.52], [8.7, 10.6, 8.78]]) {
  const x = (a + b) / 2, m = (y + Y) / 2, o = overLounge(x, m).global;
  o.box(x, m, h + 3.28, b - a, Y - y, 0.14, 'ceilingTile#dddad1');
  for (const k of sides) o.box(x + k * 1.6, m, (h + 3.34 + top) / 2, 0.02, 0.02, top - h - 3.34, bronze, 60);
  lounge.push([o, a, b, y, Y]);
}
for (let x of [-13, -8, 0, 8, 13]) s.lamp(x, 7, h + 3.04, 540, 7);
u.box(0, 8.7, 0.018, 30, 3.12, 0.036, 'tileFloor#9ba598');
for (let j of seq(15)) u.box(-14 + j * 2, 7.37, 0.044, 1.82, 0.64, 0.022, j % 2 ? mat : 'tileFloor#58706c');
lifts(u.at(-4, 4));
sofa(u.at(5, 5, 0, PI), 'canvas#a39274');
for (let i of seq(4)) {
  const x = -9.75 + i * 6.5;
  bedroom(s, upper.at(-1), 'Tower', i, x, 11.79, h, 0, transfer.at(-1), 8.78);
  if (i % 2 === 0) {
    const q = u.at(x + 3.25, 13.5);
    q.box(0, 1.6, 1.5, 3.75, 0.13, 3, cream);
    s.lamp(x + 3.25, 13.1, h + 2.56, 310, 3.2);
    q.box(0, 0, 0.035, 3.74, 3.34, 0.07, 'tileFloor#5b7e97');
    vanity(q.at(0,1.11),'tower')
    q.box(0,-1.45,1.61,3.71,.14,3.22,cream)
    for(let t of sides){
      q.box(t*.67,-1.33,1.69,.054,.13,.135,bronze)
      q.box(t*.67,-1.276,1.25,.431,.093,.77,t>0?'canvas#973e51':'canvas#476a8e')
      q.box(t*.67,-1.217,1,.443,.025,.036,bone)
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
ceiling(s, overLobby, [-6.7, -8, 6.7, 7.2], z + 3.49, z, undefined, true, h - 0.21);
ceiling(s, overLounge, [-14, 5, 14, 11.3], h + 3.16, h, undefined, true, h + 3.24);
cart(u.at(-7.6, 10.73, 0, -0.13));
s.shot('corridor', [-11, 8, h + 1.63], [-4, 11.3, h + 1.52], 64);
notices(u.at(-9.31, 4.62, 1.86), 'WINTER RESIDENCE');
for (let x of [-8.2, 1.8, 6.7, 11.4]) {
  striped(u.at(x, 5.42, 0, PI));
  u.box(x, 6.61, 0.46, 1.42, 0.72, 0.09, maple);
  u.box(x, 6.61, 0.24, 0.82, 0.44, 0.43, bronze);
}
for (let i of [-1, 1]) {
  const p = g.at(4.6 * i, -4.75, 0);
  p.chair(0, 0, 0, 0.7 * i, black);
  p.box(0, 0, 0.405, 0.62, 0.62, 0.14, oak);
}
u.box(-4, 4.04, 1.55, 8.63, 0.27, 3.1, cream);
g.box(0, 0, 0.052, 3.84, 14.28, 0.028, tile);
g.box(0, -0.14, 0.052, 12.7, 1.37, 0.026, tile);
for (const [o, a, b, y, Y] of lounge) {
  for (let i of seq(32)) { const x = -14.75 + i * 0.95; if (x > a && x <= b) o.box(x, (y + Y) / 2, h + 3.2, 0.024, Y - y, 0.031, bronze, 1); }
  for (let i of seq(8)) { const v = 4.62 + 0.85 * i; if (v > y && v <= Y) o.box((a + b) / 2, v, h + 3.2, b - a, 0.023, 0.031, bronze, 1); }
}
for (let t of sides) {
  g.box(t * 6.78, 0, 2.37, 0.53, 15, 0.75, wine);
  g.box(t * 4.89, 6, 2.93, 2.37, 0.19, 0.079, light);
  g.box(t * 4.76, 6, 1.46, 1.87, 0.25, 2.92, 'paint#809499!0.02');
  for (let i = 0; i < 2; i++) g.box(t * 4.76 + 0.42 * i, 5.86, 1.71, 0.059, 0.133, 2.41, black);
}
s.shot('desk', [-0.25, 1.86, 1.97], [0, 7, 2.06], 53);
s.shot('lobby', [-1.82, -6.76, 1.94], [0.21, 5.54, 1.95], 57);
s.shot('lounge', [-10, 7.71, h + 1.59], [-1.78, 4.91, h + 1.43], 61);
for (let t of sides) {
  u.box(14.18 * t, 7.86, 1.58, 0.19, 7.62, 3.17, cream);
  u.box(14.06 * t, 7.86, 1.66, 0.13, 3.18, 2.02, 'paint#9aafbe!0.025');
  u.box(13.94 * t, 7.86, 1.66, 0.07, 0.091, 2.01, black);
  u.box(13.94 * t, 7.86, 1.15, 0.077, 3.18, 0.082, black);
  s.lamp(t * 12, 8, h + 2.87, 660, 5.2);
}
s.extra = {
  probes: [
    [-10, -10, 0.5],
    [10, 11, 8.7],
  ],
};
await s.save(
  'Two public levels and four doubles in two adjoined pairs. The grid, piers and desk follow the photos. The east elevation, landing positions, corridor and bathroom connections are inferred. Other storeys use a shell. The garage under the drive belongs to terrain.',
);
