import { reach, type Ways } from './reach.ts';
import type { Vec3 } from './types.ts';

export const PARKED_PATH = 'vehicles/parked.json';
export interface ParkedFile {
  models: string[];
  cars: [model: number, x: number, z: number, yaw: number, seed: number, flags: number][];
}
export interface ParkedChange {
  /** Original row in parked.json, independent of model, seed and draw order. */
  id: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** 100 is intact. Zero is a spent wreck. burn is ticks to detonation. */
  health: number;
  burn: number;
}
/** A car that a mission leaves standing, on a road, a bridge or a ramp. The same thing as any parked car of the town: it gives way, it covers, it burns. */
export interface OwnCar {
  /** One of `parkingBounds`. */
  model: string;
  /** Where its middle stands. The height within half a metre: it takes its own from what is under its wheels. */
  at: Vec3;
  yaw: number;
  /** Paint, age and what is open or broken. */
  seed: number;
  /** As the flags in parked.json: 1 looted, 2 on its roof, 4 on its side, 8 burnt out, 16 crashed. */
  mood?: number;
  /** The mission's score draws it, because something hangs on it (`Frame.car`). Its body is the same. */
  staged?: true;
}
/** Cars of a mission have numbers from here on, in its own order. */
export const OWN = 100_000;
export interface ParkingArea extends Ways {
  cars?: readonly OwnCar[];
}
/** Some cars were parked across through lanes. Correct the placements before either
 * the host or the picture samples the road. Keep each row, paint seed and damage.
 * Match the authored coordinates so new layouts and custom lots keep their own bays. */
export function parkedAt(file: ParkedFile, id: number): ParkedFile['cars'][number] {
  const row = file.cars[id];
  if (id === 580 && row[1] === 114.67 && row[2] === 113.28 && file.models[row[0]] === 'suv00')
    return [row[0], 117.4, 114.6, row[3], row[4], row[5]];
  // Out of the lane, to its kerb: just before the jury of mission 11, whom one is meant to pass at full speed.
  if (id === 146 && row[1] === -17.32 && row[2] === 468.15 && file.models[row[0]] === 'suv00')
    return [row[0], -14.67, 468.35, row[3], row[4], row[5]];
  // Opposite kerb at the wagon wall. The smith and the oxen cross the old bay.
  if (id === 1167 && row[1] === -1131.83 && row[2] === 9.6 && file.models[row[0]] === 'compact10')
    return [row[0], -1129.16, -2.39, 1.03038, row[4], row[5]];
  if (id === 1229 && row[1] === -492.42 && row[2] === 625.11 && file.models[row[0]] === 'truck10')
    return [row[0], -486.39, 622, 0.12677, row[4], row[5]];
  // On the grass beyond the road camp and both files of overtaking riders.
  if (id === 2976 && row[1] === 2905.84 && row[2] === -267.53 && file.models[row[0]] === 'crossover')
    return [row[0], 2902.46, -280.28, 0.98914, row[4], row[5]];
  return row;
}

/** What stands there under this number: a car of the town or one of the mission's own. Only those know how high they stand. */
export function carOf(file: ParkedFile | null, mission: ParkingArea | null, id: number): { model: string; x: number; z: number; yaw: number; seed: number; mood: number; y?: number } {
  const own = id >= OWN ? mission!.cars![id - OWN] : undefined;
  if (own) return { model: own.model, x: own.at[0], y: own.at[1], z: own.at[2], yaw: own.yaw, seed: own.seed, mood: own.mood ?? 0 };
  const [model, x, z, yaw, seed, mood] = parkedAt(file!, id);
  return { model: file!.models[model], x, z, yaw, seed, mood };
}

/** One physical roster for every tier. Preserve the placement tool's density ordering. */
export function parkedForMission(file: ParkedFile | null, mission: ParkingArea): number[] {
  const zones = reach(mission);
  const result: number[] = [], own = (mission.cars ?? []).map((_, i) => OWN + i);
  if (!file) return own;
  const count = Math.min(file.cars.length, Math.max(1, Math.floor(file.cars.length * 0.45)));
  for (let i = 0; i < count; i++) {
    const [, x, z] = parkedAt(file, i);
    for (const { center, radius } of zones) {
      if ((x - center[0]) ** 2 + (z - center[2]) ** 2 <= radius ** 2) {
        result.push(i);
        break;
      }
    }
  }
  return result.concat(own);
}

// Half-width including mirrors, roof and bumper limits from vehicles/models.json.
// Keep the collision hulls independent of the graphics detail level.
export const parkingBounds: Readonly<Record<string, readonly [number, number, number, number]>> = {
  boxcar: [1.123, 1.609, -2.032, 2.1],
  compact10: [1.032, 1.44, -2.252, 2.301],
  coupe: [1.071, 1.679, -2.313, 2.441],
  crossover: [1.074, 1.715, -2.252, 2.342],
  economy: [0.993, 1.42, -2.132, 2.13],
  estate: [1.044, 1.553, -2.372, 2.4],
  fullsize90: [1.093, 1.42, -2.532, 2.633],
  hatch90: [0.972, 1.36, -1.992, 1.98],
  midsize00: [1.043, 1.45, -2.372, 2.4],
  midsize20: [1.062, 1.44, -2.392, 2.502],
  minivan: [1.125, 1.782, -2.532, 2.58],
  suv00: [1.054, 1.775, -2.152, 2.3],
  truck10: [1.181, 1.939, -2.862, 3.122],
  truck90: [1.001, 1.6, -2.283, 2.523],
  van: [1.212, 2.1, -2.736, 2.79],
};
