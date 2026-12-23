import {blinds} from '../dorm-kit/cloth.mjs'
import {vanity} from '../dorm-kit/wash.mjs'
import { notices, striped } from '../dorm-kit/interiors.mjs';
import { cart } from '../dorm-kit/interiors.mjs';
import { ceiling } from '../theatre-center/lighting.mjs';
import {
  Site,
  seq,
  sides,
  turn,
  between,
  PI,
  sin,
  cos,
  hypot,
  atan2,
  abs,
  min,
  max,
  ceil,
  round,
  black,
  steel,
  bone,
  oak,
  bronze,
  light,
  wine,
  tile,
} from '../theatre-center/kit.mjs';
import { bedroom, stair, reception, lifts, sofa, cream, gold, maple, navy, mat } from '../dorm-kit/interiors.mjs';
const s = new Site('dorm-san-jacinto'),
  sand = 'stucco#b89875',
  stone = 'ashlar#d6c4a7',
  pink = 'seamMetal#be8176',
  seam = 'paint#a7655c';
const z = 0.29,
  h = 4.31,
  ring = s.info.footprints[0],
  walls = [];
function arch(q, width) {
  const f = q.foot;
  for (let t of sides) {
    const u = (i) => [width * cos((i * PI) / 12), 0.215, 2.43 + 0.81 * sin((i * PI) / 12)];
    for (let j = 0; j < 6; j++) {
      const i = t < 0 ? j + 6 : j;
      f.face(stone, [t * width, 0.215, 3.29], u(i), u(i + 1));
      f.rod(u(i), u(i + 1), 0.083, stone, 4, 0.083, false);
    }
  }
}
function buildSide(A, B, j, court) {
  const len = hypot(B[0] - A[0], B[1] - A[1]),
    n = len > 6 ? round(len / 5) : 1;
  const isPorch = A[1] < -27 && B[1] < -27 && abs(A[0] + B[0]) < 3;
  for (let u = 0; u < n; u++) {
    const a = between(A, B, u / n),
      b = between(A, B, (u + 1) / n),
      W = len / n;
    const open = W > 3.86 && (court || abs(a[1]) > 27 || isPorch);
    let below = s.wall('rusticated foundation', a, b, -6, z, stone, 0, { build: 'limestone' });
    const q = s.wall('arcade', a, b, z, h, stone, 0, {
      hole: open ? [-W * 0.395, -0.4, W * 0.395, 3.27] : null,
      back: cream,
      t: 0.39,
      supports: [below],
    });
    walls.push(q);
    if (open) arch(q, W * 0.395);
    if (W > 2.6) q.foot.box(0, 0.23, 3.88, W + 0.03, 0.49, 0.25, stone);
    const front = s.wall('projecting bay', a, b, h, 15.47, sand, 1, { t: 0.24, back: cream, supports: [q] });
    if (W > 3.75) {
      // The deep returns in the footprint are blank. The projecting faces have paired stacks.
      for (let k of seq(3))
        for (let t of sides) {
          const f = front.foot.at(t * W * 0.236, 0.148, 1.64 + k * 3.68);
          f.box(0, 0, 0, 1.04, 0.103, 1.71, bronze, 16);
          f.box(0, 0.061, 0, 0.92, 0.046, 1.54, k === 2 ? 'paint#405260' : 'paint#425a67', 16);
          f.box(0, 0.112, 0.1, 0.92, 0.06, 0.06, steel, 16);
          f.box(0, 0.098, -0.9, 1.18, 0.27, 0.097, stone, 23);
        }
    }
    front.foot.box(0, 0, 11.07, W + 0.04, 0.7, 0.24, seam);
    if (!court && W > 3.8) {
      const roof = front.foot.at(0, 0, 11.2);
      roof.face(pink, [-W / 2, 0.56, 0], [-W / 2, -4.4, 1.57], [W / 2, -4.4, 1.57], [W / 2, 0.56, 0]);
    }
  }
}
for (let i = 0; i < ring.length; i++) buildSide(ring[(i + 1) % ring.length], ring[i], i, false);
const court = [
  [-29, -11],
  [29, -11],
  [29, 11],
  [-29, 11],
];
for (let i of seq(4)) buildSide(court[i], court[(i + 1) % 4], i, true);
const ranges = [
  [-42, -24, 42, -11],
  [-42, 11, 42, 24],
  [-42, -11, -29, 11],
  [29, -11, 42, 11],
];
for (const [x, y, X, Y] of ranges) {
  s.floor('court slab', x, y, X, Y, z, tile, 0, { t: 1.03 });
  const roof = s.floor('hip', x, y, X, Y, 15.47, pink, 2, { kind: 'roof', supports: walls.slice(0, 20) });
  const p = roof.global;
  let w = X - x,
    d = Y - y,
    L = max(w, d),
    D = min(w, d),
    q = p.at((x + X) / 2, (y + Y) / 2, 15.49, w > d ? 0 : PI / 2);
  for (let k of sides) {
    const a = q.at(0, 0, 0, k < 0 ? PI : 0);
    a.face(pink, [L / 2, D / 2, 0], [-L / 2, D / 2, 0], [-(L - D) / 2, 0, 2], [(L - D) / 2, 0, 2]);
    a.face(pink, [L / 2, -D / 2, 0], [L / 2, D / 2, 0], [(L - D) / 2, 0, 2]);
  }
  s.far.box((x + X) / 2, (y + Y) / 2, 7.7, w, d, 15.4, sand);
  s.far.box((x + X) / 2, (y + Y) / 2, 15.83, w + 0.65, d + 0.65, 0.87, pink);
}
const slab = (x, y, X, Y) =>
  s.floor('corridor', x, y, X, Y, h, 'woodFloor#916349', 1, { inside: 1, supports: walls.slice(0, 27) });
