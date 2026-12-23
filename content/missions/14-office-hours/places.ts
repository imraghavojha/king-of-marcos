import type { Vec3 } from '../../../src/shared/types.ts';
import type { CompiledBuilding } from '../../../src/shared/city.ts';

const at = (center: Vec3, radius = 4) => ({ center, radius });
export const start: Vec3 = [-337, -3.6, 104];
export const areas = {
  arch: at([-337, -3.6, 104], 10), kiosk: at([-231, -10.4, 71], 9),
  trail: at([-264, -9.5, 95]), dorm: at([-186, -13.2, 110], 7),
  letters: at([-183, -12.2, 84]), crossing: at([-205, -11, 74]),
  oaks: at([-211, -10, 17], 12), court: at([-245, -10.4, -10], 6),
  cat: at([-213, -11.1, -10]), north: at([-216, -12.7, -46]),
  // The three engines stand in the low section. Use the length of the
  // Quad twice and the short service lane between Comal and History once.
  westCast: at([-247, -10.2, 22], 3), westWall: at([-304, -8.4, 35], 6),
  northCast: at([-212, -10.2, 14], 3), northWall: at([-217, -12.2, -42], 6),
  eastCast: at([-189, -10.2, 15], 3), eastWall: at([-133, -7.7, 4], 6),
  westEnd: at([-329, -6.5, 46]), eastEnd: at([-103, -4.4, -1]),
  upper: at([-74, -2, -5], 7), porch: at([-51, -.8, -8], 8),
};
export const batteries = [
  { name: 'west', cast: 'westCast', wall: 'westWall', id: 140001, yaw: -1.17 },
  { name: 'north', cast: 'northCast', wall: 'northWall', id: 140002, yaw: .08 },
  { name: 'east', cast: 'eastCast', wall: 'eastWall', id: 140003, yaw: -1.36 },
] as const;

// Mission-only timber works. Append to the host's compiled buildings and
// the predictor's copy. Stable ids live outside the surveyed city index.
export const fortifications: CompiledBuilding[] = batteries.map(({ wall, id, yaw }) => {
  const [x, y, z] = areas[wall].center;
  return {
    id, name: wall, hero: false, enterable: false,
    min: [x - 9, y - 2, z - 9], max: [x + 9, y + 4, z + 9],
    panels: [-6, -3, 0, 3, 6].map(d => ({
      kind: 'wall', surface: 'wood', build: 'woodPost', storey: 0,
      center: [x + Math.cos(yaw) * d, y + 1.25, z - Math.sin(yaw) * d],
      half: [1.5, 2.55, .23], yaw, pitch: 0, health: 460, mass: 210,
      supports: [], need: 0, outline: null, opening: null,
    })),
  };
});
