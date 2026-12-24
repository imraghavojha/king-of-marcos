import type { Vec3 } from '../../../../shared/types.ts';
import { CLASS } from '../../../../../content/missions/16-first-day/places.ts';
import type { Scene } from '../film.ts';
import { opening, take } from '../compose.ts';

const world = { origin: [0, 0, 0] as Vec3, yaw: 0 };

/** Ten to six in the morning. Soup, faces, a wall, and a black hill behind it. */
export const siege = opening('First Day', [
  // The only fire on this side, and somebody who keeps stirring.
  take(4.4, { from: [-345.2, -2.2, 46.5], to: [-345.5, -2.1, 46.2], look: [-347.4, -2.25, 45.3], lookTo: [-347.4, -2.12, 45.35], lens: 27, lensTo: 24, sharp: [-347.3, -2.2, 45.4], range: 0.9, hand: 0.7 }),
  // Up behind the backs of everybody who came, until the dark stands over the wood.
  take(3.4, { from: [-348.6, -2.4, 47.4], to: [-347.4, -1.3, 46.2], look: [-330, -4, 44], lookTo: [-260, -1, 32], lens: 40, lensTo: 38 }),
  take(3.4, { from: [-346.9, -1.5, 45.6], to: [-346.4, -1.75, 45.2], look: [-280, -3.4, 33], lens: 46, lensTo: 48 }),
], { facing: -1.42, pitch: 0.03, grade: { saturation: 0.9, contrast: 1.26, vignette: 0.4 } });

/** Straight from above, then the same grass without anybody. The player is already somewhere else. */
export const swords: Scene = {
  place: world, control: 14.2, home: [13.2, 14.9], facing: [CLASS.yaw, 0.02],
  shots: [
    { at: 0, eye: [[0, [-2, 13, 13.2]], [7.8, [-1.4, 21, 13]]], look: [[0, [-2, -1, 12.7]], [7.8, [-1.4, -1, 12.5]]], lens: [[0, 40], [7.8, 44]], hand: 0.5 },
    { at: 7.8, eye: [[7.8, [-9.5, -0.15, 15.6]], [11.2, [-8.7, -0.12, 15.2]]], look: [[7.8, [4, 0.6, 9]], [11.2, [4.4, 1.3, 9]]], lens: [[7.8, 34], [11.2, 31]], focus: [[7.8, [-6.4, -0.6, 14]]], range: 1.6, spread: 1.8, hand: 0.6 },
    // An ordinary corridor, and people who are nearly late.
    { at: 11.2, eye: [[11.2, [-24.6, 6.7, -7.6]], [14.2, [-23.9, 6.62, -7.75]]], look: [[11.2, [-6, 6.1, -10.2]], [14.2, [-6, 6.1, -10.2]]], lens: [[11.2, 40], [14.2, 50]], hand: 0.9 },
  ],
  grade: { contrast: 1.12, vignette: 0.26 },
};

const [bx, by, bz] = CLASS.board, [sx, sy, sz] = CLASS.own, [fx, fy, fz] = CLASS.free;
/** The seat beside you. Then the last picture: from the blackboard, the first row. */
export const lesson: Scene = {
  place: world, control: 60, home: [60, 61], facing: [CLASS.yaw, 0],
  shots: [
    { at: 0, eye: [[0, [sx + 0.9, sy + 1.62, sz - 1.25]], [8.2, [sx + 0.75, sy + 1.5, sz - 1.1]]], look: [[0, [fx - 0.2, fy + 1.25, fz]], [8.2, [fx, fy + 0.95, fz]]], lens: [[0, 44], [8.2, 38]], hand: 0.8 },
    { at: 8.2, eye: [[8.2, [bx - 0.55, by - 0.12, bz + 0.3]], [16, [bx - 0.25, by + 0.16, bz + 0.22]]], look: [[8.2, [sx - 0.6, sy + 1.02, sz + 0.35]], [16, [sx - 0.8, sy + 1.12, sz + 0.4]]], lens: [[8.2, 40], [16, 44]], hand: 0.35 },
  ],
  grade: { saturation: 1.02, contrast: 1.1, warmth: 0.12, vignette: 0.22 },
};
