// Who drives how far? A child knows full left, full right and full gas, and sees what is wrong a third of a second late. Somebody good
// has a stick, lifts off before the bend and holds against a slide. Both drive the same winding road.
//   node --experimental-strip-types tests/sim/driving/child.ts [--old]
import { car } from '../../../src/shared/car.ts';
import { Button as B, type InputFrame, type VehicleId, type VehicleState } from '../../../src/shared/types.ts';
import { stepVehicle } from '../../../src/shared/vehicle.ts';

/** Bends of the road: metres long, radius, negative to the left. 0 is straight. Those of a country road, and two that are narrow. */
const ROAD: readonly (readonly [long: number, radius: number])[] = [[120, 0], [90, 110], [60, 0], [80, -90], [50, 0], [70, 70], [70, -70], [90, 0], [60, 45], [80, 0], [55, -38], [150, 0]];
export const HALF = 5.5;
/** Middle of the road every metre: x, z, heading, and radius there. */
export const road = (() => {
  const out: [number, number, number, number][] = []; let x = 0, z = 0, yaw = 0;
  for (const [long, radius] of ROAD) for (let i = 0; i < long; i++) { out.push([x, z, yaw, radius]); x -= Math.sin(yaw); z -= Math.cos(yaw); if (radius) yaw -= 1 / radius; }
  return out;
})();
export interface Drive { seconds: number; off: number; worst: number; spins: number; fastest: number; done: boolean }
type Who = 'child' | 'good';

/** `late` in steps, `far` in seconds: how quick he is, and how far ahead he looks. */
export function drives(kind: VehicleId, who: Who, late = who === 'child' ? 9 : 5, far = who === 'child' ? 0.75 : 0.65): Drive {
  let v = { id: 1, kind, position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, 0], driveSpeed: 0, steer: 0, wheelSpin: 0, health: 500, occupants: [1] } as unknown as VehicleState;
  const seen: { x: number; z: number; yaw: number; speed: number; slip: number }[] = [], out: Drive = { seconds: 0, off: 0, worst: 0, spins: 0, fastest: 0, done: false };
  let at = 0, spinning = false;
  for (let t = 0; t < 30 * 150; t++) {
    const yaw = 2 * Math.atan2(v.rotation[1], v.rotation[3]);
    seen.push({ x: v.position[0], z: v.position[2], yaw, speed: v.driveSpeed ?? 0, slip: v.slip ?? 0 });
    const now = seen[Math.max(0, seen.length - 1 - late)];
    // Where he is on the road.
    for (let i = at; i < Math.min(road.length, at + 40); i++) if (Math.hypot(road[i][0] - v.position[0], road[i][1] - v.position[2]) < Math.hypot(road[at][0] - v.position[0], road[at][1] - v.position[2])) at = i;
    const [rx, rz, ryaw] = road[at], aside = (v.position[0] - rx) * Math.cos(ryaw) - (v.position[2] - rz) * Math.sin(ryaw), away = Math.abs(aside);
    out.worst = Math.max(out.worst, away); if (away > HALF) out.off++;
    const skew = Math.abs(Math.atan2(Math.sin(yaw - ryaw), Math.cos(yaw - ryaw)));
    if (skew > 1.6 && !spinning) { spinning = true; out.spins++; } else if (skew < 0.6) spinning = false;
    out.fastest = Math.max(out.fastest, v.driveSpeed ?? 0); out.seconds = t / 30;
    if (at >= road.length - 4) { out.done = true; break; }
    // He looks a second ahead and wants to go there.
    const ahead = road[Math.min(road.length - 1, at + 6 + Math.round(Math.abs(now.speed) * far))], way = Math.atan2(now.x - ahead[0], now.z - ahead[1]), wrong = Math.atan2(Math.sin(now.yaw - way), Math.cos(now.yaw - way));
    const f: InputFrame = { seq: t, moveX: 0, moveY: 1, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 };
    if (who === 'child') { f.moveX = Math.abs(wrong) < 0.05 ? 0 : Math.sign(wrong); if (away > HALF && Math.abs(now.speed) > 12) f.moveY = 0; }
    else {
      f.moveX = Math.max(-1, Math.min(1, wrong * 3.2 + Math.atan2(now.slip, Math.max(4, now.speed)) * 1.2));
      // Slow enough for the narrowest bend he can still brake for.
      let may = 60; for (let i = at; i < Math.min(road.length, at + 90); i += 3) if (road[i][3]) may = Math.min(may, Math.sqrt(Math.abs(road[i][3]) * 5.6 + 2 * 5.5 * (i - at)));
      f.moveY = now.speed > may + 1 ? -1 : now.speed > may ? 0 : 1;
    }
    v = stepVehicle(v, f);
  }
  out.off = Math.round((out.off / 30) * 10) / 10;
  return out;
}
/** Nine children, none like the other. One drive alone says little: a bend taken a tenth of a second later ends elsewhere. */
export function children(kind: VehicleId) {
  const all = [7, 9, 11].flatMap((late) => [0.6, 0.75, 0.9].map((far) => drives(kind, 'child', late, far))), mean = (of: (d: Drive) => number) => Math.round((all.reduce((n, d) => n + of(d), 0) / all.length) * 10) / 10;
  return { arrive: all.filter((d) => d.done).length, seconds: mean((d) => d.seconds), off: mean((d) => d.off), worst: mean((d) => d.worst), spins: all.reduce((n, d) => n + d.spins, 0) };
}
/** Full gas, and the wheel thrown from one side to the other: does the car come back when he lets go? Degrees out at worst, and seconds until straight. */
export function flick(kind: VehicleId, speed: number, held: number): { out: number; back: number } {
  let v = { id: 1, kind, position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, 0], driveSpeed: speed, steer: 0, wheelSpin: 0, health: 500, occupants: [1] } as unknown as VehicleState, out = 0, back = 0;
  for (let t = 0; t < 240; t++) {
    v = stepVehicle(v, { seq: t, moveX: t < held ? 1 : t < held * 2 ? -1 : 0, moveY: t < held * 2 ? 1 : 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 });
    const tail = Math.abs(Math.atan2(v.slip ?? 0, v.driveSpeed ?? 0)) * 57.3; out = Math.max(out, tail); if (t >= held * 2 && tail > 4) back = (t - held * 2) / 30;
  }
  return { out: Math.round(out), back: Math.round(back * 10) / 10 };
}
void B;
if (import.meta.url === `file://${process.argv[1]}`) {
  car.on = !process.argv.includes('--old');
  for (const kind of ['pickup', 'sedan', 'suburban', 'bus'] as const) {
    for (const who of ['child', 'good'] as const) { const d = drives(kind, who); console.log(`${kind} ${who}: ${d.done ? 'arrives' : 'does not arrive'} after ${d.seconds.toFixed(1)} s, off the road ${d.off} s, worst ${d.worst.toFixed(1)} m from the middle, ${d.spins} spins, top ${(d.fastest * 3.6).toFixed(0)} km/h`); }
    console.log('  flick:', [15, 20, 25, 30].filter((s) => kind !== 'bus' || s < 25).map((s) => { const a = flick(kind, s, 15), b = flick(kind, s, 24); return `${Math.round(s * 3.6)} km/h ${a.out}°/${a.back} s, held longer ${b.out}°/${b.back} s`; }).join(' | '));
  }
}
