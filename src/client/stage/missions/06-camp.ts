import type { Vec3 } from '../../../shared/types.ts';
import { FENCES, riser } from '../../../../content/missions/06-home-court/board.ts';
import { row } from '../../../../content/missions/06-home-court/places.ts';
import { iron, noise, oak, steel, tar } from '../things/grips.ts';
import { blend, look, mix, sides, thing, w, type Draw, type Look, type Make } from '../things/make.ts';

// Two hundred men have slept in these stands: seats torn off, blankets over the backs, straw, buckets, sacks, a banner on the rail.
// Close to the four aisles, where people walk, and less with every metre. Each corner is one mesh. And all the railings of both
// stands are one mesh too, instead of eighty, which pays for the camp.

/** The stands as tools/city/heroes/strahan/model.mjs builds them (`bank` in stadium/kit.mjs), seen from the foot of an aisle: x along the rows, y up from the hall's floor, z up the stand. */
export const AISLE = 8.5, FRONT = 10.7, FLOOR = -0.06;
const DEEP = 0.78, SEATS = 11, STEP = 6 / SEATS;
/** Where a row begins, and its step. The lower ten can be pushed in, the upper ten cannot. */
export const tread = (r: number): [y: number, z: number] => (r < 10 ? [0.395 * (r + 1), DEEP * r] : [3.95 + 0.42 * (r - 9), 7.8 + DEEP * (r - 10)]);
/** Middle of a seat, counted from the aisle. */
const place = (way: number, seat: number) => way * (1.25 + (seat + 0.5) * STEP);
const PAN = 0.325;

const wool = (c: number, stripe: number): Look => look('cloth', (x, _, z) => (Math.abs(Math.sin(z * 4.2 + 0.4)) < 0.16 ? stripe : noise(x, z, x) > 0.5 ? blend(c, 0x2c2a26, 0.25) : c), { edge: 0, under: blend(c, 0xd8cfc0, 0.3) });
const WOOLS = [wool(0x847a64, 0x7a2f2a), wool(0x5f5a50, 0x8d8468), wool(0x6e4a34, 0x3a2a22), wool(0x4e5a5c, 0x8a7a54)];
const HAY = look('cloth', (x, y, z) => (noise(x * 3, y, z * 3) > 0.3 ? 0xb89a55 : noise(z * 4, x, x * 2) > 0.2 ? 0x8e7438 : 0xa3874a), { rough: 1, edge: 0 });
const SACK = look('cloth', (x, y, z) => (noise(x, y, z) > 0.7 ? 0x6c5a3e : 0x8d7852), { rough: 1, edge: 0 });

