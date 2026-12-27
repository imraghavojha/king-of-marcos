import { backCentre, backHalf, chairPanel } from '../../shared/supper-chair.ts';
// Parts that are visible but have no body of their own in strip-tapo and the supper scene.
// Only the lens asks for them. A seat must not turn into a wall for its occupant.
import type { Vec3 } from '../../shared/types.ts';
import type { World } from '../../sim/world.ts';
import { room, yaw } from '../../../content/missions/03-dine-in/places.ts';

export function tippedTables(progress: number) {
  const angle = 1.49 * progress,
    up = Math.max(0.56 * Math.sin(angle), 0.65 * Math.sin(angle) - 0.7345 * Math.cos(angle));
  // Pivot on the outer pair of feet, then on the rim. Rolling at floor level
  // used to bury the lower half of each table under the tiles.
  return [
    { key: 'tipped', position: room(1.2, -5.6, up), yaw: yaw + 0.5, roll: angle },
    { key: 'tipped2', position: room(-3.2, -7.6, up), yaw: yaw - 0.7, roll: -angle },
  ];
}

function board(at: Vec3, turn: number, roll: number, half: Vec3, owner = -1) {
  const c = Math.cos(turn),
    s = Math.sin(turn),
    co = Math.cos(roll),
    si = Math.sin(roll);
  return {
    at,
    half,
    owner,
    axes: [
      [c * co, si, -s * co],
      [-c * si, co, s * si],
      [s, 0, c],
    ],
  };
}
type Board = ReturnType<typeof board>;
type Table = { key: string; position: Vec3; yaw: number; roll?: number };
function oak(t: Table) {
  const q = board([...t.position], t.yaw, t.roll ?? 0, [0.65, 0.0315, 0.355]);
  // effects.ts draws the oak 766 mm above the pivot in the table's frame.
  for (let i = 0; i < 3; i++) q.at[i] += 0.766 * q.axes[1][i];
  return q;
}
const fallen = tippedTables(1).map(oak);
const seats: Board[] = [board(room(-1.54, -1.79, backCentre), yaw, 0, [0.625, backHalf, 0.105], chairPanel)];
for (const [id, x, d] of [
  [17, -2.71, -7.09],
  [18, -0.39, -7.09],
  [19, -2.71, -5.79],
  [20, -2.71, -4.49],
  [21, -2.71, -3.19],
  [22, -0.39, -3.19],
])
  seats.push(board(room(x, d, 0.76), yaw, 0, [0.065, 0.325, 0.62], id));
for (let i = 0; i < 6; i++)
  seats.push(board(room(-5.44, -7.7 + 2.5 * (i >> 1) + (i % 2 ? 1 : -1) * 1.16, 0.77), yaw, 0, [0.67, 0.41, 0.065], 252 + i));

// Panel 224 is only a 16 cm pallet. Its ten cases and six sacks are in
// the same mesh and fall with it when the player cuts the strap. Keep
// the step at the top: the back row has just one layer of sacks.
for (const side of [-1, 1]) {
  for (let i = 0; i < 5; i++)
    seats.push(board(room(-3.61 + side * 0.27, -1.27, 0.38 + i * 0.438), yaw, 0, [0.2625, 0.213, 0.485], 224));
  seats.push(board(room(-3.61 + side * 0.32, -1.78, 1.2), yaw, 0, [0.033, 1.055, 0.0275], 224));
}
for (const [x, d, y, width, depth] of [
  [-3.87, -1.49, 2.579, 0.52, 0.42],
  [-3.31, -1.49, 2.579, 0.507, 0.411],
  [-3.87, -1.03, 2.579, 0.497, 0.44],
  [-3.31, -1.03, 2.579, 0.485, 0.448],
  [-3.87, -1.49, 2.99, 0.449, 0.481],
  [-3.31, -1.49, 2.99, 0.442, 0.496],
])
  seats.push(board(room(x, d, y), yaw, 0, [width / 2, 0.2355, depth / 2], 224));

const seen = new WeakMap<World, Board[]>();
/** One rendered frame, including a restart with no overturned tables. */
export function supperFrame(w: World, notes: readonly Table[]) {
  seen.set(w, notes.filter((n) => n.key === 'tipped' || n.key === 'tipped2').map(oak));
}

/** Intersect each thin board in its own axes. A zero length direction with a
 * positive margin asks whether the lens plane would start inside a board. */
export function supperRay(w: World, from: Readonly<Vec3>, d: Readonly<Vec3>, far: number, margin = 0) {
  if (Math.abs(from[0] - 2663) > far + 15 || Math.abs(from[2] + 329) > far + 15 || Math.abs(from[1] + 31) > far + 4)
    return far;
  const base = w.panelBase?.(1965);
  if (base === undefined) return far;
  // A lab replay without a stage still has the sign clock. The tables are
  // fully over before it starts moving.
  const course = w.course;
  const props = seen.get(w) ?? (course?.def?.pieces?.[0]?.id === 'sign' && course.begun(0) ? fallen : undefined);
  for (const boards of [seats, props]) {
    if (!boards) continue;
    outer: for (const q of boards) {
      const x = from[0] - q.at[0],
        y = from[1] - q.at[1],
        z = from[2] - q.at[2];
      if (Math.abs(x) > far + 1.5 + margin || Math.abs(z) > far + 1.5 + margin) continue;
      if (q.owner !== -1 && (!w.boxes[base + q.owner] || w.boxes[base + q.owner].b !== 1965 || !w.active(base + q.owner)))
        continue;
      let lo = 0,
        hi = far;
      for (let i = 0; i < 3; i++) {
        const axis = q.axes[i],
          p = x * axis[0] + y * axis[1] + z * axis[2],
          v = d[0] * axis[0] + d[1] * axis[1] + d[2] * axis[2],
          h = q.half[i] + margin;
        if (Math.abs(v) < 1e-9) {
          if (Math.abs(p) > h) continue outer;
          continue;
        }
        const a = (-h - p) / v,
          b = (h - p) / v;
        lo = Math.max(lo, Math.min(a, b));
        hi = Math.min(hi, Math.max(a, b));
        if (hi < lo) continue outer;
      }
      far = lo;
    }
  }
  return far;
}
