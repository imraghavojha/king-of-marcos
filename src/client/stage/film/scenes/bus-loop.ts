import type { Vec3 } from '../../../../shared/types.ts';
import type { Scene } from '../film.ts';

// Both scenes stand in world metres, so the frame is the world's own.
const world = { origin: [0, 0, 0] as Vec3, yaw: 0 };
const LOOP: Vec3 = [-592.9, 14.6, -44.9];

/** January 10. Rain on the Mall, a horn behind the building, and four people who start to walk. */
export const rain: Scene = {
  place: world, control: 12.6, home: [11.2, 13.4], facing: [1.5, 0.02],
  shots: [
    // The Mall from low down: water runs towards us, nobody in sight but fire under the porch.
    { at: 0, eye: [[0, [-489, 6.6, 51.5]], [5.2, [-491.5, 6.7, 51.2]]], look: [[0, [-540, 11.5, 44]], [5.2, [-540, 12.5, 42]]], lens: [[0, 34], [5.2, 31]], hand: 0.6 },
    // What is making the noise: a city bus with its hazards on, alone in the loop.
    { at: 5.2, eye: [[5.2, [-575, 15.6, -29]], [8.6, [-576.5, 15.4, -30.4]]], look: [[5.2, LOOP], [8.6, [-594, 14.8, -46]]], lens: [[5.2, 30], [8.6, 27]], hand: 1.2 },
    // Back to them, from behind, and into the walk.
    { at: 8.6, eye: [[8.6, [-459.5, 5.7, 52.6]], [12.6, [-461.6, 6.0, 52.7]]], look: [[8.6, [-480, 6.2, 51.5]], [12.6, [-500, 7.4, 50]]], lens: [[8.6, 40], [12.6, 50]], hand: 1.6 },
  ],
  grade: { stops: -0.25, saturation: 0.72, contrast: 1.3, vignette: 0.42 },
  noises: [0.8, 1.5, 2.2, 5.6, 6.3, 7.0].map((at) => ({ at, id: 'bus/horn', position: LOOP })),
};

/** Tower Hall. The engine stops and the rain is loud. */
export const counted: Scene = {
  place: world, control: 17.4, home: [16.4, 18], facing: [2.4, 0],
  shots: [
    // The bus under the lit front of the hall.
    { at: 0, eye: [[0, [-409, -3.4, 226]], [6, [-410.5, -3.5, 225]]], look: [[0, [-423, -3.2, 219]], [6, [-422, -3.4, 219]]], lens: [[0, 40], [6, 36]], hand: 0.7 },
    // Up the face of the building: one lit floor after the other.
    { at: 6, eye: [[6, [-428, -2.6, 232]], [11.5, [-427, -2.2, 233]]], look: [[6, [-411, -3, 250]], [11.5, [-409, 6, 252]]], lens: [[6, 46], [11.5, 42]], hand: 0.5 },
    // The lobby, through the door.
    { at: 11.5, eye: [[11.5, [-411.5, -5.3, 244]], [17.4, [-411, -5.3, 247.5]]], look: [[11.5, [-409.6, -5.8, 262]], [17.4, [-409.6, -5.7, 262]]], lens: [[11.5, 34], [17.4, 30]], hand: 0.8 },
  ],
  grade: { stops: -0.1, saturation: 0.86, warmth: 0.05, vignette: 0.36 },
};