/** Its shell, off the bracket: 0.46 wide, origin where back and seat meet. The front is towards -z. */
function shell(m: Make, c: number) {
  const skin = look('plastic', (x, y, z) => (noise(x * 5, y * 5, z * 5) > 0.7 ? blend(c, 0x2a2420, 0.45) : c), { rough: 0.5, under: blend(c, 0xd8cfc0, 0.4), wear: 0.15 });
  const line: [y: number, z: number][] = [[-0.015, -0.4], [-0.02, -0.2], [0, 0], [0.24, 0.07], [0.44, 0.1]];
  m.sheet(skin, 4, 4, (u, t) => { const [y, z] = line[Math.round(t * 4)], x = u - 0.5; return [-x * 0.46, y + 0.1 * x * x * (t < 0.5 ? 1 : 0), z - (t > 0.5 ? 0.12 * x * x : 0)]; });
  m.box(steel, [0, -0.045, -0.12], [0.3, 0.05, 0.05], [0, 0, 0], 0);
}
/** How a thing with two sides comes to rest: like a tent on both ends, on its back, or the way it was made. */
const TENT = 3.9, BACK = 1.5, UP = 0.06;
/** Torn off and dropped. It comes down to `y` by itself. */
function torn(m: Make, at: Vec3, [rests, turn, tilt]: Vec3, c: number) {
  const from = m.out.position.length;
  m.at(at, [0, turn, 0], () => m.at([0, 0, 0], [rests, 0, tilt], () => shell(m, c)));
  let low = 1e9;
  for (let i = from + 1; i < m.out.position.length; i += 3) low = Math.min(low, m.out.position[i]);
  for (let i = from + 1; i < m.out.position.length; i += 3) m.out.position[i] += at[1] - low;
}
/** Over the backs of `n` seats to dry, down in front to the edge of the seat and behind to the hip of whoever sits there. */
function over(m: Make, r: number, x: number, n: number, k: number) {
  const [y, z] = tread(r), way: [y: number, z: number][] = [[PAN - 0.13 - 0.04 * w(k), 0.03], [PAN + 0.012, 0.055], [PAN + 0.02, 0.41], [PAN + 0.09, 0.455], [0.8, 0.515], [0.84, 0.565], [0.79, 0.615], [0.42 + 0.08 * w(k + 3), 0.625]], wide = n * STEP;
  m.sheet(WOOLS[k % 4], 7, 7, (u, t) => { const [a, b] = way[Math.round(t * 7)], s = 0.5 - u, hem = t === 0 || t === 1 ? 0.035 * w(k + u * 9) : 0; return [x + s * wide + 0.05 * w(k + t * 5) + 0.06 * (t - 0.5), y + a + hem, z + b + 0.008 * w(u * 11 + k)]; });
}
/** Somebody has slept across three seats, and this is how it was left. */
function slept(m: Make, r: number, x: number, k: number) {
  const [y, z] = tread(r);
  m.sheet(WOOLS[(k + 1) % 4], 12, 5, (u, t) => { const s = 0.5 - u, lift = 0.05 * Math.max(0, w(u * 13 + k)) * Math.sin(t * Math.PI) + (u > 0.7 ? 0.1 * Math.sin(t * Math.PI) * (u - 0.7) / 0.3 : 0), edge = t === 0; return [x + s * 1.55 + 0.05 * w(t * 7 + k), y + PAN + (edge ? -0.1 + 0.03 * w(u * 17 + k) : 0.012 + lift), z + mix(0.06, 0.43, t) - (edge ? 0.03 : 0)]; });
}
/** Straw, trodden flat in the gutter behind a row. */
export function straw(m: Make, r: number, x: number, long: number, k: number) {
  const [y, z] = tread(r), b = z + 0.665;
  m.sheet(HAY, 9, 2, (u, t) => { const s = 0.5 - u, end = 1 - (2 * u - 1) ** 6; return [x + s * long, y + 0.004 + 0.03 * end * (t === 0.5 ? 1 + 0.5 * w(u * 23 + k) : 0.1), b + (t - 0.5) * (0.17 + 0.04 * w(u * 31 + k + t)) * (0.35 + 0.65 * end)]; });
  for (let i = 0; i < 7; i++) { const a = w(i * 3 + k) * 3, c = x + long * 0.42 * w(i + k * 5), l = 0.1 + 0.05 * w(i * 7); m.at([c, y + 0.03, b + 0.02 * w(i * 5)], [0.12 * w(i + 2), a, 0], () => m.flat(HAY, [[-l, -0.004], [l, -0.003], [l, 0.003], [-l, 0.004]].map(([p, q]) => [p, q] as const), 0)); }
}
/** Staves and two hoops, half a cubit high. */
function pail(m: Make, at: Vec3, lies = 0) {
  m.at(lies ? [at[0], at[1] + 0.135, at[2]] : at, lies ? [0, lies, Math.PI / 2 + 0.12] : [0, 0, 0], () => {
    m.turn(oak, [0, lies ? -0.12 : 0, 0], [[0, 0.01], [0.105, 0], [0.135, 0.25], [0.12, 0.25], [0.1, 0.06]], 9);
    for (const y of [0.05, 0.19]) m.turn(iron, [0, lies ? -0.12 : 0, 0], [[0.105 + y * 0.12, y], [0.114 + y * 0.12, y + 0.012], [0.109 + y * 0.12, y + 0.028]], 9);
  });
}
const sack = (m: Make, at: Vec3, turn: number, size = 1) => m.at(at, [0, turn, 0], () => m.ball(SACK, [0, 0.1 * size, 0], [0.42 * size, 0.23 * size, 0.27 * size], [0, 0, 0], 9, 6, (x, y) => 1 + 0.08 * Math.sin(x * 7) - 0.12 * Math.max(0, -y)));
// The walking ramp starts 90 cm behind the first physical riser. Its height put
// the posts through the concrete. Set the straight end rails between the first and last risers.
const slope = 8.15 / 15.6;
const bed = (x: number) => FLOOR + (Math.abs(x) - FRONT) * slope;
/** A cloth over the rail at the far end of the rows, in the colours of whoever slept below it. */
function hung(m: Make, r: number, x: number, [a, b]: [number, number]) {
  const z = tread(r)[1] + 0.3, top = bed(FRONT + z) - FLOOR + 0.98;
  const dye = look('cloth', (s, y, t) => { const u = (t - z) / 1.5, across = Math.abs(y - (top - 0.37) - u * 0.78) < 0.09; return across ? 0xb98a3a : u > 0 ? a : b; }, { edge: 0, under: 0xa39a86, wear: 0.12 });
  // It hangs over a rail that climbs with the stand, longer on the side one looks at.
  m.sheet(dye, 8, 7, (u, t) => {
    const s = (0.5 - u) * 1.5, climbs = s * slope, side = -Math.sign(x), drop = t < 0.28 ? 0.34 * (1 - t / 0.28) : 0.52 * ((t - 0.28) / 0.72), fold = 0.035 * Math.sin(u * 15) * Math.min(1, drop * 2);
    return [x + side * (t < 0.28 ? -0.045 : 0.045) * Math.min(1, drop * 12) + side * fold, top + 0.04 + climbs - drop - (t === 1 ? 0.05 * w(u * 21) : 0), z + s];
  });
}

