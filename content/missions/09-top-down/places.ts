import type { Area } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

// c32979. Foot marks from tools/city/heroes/jc-kellam/PLACES.md.
const mark = (center: Vec3, radius = 2.2, height = 1.5): Area => ({ center, radius, height });
export const building = 75;
/** Floor heights from the ground up, then the roof. */
export const levels = [-32.94, -29, -25.69, -22.03, -18.37, -14.71, -11.05, -7.39, -3.73, -0.07, 3.59, 8.15];
export const coreA = (level: number): Vec3 => [147.891, levels[level - 1], 63.485];
export const coreB = (level: number): Vec3 => [141.275, levels[level - 1], 58.641];
export const crossover = (level: number): Vec3 => [142.798, levels[level - 1], 63.499];
export const start: Vec3 = [147.891, 8.15, 63.485];
export const areas = {
  roofA: mark(coreA(12)),
  roofB: mark(coreB(12)),
  plantEast: mark([147.953, 8.15, 69.629]),
  plantWest: mark([135.399, 8.15, 60.436]),
  /** Back from the pond corner. Once it falls, the gap looks down on two engines and the ranks. */
  gap: mark([153.2, 8.15, 68], 2),
  /** Anywhere on the eleventh floor. The corner can cut the hall off from the stairs. */
  eleven: mark(crossover(11), 18),
  banquet: mark([140.317, 3.59, 66.888], 4),
  conference: mark([153.638, 3.59, 53.775], 3),
  viewing: mark([131.08, 3.59, 61.983], 3),
  hillDoor: mark([133.683, -25.69, 53.013], 3),
  hillStair: mark([107.276, -30.45, 40.412], 4),
  counter: mark([148.265, -32.94, 78.038], 3),
  screen: mark([128.6, -32.94, 80.6], 3),
  canopy: mark([126.793, -32.94, 85.864], 3),
  steps: mark([124.607, -34.1, 88.849], 4),
  ten: mark(crossover(10), 4), tenEast: mark([153.638, levels[9], 53.775], 3), tenWest: mark([134, levels[9], 67.5], 3),
  nine: mark(crossover(9), 4), nineEast: mark([153.638, levels[8], 53.775], 3), nineWest: mark([134, levels[8], 67.5], 3),
  eight: mark(crossover(8), 4), eightA: mark(coreA(8)), eightB: mark(coreB(8)),
  seven: mark(crossover(7), 4), sevenWest: mark([134, levels[6], 67.5], 3), sevenEast: mark([153.638, levels[6], 53.775], 3),
  six: mark(crossover(6), 4), sixWindow: mark([134, levels[5], 67.5], 3), sixEast: mark([153.638, levels[5], 53.775], 3),
  five: mark(crossover(5), 4), four: mark(crossover(4), 4), three: mark(crossover(3), 4), two: mark(crossover(2), 5), twoEast: mark([153.638, levels[1], 53.775], 3), twoWest: mark([134, levels[1], 67.5], 3),
  lobbyStair: mark(coreA(1), 3),
  /** The engines stand off to the south-west. The ranks wait between them and the front steps. */
  engineWest: mark([84, -34.49, 116], 4, 8), engineSouth: mark([104, -35.66, 130], 4, 8), engineHill: mark([71.5, -33.17, 91.5], 4, 8),
  ranks: mark([99.5, -34.9, 111], 8, 8),
  /** Open car park. The whole tower is in view from here, with no tree in front of it. */
  clear: mark([112, -35.4, 122], 5, 6),
} satisfies Record<string, Area>;
