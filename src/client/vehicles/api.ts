import type * as THREE from 'three/webgpu';
import type { EntityId, Quat, Vec3 } from '../../shared/types.ts';
import type { Car } from './car.ts';
import type { SiegeKind } from './siege-specs.ts';

export interface HitReport { point: Vec3; direction: Vec3; /** Joules, roughly: 700 for a pistol, 3500 for a rifle. */ energy: number; kind: 'bullet' | 'arrow' | 'blast' | 'crush' | 'blade' }
export interface SiegeState { id: number; kind: SiegeKind; position: Vec3; rotation: Quat; /** 0..1 through one firing cycle. */ phase: number; /** 0..1 */ health: number; /** Metres rolled. */ roll: number }

/** What other modules can ask of the vehicles on screen. Safe to call before the module has loaded. */
class VehiclesApi {
  readonly cars = new Map<EntityId, Car>();
  machines: SiegeState[] = [];
  /** Set by the module. */
  onHit: ((report: HitReport) => void) | null = null;

  /** World matrix of an occupant's hip, looking along -z. False when the vehicle or the seat is unknown. */
  seat(id: EntityId, index: number, target: THREE.Matrix4): boolean { return this.cars.get(id)?.seat(index, target) ?? false; }
  /** Where the driver's hands are on the wheel or the bars. */
  grips(id: EntityId, left: THREE.Vector3, right: THREE.Vector3): boolean { const car = this.cars.get(id); car?.grips(left, right); return !!car; }
  /** Any name in `SPECS[kind].points`. */
  point(id: EntityId, name: string, target: THREE.Vector3): boolean { return this.cars.get(id)?.point(name, target) ?? false; }
  openDoor(id: EntityId, door: string, open: boolean): void { this.cars.get(id)?.open(door, open); }
  /** For damage that has no simulation event. */
  hit(report: HitReport): void { this.onHit?.(report); }
  setSiege(states: SiegeState[]): void { this.machines = states; }
}
export const vehicles = new VehiclesApi();