const LOW = 0x593543, HIGH = 0xb98f55, shade = (r: number) => (r < 10 ? LOW : HIGH);
/** `inner`: which side of the aisle the tunnel is on. The lower rows there go in and out, and are drawn by `rows`. */
const corner = (inner: 1 | -1, k: number): Draw => (m) => {
  const outer = -inner;
  // Low on the outer side, where one goes up.
  straw(m, 0, place(outer, 1.5), 1.9, k); straw(m, 2, place(outer, 2.5), 2.6, k + 1); straw(m, 5, place(outer, 1), 1.7, k + 2); straw(m, 8, place(outer, 3), 2.2, k + 3);
  over(m, 1, place(outer, 1), 2, k); over(m, 4, place(outer, 3.5), 2, k + 1); over(m, 7, place(outer, 0.5), 2, k + 2); over(m, 9, place(outer, 5), 2, k + 3);
  slept(m, 3, place(outer, 2), k); slept(m, 6, place(outer, 5), k + 2);
  torn(m, [place(outer, 0), tread(2)[0] + PAN, tread(2)[1] + 0.2], [TENT, 0.5 * k, 0.1], LOW);
  torn(m, [place(outer, 4), tread(4)[0] + PAN, tread(4)[1] + 0.22], [UP, 1.4 + k, 0.1], LOW);
  torn(m, [place(outer, 1), tread(8)[0] + PAN, tread(8)[1] + 0.2], [BACK, 2.2, 0], LOW);
  // On the floor before the first row.
  torn(m, [outer * 1.9, 0, -0.5], [BACK, 0.7 + k, 0], LOW); torn(m, [outer * 3.4, 0, -0.35], [TENT, 2.4 * k, 0], LOW);
  pail(m, [outer * 1.45, 0, -0.28]); pail(m, [place(outer, 2), tread(5)[0] + PAN, tread(5)[1] + 0.26], 1.3); sack(m, [outer * 2.5, 0, -0.25], 0.2); sack(m, [outer * 2.75, 0, -0.5], 1.1, 0.85);
  sack(m, [place(outer, 0.4), tread(3)[0] + PAN, tread(3)[1] + 0.25], 0.3, 0.8);
  // The bank on the left is the route up from the broken rows. The camp
  // uses the surviving seats across the adjoining aisle for those bundles.
  const upper = (seat: number) => inner < 0 ? place(outer, seat + 5) : place(inner, seat);
  straw(m, 11, place(outer, 1.5), 1.8, k + 4); straw(m, 12, upper(1.5), 2, k + 5); straw(m, 15, upper(2), 1.7, k + 6);
  over(m, 12, place(outer, 2), 2, k + 5); over(m, 11, upper(1), 2, k + 6); over(m, 14, upper(3.5), 2, k); over(m, 17, upper(0.6), 2, k + 1);
  slept(m, 13, upper(2), k + 1); slept(m, 14, place(outer, 2.5), k + 3);
  torn(m, [upper(0), tread(13)[0] + PAN, tread(13)[1] + 0.2], [TENT, 1.1, 0], HIGH); torn(m, [place(outer, 0), tread(15)[0] + PAN, tread(15)[1] + 0.2], [UP, 4 + k, 0.1], HIGH);
  torn(m, [upper(1), tread(16)[0] + PAN, tread(16)[1] + 0.2], [BACK, 5, 0], HIGH);
  pail(m, [upper(0), tread(15)[0] + PAN, tread(15)[1] + 0.25]);
  hung(m, 4, outer * (15.4 - AISLE), k % 2 ? [0x7a1c20, 0x2b3c52] : [0x40553a, 0xc9bb98]);
};
/** The lower rows beside the tunnel, as far as four seats in. */
const lower = (inner: 1 | -1, k: number): Draw => (m) => {
  straw(m, 1, place(inner, 1.5), 1.9, k); straw(m, 4, place(inner, 2), 2.2, k + 1); straw(m, 7, place(inner, 1), 1.6, k + 2);
  over(m, 0, place(inner, 2.5), 2, k + 1); over(m, 3, place(inner, 0.6), 2, k + 2); over(m, 6, place(inner, 2), 2, k + 3);
  slept(m, 5, place(inner, 2.2), k + 1);
  for (const [r, s, a] of [[1, 0, 0.6], [4, 3, 2.3], [7, 1, 4]] as const) torn(m, [place(inner, s), tread(r)[0] + PAN, tread(r)[1] + 0.2], [r === 4 ? BACK : TENT, a + k, 0.1], shade(r));
  pail(m, [place(inner, 1), tread(2)[0] + PAN, tread(2)[1] + 0.25], 0.8);
};
/** The railings of both stands, in hall metres: along the ends and beside the tunnels, and behind the last row. The simulation has walls in the same places. */
const rails: Draw = (m) => {
  const run = (a: Vec3, b: Vec3, posts: number, end = false) => {
    const at = (u: number, y: number): Vec3 => [mix(a[0], b[0], u), (end ? bed(mix(a[0], b[0], u)) : mix(a[1], b[1], u)) + y, mix(a[2], b[2], u)];
    m.rod(steel, at(0, 0.98), at(1, 0.98), 0.064, 0.064, 6); m.rod(tar, at(0, 0.32), at(1, 0.32), 0.042, 0.042, 4);
    for (let i = 0; i <= posts; i++) m.rod(tar, at(i / posts, end ? -0.16 : -0.2), at(i / posts, 0.98), 0.045, 0.045, 4);
  };
  for (const s of sides) {
    for (const { from, z } of FENCES) run([s * from, row(from), z], [s * 26, row(26), z], Math.round((26 - from) / 1.86), Math.abs(z) > 15);
    for (const [z0, z1] of [[-19.5, -0.85], [1.2, 15.8]]) run([s * 26.3, 7.6, z0], [s * 26.3, 7.6, z1], Math.round((z1 - z0) / 2.08));
  }
};

