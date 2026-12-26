import { NAMES } from '../../../../content/names.ts';
import { notices, striped } from '../dorm-kit/interiors.mjs';
import { cart } from '../dorm-kit/interiors.mjs';
import { ceiling } from '../theatre-center/lighting.mjs';
import { Site, seq, sides, PI, sin, cos, black, steel, bone, oak, bronze, light, wine, tile } from '../theatre-center/kit.mjs';
import { bedroom, stair, reception, lifts, sofa, cream, gold, maple, navy, mat } from '../dorm-kit/interiors.mjs';
const abs = Math.abs;
// What hangs under a ceiling belongs to the slab above it, not to the floor below, or it stays in the sky when that slab has gone.
const near = (list) => (x, y) => list.reduce((a, b) => { const d = (q) => Math.max(0, abs(x - q.p[0]) - q.props.size[0] / 2) + Math.max(0, abs(y - q.p[1]) - q.props.size[1] / 2); return d(b) < d(a) - 1e-6 ? b : a; });
const s = new Site('dorm-jackson'),
  buff = 'brickTan#b99c72',
  brick = 'brickRed#634135',
  band = 'concrete#c9ad7d',
  z = 0.26,
  h = 4.61;
const walls = [];
for (let t of sides) {
  for (let j = 0; j < 12; j++) {
    let y = -21.55 + 3.65 * j,
      x = -1.5 + 8.1 * t,
      door = j === 2 || j === 6;
    if (t === 1 && j >= 5) continue;
    let q = s.wall('recessed base', [x, y + 1.825 * t], [x, y - 1.825 * t], -1, h, brick, 0, {
      hole: door ? [-1.24, 0.89, 1.24, 4.27] : [-1.39, 1.45, 1.39, 4.63],
      back: cream,
      build: 'brick',
    });
    if (!door) s.glass(q, bronze, 'glass#514637', 2, 1);
    walls.push(q);
  }
  for (let j = 0; j < 4; j++) {
    let x = -7.575 + 4.05 * j,
      y = -1.5 + 21.9 * t;
    walls.push(s.wall('blank base', [x - 2.025 * t, y], [x + 2.025 * t, y], -1, h, brick, 0, { build: 'brick', back: cream }));
  }
}
let r = s.info.footprints[0];
for (let i of seq(5)) {
  const A = r[i],
    B = r[i + 1],
    n = i === 2 ? 5 : 1;
  for (let j of seq(n)) {
    let a = A.map((v, k) => v + ((B[k] - v) * j) / n),
      b = A.map((v, k) => v + ((B[k] - v) * (j + 1)) / n),
      door = i === 2 && j === 1;
    const q = s.wall('game wing', b, a, -1, h, brick, 0, {
      hole: door ? [-1.29, 0.9, 1.29, 4.42] : [-1.59, 1.35, 1.59, 4.67],
      back: cream,
    });
    if (!door) {
      const w = s.glass(q, black, 'glass#49616c', 3, 1);
      for (let j = 0; j < 14; j++) {
        const pt = (i) => [1.58 * cos((i * PI) / 14), 0.137, 0.56 + 1.1 * sin((i * PI) / 14)];
        const p = [(j < 7 ? 1 : -1) * 1.59, 0.138, 1.67];
        w.face(brick, pt(j), pt(j + 1), p);
        w.rod(pt(j), pt(j + 1), 0.046, black, 5, 0.046, false);
      }
    }
    walls.push(q);
  }
}
const ground = s.floor('lobby', -9.72, -23.44, 6.72, 20.5, z, tile, 0, { t: 1.48 });
s.poly('lounge', r.slice(0, 6), z, tile, 0);
const wingRoof = s.poly('lounge roof', r.slice(0, 6), h, 'gravelRoof#978d77', 1, { kind: 'roof', supports: walls.slice(-8) });
const slabs = [];
for (let [x, y, X, Y] of [
  [-9.6, -23.4, 6.6, -9],
  [-9.6, -9, -7.2, -2],
  [-4.8, -9, 0.8, -2],
  [3.2, -9, 6.6, -2],
  [-9.6, -2, 6.6, 20.4],
])
  slabs.push(s.floor('second', x, y, X, Y, h, 'tileFloor#c1ab85', 1, { inside: 1, supports: walls }));
