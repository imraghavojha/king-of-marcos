import type { Vec3 } from '../../../src/shared/types.ts';
import type { CompiledBuilding } from '../../../src/shared/city.ts';

const at = (center: Vec3, radius = 4) => ({ center, radius });
export const start: Vec3 = [-337, -3.6, 104];
export const areas = {
  arch: at([-337, -3.6, 104], 10),
  kiosk: at([-231, -10.4, 71], 9),
  trail: at([-264, -9.5, 95]),
  screening: at([-235, -10, 91]),
  dorm: at([-186, -13.2, 110], 7),
  letters: at([-183, -12.2, 84], 1.6),
  crossing: at([-205, -11, 74]),
  oaks: at([-211, -10, 17], 12),
  court: at([-245, -10.4, -10], 6),
  reliefLane: at([-224, -11.6, -12]),
  cat: at([-214, -11.6, -9]),
  north: at([-216, -12.7, -46]),
  // The three engines stand in the low section. Use the length of the
  // Quad twice and the short service lane between Comal and History once.
  westGrip: at([-246.48, -10.1, 25.35], 1.6),
  northGrip: at([-209.6, -10.2, 13.8], 1.6),
  eastGrip: at([-188.56, -10.2, 17.36], 1.6),
  westCast: at([-247, -10.1, 23], 3),
  westWall: at([-304, -8.4, 35], 6),
  northCast: at([-212, -10.2, 14], 3),
  northWall: at([-217, -12.2, -42], 6),
  eastCast: at([-189, -10.03, 15], 3),
  eastWall: at([-132, -7.1, 4], 6),
  westEnd: at([-309, -8.25, 36.4]),
  eastEnd: at([-102, -3.8, -1]),
  upper: at([-74, -2, -5], 7),
  porch: at([-51, -0.8, -8], 8),
};
export const batteries = [
  { name: 'west', cast: 'westCast', grip: 'westGrip', wall: 'westWall', id: 140001, yaw: -1.17 },
  { name: 'north', cast: 'northCast', grip: 'northGrip', wall: 'northWall', id: 140002, yaw: 0.08 },
  { name: 'east', cast: 'eastCast', grip: 'eastGrip', wall: 'eastWall', id: 140003, yaw: -1.36 },
] as const;

// Mission-only timber works. Append to the host's compiled buildings and
// the predictor's copy. Stable ids live outside the surveyed city index.
export const fortifications: CompiledBuilding[] = batteries.map(({ wall, id, yaw }) => {
  const [x, y, z] = areas[wall].center;
  return {
    id,
    name: wall,
    hero: false,
    enterable: false,
    min: [x - 9, y - 2, z - 9],
    max: [x + 9, y + 4, z + 9],
    panels: [-6, -3, 0, 3, 6].map((d) => ({
      kind: 'wall',
      surface: 'wood',
      build: 'woodPost',
      storey: 0,
      center: [x + Math.cos(yaw) * d, y + 1.25, z - Math.sin(yaw) * d],
      half: [1.5, 2.55, 0.23],
      yaw,
      pitch: 0,
      health: 460,
      mass: 210,
      supports: [],
      need: 0,
      outline: null,
      opening: null,
    })),
  };
});

// Wall crowns, the baggage train below Evans, the camp around the arch
// and the reserves lining the Quad. Leave each engine's swing clear.
export const siegeFiles: import('./ranks.ts').File[] = [
  [-306.3, 29.5, -301.7, 40.5, 1, 'orsola', -4.6],
  [-223, -41.5, -211, -42.5, 1, 'guild', -8.4],
  [-133.3, -1.85, -130.7, 9.85, 1, 'redBoar', -3.3],
  [-357, 42, -314, 34, -4, 'orsola'],
  [-357, 52, -316, 44, 4, 'pilgrims'],
  [-289, 21, -255, 16, -3, 'pilgrims'],
  [-289, 33, -252, 28, 2, 'redBoar'],
  [-212, 21, -178, 16, 3, 'guild'],
  [-203, 6, -151, 0, -2, 'household'],
  [-123, -4, -78, -10, -3, 'pilgrims'],
  [-121, 8, -79, 2, 3, 'redBoar'],
  [-361, 98, -251, 84, -3, 'guild'],
  [-360, 115, -255, 103, 3, 'pilgrims'],
  [-210, 87, -124, 76, -3, 'redBoar'],
  [-208, 99, -120, 87, 3, 'household'],
];
export const ladders = [
  { foot: [-306, -8.3, 34] as Vec3, height: 4.15 },
  { foot: [-217, -12.2, -40] as Vec3, height: 4.15 },
  { foot: [-135, -8, 4] as Vec3, height: 4.4 },
];

// The camera tracks along the starboard wheel. Keep the tower, the crew
// and the shoulder view clear of the front rank, including the turn north.
const towerRoad = [areas.arch.center, areas.trail.center, areas.crossing.center, areas.oaks.center];
export const inTowPath = (x: number, z: number) => inLane(towerRoad, 6.1, x, z);
export function inLane(points: Vec3[], radius: number, x: number, z: number) {
  for (let i = 1; i < points.length; i++) {
    const [u, , v] = points[i - 1],
      dx = points[i][0] - u,
      dz = points[i][2] - v;
    const t = Math.max(0, Math.min(1, ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz)));
    if ((x - u - t * dx) ** 2 + (z - v - t * dz) ** 2 < radius ** 2) return true;
  }
  return false;
}

// Bow the procession north of the two winch beds. The company, the
// prisoners and the player use the same curve, even after a checkpoint.
const first = areas.westWall.center,
  last = areas.upper.center;
export function clothAt(t: number): Vec3 {
  // Pass south of the first bed and north of the next two. Smooth
  // tangents let the pole turn without jumping between headings.
  const bend = (from: number, to: number) =>
    Math.sin(Math.PI * Math.max(0, Math.min(1, (t - from) / (to - from)))) ** 2;
  return [
    first[0] + t * (last[0] - first[0]),
    first[1] + t * (last[1] - first[1]),
    first[2] + t * (last[2] - first[2]) + 5 * bend(0.17, 0.315) - 16 * bend(0.29, 0.62),
  ];
}
export function clothProgress(x: number) {
  return (x - first[0]) / (last[0] - first[0]);
}
export function inProcession(x: number, z: number) {
  const t = clothProgress(x);
  return t > 0.04 && t < 1 && Math.abs(z - clothAt(t)[2]) < 4;
}