export const camp = {
  standRails: thing('stand', [52.664, 8.478, 35.345], rails),
  campLeft: thing('stand', [5.846, 8.151, 14.673], corner(-1, 1)),
  campRight: thing('stand', [10.97, 8.151, 14.892], corner(1, 2)),
  campRowsLeft: thing('stand', [2.584, 3.21, 6.217], lower(-1, 3)),
  campRowsRight: thing('stand', [2.49, 3.241, 6.209], lower(1, 4)),
};

// A torn blanket caught by the ends of the treads when the seats shear
// off. Each fold follows the actual riser, down to the hem on the step.
const stripped: Draw = (m) => {
  const folds: [number, number][] = [];
  for (let i = 5; i < 12; i++) {
    const { x, height, depth } = riser(i), z = -x - FRONT, y = height - FLOOR;
    folds.push([z - depth / 2 - 0.006, y + 0.016], [z, y + 0.008], [z + depth / 2 - 0.024, y + 0.018]);
  }
  m.sheet(WOOLS[1], 12, folds.length - 1, (u, v) => {
    const [z, y] = folds[Math.round(v * (folds.length - 1))];
    const wrinkle = Math.sin(21 * u + 3 * v) + Math.sin(9 * u - 7 * v);
    return [-1.35 - 0.87 * u - 0.12 * v + 0.03 * w(v * 13), y + 0.009 * (2 + wrinkle), z - 0.008 * (2 + wrinkle)];
  });
};
export const wreckage = { campSteps: thing('stand', [1.012, 1.260, 2.269], stripped) };
