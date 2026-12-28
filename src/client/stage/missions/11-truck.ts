import * as T from 'three/webgpu';
import type { Vec3 } from '../../../shared/types.ts';
import { vehicles as drawn } from '../../vehicles/api.ts';
import type { Frame } from '../score.ts';

// The truck keeps what happens to it. Nothing here is remembered: what it looks like follows from the signals, so whoever joins late
// or begins again at a checkpoint sees the same truck as everybody else.
type Car = Frame['s']['vehicles'][number];
export interface Bolted { at(x: number, y: number, z: number): Vec3; yaw: number; pitch: number; roll: number }
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), ONE = new T.Vector3(1, 1, 1);
/**
 * What lies on a car goes with the car as it is drawn: between two ticks, with its springs, uphill and in the air. Counted from the last
 * tick alone, and only with its heading, the casks ran up to 0.8 m ahead of the bed in every second picture, and on a ramp they stood in the air.
 */
export function bolted(car: Car): Bolted {
  const frame = new T.Matrix4();
  if (drawn.frame(car.id, m)) frame.copy(m);
  else frame.compose(v.set(...car.position), q.set(...car.rotation), ONE);
  e.setFromRotationMatrix(frame, 'YXZ');
  return { at: (x, y, z) => { v.set(x, y, z).applyMatrix4(frame); return [v.x, v.y, v.z]; }, yaw: e.y, pitch: e.x, roll: e.z };
}

/** Where things on the bed have slid to: metres to the right, and how fast. Only for the eye. */
const slid = { x: 0, v: 0, t: 0, yaw: 0 };
export const over = (f: Frame) => f.has('garage/lands') || f.has('truck/ours');
/**
 * The wagon that took its tailgate, the pillar that took a lamp, and the lawn that took the rest. From then on it limps, as a truck does that
 * has been driven off a house. It drives as before: what one has won back is no punishment.
 */
export function worn(f: Frame, car: Car, on: Bolted) {
  const body = drawn.car(car.id), after = over(f), garage = f.has('garage/in') || after, gate = garage || f.has('truck/knock/1'), fast = Math.hypot(car.velocity[0], car.velocity[2]);
  if (body) {
    body.worn = after ? 2 : garage || f.has('truck/knock/2') ? 1 : 0;
    body.lamps = garage && !after;
    if (gate) body.dangle('tailgate', 1.75 + (fast > 3 ? 0.06 * Math.sin(f.t * 23) + 0.04 * Math.sin(f.t * 37) : 0), 0.3 + (fast > 3 ? 0.05 * Math.sin(f.t * 17) : 0), [0.72, 0.68, 2.85]);
    if (after && body.has('glassBL')) body.lose(body.part('glassBL'));
  }
  // One corner of it is on the road, and the road has the last word.
  if (gate && fast > 5 && car.velocity[1] > -4 && Math.abs(car.velocity[1]) < 4 && !f.recent('garage/lip', 1.9)) f.put('gateSparks', 'sparks', on.at(-0.78, 0.06, 3.15), { yaw: on.yaw, size: Math.min(2.4, 0.8 + fast * 0.07) });
  if (f.recent('truck/scrapes', 0.7)) for (const z of [-1.6, 0.4, 2.2]) f.put('scrape' + z, 'sparks', on.at(1.02, 0.75, z), { yaw: on.yaw, size: 1.5 });
  // It comes down on all four, and on what hangs under it.
  if (f.recent('garage/lands', 1.5)) for (const x of [-0.8, 0.8]) f.put('belly' + x, 'sparks', on.at(x, 0.1, x > 0 ? 1.9 : -1.7), { yaw: on.yaw, size: 2 });
}
/** What stands on the bed rocks by itself, each a little after the truck: the taller the pile, the more. Radians and metres, only for the eye. */
export interface Load { /** Top to the right, and top to the tail. */ side: number; back: number; /** Metres off the boards. */ up: number }
const rocks = { t: 0, a: 0, va: 0, b: 0, vb: 0, up: 0, vu: 0, was: 0 };
export function rocking(f: Frame, car: Car): Load {
  const body = drawn.car(car.id), dt = f.t - rocks.t, out = { side: rocks.a, back: rocks.b, up: rocks.up };
  if (dt <= 0) return out;
  rocks.t = f.t;
  if (dt > 0.3 || !body) { rocks.a = rocks.va = rocks.b = rocks.vb = rocks.up = rocks.vu = 0; return { side: 0, back: 0, up: 0 }; }
  const right = clamp(body.across * 0.0085, -0.13, 0.13), back = clamp(body.push.dot(body.forward) * 0.0075, -0.12, 0.08), n = Math.ceil(dt / 0.01), h = dt / n;
  // A kerb throws everything up, once for each wheel that takes it.
  if (body.bumped > rocks.was + 0.05) { const hit = body.bumped - rocks.was; rocks.vu = Math.max(rocks.vu, 0.35 + hit * 0.9); rocks.va += (Math.sin(f.t * 71) > 0 ? 1 : -1) * hit * 0.5; rocks.vb += hit * 0.35; }
  rocks.was = body.bumped;
  for (let i = 0; i < n; i++) {
    // 1.9 times a second, and quiet after three or four swings: straps hold it.
    rocks.va += ((right - rocks.a) * 142 - rocks.va * 4.6) * h; rocks.a += rocks.va * h;
    rocks.vb += ((back - rocks.b) * 142 - rocks.vb * 4.6) * h; rocks.b += rocks.vb * h;
    if (rocks.up > 0 || rocks.vu > 0) { rocks.vu -= 9.81 * h; rocks.up += rocks.vu * h; if (rocks.up <= 0) { rocks.up = 0; rocks.vu = rocks.vu < -0.5 ? rocks.vu * -0.3 : 0; } }
  }
  rocks.a = clamp(rocks.a, -0.17, 0.17); rocks.b = clamp(rocks.b, -0.15, 0.15);
  return { side: rocks.a, back: rocks.b, up: rocks.up };
}
/** The same lean for something that is turned by `turn` on the bed: which way it tips is a matter of the truck and not of its own front. */
export const tipped = (load: Load, share: number, turn = 0) => ({ pitch: (load.back * Math.cos(turn) + load.side * Math.sin(turn)) * share, roll: (load.back * Math.sin(turn) - load.side * Math.cos(turn)) * share });

/** Metres to the right that whatever is loose on the bed has slid by now. It comes back with the next bend. */
export function slides(f: Frame, car: Car, yaw: number) {
  const dt = f.t - slid.t;
  if (dt <= 0) return slid.x;
  if (dt > 0.3) { slid.x = slid.v = 0; slid.t = f.t; slid.yaw = yaw; return 0; }
  const turn = Math.atan2(Math.sin(yaw - slid.yaw), Math.cos(yaw - slid.yaw)) / dt, speed = Math.hypot(car.velocity[0], car.velocity[2]);
  // To the left the car turns, to the right it goes. Less than a gentle bend does not move it.
  const push = Math.abs(turn * speed) > 2 ? turn * speed * 0.55 : 0;
  slid.v += (push - Math.sign(slid.v) * Math.min(Math.abs(slid.v) / dt, 2.4)) * dt;
  slid.x += slid.v * dt;
  if (Math.abs(slid.x) > 0.24) { slid.x = 0.24 * Math.sign(slid.x); slid.v *= -0.25; }
  slid.t = f.t;
  slid.yaw = yaw;
  return slid.x;
}
