import type { SurfaceId, VehicleId } from './types.ts';

// What each kind of car is, for car.ts. Lengths and wheels are those of src/client/vehicles/specs.ts, which the picture uses.
// Weights, inertias and engines are those of ordinary cars of the kind; what is bent for the game says so.

export interface CarSpec {
  /** kg, empty, with no driver. */
  mass: number;
  /** Height of its centre above the road, and how far that is ahead of the middle between the axles, in metres. */
  h: number; ahead: number;
  /** Half the wheelbase, half the track, radius of a wheel. */
  base: number; track: number; radius: number;
  /** Around the upright, across and long axis, kg m². */
  Iz: number; Iy: number; Ix: number;
  /** How the body rides: bounces a second, share of critical damping, degrees it leans at 1 g. */
  hz: number; damping: number; lean: number;
  /** Metres a spring gives in before it hits the stop. */
  travel: number;
  /** Grip on dry asphalt in front and behind, about a fifth more than ordinary tyres have: nearer to GTA V than to IV, and so that somebody who only
   * knows full left and full right stays on the road (tests/sim/driving/child.ts). The two tall cars carry their weight 6 to 8 cm lower than
   * in truth for the same reason. Then: share of it that is left once a tyre slides, and what a doubled load costs. */
  front: number; rear: number; slide: number; sensitive: number;
  /** Largest angle of the front wheels, radians. */
  lock: number;
  /** Newton metres at best, revolutions a minute at which it is best and at which it ends, all ratios with the axle, and reverse. */
  torque: number; best: number; red: number; gears: readonly number[]; reverse: number;
  /** Share of the engine that goes to the front wheels. */
  awd: number;
  /** Half of air density times drag area: newtons at 1 m/s. */
  drag: number;
  /** Metres per second. Forwards it is the top speed of the game, which the missions are built for. */
  most: number; back: number;
  /** Half width, half length and height of the body, and how high its belly is. */
  wide: number; long: number; tall: number; belly: number;
  /** Where people sit: metres ahead of the middle, to the right, and height of their weight. */
  seats: readonly (readonly [ahead: number, right: number, up: number])[];
  /** Where cargo lies: metres ahead, and up. */
  cargo: readonly [ahead: number, up: number];
  /** How much a blow of its size hurts it: health lost per (m/s)². */
  tender: number;
  /** Share of the grip a foot on the brake uses, where that is less than in a car. */
  foot?: number;
}

