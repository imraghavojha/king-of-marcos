import type { Vec3 } from './types.ts';

/** What of a mission says where its players go. */
export interface Ways {
  start: Vec3;
  areas: Record<string, { center: Vec3; radius: number }>;
  /** Of all that it does at the beginning only the vehicles count. */
  setup?: readonly object[];
}
/** Spare cars stand about every four hundred metres of every street, so this joins them. */
const DRIVES = 200;
/**
 * Where a mission can take its players, as circles on the map. Houses and parked cars have bodies in here and nowhere else: simulation, prediction and picture ask this one list.
 * Until 1 January it knew the start and the areas and not the vehicles. Mission 11 leaves seventeen in the town for whoever wants one; beside nine of them stood houses that were only drawn, and a pickup drove through them.
 */
export function reach(mission: Ways): { center: Vec3; radius: number }[] {
  const circles = [{ center: mission.start, radius: 160 }];
  for (const { center, radius } of Object.values(mission.areas)) circles.push({ center, radius: radius + 120 });
  for (const a of (mission.setup ?? []) as { vehicle?: string; at?: unknown }[]) if (a.vehicle && a.vehicle !== 'glassBoat' && Array.isArray(a.at)) circles.push({ center: a.at as Vec3, radius: DRIVES });
  return circles;
}
