import type { Vec3 } from '../../../../shared/types.ts';
import { CLASS } from '../../../../../content/missions/16-first-day/places.ts';
import type { Scene } from '../film.ts';
import { opening, take } from '../compose.ts';
import { student } from './lesson.ts';
import { CORRIDOR_YAW } from '../../../../../content/missions/16-first-day/king.ts';

const world = { origin: [0, 0, 0] as Vec3, yaw: 0 };

/** Ten to six in the morning. Soup, faces, a wall, and a black hill behind it. */
export const siege = opening('First Day', [
  // The only fire on this side, and somebody who keeps stirring.
  take(4.4, { from: [-345.2, -2.2, 46.5], to: [-345.5, -2.1, 46.2], look: [-347.4, -2.25, 45.3], lookTo: [-347.4, -2.12, 45.35], lens: 27, lensTo: 24, sharp: [-347.3, -2.2, 45.4], range: 0.9, hand: 0.7 }),
  // Up behind the backs of everybody who came, until the dark stands over the wood.
  take(3.4, { from: [-348.6, -2.4, 47.4], to: [-347.4, -1.3, 46.2], look: [-330, -4, 44], lookTo: [-260, -1, 32], lens: 40, lensTo: 38 }),
  take(3.4, { from: [-346.9, -1.5, 45.6], to: [-346.4, -1.75, 45.2], look: [-280, -3.4, 33], lens: 46, lensTo: 48 }),
], {
  noises: [
    { at: 0.36, id: 'soup/spoon', position: [-347.4, -2.25, 45.3] },
    { at: 2.68, id: 'soup/spoon', position: [-347.4, -2.25, 45.3] },
    { at: 4.26, id: 'soup/bowl', position: [-347.4, -2.25, 45.3] },
  ],
  facing: -1.42, pitch: 0.03, grade: { saturation: 0.9, contrast: 1.26, vignette: 0.4 } });

/** Straight from above, then the same grass without anybody. The player is already somewhere else. */
export const swords: Scene = {
  cutOn: { signal: 'class/fluorescents', at: 7.8 },
  place: world, control: 14.2, home: [13.2, 14.9], facing: [CORRIDOR_YAW, 0.02],
  shots: [
    { at: 0, eye: [[0, [6.6, 11.5, 11]], [7.8, [7, 15.8, 10.8]]], look: [[0, [6.6, -1, 10.5]], [7.8, [7, -1, 10.3]]], lens: [[0, 35], [7.8, 38]], hand: 0.5 },
    // The seventh sword is where the preceding shot was looking. Now it and the helmet beside it are all that is left.
    { at: 7.8, eye: [[7.8, [6.25, 1.6, 14.7]], [11.2, [6.54, 1.22, 14.35]]],
      look: [[7.8, [7.18, -0.73, 11.72]], [11.2, [7.47, -0.72, 11.45]]],
      lens: [[7.8, 43], [11.2, 37]], focus: [[7.8, [7.25, -0.7, 11.2]]], range: 1.25, spread: 1.8, hand: 0.3 },
    // An ordinary corridor, and people who are nearly late.
    { at: 11.2, eye: [[11.2, [-24.6, 6.7, -7.6]], [14.2, [-23.9, 6.62, -7.75]]], look: [[11.2, [-6, 6.1, -10.2]], [14.2, [-6, 6.1, -10.2]]], lens: [[11.2, 40], [14.2, 50]], hand: 0.9 },
  ],
  grade: { contrast: 1.12, vignette: 0.26 },
};

// The chairs face the far end of 201. The second shot looks back down the aisle toward the board.
function fromSeat(right: number, up: number, forward: number): Vec3 {
  const { own: [x, y, z], yaw } = CLASS;
  return [x + right * Math.cos(yaw) - forward * Math.sin(yaw), y + up, z - right * Math.sin(yaw) - forward * Math.cos(yaw)];
}
/** The seat beside you, then the room as the teacher sees it. */
export const lesson: Scene = {
  cast: student,
  // The last line starts at 11.5 s. The mission closes at 15.5 s while the camera is still moving.
  place: world, control: Infinity, home: [Infinity, Infinity], black: 15.5, resumeOnSkip: true, facing: [CLASS.yaw, 0],
  shots: [
    { at: 0, eye: [[0, fromSeat(0.32, 1.49, 2.12)], [8.2, fromSeat(0.01, 1.31, 1.91)]],
      look: [[0, fromSeat(-0.95, 1.05, 0)], [3, fromSeat(-0.8, 1.14, 0)], [5.45, fromSeat(-0.59, 1.02, 0)], [8.2, fromSeat(-0.52, 1.03, 0)]],
      lens: [[0, 46], [8.2, 45]], hand: 0.4 },
    { at: 8.2, eye: [[8.2, fromSeat(-1.65, 1.44, 2.82)], [16, fromSeat(-1.76, 1.52, 2.98)]],
      look: [[8.2, fromSeat(-1.63, 1.15, 0)], [16, fromSeat(-1.67, 1.14, 0)]],
      lens: [[8.2, 51], [16, 54]], hand: 0.28 },
  ],
  grade: { saturation: 1.02, contrast: 1.1, warmth: 0.12, vignette: 0.22 },
};