const main = slab(-17, -28, 17, -11);
for (let t of sides) {
  const x = 22 * t;
  slab(x - 1.18, -24.22, x + 1.18, -21.5);
  slab(x - 1.18, -14.5, x + 1.18, -11);
  slab(t < 0 ? -42 : 17, -24, x - 1.18, -11);
  slab(x + 1.18, -24, t < 0 ? -17 : 42, -11);
  stair(s, walls[t < 0 ? 40 : 56], x, -21.5, z, h, 'Court stair ' + t);
}
for (let range of ranges.slice(1)) slab(...range);
const g = s.floor('lobby entrance', -4.5, -34, 4.5, -24, z, tile, 0, { t: 1.03 }).global.at(0, 0, z);
for (let t of sides) {
  const q = s.wall('porch pier', [t * 3.28 - 0.22, -37], [t * 3.28 + 0.22, -37], -0.7, 4.61, stone, 0, { t: 0.44 });
  q.box(0, 0, -1.55, 0.65, 0.65, 2, stone);
  for (let j = 0; j < 4; j++) sofa(g.at(t * 9.12, -22.56 + 2.74 * j, 0, (-PI / 2) * t), navy);
  for (let j = 0; j < 4; j++) s.lamp(t * 5, -23 + 3 * j, 3.63, 100, 5);
}
const lantern = s.wall('lantern', [-4.1, -30], [4.1, -30], 15.36, 18.3, stone, 2, { t: 7.8, supports: walls.slice(39, 45) });
const b = lantern.global;
for (let t of sides) {
  b.box(t * 1.94, -33.92, 16.46, 1.42, 0.15, 3.21, 'corrugated#926b54');
  b.box(t * 1.94, -33.95, 16.46, 1.19, 0.16, 2.95, 'corrugated#655959');
}
function pyramid(x, y, z, w, h) {
  for (let j of seq(4)) {
    const q = b.at(x, y, z, (j * PI) / 2);
    q.face(pink, [w, w, 0], [-w, w, 0], [0, 0, h]);
    q.face(pink, [-w, w, 0], [w, w, 0], [0, 0, h]);
    q.box(0, w, 0, 2 * w + 0.16, 0.18, 0.2, seam);
  }
}
pyramid(0, -30, 18.28, 4.55, 1.43);
pyramid(0, -34, 4.53, 4.33, 1.91);
b.rod([0, -30, 19.47], [0, -30, 20.17], 0.74, 'corrugated#bab2a9', 8);
b.rod([0, -30, 20.17], [0, -30, 20.39], 1.03, steel, 8, 0.23);
s.far.box(0, -30, 9.57, 7, 7, 19.14, stone);
reception(s, g.at(-6, -17, 0, PI / 2), 'Jacinto');
lifts(g.at(6, -17, 0, -PI / 2));
g.at(-5.6, -35, 0, PI).sign('San Jacinto/Hall');
for (let j of seq(4)) {
  const x = [8.32, 5.22, -5.22, -8.32][j];
  bedroom(s, main, 'Jacinto', j, x, -23.97, h, PI);
}
const u = main.global.at(0, 0, h);
for (let x of [8.32, 5.22, -5.22, -8.32]) {
  const w = u.at(x, -27.57);
  w.box(0, 0, 1.53, 1.27, 0.14, 1.95, bone);
  w.box(0, 0.08, 1.53, 0.95, 0.1, 1.55, 'paint#6b8396!0.23');
  blinds(w.at(0,.164,.798,PI),.961,1.49,Math.round(Math.abs(x)))
}
for (let k of sides) {
  const v = u.at(10.51 * k, -22.01);
  v.box(0, 0, 1.6, 0.15, 3.94, 3.2, cream);
  v.box(-1.22 * k, -1.84, 1.6, 1.38, 0.14, 3.2, cream);
}

