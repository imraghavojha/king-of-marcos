/**
 * What a car with tyres remembers from one step to the next, and how exactly. Both sides count with these numbers and no finer ones, so
 * the driver's own machine and the server come to the same result to the last digit. They are kept as whole numbers in
 * `VehicleState.chassis`, which any wire format carries without loss. The page for people is CAR.md beside this file.
 *
 * Order is part of the wire format. Append only.
 */
export const FIELDS = [
  // name, steps per unit, smallest, largest. In units: metres, radians, seconds.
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
  /** Told by the server: how loose the people on a pickup's bed stand, 0 to 63. At 63 they go over the side. See src/sim/bed.ts. */
  ['looseL', 1, 0, 63],
  ['looseR', 1, 0, 63],
  /** A push somebody gave it on the server that it has not taken yet: along, across, and turning. A quarter of what is left goes in with each step,
   * so that its driver's machine, which hears of it late, has little to put right. See owe() in car.ts. */
  ['owedU', 512, -60, 60],
  ['owedW', 512, -60, 60],
  ['owedTurn', 2048, -8, 8],
  /** The share of its speed it still has to lose to people under its wheels. A share and not a push: it never drives a car backwards. */
  ['owedLoss', 1024, 0, 1],
  /** Third rider by the tailgate, behind the left and right riders. */
  ['looseBack', 1, 0, 63],
] as const satisfies readonly (readonly [name: string, steps: number, least: number, most: number])[];

export type Field = (typeof FIELDS)[number][0];
export type Chassis = Record<Field, number>;

/** Position, `driveSpeed` and `slip` stay where everybody looks for them. On the wire they travel in whole steps of this size, so both sides
 * take them in and leave them behind in the same ones. One size only: rounded twice, by the wire and then by the car, the last digit may differ. */
export const STEPS = 4096;

export const roundTo = (v: number, steps: number) => Math.floor(v * steps + 0.5) / steps;

export function readChassis(from: readonly number[], out: Chassis): Chassis {
  for (let i = 0; i < FIELDS.length; i++) out[FIELDS[i][0]] = (from[i] ?? 0) / FIELDS[i][1];
  return out;
}

const YAW = FIELDS.findIndex(([name]) => name === 'yaw');
/** The heading to its last digit. The rotation on the wire is coarser. */
export const yawOf = (chassis: readonly number[]) => chassis[YAW] / FIELDS[YAW][1];
/** Radians its nose and its right side stand up. */
export const tiltOf = (chassis: readonly number[]) => [chassis[YAW + 2] / FIELDS[YAW + 2][1], chassis[YAW + 4] / FIELDS[YAW + 4][1]] as const;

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

const ROLL = FIELDS.findIndex(([name]) => name === 'roll');
/** How far it leans to its side, radians, right side up. The rotation of a car with tyres is only its heading. */
export const rollOf = (chassis: readonly number[]) => chassis[ROLL] / FIELDS[ROLL][1];
export const leant = (chassis: readonly number[], roll: number) => chassis.map((c, i) => (i === ROLL ? Math.round(roll * FIELDS[ROLL][1]) : c));
