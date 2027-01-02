import type { Vec3 } from '../../../../shared/types.ts';
import { ROOF_SEAT } from '../../../../../content/missions/16-first-day/places.ts';
import type { HandKey, Performance } from '../actor.ts';
import type { Scene } from '../film.ts';
import type { Facing } from '../tracks.ts';

const front: Facing = [[0, 0, -1], [0, 1, 0]];
const down: Facing = [[0, -0.6, -0.8], [0, 0.8, -0.6]];
const after: Facing = [[0.83, 0.04, -0.55], [0, 1, 0]];
const near: Facing = [[-0.4, -0.07, -0.9], [0, 1, 0]];
const palm = (s: number, y: number, z: number): HandKey => ({
  at: [s * 0.171, y, z], aim: [[-0.2 * s, -0.17, -1], [-s, 0.2, 0.1]], curl: 0.26,
});

// Keep both feet under the knees. As the weight comes down the hands come
// forward and then rest on the thighs. He follows the last three crossings.
const seated: Performance = {
  weight: [[0, 1]], hips: [[0, [0, 0.92, -0.22]], [0.34, [0, 0.82, -0.12]], [0.94, [0, 0.55, 0]], [1.3, [0, 0.56, 0]]],
  pelvis: [[0, front]], toes: [[0, front]],
  feet: { L: [[0, [-0.16, 0.084, -0.37]]], R: [[0, [0.15, 0.084, -0.32]]] },
  hands: {
    L: [[0, palm(-1, 0.89, -0.42)], [0.59, palm(-1, 0.76, -0.49)], [1.14, palm(-1, 0.65, -0.25)]],
    R: [[0, palm(1, 0.88, -0.45)], [0.56, palm(1, 0.75, -0.46)], [1.2, palm(1, 0.65, -0.22)]],
  },
  chest: [[0, front], [0.54, [[0, -0.46, -0.89], [0, 1, -0.5]]], [1.3, front], [3, [[0.21, -0.08, -1], [0, 1, 0]]],
    [7, front], [10.3, [[0.39, 0, -0.91], [0, 1, 0]]], [16.4, front], [19.6, [[0.45, 0, -0.9], [0, 1, 0]]]],
  head: [[0, down], [1.15, down], [2.1, after], [6.2, after], [6.94, near], [8.1, front], [9.6, after], [16, after],
    [16.8, near], [17.7, front], [19.3, after], [22.4, down], [23.18, after], [27.8, front], [30, after]],
};
const seat = { place: ROOF_SEAT, show: seated };
const world = { origin: [0, 0, 0] as Vec3, yaw: 0 };

// Only a deliberate choice at the bench starts this shot. The rope stays in
// the players' hands on the other path. The swords take over on the actual cut.
export const beside: Scene = {
  place: world, control: 42, home: [41, 42], facing: [-1.44, 0],
  // The bench is solid: the body is set down on top of it or pushed beside it. Whoever is that near is the one who sits.
  cast: ([x, y, z]) => Math.hypot(x - ROOF_SEAT.origin[0], z - ROOF_SEAT.origin[2]) < 0.7 && Math.abs(y - ROOF_SEAT.origin[1]) < 0.7 ? seat : undefined,
  cutOn: { signal: 'sky/litter', at: 7, follow: true },
  shots: [
    // The litter waits on the north boards until the first pull. Look
    // past its leading handles from the king's side of the bench.
    { at: 0, eye: [[0, [-8.04, 24.61, -12.23]], [3.5, [-8.34, 24.41, -12.11]]],
      look: [[0, [-8.82, 24.27, -9.55]], [1.3, [-8.77, 24.12, -9.57]], [3.5, [-8.57, 24.26, -9.68]]], lens: [[0, 42], [3.5, 38]], hand: 0.32 },
    { at: 3.5, eye: [[3.5, [-12.66, 24.29, -11.1]], [7, [-12.92, 24.53, -11.63]]],
      look: [[3.5, [-15.44, 24.31, -8.61]], [7, [-15.75, 24.3, -8.49]]], lens: [[3.5, 39], [7, 42]] },
    { at: 7, eye: [[7, [-12, 25.08, -15.45]], [12, [4.4, 25.4, -17.8]]],
      look: [[7, [-11.4, 24.24, -11.65]], [9.5, [-1.3, 24.2, -12.63]], [12, [8.8, 24.22, -13.6]]], lens: [[7, 43], [12, 39]], hand: 0.34 },
    { at: 12, eye: [[12, [-7.39, 24.73, -12.27]], [17, [-7.86, 24.66, -12.77]]],
      look: [[12, [-8.76, 24.32, -9.34]], [16.95, [-8.99, 24.28, -9.44]]], lens: [[12, 30], [17, 34]], hand: 0.4 },
    { at: 17, eye: [[17, [-13.7, 25.2, -16.8]], [21.6, [1.53, 25.57, -18.6]]],
      look: [[17, [-11.4, 24.5, -11.65]], [19.3, [-1.3, 24.52, -12.63]], [21.6, [8.8, 24.7, -13.6]]], lens: [[17, 35], [21.6, 31]] },
    { at: 21.6, eye: [[21.6, [-9.65, 24.91, -12.53]], [26, [-9.48, 24.87, -12.19]]],
      look: [[21.6, [-7.62, 24.64, -10.1]], [26, [-7.41, 24.66, -10.27]]], lens: [[21.6, 34], [26, 28]], hand: 0.28 },
    { at: 26, eye: [[26, [-10.22, 25.06, -14.15]], [34, [0.45, 25.16, -16.5]], [39, [2.12, 25.81, -16.1]]],
      look: [[26, [-7.4, 24.34, -10.3]], [27, [-5.63, 24.34, -11.91]], [33.6, [8.8, 24.39, -13.6]], [38.5, [8.8, 28.2, -13.6]]],
      lens: [[26, 39], [33.6, 33], [38, 44]], hand: 0.26 },
  ],
};

// The king's men have taken the line. Start with the stretcher, look back
// along the rope instead of showing an empty bench, then follow the horse.
export const absent: Scene = {
  ...beside, cast: undefined,
  shots: [
    { ...beside.shots[2], at: 0 },
    // From the bench's side: at the other end of the boards the horse waits, and its head stood a metre before the lens.
    { at: 12, eye: [[12, [-11.9, 24.48, -10.15]], [17, [-12.5, 24.59, -10.6]]],
      look: [[12, [-14.22, 24.23, -8.91]], [17, [-15.33, 24.42, -8.66]]], lens: [[12, 39], [17, 44]], hand: 0.35 },
    ...beside.shots.slice(4),
  ],
};
