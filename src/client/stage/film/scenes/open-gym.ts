import type { Vec3 } from '../../../../shared/types.ts';
import { hall } from '../../../../../content/missions/15-open-gym/places.ts';
import type { Scene, Shot } from '../film.ts';
import { cab, ending, opening, take } from '../compose.ts';

/** Down the slope, towards Old Main. */
const DOWN: Vec3 = [-1340, 24, -40];
// The horse can arrive from any side. Follow the saddle as it coasts to a
// stop, but keep the two wide views aimed at the torches on the slope.
const saddle = cab(DOWN)!;
const downhill: NonNullable<Shot['place']> = (ctx, head, riding) => {
  const seat = saddle(ctx, head, riding);
  return { get origin() { return seat.origin; }, yaw: Math.atan2(head[0] - DOWN[0], head[2] - DOWN[2]) };
};

/** January 12. Somebody still sweeps the free-throw line. There are two hundred horses behind him. */
export const broom = opening('Open Gym', [
  take(4.6, { from: hall(-4.6, 3.4, 21.55), to: hall(-4.9, 3, 21.6), look: hall(-8, 0.6, 21.5), lookTo: hall(-8.2, 0.4, 21.9), lens: 34, lensTo: 30, sharp: hall(-7.6, 1.2, 21.6), range: 1.6, hand: 0.6 }),
  // Ahead of the three at the chain: from behind them their tools went through the picture.
  take(4.6, { from: hall(-4.9, 3.7, 22.7), to: hall(-3.9, 3.8, 23.1), look: hall(-9, 0.6, 22.4), lookTo: hall(-14, -5, 22.4), lens: 'normal', lensTo: 44, hand: 0.9 }),
  take(5.4, { from: [-1083.2, 21.5, 2.2], to: [-1083.4, 20.7, 2.9], look: [-1093, 28, 58], lookTo: [-1092.5, 25, 60], lens: 42, lensTo: 'wide', hand: 0.8 }),
], {
  // The groom sweeps at 2.7 radians per second until 6.4 s, then listens.
  noises: [
    { at: 0.18, id: 'court/sweep', position: hall(-7.6, 1.2) },
    { at: 2.51, id: 'court/return', position: hall(-7.6, 1.2) },
    { at: 4.84, id: 'court/stop', position: hall(-7.6, 1.2) },
    { at: 6.23, id: 'court/mare', position: hall(-6.6, -4.4) },
    { at: 8.19, id: 'court/breath', position: hall(-6.6, -4.4) },
  ],
  facing: 3.01, grade: { stops: -0.15, saturation: 0.86, contrast: 1.24, warmth: 0.05, vignette: 0.38 } });

/** One noise. Every head comes up, and for two seconds nothing happens. Then the floor. */
export const stampede: Scene = {
  place: { origin: [0, 0, 0], yaw: 0 }, control: 1.85, home: [1.45, 2.25], facing: [-0.78, 0.02], leave: 0.3,
  shots: [
    { at: 0, eye: [[0, hall(0.5, -10.6, 22.5)], [1.1, hall(1.4, -10.8, 22.5)]], look: [[0, hall(15, -15.2, 22.4)], [1.1, hall(15, -15.2, 22.5)]], lens: [[0, 31], [1.1, 28]], hand: 0.7 },
    { at: 1.1, eye: [[1.1, hall(-28.5, 2.5, 26.6)], [2.25, hall(-27.5, 2.2, 26.3)]], look: [[1.1, hall(0, 0, 21.4)], [2.25, hall(-6, 0.5, 21.4)]], lens: [[1.1, 44], [2.25, 48]], hand: 2.2 },
  ],
  grade: { stops: -0.05, saturation: 0.84, contrast: 1.24, vignette: 0.36 },
};

/** Holland Street in the last sun. They look down the hill at everything that is still between them and Old Main. */
export const holland = ending([
  take(4.4, { from: [1.5, 0.15, 3], to: [1.35, 0.12, 2.5], look: [-2, -0.6, -20], lens: 34, lensTo: 31, hand: 0.9, place: downhill }),
  take(4, { from: [0.88, 0.19, -1.48], to: [0.76, 0.16, -1.37], look: [0, 0.12, 0], lens: 26, lensTo: 24, sharp: [0, 0.12, -0.08], range: 0.35, hand: 0.7, place: saddle }),
  // From behind, and up, until they are small and the slope is full.
  take(10.2, { from: [-0.6, 0.5, 4], to: [-1.6, 13, 20], look: [0, -1, -40], lookTo: [0, -4, -45], lens: 40, lensTo: 'wide', hand: 0.5, place: downhill }),
], { facing: -1.45, grade: { stops: -0.1, saturation: 0.9, contrast: 1.22, warmth: 0.04, vignette: 0.36 } });
