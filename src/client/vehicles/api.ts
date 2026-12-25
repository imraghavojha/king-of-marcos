import type * as THREE from 'three/webgpu';
import type { EntityId, Quat, Vec3 } from '../../shared/types.ts';
import type { Car } from './car.ts';
import type { SiegeKind } from './siege-specs.ts';

export interface HitReport { point: Vec3; direction: Vec3; /** Joules, roughly: 700 for a pistol, 3500 for a rifle. */ energy: number; kind: 'bullet' | 'arrow' | 'blast' | 'crush' | 'blade' }
export interface SiegeState {
  id: number; kind: SiegeKind; position: Vec3; rotation: Quat;
  /** 0..1. At 0 it falls into timber. */
  health: number;
  /** 0..1 while the crew prepares a shot or a blow. The shot leaves when it ends. */
  windup?: number;
  /** The crew is trying to walk on. Up against a wall, a ram batters and a tower drops its ramp. */
  pushing?: boolean;
  /** Fixes the moment in the firing cycle, 0..1, for test pages. Without it the machine keeps its own time. */
  phase?: number;
}

/** What other modules can ask of the vehicles on screen. Safe to call before the module has loaded. */
class VehiclesApi {
  readonly cars = new Map<EntityId, Car>();
  /** True once the models are loaded. Until then nothing is drawn. */
  ready = false;
  machines: SiegeState[] = [];
  /** Set by the module. */
  onHit: ((report: HitReport) => void) | null = null;

  /** World matrix of an occupant's hip, looking along -z. False when the vehicle or the seat is unknown. */
  seat(id: EntityId, index: number, target: THREE.Matrix4): boolean {
    const car = this.cars.get(id); if (!car?.seat(index, target)) return false;
    // The seat is that of the last picture and is carried to where the car is now. On a kerb the body has stayed behind, and so do they.
    const now = this.stands?.(id); if (now !== undefined) target.elements[13] -= car.step(now);
    return true;
  }
  /** Set by the module: how high a vehicle stands in this picture. */
  stands: ((id: EntityId) => number | undefined) | null = null;
  /** Where the driver's hands are on the wheel or the bars. */
  grips(id: EntityId, left: THREE.Vector3, right: THREE.Vector3): boolean { const car = this.cars.get(id); car?.grips(left, right); return !!car; }
  /** Any name in `SPECS[kind].points`. */
  point(id: EntityId, name: string, target: THREE.Vector3): boolean { return this.cars.get(id)?.point(name, target) ?? false; }
  /** World matrix of the body, leaning and bouncing with it. For things strapped on. */
  frame(id: EntityId, target: THREE.Matrix4): boolean { const car = this.cars.get(id); if (car) target.copy(car.body); return !!car; }
  /** Doors, `hood`, `trunk` or `tailgate`. Doors also open by themselves when someone gets in or out. */
  openDoor(id: EntityId, door: string, open: boolean): void { this.cars.get(id)?.open(door, open); }
  /** Something heavy on the back, in metres of spring. Stays until it is set again. */
  load(id: EntityId, metres: number): void { const car = this.cars.get(id); if (car) car.laden = metres; }
  /** The car itself, for a mission that wears one down. Undefined where nothing is drawn, or not yet. */
  car(id: EntityId): Car | undefined { return this.cars.get(id); }
  /** For damage that has no simulation event. */
  hit(report: HitReport): void { this.onHit?.(report); }
  setSiege(states: SiegeState[]): void { this.machines = states; }
}
export const vehicles = new VehiclesApi();
