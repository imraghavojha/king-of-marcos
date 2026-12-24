import type { Vec3 } from '../../../../shared/types.ts';
import { ending, opening, take } from '../compose.ts';

// The men in both scenes are the real ones. They march in while the first one plays.
const TURTLE: Vec3 = [474.1, -43.92, 115];

/** January 3. Rain on dry river. Somebody small has been left behind, and somebody steps over her. Then all of them do. */
export const turtle = opening('High Water', [
  take(5, { from: [475.05, -43.4, 115.95], to: [474.9, -43.44, 115.85], look: TURTLE, lookTo: [473.7, -43.8, 114.6], lens: 24, lensTo: 28, sharp: TURTLE, range: 0.5, hand: 0.5 }),
  take(3.8, { from: [477.4, -42.9, 113.5], to: [477.2, -42.2, 114], look: [471.6, -42.9, 98], lookTo: [471.4, -42.8, 97], lens: 34, lensTo: 38, hand: 1.3 }),
  // The four of them under the last trees. That is where the river should be.
  take(3.8, { from: [506, -36.1, 194.4], to: [505, -36.2, 192.4], look: [478, -40.6, 124], lens: 36, lensTo: 'wide', hand: 1 }),
], { facing: 0.38, pitch: -0.03, grade: { stops: -0.1, saturation: 0.82, contrast: 1.26, vignette: 0.42 } });

/** Brown water, slow. Everything they had goes by. On the other bank a man empties a boot. */
export const brown = ending([
  take(6.8, { from: [478.6, -41.1, 106.5], to: [477.9, -41.2, 108.6], look: [470, -42.6, 97], lookTo: [467.5, -42.6, 101], lens: 40, lensTo: 'normal', hand: 0.8 }),
  take(6, { from: [466, -41.3, 125.6], to: [465.5, -41.25, 124.8], look: [456.2, -40.95, 118.5], lens: 24, lensTo: 20, sharp: [456.1, -40.9, 118.4], range: 1.4 }),
  take(5.6, { from: [481.5, -38.6, 141], to: [484, -36.4, 146], look: [464, -42, 112], lookTo: [464, -42, 100], lens: 42, lensTo: 'wide', hand: 0.6 }),
], { grade: { saturation: 0.72, contrast: 1.2, vignette: 0.36 } });
