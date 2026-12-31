// node --experimental-strip-types --no-warnings tests/sim/driving/record.ts
// The cars players have today (switch off), driven by keys that are always the same. Every number of every step goes into a sum, and the
// sums stand in today.test.ts: as long as they are the same, no car drives differently by so much as the last digit.
import { cars } from '../../../src/shared/solid.ts';
import { Button as B, type InputFrame, type VehicleId, type VehicleState } from '../../../src/shared/types.ts';
import { locks, stepVehicle } from '../../../src/shared/vehicle.ts';

// A handbrake that lets it roll on is newer than these sums: handbrake.test.ts. What walls and other cars do to it the engine says: hull.test.ts, apart.test.ts.
locks.on = false;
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
/** `stops` false: his foot stays on the pedal all the time, for what stops otherwise than it did and still has to pull and turn as it did. */
export function drives(kind: VehicleId, steps = 1800, stops = true): string {
  const sum = new Sum(), next = hand(ALL.indexOf(kind) * 7 + 1);
  let v = fresh(kind);
  for (let t = 0; t < steps; t++) {
    const f = stops && t % 397 === 396 ? null : next();
    if (f && !stops) { f.moveY = Math.max(0.2, f.moveY); f.buttons = 0; }
    v = stepVehicle(v, f); sum.car(v);
  }
  return sum.text;
}
if (process.argv[1]?.endsWith('record.ts')) { cars.on = false; for (const k of ALL) console.log(`  ${k}: '${drives(k)}',`); }