export const CARS: Partial<Record<VehicleId, CarSpec>> = {
  // A single cab of the late nineties with a V8. Empty, its tail is light, as everybody knows who has driven one in the rain.
  pickup: {
    mass: 2050, h: 0.6, ahead: 0.25, base: 1.67, track: 0.83, radius: 0.37, Iz: 5100, Iy: 4700, Ix: 920,
    hz: 1.3, damping: 0.3, lean: 6.8, travel: 0.11, front: 1.04, rear: 1.09, slide: 0.8, sensitive: 0.1, lock: 0.6,
    torque: 400, best: 3100, red: 5200, gears: [10.4, 5.8, 3.65, 2.6], reverse: 8.5, awd: 0, drag: 0.68, most: 34, back: 9,
    wide: 1, long: 2.7, tall: 1.8, belly: 0.27,
    seats: [[-0.2, -0.42, 0.95], [-0.2, 0.42, 0.95], [-1.35, -0.45, 1.65], [-1.35, 0.45, 1.65], [-2.24, 0, 1.65]], cargo: [-1.8, 0.95], tender: 0.28,
  },
  // Four doors, four cylinders, front wheel drive in truth. Driven from behind here: a tail that comes round is the whole pleasure.
  sedan: {
    mass: 1350, h: 0.52, ahead: 0.16, base: 1.36, track: 0.76, radius: 0.315, Iz: 2350, Iy: 2150, Ix: 490,
    hz: 1.45, damping: 0.32, lean: 5, travel: 0.09, front: 1.12, rear: 1.18, slide: 0.8, sensitive: 0.09, lock: 0.62,
    torque: 215, best: 4000, red: 6300, gears: [13.2, 7.4, 4.9, 3.5], reverse: 12, awd: 0, drag: 0.42, most: 40, back: 10,
    wide: 0.9, long: 2.4, tall: 1.4, belly: 0.17,
    seats: [[-0.2, -0.37, 0.7], [-0.2, 0.37, 0.7], [-0.98, -0.37, 0.7], [-0.98, 0.37, 0.7]], cargo: [-1.8, 0.6], tender: 0.28,
  },
  suburban: {
    mass: 2550, h: 0.66, ahead: 0.1, base: 1.65, track: 0.825, radius: 0.385, Iz: 6300, Iy: 5900, Ix: 1300,
    hz: 1.2, damping: 0.28, lean: 7.6, travel: 0.11, front: 1, rear: 1.06, slide: 0.8, sensitive: 0.1, lock: 0.58,
    torque: 440, best: 3600, red: 5600, gears: [11.3, 6.1, 3.75, 2.6], reverse: 8.6, awd: 0.35, drag: 0.78, most: 33, back: 9,
    wide: 1, long: 2.79, tall: 1.92, belly: 0.28,
    seats: [[0.08, -0.44, 1], [0.08, 0.44, 1], [-0.86, -0.44, 1.02], [-0.86, 0.44, 1.02]], cargo: [-1.9, 0.9], tender: 0.28,
  },
  // Faster than any real one. With four grown people on it, it is twice as heavy and stands on its toes. They sit lower here than people
  // do: as they are, a zigzag at full speed would turn it over.
  golfCart: {
    mass: 430, h: 0.42, ahead: -0.1, base: 0.83, track: 0.47, radius: 0.23, Iz: 260, Iy: 240, Ix: 105,
    hz: 1.9, damping: 0.3, lean: 4.5, travel: 0.05, front: 0.72, rear: 0.78, slide: 0.82, sensitive: 0.06, lock: 0.6,
    torque: 42, best: 2000, red: 5200, gears: [9.2], reverse: 9.2, awd: 0, drag: 0.6, most: 13, back: 5,
    wide: 0.61, long: 1.31, tall: 1.8, belly: 0.14,
    seats: [[-0.28, -0.27, 0.7], [-0.28, 0.27, 0.7], [-0.78, -0.27, 0.7], [-0.78, 0.27, 0.7]], cargo: [-1, 0.7], tender: 0.28,
  },
  // Twelve metres and twelve tonnes. Its engine is a third stronger than a real one: nobody wants to wait twenty seconds.
  bus: {
    mass: 12500, h: 1.05, ahead: -0.6, base: 3.55, track: 1.02, radius: 0.48, Iz: 152000, Iy: 148000, Ix: 17000,
    hz: 1, damping: 0.3, lean: 6, travel: 0.09, front: 0.84, rear: 0.88, slide: 0.82, sensitive: 0.08, lock: 0.75,
    torque: 1500, best: 1500, red: 2500, gears: [18.5, 10.5, 6.8, 4.7], reverse: 16, awd: 0, drag: 3, most: 25, back: 5,
    wide: 1.27, long: 6.1, tall: 3.08, belly: 0.3,
    seats: [[4.4, -0.72, 1.3], [3, 0, 1.6], [0.2, 0, 1.6], [-1.6, 0, 1.6]], cargo: [0, 1], tender: 0.2, foot: 0.72,
  },
};

/** Soft ground is kinder than in truth: with four people aboard a pickup gets off a wet verge by itself, or everybody thinks it is stuck.
 * Share of the grip on dry asphalt that is left on each ground, how much of that rain takes, and how hard it is to roll on. */
export const GROUND: Partial<Record<SurfaceId, readonly [grip: number, rain: number, rolling: number]>> = {
  asphalt: [1, 0.28, 0.014], concrete: [0.98, 0.25, 0.014], brick: [0.9, 0.3, 0.018], tile: [0.75, 0.45, 0.014], wood: [0.8, 0.45, 0.02],
  metal: [0.68, 0.45, 0.014], limestone: [0.72, 0.15, 0.03], dirt: [0.78, 0.3, 0.03], grass: [0.72, 0.28, 0.045], foliage: [0.7, 0.28, 0.05],
  mud: [0.7, 0.08, 0.05], water: [0.55, 0, 0.12], snow: [0.32, 0, 0.05],
};
export const ROAD = GROUND.asphalt!;
