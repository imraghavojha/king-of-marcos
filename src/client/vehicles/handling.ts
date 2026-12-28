import type { VehicleId } from '../../shared/types.ts';

/** Full health of each kind, as in src/sim/vehicles.ts. The snapshot carries points, the picture needs a share. */
export const HEALTH: Record<VehicleId, number> = { pickup: 540, sedan: 350, suburban: 660, golfCart: 135, dirtBike: 110, bus: 1050, glassBoat: 315, horse: 150 };
/** Largest angle of the front wheels, radians. The simulation sends steering as -1 (left) to 1 (right). */
export const LOCK: Partial<Record<VehicleId, number>> = { pickup: 0.6, sedan: 0.62, suburban: 0.58, golfCart: 0.6, dirtBike: 0.45, bus: 0.75, glassBoat: 0.5 };
/** Ride: how fast the body bounces (Hz), how quickly that dies, lean in a corner and dip under braking (radians per m/s²). */
export const RIDE: Partial<Record<VehicleId, [number, number, number, number]>> = {
  pickup: [1.4, 0.22, 0.0125, 0.0085], sedan: [1.4, 0.28, 0.0105, 0.0085], suburban: [1.2, 0.24, 0.0135, 0.0095], golfCart: [2.1, 0.33, 0.009, 0.007], dirtBike: [1.7, 0.4, 0, 0.012], bus: [0.9, 0.23, 0.0135, 0.005], glassBoat: [0.4, 0.2, -0.004, -0.004],
};
