// node --experimental-strip-types --no-warnings tests/sim/driving/numbers.ts
// What the cars do on a flat dry road, next to real cars and to GTA IV and V. The table in src/shared/CAR.md is this output.
import { car } from '../../../src/shared/car.ts';
import { readChassis, type Chassis } from '../../../src/shared/car-grid.ts';
import { Button as B, type InputFrame, type VehicleId, type VehicleState } from '../../../src/shared/types.ts';
import { stepVehicle, type DrivingState } from '../../../src/shared/vehicle.ts';

export const KINDS = ['pickup', 'sedan', 'suburban', 'bus', 'golfCart'] as const;
const DEG = 180 / Math.PI;
export const start = (kind: VehicleId, kmh = 0, people = 1): VehicleState => ({ id: 0, kind, position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, 0], driveSpeed: kmh / 3.6, steer: 0, wheelSpin: 0, health: 1000, occupants: Array.from({ length: people }, (_, i) => i) });
export const keys = (o: Partial<InputFrame> = {}): InputFrame => ({ seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0, ...o });
export const chassis = (v: VehicleState): Chassis => readChassis(v.chassis!, {} as Chassis);
/** Runs until `hand` returns null. */
export function run(v: VehicleState, hand: (t: number, v: DrivingState, c: Chassis) => InputFrame | null, limit = 60): DrivingState {
  let w = stepVehicle(v, keys());
  for (let i = 0; i < limit * 30; i++) { const f = hand(i / 30, w, chassis(w)); if (!f) break; w = stepVehicle(w, f); }
  return w;
}
export interface Numbers { to60: number; to100: number; top: number; stop60: number; stop96: number; dive: number; squat: number; circle: number; grip: number; lean: number; tail: number; back: number; spin: number }
export function measure(kind: VehicleId, people = 1): Numbers {
  const n: Numbers = { to60: NaN, to100: NaN, top: 0, stop60: 0, stop96: 0, dive: 0, squat: 0, circle: 0, grip: 0, lean: 0, tail: 0, back: 0, spin: 0 };
  run(start(kind, 0, people), (t, v, c) => { const k = v.speed * 3.6; if (k >= 60 && Number.isNaN(n.to60)) n.to60 = t; if (k >= 100 && Number.isNaN(n.to100)) n.to100 = t; n.top = Math.max(n.top, k); n.squat = Math.max(n.squat, c.pitch * DEG); return keys({ moveY: 1 }); }, 60);
  for (const [at, into] of [[60, 'stop60'], [96.56, 'stop96']] as const) {
    let from = 0;
    const end = run(start(kind, at, people), (t, v, c) => { if (t < 0.7) { v.speed = v.driveSpeed = at / 3.6; from = v.position[2]; return keys({ moveY: 0.2 }); } n.dive = Math.min(n.dive, c.pitch * DEG); return v.speed > 0.1 ? keys({ moveY: -1 }) : null; });
    n[into] = at / 3.6 > n.top / 3.6 + 1 ? NaN : from - end.position[2];
  }
  let low = Infinity, high = -Infinity;
  run(start(kind, 8, people), (t, v) => { if (t > 8) { low = Math.min(low, v.position[0]); high = Math.max(high, v.position[0]); } return keys({ moveX: 1, moveY: v.speed < 2.3 ? 0.5 : 0 }); }, 60);
  n.circle = high - low;
  // Full key at 50 km/h: what the tyres give and how far it leans. Later the car itself slows down, so that the bend becomes possible.
  let parts = 0;
  run(start(kind, 50, people), (t, v, c) => { if (t > 1.2 && t < 2.7) { parts++; n.grip += Math.abs(c.yawRate * v.speed) / 9.81; n.lean += Math.abs(c.roll) * DEG; } return keys({ moveX: 1, moveY: v.speed < 50 / 3.6 ? 0.6 : 0 }); }, 7);
  n.grip /= parts; n.lean /= parts;
  // A tug at the handbrake in a bend at 60 km/h, then the hands go off and a foot stays on the gas: how far out the tail comes, and after how long it is back in line.
  const out = (v: DrivingState) => Math.abs(Math.atan2(v.slip ?? 0, Math.max(0.1, v.speed))) * DEG;
  let caught = 0;
  const v0 = Math.min(60, n.top * 0.8);
  run(start(kind, v0, people), (t, v) => { n.tail = Math.max(n.tail, out(v)); if (t > 1.1 && out(v) > 4) caught = t; return keys(t < 0.4 ? { moveX: 1 } : t < 1.1 ? { moveX: 1, buttons: B.crouch } : { moveY: 0.5 }); }, 6);
  n.back = Math.max(0, caught - 1.1);
  // Held until it stands: how far round it goes.
  const end = run(start(kind, v0, people), (t, v) => (t > 0.5 && Math.abs(v.speed) + Math.abs(v.slip ?? 0) < 0.4 ? null : keys(t < 0.4 ? { moveX: 1 } : { moveX: 1, buttons: B.crouch })), 8);
  n.spin = Math.abs(end.yaw) * DEG;
  return n;
}
const f = (v: number, digits = 1) => (Number.isFinite(v) ? v.toFixed(digits) : '–');
if (process.argv[1]?.endsWith('numbers.ts')) {
  car.on = true;
  const all = KINDS.map((k) => measure(k)), row = (name: string, get: (n: Numbers) => number, digits = 1) => console.log(`| ${name} | ${all.map((n) => f(get(n), digits)).join(' | ')} |`);
  console.log(`| | ${KINDS.join(' | ')} |\n|---|${KINDS.map(() => '---|').join('')}`);
  row('0 to 60 km/h, s', (n) => n.to60); row('0 to 100 km/h, s', (n) => n.to100); row('top, km/h', (n) => n.top, 0);
  row('60 km/h to 0, m', (n) => n.stop60); row('60 mph to 0, m', (n) => n.stop96); row('nose down when braking, degrees', (n) => -n.dive); row('nose up under gas, degrees', (n) => n.squat);
  row('turning circle, m', (n) => n.circle); row('bend at 50 km/h, g', (n) => n.grip, 2); row('lean in it, degrees', (n) => n.lean);
  row('tug at the handbrake at 60: tail out, degrees', (n) => n.tail, 0); row('back in line after, s', (n) => n.back); row('handbrake held until it stands: turned, degrees', (n) => n.spin, 0);
}
