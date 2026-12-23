import type { Vec3 } from '../../../../shared/types.ts';
import type { Scene } from '../film.ts';

// Both scenes stand in world metres, so the frame is the world's own.
const world = { origin: [0, 0, 0] as Vec3, yaw: 0 };
const LOOP: Vec3 = [-592.9, 14.6, -44.9];

/** January 10. Rain on the Mall, a horn behind the building, and four people who start to walk. */
export const rain: Scene = {
  place: world, control: 12.6, home: [11.2, 13.4], facing: [1.5, 0.02],
  shots: [
    // The way up to the main doors from low down. Wet brick, a dark porch, and somebody's fire in it.
    { at: 0, eye: [[0, [-503.5, 8.9, 51.2]], [5.2, [-505.6, 9.0, 49.4]]], look: [[0, [-523, 10.2, 34]], [5.2, [-523, 10.4, 34]]], lens: [[0, 37], [5.2, 33]], hand: 0.6 },
    // What is making the noise: a city bus with its hazards on, alone in the loop.
    { at: 5.2, eye: [[5.2, [-578.5, 15.2, -31.5]], [8.6, [-580, 15.1, -32.8]]], look: [[5.2, LOOP], [8.6, LOOP]], lens: [[5.2, 38], [8.6, 34]], hand: 1.2 },
    // Back to them, from behind, and into the walk.
    { at: 8.6, eye: [[8.6, [-460.8, 6.1, 52.6]], [12.6, [-462.4, 6.2, 52.6]]], look: [[8.6, [-490, 7.4, 50.6]], [12.6, [-500, 7.8, 50]]], lens: [[8.6, 42], [12.6, 50]], hand: 1.6 },
  ],
  grade: { stops: -0.25, saturation: 0.72, contrast: 1.3, vignette: 0.42 },
  noises: [0.8, 1.5, 2.2, 5.6, 6.3, 7.0].map((at) => ({ at, id: 'bus/horn', position: LOOP })),
};

/** Tower Hall. The engine stops and the rain is loud. */
export const counted: Scene = {
  place: world, control: 17.4, home: [16.4, 18], facing: [2.4, 0],
  shots: [
    // The bus under the hall, small in front of it.
    { at: 0, eye: [[0, [-445, 0.2, 215.5]], [6, [-442.5, -0.2, 216.5]]], look: [[0, [-413, 0.5, 246]], [6, [-414, -1.5, 242]]], lens: [[0, 42], [6, 36]], hand: 0.7 },
    // Low and close: people come down the steps one by one.
    { at: 6, eye: [[6, [-431, -3.2, 226.4]], [10.6, [-430.2, -3.1, 226]]], look: [[6, [-420, -3.7, 221]], [10.6, [-419, -3.8, 222]]], lens: [[6, 40], [10.6, 36]], hand: 1.1 },
    // Inside. It is warm, and nobody says anything big.
    { at: 10.6, eye: [[10.6, [-404.6, -5.3, 253.4]], [17.4, [-405.6, -5.35, 254.6]]], look: [[10.6, [-411, -6, 263]], [17.4, [-411, -5.9, 263]]], lens: [[10.6, 50], [17.4, 43]], hand: 0.6 },
  ],
  grade: { stops: -0.1, saturation: 0.86, warmth: 0.05, vignette: 0.36 },
};
