import { VEHICLES } from '../../shared/constants.ts';
import type { Quat, Vec3, VehicleState } from '../../shared/types.ts';
import type { SiegeState } from './api.ts';
import { HEALTH } from './handling.ts';
import { SIEGE, type SiegeKind } from './siege-specs.ts';

/**
 * Stands in for the simulation. ?cars=loop drives a pickup, a sedan and a bus round a track with bumps, ?cars=show lines everything up,
 * ?cars=break does the same and breaks the army's machines bit by bit,
 * ?cars=hurt drives the loop with failing cars.
 * &at=x,z sets the place. Without it the middle of the map is used.
 */
export class Demo {
  states: VehicleState[] = []; last: VehicleState[] = []; machines: SiegeState[] = []; alpha = 0;
  private rest = 0; private time = 0; private readonly spin = new Map<number, number>();
  private readonly mode: string; private readonly x: number; private readonly z: number; private readonly ground: (x: number, z: number) => number;
  constructor(mode: string, at: string | null, ground: (x: number, z: number) => number) { this.mode = mode; [this.x, this.z] = (at ?? '0,0').split(',').map(Number); this.ground = ground; this.tick(); this.last = this.states; }
  /** Speed humps on one straight, a washboard on the other. */
  bump(x: number, z: number): number {
    if (this.mode !== 'loop' && this.mode !== 'hurt') return 0;
    const u = x - this.x, w = z - this.z; if (Math.abs(u) > 40 || Math.abs(w) > 34) return 0;
    return w > 0 ? Math.max(0, Math.cos(u * 0.42)) ** 6 * 0.13 : Math.max(0, Math.sin(u * 2.4)) * 0.035;
  }
  private height(x: number, z: number): number { return this.ground(x, z) + this.bump(x, z); }
  update(dt: number): void { this.rest += dt; while (this.rest >= 1 / 30) { this.rest -= 1 / 30; this.last = this.states; this.tick(); } this.alpha = this.rest * 30; }
  /** ?cars=hurt is the loop with a smoking pickup, a burning sedan and a bus on two flat tyres. */
  private shape(kind: VehicleState['kind']): number { return this.mode !== 'hurt' ? 1 : kind === 'pickup' ? 0.33 : kind === 'sedan' ? 0.1 : 0.62; }
  private state(id: number, kind: VehicleState['kind'], x: number, z: number, yaw: number, speed: number, steer: number, occupied: boolean): VehicleState {
    const turned = (this.spin.get(id) ?? 0) + speed / 10.5; this.spin.set(id, turned);
    return { id, kind, position: [x, this.height(x, z), z], rotation: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)] as Quat, velocity: [-Math.sin(yaw) * speed, 0, -Math.cos(yaw) * speed] as Vec3, steer, wheelSpin: turned, health: HEALTH[kind] * this.shape(kind), occupants: occupied ? [90 + id, 190 + id] : [] };
  }
  private tick(): void {
    this.time += 1 / 30; const t = this.time;
    if (this.mode !== 'loop' && this.mode !== 'hurt') {
      this.states = VEHICLES.filter((k) => k !== 'horse').map((kind, i) => this.state(i, kind, this.x + (i - 3) * 4.6, this.z, 0, 0, 0, false));
      this.machines = (Object.keys(SIEGE) as SiegeKind[]).map((kind, i) => { const x = this.x + (i - 3) * 8, z = this.z + 26, cycle = (SIEGE[kind] as { cycle?: number }).cycle ?? 10; return { id: i, kind, position: [x, this.ground(x, z), z], rotation: [0, 0, 0, 1], phase: this.mode === 'break' ? undefined : (t / cycle) % 1, health: this.mode === 'break' ? 1 - (t / 9) % 1.35 : 1 }; });
      return;
    }
    // Two straights joined by half circles.
    const L = 44, R = 16, round = 2 * L + 2 * Math.PI * R;
    this.states = (['pickup', 'sedan', 'bus'] as const).map((kind, i) => {
      const speed = kind === 'bus' ? 9 : 13; let s = (t * speed + (i * round) / 3) % round, x: number, z: number, yaw: number, steer = 0;
      if (s < L) { x = -L / 2 + s; z = R; yaw = -Math.PI / 2; } else if ((s -= L) < Math.PI * R) { const a = s / R; x = L / 2 + Math.sin(a) * R; z = Math.cos(a) * R; yaw = -Math.PI / 2 + a; steer = -0.45; }
      else if ((s -= Math.PI * R) < L) { x = L / 2 - s; z = -R; yaw = Math.PI / 2; } else { const a = (s - L) / R; x = -L / 2 - Math.sin(a) * R; z = -Math.cos(a) * R; yaw = Math.PI / 2 + a; steer = -0.45; }
      return this.state(i, kind, this.x + x, this.z + z, yaw, speed, steer, true);
    });
  }
}
