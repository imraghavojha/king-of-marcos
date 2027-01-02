// node --experimental-strip-types --no-warnings tests/sim/driving/both.ts
// Today's cars (switch off) and the cars with tyres (switch on), the same keys on the same ground. The table in docs/handoff/cars/page.md
// is this output. "Seen" is measured on the picture (src/client/vehicles/car.ts), because today's cars lean only there.
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three/webgpu';
import { Car } from '../../../src/client/vehicles/car.ts';
import type { Model } from '../../../src/client/vehicles/library.ts';
import { LIVE } from '../../../src/client/vehicles/material.ts';
import type { Pool } from '../../../src/client/vehicles/pool.ts';
import { cars } from '../../../src/shared/solid.ts';
import { Button as B, type InputFrame, type VehicleId, type VehicleState } from '../../../src/shared/types.ts';
import { outline, stepVehicle, type DrivingState, type VehicleWorld } from '../../../src/shared/vehicle.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, building, config, wall } from '../arenas.ts';

const DEG = 180 / Math.PI, FILE = fileURLToPath(new URL('../../../assets/built/vehicles/models.json', import.meta.url));
export const built = existsSync(FILE);
const models = built ? (JSON.parse(readFileSync(FILE, 'utf8')) as { models: Record<string, { parts: Model['parts']; min: number[]; max: number[] }> }).models : null;
/** The car as the picture draws it, without a picture. */
export function drawn(kind: VehicleId): Car {
  const e = models![kind], part = new Map(e.parts.map((p, i) => [p.name, i]));
  const model = { name: kind, parts: e.parts, part, parent: Int8Array.from(e.parts, (p) => (p.parent ? part.get(p.parent) ?? -1 : -1)), min: new THREE.Vector3(...e.min), max: new THREE.Vector3(...e.max), radius: 3, panes: new Map() } as unknown as Model;
  return new Car({ take: () => 0, release: () => {}, width: LIVE.width, data: new Float32Array(LIVE.width * 4), spheres: new Float32Array(4) } as unknown as Pool, model, kind, 1, 0);
}
export const keys = (o: Partial<InputFrame> = {}): InputFrame => ({ seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0, ...o });
const fresh = (kind: VehicleId, kmh: number): VehicleState => ({ id: 0, kind, position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, -kmh / 3.6], driveSpeed: kmh / 3.6, steer: 0, wheelSpin: 0, health: 1000, occupants: [0] });
/** `pitch`: nose up, `roll`: right side up, both in degrees as one sees them. `out`: degrees between where it points and where it goes. */
export interface Look { t: number; v: DrivingState; kmh: number; pitch: number; roll: number; out: number; height: number }
/** Drives until `hand` returns null, and looks at the picture at sixty frames a second. */
export function look(kind: VehicleId, kmh: number, hand: (l: Look) => InputFrame | null, seen: (l: Look) => void = () => {}, W: VehicleWorld = { groundHeight: () => 0 }): void {
  const car = drawn(kind), around = { height: (x: number, z: number, from: number) => W.groundHeight(x, z, from, true), night: 0, rain: 0, time: 0, cold: false }, right = new THREE.Vector3(), nose = new THREE.Vector3();
  let v = stepVehicle(fresh(kind, kmh), keys({ moveY: 0.3 }), W);
  for (let i = 0; i < 1800; i++) {
    const now = (): Look => ({ t: i / 30, v, kmh: v.speed * 3.6, pitch: Math.asin(-nose.set(0, 0, 1).transformDirection(car.body).y) * DEG, roll: Math.asin(right.set(1, 0, 0).transformDirection(car.body).y) * DEG, out: Math.abs(Math.atan2(v.slip ?? 0, Math.max(0.1, Math.abs(v.speed)))) * DEG, height: car.body.elements[13] });
    const f = hand(now()), before = v; if (!f) return;
    v = stepVehicle(v, f, W); for (const a of [0.5, 1]) { car.update(1 / 60, before, v, a, around); seen(now()); }
  }
}
type Row = [what: string, digits: number, of: (kind: VehicleId) => number];
const peak = (kind: VehicleId, kmh: number, hand: (l: Look) => InputFrame | null, of: (l: Look) => number, W?: VehicleWorld) => { let most = 0; look(kind, kmh, hand, (l) => { most = Math.max(most, of(l)); }, W); return most; };
const STEP: VehicleWorld = { groundHeight: (_x, z) => (z < -12 && z > -40 ? 0.14 : 0) };
const full = (l: Look, kmh: number, more: Partial<InputFrame>) => keys({ moveY: l.kmh < kmh ? 0.6 : 0, ...more });
/** On the host: into something at `kmh`, and what is left half a second later. */
function hit(kind: VehicleId, kmh: number, into: 'car' | 'brick'): { left: number; health: number; moved: number } {
  const g = new Game(config(3, 1), { mission: arena({ setup: [{ vehicle: kind, at: [0, 0, 0] }, ...(into === 'car' ? [{ vehicle: 'sedan', at: [0, 0, -22], yaw: Math.PI / 2 }] : [])] } as never), buildings: into === 'brick' ? [building(wall([0, 1.5, -22], [6, 1.5, 0.3], { health: 1e6 }))] : [] });
  g.input(0, keys({ seq: 1, buttons: B.use })); g.tick();
  const v = g.s.vehicles[0], other = g.s.vehicles[1], health = v.health; let hitAt = -1;
  if (g.s.players[0].vehicle !== 0) throw new Error('nobody drives');
  for (let i = 0; i < 90; i++) {
    if (hitAt < 0 && v.position[2] > -15) v.speed = v.driveSpeed = kmh / 3.6;
    g.input(0, keys({ seq: 2 + i, moveY: 0.2 })); const before = v.speed; g.tick();
    if (hitAt < 0 && (before - v.speed > 1 || v.position[2] < -24)) hitAt = i;
    if (hitAt >= 0 && i === hitAt + 15) break;
  }
  return { left: v.speed * 3.6, health: (1 - v.health / health) * 100, moved: other ? Math.hypot(other.position[0], other.position[2] + 22) : 0 };
}
export const ROWS: readonly Row[] = [
  ['0 to 60 km/h, s', 1, (k) => { let t = NaN; look(k, 0, (l) => { if (l.kmh >= 60) { t = l.t; return null; } return l.t > 30 ? null : keys({ moveY: 1 }); }); return t; }],
  ['60 km/h to 0, foot brake, m', 1, (k) => { let a = 0, b = 0; look(k, 60, (l) => { if (l.t < 0.5) { l.v.speed = l.v.driveSpeed = 60 / 3.6; a = l.v.position[2]; return keys(); } b = l.v.position[2]; return l.kmh > 0.4 ? keys({ moveY: -1 }) : null; }); return a - b; }],
  ['60 km/h to 0, handbrake, straight on, m', 1, (k) => { let a = 0, b = 0; look(k, 60, (l) => { if (l.t < 0.5) { l.v.speed = l.v.driveSpeed = 60 / 3.6; a = l.v.position[2]; return keys(); } b = l.v.position[2]; return l.kmh > 0.4 ? keys({ buttons: B.crouch }) : null; }); return a - b; }],
  ['seen: nose down when braking, degrees', 1, (k) => peak(k, 60, (l) => (l.t < 0.5 ? keys({ moveY: 0.3 }) : l.kmh > 0.4 ? keys({ moveY: -1 }) : null), (l) => (l.t > 0.5 ? -l.pitch : 0))],
  ['seen: rocks back once it stands, degrees', 1, (k) => { let end = 0; return peak(k, 40, (l) => { if (l.t < 0.5) return keys({ moveY: 0.3 }); if (!end && l.kmh > 0.6) return keys({ moveY: -1 }); end ||= l.t; return l.t - end > 1.5 ? null : keys(); }, (l) => (end && l.t > end ? l.pitch : 0)); }],
  ['seen: nose up under full gas, degrees', 1, (k) => peak(k, 0, (l) => (l.t > 2.5 ? null : keys({ moveY: 1 })), (l) => l.pitch)],
  ['full key at 50 km/h: g to the side', 2, (k) => { let sum = 0, n = 0, yaw = 0; look(k, 50, (l) => { if (l.t > 1.2) { sum += (Math.abs(l.v.yaw - yaw) * 30 * Math.abs(l.v.speed)) / 9.81; n++; } yaw = l.v.yaw; return l.t > 2.7 ? null : full(l, 50, { moveX: 1 }); }); return sum / n; }],
  ['seen: leans in it, degrees', 1, (k) => { let sum = 0, n = 0; look(k, 50, (l) => (l.t > 2.7 ? null : full(l, 50, { moveX: 1 })), (l) => { if (l.t > 1.2) { sum += Math.abs(l.roll); n++; } }); return sum / n; }],
  ['tail out in it, no handbrake, degrees', 0, (k) => peak(k, 50, (l) => (l.t > 2.7 ? null : keys({ moveX: 1, moveY: 1 })), (l) => l.out)],
  ['tug at the handbrake at 60: tail out, degrees', 0, (k) => peak(k, 60, (l) => (l.t < 0.4 ? keys({ moveX: 1, moveY: 0.3 }) : l.t < 1.1 ? keys({ moveX: 1, buttons: B.crouch }) : l.t < 5 ? keys({ moveY: 0.5 }) : null), (l) => l.out)],
  ['back in line after, s', 1, (k) => { let last = 1.1; look(k, 60, (l) => { if (l.t > 1.1 && l.out > 4) last = l.t; return l.t < 0.4 ? keys({ moveX: 1, moveY: 0.3 }) : l.t < 1.1 ? keys({ moveX: 1, buttons: B.crouch }) : l.t < 6 ? keys({ moveY: 0.5 }) : null; }); return last - 1.1; }],
  ['kerb of 14 cm at 35 km/h: speed lost, km/h', 1, (k) => { let a = 0, b = 0; look(k, 35, (l) => { if (l.v.position[2] > -7) a = l.kmh; b = l.kmh; return l.v.position[2] < -22 ? null : keys({ moveY: 0.1 }); }, undefined, STEP); return a - b; }],
  ['seen: nose up on it, degrees', 1, (k) => peak(k, 35, (l) => (l.v.position[2] < -24 ? null : keys({ moveY: 0.1 })), (l) => l.pitch, STEP)],
  ['seen: the body jumps on it within one picture (1/60 s), cm', 1, (k) => { let was = 0; return peak(k, 35, (l) => (l.v.position[2] < -24 ? null : keys({ moveY: 0.1 })), (l) => { const d = was ? Math.abs(l.height - was) * 100 : 0; was = l.height; return d; }, STEP); }],
  ['into a saloon across the road at 50: km/h left', 0, (k) => hit(k, 50, 'car').left],
  ['how far that saloon is pushed in half a second, m', 1, (k) => hit(k, 50, 'car').moved],
  ['into a brick wall at 50: km/h left', 0, (k) => hit(k, 50, 'brick').left],
  ['health it costs, % of the car', 0, (k) => hit(k, 50, 'brick').health],
];
if (process.argv[1]?.endsWith('both.ts')) {
  const kinds: VehicleId[] = ['pickup', 'sedan', 'suburban', 'bus'], all = [false, true].map((on) => { cars.on = on; return ROWS.map(([, d, of]) => kinds.map((k) => of(k).toFixed(d)).join(' / ')); });
  console.log(`| ${kinds.join(' / ')} | today | with tyres |\n|---|---|---|`); ROWS.forEach(([what], i) => console.log(`| ${what} | ${all[0][i]} | ${all[1][i]} |`));
}
/** How deep two of them are in each other, seen from above: the least of the four ways out. */
export function deep(a: VehicleState, b: VehicleState) {
  const box = (v: VehicleState) => { const yaw = 2 * Math.atan2(v.rotation[1], v.rotation[3]), { front, back, wide } = outline[v.kind], mid = (back - front) / 2; return { x: v.position[0] + Math.sin(yaw) * mid, z: v.position[2] + Math.cos(yaw) * mid, axes: [[Math.sin(yaw), Math.cos(yaw), (front + back) / 2], [Math.cos(yaw), -Math.sin(yaw), wide]] }; };
  const A = box(a), C = box(b);
  let least = 99;
  for (const [x, z] of [...A.axes, ...C.axes]) {
    const half = (o: typeof A) => o.axes.reduce((n, [u, w, l]) => n + Math.abs(u * x + w * z) * l, 0);
    least = Math.min(least, half(A) + half(C) - Math.abs((A.x - C.x) * x + (A.z - C.z) * z));
  }
  return Math.max(0, least);
}