for (let k of sides) {
  const q = u.at(k * 4.1, -22.13);
  sofa(q.at(0, 1, 0, 0), navy);
  sofa(q.at(-1.35 * k, 0, 0, (-k * PI) / 2), navy);
  q.box(0, 0, 0.39, 1.24, 0.64, 0.12, maple);
  s.lamp(k * 4.36, -21.72, h + 2.59, 370, 3.6);
  s.lamp(k * 8.75, -21.72, h + 2.63, 300, 3.46);
  for (let i of sides) q.box(0.51 * i, 0, 0.19, 0.09, 0.5, 0.38, maple);
  const bath = u.at(k * 8.74, -22.23);
  for (let i of seq(7))
    for (let j of seq(7))
      bath.box(-1.29 + 0.43 * i, -1.29 + 0.43 * j, 0.017, 0.427, 0.427, 0.034, (i + j) % 2 ? 'tileFloor#692f36' : tile);
  vanity(bath.at(k*1.345,.078,0,-k*PI/2),'san-jacinto')
  s.place('Suite living ' + k, k * 4.1, -22.73, h);
  s.place('Suite bath ' + k, k * 8.74, -22.23, h);
}
for (let j = -4; j <= 4; j++) {
  const x = j * 6.26;
  s.room('suite entry', [x - 3.13, -20], [x + 3.13, -20], h, h + 3.22, cream, 1, 1.62, { supports: [main] });
  s.lamp(x, -17.86, h + 2.95, 320, 6);
  s.lamp(x, -22.6, h + 2.8, 320, 5);
}
u.box(0, -19.3, 3.26, 31.9, 15.83, 0.18, 'ceilingTile#dcd5c9');
s.place('Court', 0, 0, 0.09);
s.place('Lobby', 0, -17, z);
s.route('Lobby', [0, -35, 0.02], [0, -33, z], [0, -12, z]);
s.route('Court loop', [-18, -12.85, h], [34, -12.85, h], [34, 16, h], [-34, 16, h], [-34, -12.85, h], [-18, -12.85, h]);
s.shot('front', [2.8, -67, 2.36], [0, -26, 9.6], 43);
s.shot('entrance', [-5, -58, 2.16], [0, -30, 9.5], 49);
s.shot('street', [58, 7, 3.63], [44, 4, 7.2], 56);
s.shot('courtyard', [2, 8, 1.67], [14, -13, 6.84]);
s.shot('suite', [2, -23.42, h + 1.55], [4.21, -21, h + 1.24], 63);
s.shot('bath', [7, -20.37, h + 1.53], [8.78, -23, h + 1.11]);
s.shot('lounge', [0, -29, 1.88], [0, -19, 1.73], 58);
for (let k of sides) {
  for (let j of seq(3)) {
    const q = g.at(k * (4.31 + 2.15 * j), -28.62);
    q.rod([0, 0, 0], [0, 0, 0.36], 0.88, stone, 10);
    for (let l of seq(7)) {
      const v = q.at(0.62 * cos(l), 0.53 * sin(l), 0.34);
      v.rod([0, 0, 0], [0, 0, 0.36 + s.random() * 0.45], 0.33, l % 2 ? 'canvas#647846' : 'canvas#596035', 7, 0.16);
    }
  }
}
s.banner(3, -28, 3.9, PI);
ceiling(s, () => main, [-9, -24, 9, -12], z + 3.56, z);
ceiling(s, () => main, [-14, -20, 14, -13], h + 3.05, h);
cart(u.at(-3.91, -18.9, 0, 0.14));
s.shot('corridor', [3.6, -16.3, h + 1.63], [-6, -19.87, h + 1.47], 58);
for (let x of [-6.26, 0, 6.26]) notices(u.at(x + 1.91, -19.885, 1.61), 'HALL NEWS');
for (let k of sides) {
  const q = u.at(k * 4.1, -22.13);
  for (let t of sides) q.box(t * 0.53, 0.77, 0.87, 0.43, 0.21, 0.43, t > 0 ? mat : cream);
  q.box(0, 0, 0.037, 2.72, 2.12, 0.06, mat);
  q.rod([1.36, 1.1, 0], [1.36, 1.1, 1.44], 0.045, steel);
  q.rod([1.36, 1.1, 1.38], [1.36, 1.1, 1.82], 0.29, 'canvas#edc28e!0.08', 12, 0.17);
  s.lamp(k * 4.1 + 1.36, -21.05, h + 1.56, 72, 2.8, 0xffbe73);
  striped(g.at(2.72 * k, -24.64, 0, (k * PI) / 2));
}
s.shot('suite', [5.7, -23.48, h + 1.63], [3.87, -21.36, h + 1.21], 66);
for (let k of sides) {
  const t = u.at(4.1 * k, -20.16, 1.72, PI);
  t.box(0, 0, 0, 1.39, 0.12, 0.94, bronze);
  for (let j of seq(7)) t.box(0.161 * j - 0.49, 0.076, -0.06, 0.133, 0.06, 0.55 + 0.22 * sin(j), j % 2 ? maple : mat);
  const f = g.at(3.51 * k, -25.71, 0, PI);
  f.box(0, 0, 0.44, 1.23, 0.61, 0.06, maple);
  for (let v of sides) f.box(0.51 * v, 0, 0.22, 0.05, 0.57, 0.44, bronze);
}
for (let x of [-18, -14, 14, 18]) s.lamp(x, -17, h + 2.72, 1060, 7);
s.shot('lounge', [1.86, -27, 1.92], [-4.2, -19.27, 1.86], 65);
for (let k of sides) {
  const q = u.at(k * 4.1, -22.13);
  for (let t of sides) q.box(0.49 * t, 0.76, 0.87, 0.43, 0.16, 0.42, t < 0 ? bone : gold);
  for (let x = 0; x < 12; x++)
    for (let y = 0; y < 3; y++)
      q.box(-0.789 + x * 0.14, 1.073, 0.69 + y * 0.101, 0.06, 0.031, 0.052, (x + y) % 3 ? cream : maple, 4);
  const b = u.at(k * 11, -19.89, 1.53);
  b.box(0, 0.021, 0, 0.62, 0.073, 0.31, wine);
  b.text('EXIT', 0, 0.07, 0, 0.47, 0.19, 'paint#f6d6a7!0.055');
}
s.extra = {
  probes: [
    [-12, -24, 0.4],
    [12, -14, 8],
  ],
};
await s.save(
  'Four-storey arcades and bays follow the surveyed notches, with a court inferred from the room plan and exit diagram. Front lantern height, lobby, loop and suite placement are estimates. The four student rooms use the published dimensions. Roof hips, suite partitions and upper windows are simplified.',
);
