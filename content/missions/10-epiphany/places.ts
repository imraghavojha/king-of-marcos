import type { Area } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

// The joined shops north of the courthouse and the trial at its north door, from the PLACES files in
// tools/city/heroes/square-nw, square-ne and courthouse. Roofs run level at -15.3 to -15.6 west of the alley.
const mark = (center: Vec3, radius = 2.5, height = 2): Area => ({ center, radius, height });
export const start: Vec3 = [-208, -24, 636];
export const areas = {
  yard: mark([-214, -23.5, 638], 3),
  roofWest: mark([-212, -15.6, 657], 2.5),
  roofMid: mark([-206.5, -15.6, 662], 3),
  roofView: mark([-199.5, -15.3, 668.8], 1.8),
  roofEast: mark([-194, -15.3, 660], 2.5),
  alley: mark([-188.8, -24.3, 659.5], 2.6),
  alleyMouth: mark([-189, -24.7, 675], 3),
  saloon: mark([-179.5, -24.6, 660], 3.5), saloonBack: mark([-182, -24.6, 648], 3.5),
  taproom: mark([-168, -25.4, 659], 3.5), taproomBack: mark([-170, -25.4, 648], 3.5),
  pub: mark([-156, -25.9, 656.5], 3.5), pubBack: mark([-157, -25.9, 645], 3.5),
  bench: mark([-184, -25, 703], 3), witness: mark([-187, -25, 700], 2.5), refuge: mark([-189, -24.7, 677], 3),
  crowdWest: mark([-204, -25.1, 698], 8, 4), crowdEast: mark([-165.5, -25.89, 698], 8, 4),
  street: mark([-184, -25, 684], 5, 4), streetEast: mark([-160, -25.7, 676], 4, 4),
  northWalk: mark([-183.3, -25.17, 696], 3), northDoor: mark([-181.6, -25.35, 708.7], 2.4), hall: mark([-179.9, -25.34, 718.1], 3), rotunda: mark([-178.5, -25.34, 727.9], 4), gallery: mark([-174.3, -20.99, 727.3], 2),
  mapRoom: mark([-188.07, -25.34, 724.14], 2.6), southHall: mark([-177.9, -25.34, 734.4], 2), waiting: mark([-165.5, -25.34, 720.1], 3),
  awning: mark([-185.8, -21.6, 700.2], 2),
  wall1: mark([-187.4, -23.2, 654.5], 1.5), wall2: mark([-175.6, -23.8, 664.4], 1.5), wall3: mark([-160.9, -24.5, 658], 1.5),
} satisfies Record<string, Area>;
export const ladders = [
  { id: 'rear', foot: [-219.25, -23.59, 640] as Vec3, height: 8.39 },
  { id: 'alley', foot: [-190.25, -24.25, 659.5] as Vec3, height: 9.71 },
];
/** Front wall of one roof, pulled down by the army's own hooks. It is the only place that looks onto the steps. */
export const lookout: Vec3[] = [[-195.8, -16.6, 669.8], [-198, -16.6, 670.2], [-200.3, -16.6, 670.5]];
/** The alley wall of the saloon, then the patched openings the shops share. Each patch is brick with drywall behind. */
export const walls: Vec3[][] = [
  [[-186.5, -23.1, 654.5]],
  [[-174.9, -23.5, 664.41]],
  [[-160.27, -24.2, 658.02]],
];

/** Ten people on the free floor of the waiting room, and the way each of them walks out to the snow. */
export const held: Vec3[] = [[-165.7, 718.4], [-165.7, 719.1], [-165.7, 719.8], [-165.7, 720.5], [-165, 718.4], [-165, 719.1], [-165, 719.8], [-165, 721.2], [-165, 721.9], [-165, 722.6]].map(([x, z]) => [x, -25.34, z]);
export const toSnow: Record<string, Vec3[]> = Object.fromEntries(held.map((_, i) => ['held' + i, [
  [-166.5, -25.34, 718.1], [-167, -25.34, 717.6], [-176.5, -25.34, 718.5], [-179.6, -25.34, 718.2], [-181.1, -25.34, 713.4], [-181.5, -25.35, 709.2], [-183.1, -25.18, 696.7], [-186.5 + (i % 5) * 1.5, -25.1, 692 + Math.floor(i / 5) * 1.6],
] as Vec3[]]));
