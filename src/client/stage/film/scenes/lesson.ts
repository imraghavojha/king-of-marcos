import type { Vec3 } from '../../../../shared/types.ts';
import { CLASS } from '../../../../../content/missions/16-first-day/places.ts';
import type { HandKey, Performance } from '../actor.ts';
import type { Facing, Key } from '../tracks.ts';

const front: Facing = [[0, 0, -1], [0, 1, 0]];
const left: HandKey = { at: [-0.19, 0.777, -0.205], aim: [[0.15, -0.24, -1], [1, 0.15, 0.1]], curl: 0.23 };
const right: HandKey = { at: [0.15, 0.669, -0.21], aim: [[-0.33, -0.14, -1], [-1, 0.1, 0.3]], curl: 0.22 };
const listening: Performance = {
  weight: [[0, 1]], hips: [[0, [0, 0.55, 0.018]]], pelvis: [[0, front]],
  chest: [[0, [[0, -0.07, -1], [0, 1, 0]]]], head: [[0, front]],
  feet: { L: [[0, [-0.155, 0.084, -0.36]]], R: [[0, [0.133, 0.084, -0.295]]] }, toes: [[0, front]],
  hands: { L: [[0, left]], R: [[0, right]] },
};

// A look at the newcomer, a hand to move the bag, then back to the board.
const glance: Facing = [[-0.77, 0.18, -0.63], [0, 1, 0]];
const down: Facing = [[-0.69, -0.68, -0.28], [-0.4, 0.8, 0]];
// Both the bag and the left hand follow the handle, in the seated player's frame.
// The middle of the curled hand lies 7 cm past the wrist and 5 cm below it.
const handle: Key<Vec3>[] = [[3.91, [-0.81, 0.94, 0.062]], [4.28, [-0.59, 1.1, 0.062]],
  [4.57, [-0.425, 0.98, 0.062]], [5.25, [-0.425, 0.49, -0.042]]];
const carry: Key<HandKey>[] = handle.map(([t, [x, y, z]]) => [t, {
  at: [x + 0.073, y + 0.047, z + 0.012], aim: [[-1, -0.26, -0.12], [0, 0.1, -1]], curl: 0.82,
}]);
const beside: Performance = {
  ...listening,
  chest: [[0, front], [1.7, front], [3.25, [[-0.26, -0.1, -1], [0, 1, 0]]],
    [3.9, [[-0.35, -0.11, -1], [-0.31, 1, -0.03]]],
    [5.2, [[-0.22, -0.19, -1], [-0.35, 1, -0.04]]], [6.3, [[-0.18, 0, -1], [0, 1, 0]]], [8.4, front]],
  head: [[0, front], [1.2, front], [1.95, glance], [3.22, glance], [3.9, down], [5.35, down], [5.9, glance], [7.36, glance], [8.2, front],
    [10.2, front], [10.7, [[0, -0.35, -1], [0, 1, 0]]], [11.65, [[0, -0.35, -1], [0, 1, 0]]], [12.05, front]],
  hands: { L: [[0, left], [3.31, left], [3.56, { ...left, at: [-0.39, 0.905, -0.075] }], ...carry,
    [5.42, { ...carry[carry.length - 1][1], curl: 0.12 }], [5.78, { ...left, at: [-0.361, 0.813, -0.07] }], [6.12, left]], R: listening.hands.R },
};

const row = [CLASS.own, ...CLASS.crew].map((origin, index) => ({
  place: { origin, yaw: CLASS.yaw }, show: index ? listening : beside,
}));
export function student([x, , z]: Vec3) {
  return row.find(({ place: { origin } }) => Math.hypot(x - origin[0], z - origin[2]) < 0.4);
}

export function schoolbag(t: number): Vec3 {
  let i = 0;
  while (i < handle.length - 2 && t > handle[i + 1][0]) i++;
  const [start, a] = handle[i], [end, b] = handle[i + 1];
  const f = Math.max(0, Math.min(1, (t - start) / (end - start))), w = f * f * (3 - 2 * f);
  return [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w - 0.49, a[2] + (b[2] - a[2]) * w];
}
