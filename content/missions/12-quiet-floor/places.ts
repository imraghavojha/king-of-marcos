import type { Vec3 } from '../../../src/shared/types.ts';

// c27444. Surveyed foot marks in tools/city/heroes/alkek/PLACES.md.
// The open stair stops at four. Five is reached by an enclosed corner stair.
const mark = (center: Vec3, radius = 3, height = 2) => ({ center, radius, height });
export const start: Vec3 = [-351, -4, 40];
export const areas = {
  railNorth: mark([-414.6, 17.4, 2.6]),
  railSouth: mark([-403, 17.4, 85.7]),
  staff: mark([-430.48, 17.4, 23.9]),
  gallery7: mark([-413.26, 26.2, 13.42], 4),
  south7: mark([-419.42, 26.2, 87.98], 4),
  theatreStair: mark([-386.93, 3.18, 83.45], 4),
  wing: mark([-384.75, 8.6, 83.15], 4),
  seal: mark([-408.77, 3.18, 45.61], 7),
  gallery: mark([-383.05, -3, 30], 5),
  mats: mark([-413.37, 3.18, 33.63], 4),
  desk: mark([-412.23, 3.18, 24.38], 4),
  coffee: mark([-423.54, 3.18, 22.93]),
  stair: mark([-397.26, 3.18, 20.27], 4),
  lift: mark([-402.41, 3.18, 26.04]),
  gate: mark([-408, 3.18, 32]),
  candles: mark([-421, 3.18, 19]),
  west: mark([-436, 3.7, 49]),
  models: mark([-413, 8.6, 11], 5),
  language: mark([-425.52, 8.6, 23.21]),
  commons: mark([-404.77, 8.6, 72.82], 5),
  screens: mark([-421.14, 8.6, 82.17]),
  southStair: mark([-386.93, 8.6, 83.45], 4),
  lab: mark([-416, 13, 70]),
  tutoring: mark([-410.74, 13, 42.35], 6),
  northStair: mark([-432.72, 13, 8.56], 4),
  bell: mark([-396.11, 13, 19.81]),
  rope: mark([-395.43, 13.05, 15.98]),
  southDoor: mark([-419.42, 13, 87.98]),
  data: mark([-398.05, 13, 3.73]),
  archive: mark([-430.54, 17.4, 8.26], 4),
  oak: mark([-397.7, 17.4, 34.47]),
  bridge: mark([-408.92, 17.4, 43.1], 8),
  carrel: mark([-421.14, 17.4, 82.17]),
  hinge: mark([-406.5, 17.4, 87.19]),
  north: mark([-400, 17.4, 3]),
  east: mark([-397, 17.4, 52]),
  end: mark([-384.75, 17.4, 83.15]),
  page: mark([-404.77, 17.4, 72.82], 2.5),
};
export const soundSources = {
  'alkek/pen': areas.oak.center,
  'alkek/chain': areas.bridge.center,
  'alkek/cough': areas.carrel.center,
  'alkek/bell': areas.bell.center,
  'alkek/false': areas.east.center,
} satisfies Record<string, Vec3>;

// Lamp positions on both sides of the public and staff landings.
export const stairLights = [
  [-397.26, 20.27, -1],
  [-432.72, 8.56, -1],
  [-398.05, 3.73, -1],
  [-421.6, 88.29, 1],
  [-386.93, 83.45, 1],
];
export const floorLevels = [-3, 3.18, 8.6, 13, 17.4, 21.8, 26.2];