const overLobby = near(slabs);
for (let x of [-6, 2]) stair(s, walls[0], x, -9, z, h, 'Stair ' + x);
for (let i = 0; i < 10; i++) {
  const L = h + i * 3.67;
  for (let t of sides) {
    const x = -1.5 + 8.1 * t;
    for (let j = 0; j < 12; j++) {
      const y = -21.575 + 3.65 * j;
      const q = s.wall('ribbon', [x, y + 1.825 * t], [x, y - 1.825 * t], L, L + 3.67, buff, i + 1, {
        build: 'brick',
        back: cream,
        hole: [-1.765, 0.89, 1.765, 2.39],
      });
      s.glass(q, bronze, 'glass#4c514c', 2);
      q.foot.box(0, 0.18, 0.83, 3.65, 0.25, 0.12, band);
      q.foot.box(0, 0.16, 3.63, 3.65, 0.11, 0.084, bronze);
      if (j === 7 && t === 1) q.foot.box(0, 0.53, 1.835, 3.25, 1.12, 3.67, 'brickRed#513930');
    }
    for (let j = 0; j < 4; j++) {
      const y = -1.5 + 21.9 * t;
      const q = s.wall('blind end', [-9.6 + 4.05 * j, y], [-5.55 + 4.05 * j, y], L, L + 3.67, buff, i + 1, { build: 'brick' });
      q.foot.box(0, 0, 3.61, 4.06, 0.29, 0.058, bronze);
    }
  }
}
for (let i of seq(10))
  s.floor('roof', -9.6, -23.4 + i * 4.38, 6.6, -19.02 + i * 4.38, 41.38, 'membrane#a49984', 11, { kind: 'roof' });
s.wall('overrun', [3.63, 5.76], [7.65, 5.76], 41.3, 43.72, 'brickRed#5c4135', 12, { t: 3.61 });
const g = ground.global.at(0, 0, z);
reception(s, g.at(-3.11, 6, 0, PI / 2), 'Jackson');
for (let t of sides) {
  g.box(t * 4.74, 6.92, 1.85, 0.16, 16.6, 3.71, cream);
  g.box(t * 3.55, 6.93, 3.57, 1.11, 16.69, 0.37, cream);
  g.box(t * 3.92, 6.93, 0.11, 0.19, 16.68, 0.22, black);
}
slabs.at(-1).global.box(0, 6.94, z + 4.02, 8.13, 16.87, 0.23, 'ceilingTile#efece2');
for (let j of seq(4)) s.lamp(0, 1.41 + 3.74 * j, 3.68, 580, 5.2);

