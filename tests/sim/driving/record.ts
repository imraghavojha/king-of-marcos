// node --experimental-strip-types --no-warnings tests/sim/driving/record.ts
// The cars players have today (switch off), driven by keys that are always the same. Every number of every step goes into a sum, and the
// sums stand in today.test.ts: as long as they are the same, no car drives differently by so much as the last digit.
import { cars } from '../../../src/shared/solid.ts';
import { Button as B, type InputFrame, type VehicleId, type VehicleState } from '../../../src/shared/types.ts';
import { integrateVehicle, stepVehicle, type DrivingState, type VehicleWorld } from '../../../src/shared/vehicle.ts';
import { hulls, locks } from '../../../src/shared/vehicle.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, building, config, wall } from '../arenas.ts';

// That the sides and the tail of a car meet walls is newer than these sums: hull.test.ts. So is a handbrake that lets it roll on: handbrake.test.ts.
hulls.on = locks.on = false;
export const ALL: readonly VehicleId[] = ['pickup', 'sedan', 'suburban', 'golfCart', 'dirtBike', 'bus', 'glassBoat', 'horse'];

/** FNV-1a over the bits of doubles. */
export class Sum {
  private h = 0x811c9dc5; private readonly f = new Float64Array(1); private readonly b = new Uint8Array(this.f.buffer);
  add(...all: number[]) { for (const v of all) { this.f[0] = v; for (const x of this.b) this.h = Math.imul(this.h ^ x, 0x01000193) >>> 0; } }
  car(v: VehicleState & { yaw?: number; speed?: number }) { this.add(...v.position, ...v.rotation, ...v.velocity, v.driveSpeed ?? NaN, v.slip ?? NaN, v.steer, v.wheelSpin, v.health, v.yaw ?? NaN, v.speed ?? NaN); }
  get text() { return this.h.toString(16).padStart(8, '0'); }
}
/** The same numbers every time, 0 to 1. */
const dice = (seed: number) => () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
/** Somebody who presses keys and holds them for a while: bends, brakes, reverse, handbrake, and half ways of a stick. */
export function hand(seed: number) {
  const r = dice(seed), f: InputFrame = { seq: 0, moveX: 0, moveY: 1, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 };
  let left = 40;
  return () => {
    f.seq++;
    if (left-- <= 0) {
      left = 6 + Math.floor(r() * 50); const a = r(), b = r();
      f.moveX = a < 0.3 ? 0 : a < 0.55 ? 1 : a < 0.8 ? -1 : r() * 2 - 1; f.moveY = b < 0.62 ? 1 : b < 0.72 ? 0 : b < 0.88 ? -1 : r() * 2 - 1; f.buttons = r() < 0.18 ? B.crouch : 0;
    }
    return { ...f };
  };
}
const fresh = (kind: VehicleId): VehicleState => ({ id: 0, kind, position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, 0], driveSpeed: 0, steer: 0, wheelSpin: 0, health: 5000, occupants: [0] });
/** Hills, kerbs, water, thin walls that break, thick ones that do not, and parked cars. All of it a rule, nothing from a file. */
function country(): VehicleWorld {
  const broken = new Set<number>(), W: VehicleWorld & { broken: Set<number> } = {
    broken, ground: {} as never,
    groundHeight: (x, z) => 0.9 * (x / 23 - Math.floor(x / 23)) * (1 - x / 23 + Math.floor(x / 23)) * 4 + (Math.floor(z / 31) % 2 ? 0.14 : 0),
    waterHeight: (x, z) => (Math.floor((x + 400) / 90) % 4 === 3 ? 1.6 : -9),
    blocked: (x, _y, z, r) => { const k = Math.floor(z / 47), d = Math.abs(z - k * 47 - 23); return d < r && Math.floor(x / 11) % 3 === 0 && !(k % 3 && broken.has(k)); },
    parkedAt: (x, _y, z, r) => { const i = Math.floor(x / 37), k = Math.floor(z / 29); return Math.hypot(x - i * 37 - 18, z - k * 29 - 9) < r + 0.8 ? Math.abs(i * 31 + k) % 97 : -1; },
  };
  return W;
}
export function drives(kind: VehicleId, where: 'plain' | 'country', steps = 1800): string {
  const sum = new Sum(), next = hand(ALL.indexOf(kind) * 7 + (where === 'plain' ? 1 : 2));
  if (where === 'plain') { let v = fresh(kind); for (let t = 0; t < steps; t++) { v = stepVehicle(v, t % 397 === 396 ? null : next()); sum.car(v); } return sum.text; }
  const W = country(), v: DrivingState = { ...fresh(kind), yaw: 0, speed: 0 };
  for (let t = 0; t < steps; t++) {
    integrateVehicle(v, next(), W, (s, dx, dz, vx, vz) => { sum.add(dx, dz, vx, vz); (W as unknown as { broken: Set<number> }).broken.add(Math.floor((s.position[2] + dz * 3) / 47)); s.speed *= 0.7; }, (id, vx, vz, speed) => sum.add(id, vx, vz, speed));
    sum.car(v);
  }
  return sum.text;
}
/** On the host, as in a game: a driver, walls and glass in his way, a car that drives itself, one that stands, and nobody else. `alone`: without those two. */
export function hosts(kind: VehicleId, alone = false, seconds = 40): string {
  const setup = alone ? [{ vehicle: kind, at: [0, 0, 0] }] : [{ vehicle: kind, at: [0, 0, 0] }, { vehicle: 'sedan', at: [14, 0, -20], yaw: 0.4, tag: 'round' }, { vehicle: 'pickup', at: [-9, 0, -34], yaw: 1.4 }, { patrol: 'round', route: [[20, 0, -40], [0, 0, -60], [-30, 0, -20], [10, 0, 10]], speed: 9 }];
  const g = new Game(config(3, 1), { mission: arena({ setup } as never), buildings: [building(wall([0, 1.5, -45], [6, 1.5, 0.1])), building(wall([-25, 1.5, 10], [4, 1.5, 0.1], { surface: 'glass' }))] }), next = hand(ALL.indexOf(kind) + 50), sum = new Sum();
  for (let t = 0; t < seconds * 30; t++) {
    const p = g.s.players[0];
    p.health = 100;
    g.input(0, { ...next(), ...(t < 2 ? { buttons: B.use } : {}) });
    g.tick();
    sum.add(p.vehicle ?? -1, ...p.position);
    for (const v of g.s.vehicles) sum.car(v);
  }
  return sum.text;
}
export const record = () => Object.fromEntries(ALL.map((k) => [k, [drives(k, 'plain'), drives(k, 'country'), hosts(k), hosts(k, true)]]));
if (process.argv[1]?.endsWith('record.ts')) { cars.on = false; for (const [k, all] of Object.entries(record())) console.log(`  ${k}: ['${all.join("', '")}'],`); }
