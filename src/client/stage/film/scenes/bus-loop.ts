import type { Vec3 } from '../../../../shared/types.ts';
import type { Scene, Shot } from '../film.ts';
import { ending, face, take } from '../compose.ts';

// Both scenes stand in world metres, so the frame is the world's own.
const world = { origin: [0, 0, 0] as Vec3, yaw: 0 };
const LOOP: Vec3 = [-592.9, 14.6, -44.9];

/** The bus that stands at Tower Hall, wherever exactly the player has stopped it. x right, y up from its floor's ground, z to the back. */
const onBus: Shot['place'] = (ctx) => {
  const bus = ctx.snapshot?.vehicles.filter((v) => v.kind === 'bus' && v.health > 0).at(-1), [x, y, z, w] = bus?.rotation ?? [0, 0, 0, 1];
  return { origin: [...(bus?.position ?? [-420, -5, 221])] as Vec3, yaw: Math.atan2(2 * (x * z + w * y), 1 - 2 * (y * y + x * x)) };
};

/** January 10. Rain on the Mall, a horn behind the building, and somebody who counts the seconds between. */
export const rain: Scene = {
  place: world, control: 12.6, home: [11.2, 13.4], facing: [1.5, 0.02], name: 'Bus Loop',
  shots: [
    // The way up to the main doors from low down. Wet brick, a dark porch, and somebody's fire in it.
    { at: 0, eye: [[0, [-503.5, 8.9, 51.2]], [4, [-505.1, 9.0, 49.8]]], look: [[0, [-523, 10.2, 34]], [4, [-523, 10.4, 34]]], lens: [[0, 37], [4, 34]], hand: 0.6 },
    // Somebody has heard it, and listens for the next one.
    { at: 4, place: face(LOOP), eye: [[4, [0.62, 0.02, -1.15]], [6.6, [0.55, 0.02, -1.05]]], look: [[4, [0, -0.02, 0]], [6.6, [0, -0.02, 0]]], lens: [[4, 21], [6.6, 19]], focus: [[4, [0, 0, -0.08]]], range: 0.25, spread: 2.4, hand: 1 },
    // What is making the noise: a city bus with its hazards on, alone in the loop.
    { at: 6.6, eye: [[6.6, [-578.5, 15.2, -31.5]], [9.2, [-579.7, 15.1, -32.5]]], look: [[6.6, LOOP], [9.2, LOOP]], lens: [[6.6, 38], [9.2, 35]], hand: 1.2 },
    // Back to them, from behind, and into the walk.
    { at: 9.2, eye: [[9.2, [-460.8, 6.1, 52.6]], [12.6, [-462.4, 6.2, 52.6]]], look: [[9.2, [-490, 7.4, 50.6]], [12.6, [-500, 7.8, 50]]], lens: [[9.2, 42], [12.6, 50]], hand: 1.6 },
  ],
  grade: { stops: -0.25, saturation: 0.72, contrast: 1.3, vignette: 0.42 },
  noises: [0.8, 1.5, 2.2, 5.2, 7, 7.7, 8.4].map((at) => ({ at, id: 'bus/horn', position: LOOP })),
};

/** The cable has done it. From behind the queue, over their heads, all of them looking the same way. It starts with the first lean. */
export const topple: Scene = {
  place: world, control: 4.7, home: [4, 5.5], facing: [0.81, 0.06], leave: 0.35,
  shots: [
    { at: 0, eye: [[0, [-578.6, 15.3, -31.6]], [4.7, [-579.4, 15.1, -32.3]]], look: [[0, [-603, 20.6, -52.6]], [1.4, [-604, 19.6, -53.4]], [2.4, [-608, 15.4, -57]], [4.7, [-608.5, 15, -57.4]]], lens: [[0, 44], [4.7, 40]], hand: 1.5 },
  ],
  grade: { stops: -0.15, saturation: 0.74, contrast: 1.28, vignette: 0.38 },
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
