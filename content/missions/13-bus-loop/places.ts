import type { Vec3 } from '../../../src/shared/types.ts';

const at = (center: Vec3, radius = 4) => ({ center, radius, height: 2.25 });
export const start: Vec3 = [-517.6, 8.25, 36.72];
export const busYaw = 0.63;
// c25155 level numbers follow the doors on the slope. The coach follows
// the returning (north) half of the loop, never through the garage.
export const areas = {
  porch: at([-520, 8.25, 34.2], 7),
  bowl: at([-518.53, 5.12, 8.74], 6),
  gallery: at([-552.4, 14.27, 43.11]),
  desk: at([-553.86, 9.56, -1.23]),
  market: at([-488.78, 9.56, -13.82]),
  vault: at([-547.61, 9.56, 8.17]),
  ballroom: at([-536.86, 14.27, -12.51], 7),
  link: at([-524.87, 14.27, -1.88]),
  office: at([-517.02, 14.27, -33.68]),
  dock: at([-549, 14.27, -23.1]),
  stop: at([-569.2, 13.9, -23.8], 6),
  awning: at([-566.24, 13.96, -40.15]),
  // Approach from the student centre along the kerb behind the coach.
  // The ramp itself is on the far side, for the garage return.
  curb: at([-591.3, 13.72, -36.45], 3.8),
  ramp: at([-599.93, 13.54, -44.64], 8),
  cone: at([-610.13, 13.13, -60.47]),
  high: at([-608.91, 24.91, -42.6], 7),
  winch: at([-648.19, 17.67, -70.42]),
  counterweight: at([-609.27, 17.67, -7.64]),
  cable: at([-640.97, 21.29, -52.24]),
  drain: at([-610.9, 14.05, -6.02]),
  upperRamp: at([-640.97, 24.91, -52.24]),
  top: at([-648.19, 24.91, -70.42]),
  switchback: at([-614.23, 21.29, -25.24], 5),
  jack: at([-649.83, 14.05, -68.8], 5),
  pit: at([-614.23, 14.05, -25.24], 6),
  feet: at([-604.97, 14.05, -38.62]),
  service: at([-668, 10, -83]),
  wheels: at([-704, 10, -66]),
  breach: at([-590, 13.6, -63.3]),
  towerStop: at([-607.05, 13.32, -46.98]),
  // The upper end of the brake cable has to clear the roof parapet.
  brakePin: at([-607.7, 25.96, -45.27]),
  north: at([-585, 14, -59], 5),
  terrace: at([-565, 13.8, -51], 6),
  doors: at([-592.92, 13.4, -44.93], 4),
  box: at([-575.62, 13.99, -38.13], 3),
  bend: at([-636, 10, -102], 12),
  west: at([-735, 11, -53], 17),
  flank: at([-777, 12, -37]),
  pullout: at([-789, 12, -32], 16),
  junction: at([-849, 13, -112], 20),
  safe: at([-966, 18, -76], 31),
  relief: at([-645, 10, -97], 9),
};

export const workLights = {
  vault: [6.91, 11.4, 15.91].map<Vec3>((y) => [-545.4, y, 8.7]),
  garage: [15.8, 19.45, 23.1].map<Vec3>((y) => [-616.1, y, -26.4]),
  exit: [15.8, 19.45, 23.1].map<Vec3>((y) => [-640.9, y, -54]),
};
