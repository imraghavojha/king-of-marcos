import type { Area } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

// The joined shops north of the courthouse, measured in the compiled city. The finished north-west block has level
// roofs at -15.3 to -15.6, then an alley. Shop floors run -24.1, -24.8, -25.8 east of it.
const mark = (center: Vec3, radius = 2.5, height = 2): Area => ({ center, radius, height });
export const start: Vec3 = [-208, -24, 636];
export const areas = {
  yard: mark([-214, -23.5, 641], 3),
  roofWest: mark([-212, -15.6, 657], 2.5),
  roofMid: mark([-206.5, -15.6, 662], 3),
  roofView: mark([-199.5, -15.3, 669.2], 1.6),
  roofEast: mark([-194, -15.3, 660], 2.5),
  alley: mark([-188.8, -24.3, 659.5], 2.6),
  alleyMouth: mark([-189, -24.7, 675], 3),
  saloon: mark([-184, -24.1, 664], 3), saloonBack: mark([-184, -24.1, 650], 3),
  taproom: mark([-171.5, -24.8, 664], 3), taproomBack: mark([-171.5, -24.8, 650], 3),
  pub: mark([-158.5, -25.8, 664], 3), pubBack: mark([-158.5, -25.8, 650], 3),
  bench: mark([-184, -25.3, 703], 3), witness: mark([-187, -25.2, 700], 2.5), refuge: mark([-189, -24.7, 677], 3),
  crowdWest: mark([-208, -24.9, 690], 8, 4), crowdEast: mark([-166, -25.6, 690], 8, 4),
  street: mark([-184, -25, 684], 5, 4), streetEast: mark([-165, -25.5, 679], 4, 4),
  awning: mark([-184, -22, 700.5], 2),
  wall1: mark([-187.3, -23.2, 650], 1.5), wall2: mark([-178.1, -23.2, 650.4], 1.5), wall3: mark([-161.8, -23.8, 653.5], 1.5),
} satisfies Record<string, Area>;
export const ladders = [
  { id: 'rear', foot: [-216, -23.58, 648] as Vec3, height: 8.69 },
  { id: 'alley', foot: [-190.25, -24.25, 658] as Vec3, height: 9.3 },
];
/** Front wall of one roof, pulled down by the army's own hooks. It is the only place that looks onto the steps. */
export const lookout: Vec3[] = [[-195.8, -16.6, 669.8], [-198, -16.6, 670.2], [-200.3, -16.6, 670.5]];
/** Middles of the party-wall pieces between the shops. Two wide, because one leaves a cavity people get caught in. */
export const walls: Vec3[][] = [
  [[-186.9, -22.7, 650.8]],
  [[-177.8, -22.7, 647.9], [-177.4, -22.7, 650.4], [-176.9, -22.5, 650.1], [-177.3, -22.5, 647.6]],
  [[-161.1, -22.5, 653.5], [-160.7, -22.5, 655.9], [-160.3, -23.7, 656.9], [-160.6, -23.7, 654.7], [-160.9, -23.7, 652.4]],
];