lifts(g.at(0, 16, 0, PI));
for (let k of sides) {
  g.box(k * 3.7, 5, 0.01, 0.25, 22, 0.018, black);
  g.box(k * 3.7, 5, 3.84, 0.58, 22, 0.44, wine);
  for (let i = 0; i < 6; i++) overLobby(k * 2.9, i * 3).global.rod([k * 2.9, i * 3, z + 3.86], [k * 2.9, i * 3, z + 4.14], 0.14, light, 10);
}
for (let j = 0; j < 6; j++) {
  g.chair(3.31, 2 + j * 1.12, 0, -PI / 2, 'canvas#b09671');
  g.box(3.32, 2 + j * 1.12, 0.34, 0.71, 0.91, 0.52, 'canvas#b09671');
  const b = g.at(3.8, 2 + j * 1.12, 1.81, PI / 2);
  b.box(0, 0, 0, 1.08, 0.069, 1.14, bronze);
  b.box(0, 0.04, 0, 0.98, 0.057, 1.04, j % 2 ? 'paint#62909a' : wine);
  for (let k of seq(4)) b.box(0.21 * k - 0.34, 0.09, 0.11 * sin(k * 3), 0.17, 0.024, 0.36, bone);
}
for (let j = 0; j < 3; j++) {
  const q = g.at(11.8, 3 + j * 4);
  q.box(0, 0, 0.76, 2.18, 1.12, 0.14, maple);
  for (let k of sides) {
    q.box(0.88 * k, 0, 0.34, 0.08, 0.95, 0.69, black);
    q.chair(0, k * 0.99, 0, k < 0 ? PI : 0, maple);
  }
  for (let u of seq(8))
    for (let v of seq(8)) q.box((u - 3.5) * 0.124, (v - 3.5) * 0.124, 0.84, 0.124, 0.124, 0.025, (u + v) % 2 ? bone : black);
}
g.box(10.11, 18.8, 2, 6.91, 0.12, 3.91, 'paint#c9ab6b');
g.at(10, 18.72, 2, PI).text(NAMES['TEXAS STATE'], 0, 0.01, 0, 4.9, 0.52, bronze, true);
for (let x of [-6, 0, 5, 12]) for (let y of [-14, -4, 4, 13]) s.lamp(x, y, z + 3.49, 135, 5);
for (let j = 0; j < 5; j++) bedroom(s, slabs.at(-1), 'Jackson', j, -5.31, 1.74 + j * 3.65, h, PI / 2);
for (let j = 0; j < 6; j++) s.lamp(-3.9, -1 + j * 3.7, h + 2.89, 300, 5);
const wing = walls.at(-5).global;
for (let j = 0; j < 16; j++) {
  const pt = (k) => [16.15 + 4.1 * cos(((k - 8) * PI) / 16), -1 + 4.1 * sin(((k - 8) * PI) / 16), 4.23];
  wing.face(band, [16.15, -1, 4.23], pt(j), pt(j + 1));
  wing.rod(pt(j), pt(j + 1), 0.19, brick, 5, 0.19, false);
}
wing.at(18, 2.61, 0, -PI / 2).sign('Jackson Hall');
for (let j = 0; j < 3; j++) {
  const q = wing.at(19.81, 4.05 + j * 4.52, -0.71);
  q.rod([0, 0, 0], [0, 0, 1.32], 1.86, buff, 16, 1.88);
  q.rod([0, 0, 1.32], [0, 0, 1.44], 1.97, band, 16);
  q.rod([0, 0, 1.43], [0, 0, 1.48], 1.64, 'paint#514337', 16);
  q.rod([0, 0, 1.47], [0.34, 0.12, 7], 0.28, oak, 7, 0.13);
  for (let i = 0; i < 13; i++) {
    const b = q.at(0.15, 0, 3.65 + i * 0.21, i * 2.41);
    b.rod([0, 0, 0], [2.6, 0, 2], 0.114, oak, 5, 0.043);
    for (let j of [-1, 0, 1])
      b.rod(
        [1.9, 0.7 * j, 1.24 + j * 0.41],
        [1.64, 0.78 * j, 2.74 + j * 0.41],
        1.15 + s.random() * 0.62,
        i % 2 ? 'canvas#66633c' : 'canvas#525738',
        6,
        0.42 + s.random() * 0.19,
      );
  }
}
s.place('Reception', -4.6, 6, z);
s.place('Game room', 10, 5, z);
s.place('Corridor', -3, 9, h);
s.route('Foyer', [-10.5, -14.28, 0.03], [6.6, -14.28, z]);
s.route('Corridor', [-3.8, -1, h], [-3.8, 18, h]);
s.shot('jackson', [47, -47, 1.8], [0, 0, 19], 51);
s.shot('end', [22, 58, 1], [-1, 0, 19.5], 51);
s.shot('rear', [-52, 24, 2], [-1, 0, 19], 54);
s.shot('court', [23, -7, 1.64], [15, 8, 3.42]);
s.shot('lobby', [0.41, 1, 1.91], [-0.65, 12, 1.95], 58);
s.shot('boards', [1.52, 1, 1.9], [3.63, 5, 1.83]);
s.shot('games', [8.88, 6, 1.89], [11, 16, 1.96]);
s.banner(-3.81, 13, 3.96, PI);
s.far.box(-1.5, -1.5, 20.6, 16.3, 43.8, 41.2, buff);
s.far.box(6, 5.7, 22, 3.21, 3.7, 43.45, brick);
for (let j = 0; j < 10; j++) s.far.box(-1.5, -1.5, h + 1.61 + j * 3.67, 16.41, 43.64, 1.5, black);
ceiling(s, overLobby, [-4, -1, 4, 14], z + 3.62, z, undefined, true, h - 0.21);
ceiling(s, () => wingRoof, [7, 0, 16, 18], z + 3.66, z, undefined, true, h - 0.23);
ceiling(s, () => slabs.at(-1), [-5, 0, -1, 19], h + 3.12, h, undefined, true, h + 3.22);
cart(slabs.at(-1).global.at(-2.3, 8, h, PI / 2));
s.shot('corridor', [-3.4, 1, h + 1.62], [-4.74, 11, h + 1.43], 63);
const floor2 = slabs.at(-1).global.at(0, 0, h);
floor2.box(-0.63, 10, 1.64, 0.14, 20.1, 3.28, cream);
for (let y of [3.21, 10.8, 16.38]) notices(floor2.at(-0.74, y, 1.59, PI / 2), y < 7 ? 'GAME NIGHT' : 'HALL COUNCIL');
g.box(0, 6.88, 0.025, 6.57, 17.32, 0.05, 'tileFloor#ded3b8');
for (let t of sides) {
  g.box(t * 3.25, 6.88, 0.051, 0.23, 17.32, 0.032, black);
  g.box(t * 3.12, 6.88, 3.51, 0.52, 17.32, 0.21, wine);
}
for (let j of seq(12)) overLobby(1.9, j * 1.28).global.rod([1.9, j * 1.28, z + 3.74], [1.9, j * 1.28, z + 4.14], 0.09, light, 9);
s.shot('games', [9.6, 1.11, 1.87], [11, 14, 1.72], 61);
floor2.box(-2.86, 9.6, 3.28, 4.92, 21, 0.15, cream);
floor2.box(-2.86, 19.91, 1.57, 4.92, 0.25, 3.2, wine);
for (let t of sides) {
  floor2.box(-2.86 + t * 0.81, 19.76, 1.16, 1.53, 0.11, 2.38, 'lumber#976649');
  floor2.box(-2.86 + t * 0.81, 19.69, 1.51, 0.45, 0.13, 0.54, 'paint#90a2ae');
}
for (let y of [8, 14, 17]) s.lamp(10, y, z + 3.35, 790, 6.8);
g.box(10.08, 18.68, 2.84, 6.9, 0.21, 0.45, wine);
g.box(0, 15.68, 3.17, 9.58, 0.51, 0.66, wine);
s.shot('lobby', [0.84, 0.24, 1.91], [-1.13, 9.48, 2.01], 61);
s.shot('games', [10.4, 8.46, 1.91], [11, 17.3, 1.79], 67);
for (let x of [8.64, 13.62])
  for (let y of [12.11, 16.7]) {
    wingRoof.global.box(x, y, z + 3.77, 1.58, 0.49, 0.086, 'paint#ffffe4!0.16');
    for (let k of sides) wingRoof.global.box(x + k * 0.6, y, (z + 3.8 + h - 0.23) / 2, 0.014, 0.014, h - 0.23 - z - 3.8, bronze, 60);
    s.lamp(x, y, z + 3.22, 750, 6.07);
  }
for (let t of sides) {
  const v = g.at(11.8, 11 + t * 0.998, 0, t < 0 ? PI : 0);
  v.text('*', 0, 0.29, 0.744, 0.25, 0.24, bone);
}
s.shot('games', [8.24, 10.23, 1.87], [11.89, 15.24, 1.51], 64);
s.extra = {
  probes: [
    [-6, -10, 0.4],
    [15.7, 18.6, 8.5],
  ],
};
await s.save(
  'The ribbon windows, dark lift shaft, courtyard wing, lobby desk, games tables and double rooms are based on photographs and housing plans. The floor gap to the roof, circulation and terrace planting are inferred. Upper floors are exterior only.',
);
