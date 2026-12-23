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
export interface ParkingArea {
  start: Vec3;
  areas: Record<string, { center: Vec3; radius: number }>;
}
/** One physical roster for every tier. Preserve the placement tool's density ordering. */
export function parkedForMission(file: ParkedFile, mission: ParkingArea): number[] {
  const zones = [{ center: mission.start, radius: 40 }, ...Object.values(mission.areas)];
  const result: number[] = [];
  const count = Math.min(file.cars.length, Math.max(1, Math.floor(file.cars.length * 0.45)));
  for (let i = 0; i < count; i++) {
    const [, x, z] = file.cars[i];
    for (const { center, radius } of zones) {
      if ((x - center[0]) ** 2 + (z - center[2]) ** 2 <= (120 + radius) ** 2) {
        result.push(i);
        break;
      }
    }
  }
  return result;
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
