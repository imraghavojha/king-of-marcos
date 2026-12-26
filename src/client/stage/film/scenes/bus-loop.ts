import type { Vec3 } from '../../../../shared/types.ts';
import type { Scene, Shot } from '../film.ts';
import { aboard, bus, ending, face, take } from '../compose.ts';

// Both scenes stand in world metres, so the frame is the world's own.
const world = { origin: [0, 0, 0] as Vec3, yaw: 0 };
const LOOP: Vec3 = [-592.9, 14.6, -44.9];

/** The bus at Tower Hall, wherever exactly the player has stopped it. */
const onBus: Shot['place'] = (ctx) => aboard(ctx, bus, { origin: [-420, -5, 221], yaw: 0 });

/** January 10. Rain on the Mall, a horn behind the building, and somebody who counts the seconds between. */
export const rain: Scene = {
  place: world, control: 9.2, home: [7.8, 10], facing: [0.99, 0.04], name: 'Bus Loop',
  shots: [
    // What is making the noise: a city bus, alone in the loop. The first thing one hears is also the first thing one sees.
    { at: 0, eye: [[0, [-578.5, 15.2, -31.5]], [3.2, [-580, 15.05, -32.8]]], look: [[0, LOOP], [3.2, LOOP]], lens: [[0, 38], [3.2, 34]], hand: 1 },
    // Somebody has heard it, and listens for the next one.
    { at: 3.2, place: face(LOOP), eye: [[3.2, [0.62, 0.02, -1.15]], [5.8, [0.55, 0.02, -1.05]]], look: [[3.2, [0, -0.02, 0]], [5.8, [0, -0.02, 0]]], lens: [[3.2, 21], [5.8, 19]], focus: [[3.2, [0, 0, -0.08]]], range: 0.25, spread: 2.4, hand: 1 },
    // Back to them, from behind, and into the walk.
    { at: 5.8, eye: [[5.8, [-460.8, 6.1, 52.6]], [9.2, [-462.4, 6.2, 52.6]]], look: [[5.8, [-487.5, 7.45, 35]], [9.2, [-487.5, 7.45, 35]]], lens: [[5.8, 42], [9.2, 50]], hand: 1.6 },
  ],
  grade: { stops: -0.25, saturation: 0.72, contrast: 1.3, vignette: 0.42 },
  noises: [0.4, 1.1, 1.8, 4.6, 6.6, 7.3].map((at) => ({ at, id: 'bus/horn', position: LOOP })),
};

/** Tower Hall. The engine stops and the rain is loud. The driver counts, and comes out one short. */
export const counted = ending([
  // The bus under the hall, small in front of it.
  take(4.6, { from: [-445, 0.2, 215.5], to: [-443, -0.1, 216.3], look: [-413, 0.5, 246], lookTo: [-414, -1, 243], lens: 42, lensTo: 37, hand: 0.7 }),
  // Low and close: people come down the steps one by one.
  take(5, { from: [-431, -3.2, 226.4], to: [-430.2, -3.1, 226], look: [-420, -3.7, 221], lookTo: [-419, -3.8, 222], lens: 40, lensTo: 36, hand: 1.1 }),
  // Inside. It is warm, and nobody says anything big.
  take(4.4, { from: [-405.4, -5.33, 254.3], to: [-406.1, -5.36, 255.2], look: [-411, -6, 263], lens: 50, lensTo: 46, hand: 0.6 }),
  // The empty bus. A bag on a seat, and behind it the one who was missing.
  take(5.6, { from: [0.2, 1.95, -2.2], to: [0.15, 1.85, -1.4], look: [-0.7, 1.2, 1.2], lookTo: [-0.85, 1.2, 1.4], lens: 44, lensTo: 36, hand: 0.6, place: onBus }),
], {
  facing: 2.4, grade: { stops: -0.1, saturation: 0.86, warmth: 0.05, vignette: 0.36 }, voice: [-421, -3.4, 222],
  lines: [
    { at: 5.4, seconds: 3.4, speaker: 'driver', text: 'Fifteen. Sixteen. Seventeen.' },
    { at: 15.2, seconds: 2, speaker: 'driver', text: 'Eighteen.' },
  ],
});
