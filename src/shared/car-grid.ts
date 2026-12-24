/**
 * What a car with tyres remembers from one step to the next, and how exactly. Both sides count with these numbers and no finer ones, so
 * the driver's own machine and the server come to the same result to the last digit. They are kept as whole numbers in
 * `VehicleState.chassis`, which any wire format carries without loss. The page for people is CAR.md beside this file.
 *
 * Order is part of the wire format. Append only.
 */
export const FIELDS = [
  // name, steps per unit, smallest, largest. In units: metres, radians, seconds.
  /** What the coarser place on the wire (1/256 m) leaves out. */
  ['restX', 1024, -2 / 1024, 2 / 1024],
  ['restY', 1024, -2 / 1024, 2 / 1024],
  ['restZ', 1024, -2 / 1024, 2 / 1024],
  /** Grows without end as the car goes round and round. */
  ['yaw', 16384, -4096, 4096],
  ['yawRate', 2048, -8, 8],
  /** Nose up, right side up. */
  ['pitch', 4096, -3.2, 3.2],
  ['pitchRate', 1024, -12, 12],
  ['roll', 4096, -3.2, 3.2],
  ['rollRate', 1024, -12, 12],
  /** Metres per second, upwards. */
  ['rise', 512, -60, 60],
  ['steer', 1024, -1, 1],
  /** How fast the tread of each wheel runs, in metres per second: front left, front right, rear left, rear right. */
  ['treadFL', 128, -90, 90],
  ['treadFR', 128, -90, 90],
  ['treadRL', 128, -90, 90],
  ['treadRR', 128, -90, 90],
  /** How far each spring is pressed in beyond where it rests, in metres. */
  ['springFL', 1024, -0.5, 0.5],
  ['springFR', 1024, -0.5, 0.5],
  ['springRL', 1024, -0.5, 0.5],
  ['springRR', 1024, -0.5, 0.5],
  /** Pedals as the feet have them, which take a moment. */
  ['gas', 128, 0, 1],
  ['brake', 128, 0, 1],
  /** -1 is reverse. */
  ['gear', 1, -1, 7],
  /** Steps until the clutch bites again. */
  ['shift', 1, 0, 31],
  /** Steps it has been lying on its side or roof. */
  ['over', 1, 0, 255],
  /** The car it ran into last, plus one, and for how many more steps that one does not count again. */
  ['bumped', 1, 0, 65535],
  ['bumpedFor', 1, 0, 31],
  /** Told by the server, changes rarely. Bits 0 to 3: that tyre is flat. */
  ['flat', 1, 0, 15],
  /** Rain on the road, in fifteenths. */
  ['wet', 1, 0, 15],
  /** What it carries besides the people in it, in units of 25 kg. */
  ['cargo', 1, 0, 255],
  /** Told by the server: how loose the two people on a pickup's bed stand, 0 to 63. At 63 they go over the side. See src/sim/bed.ts. */
  ['looseL', 1, 0, 63],
  ['looseR', 1, 0, 63],
] as const satisfies readonly (readonly [name: string, steps: number, least: number, most: number])[];

export type Field = (typeof FIELDS)[number][0];
export type Chassis = Record<Field, number>;

/** Along and across the car, metres per second. They stay in `driveSpeed` and `slip`, where everybody looks for them, and survive the three decimals those travel with. */
export const SPEED_STEPS = 512;
/** The place on the wire, and the place both sides count with. */
export const WIRE_STEPS = 256, PLACE_STEPS = 1024;

export const roundTo = (v: number, steps: number) => Math.floor(v * steps + 0.5) / steps;

export function readChassis(from: readonly number[], out: Chassis): Chassis {
  for (let i = 0; i < FIELDS.length; i++) out[FIELDS[i][0]] = (from[i] ?? 0) / FIELDS[i][1];
  return out;
}

const YAW = FIELDS.findIndex(([name]) => name === 'yaw');
/** The heading to its last digit. The rotation on the wire is coarser. */
export const yawOf = (chassis: readonly number[]) => chassis[YAW] / FIELDS[YAW][1];

/** Rounds every field, in place, and returns the whole numbers. */
export function onRoad(c: Chassis): number[] {
  const out = new Array<number>(FIELDS.length);
  for (let i = 0; i < FIELDS.length; i++) {
    const [name, steps, least, most] = FIELDS[i], v = c[name];
    // Plus zero, so that there is no minus zero, which a wire might not carry.
    const n = Math.floor((v < least ? least : v > most ? most : v) * steps + 0.5) + 0;
    out[i] = n;
    c[name] = n / steps;
  }
  return out;
}

/**
 * The exact place, from the one on the wire or the server's own: both give the same. Whoever puts the car somewhere else only has to
 * change `position`; it then stands at most two millimetres from there.
 */
export const exactPlace = (wire: number, rest: number) => Math.floor(wire * WIRE_STEPS + 0.5) / WIRE_STEPS + rest;
export const placeRest = (exact: number) => exact - Math.floor(exact * WIRE_STEPS + 0.5) / WIRE_STEPS;

declare module './types.ts' {
  interface VehicleState {
    /** Whole numbers, one for each of FIELDS. Only there while the car is moved by car.ts. */
    chassis?: number[];
  }
}
