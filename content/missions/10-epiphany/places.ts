import type { Area } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

// The joined shops north of the courthouse, measured in the compiled city. Roofs run -16.8, -14.6, -15.5, -15.6, -17.4 from
// the west, then an alley. Shop floors run -24.1, -24.8, -25.8 east of it.
const mark = (center: Vec3, radius = 2.5, height = 2): Area => ({ center, radius, height });
export const start: Vec3 = [-208, -24, 636];
export const areas = {
  yard: mark([-214, -23.5, 641], 3),
  roofWest: mark([-213.5, -14.6, 656], 2.5),
  roofMid: mark([-206.5, -15.5, 662], 3),
  roofView: mark([-199, -15.6, 669.4], 1.6),
  roofEast: mark([-193.5, -17.4, 662], 2.5),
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
  { id: 'alley', foot: [-190, -24.25, 658] as Vec3, height: 8.1 },
];
/** Front wall of one roof, pulled down by the army's own hooks. It is the only place that looks onto the steps. */
export const lookout = { collapse: 3387, panels: [107, 108, 109] };
/** Party-wall panels between the shops, as [building, panels]. Two wide, because one leaves a cavity people get caught in. */
export const walls: [number, number[]][] = [[600, [183]], [600, [122, 123]], [414, [62, 63]]];
export const farWalls: [number, number[]][] = [[600, []], [414, [85, 86]], [794, [121, 122, 123]]];
