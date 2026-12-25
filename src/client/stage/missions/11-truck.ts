import * as T from 'three/webgpu';
import type { Vec3 } from '../../../shared/types.ts';
import { vehicles as drawn } from '../../vehicles/api.ts';
import type { Frame } from '../score.ts';

// The truck keeps what happens to it. Nothing here is remembered: what it looks like follows from the signals, so whoever joins late
// or begins again at a checkpoint sees the same truck as everybody else.
type Car = Frame['s']['vehicles'][number];
export interface Bolted { at(x: number, y: number, z: number): Vec3; yaw: number; pitch: number; roll: number }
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
  if (gate && fast > 5 && car.velocity[1] > -4 && Math.abs(car.velocity[1]) < 4 && !f.recent('garage/lip', 1.9)) f.put('gateSparks', 'sparks', on.at(-0.78, 0.06, 3.15), { yaw: on.yaw, size: Math.min(1.6, 0.5 + fast * 0.05) });
  if (f.recent('truck/scrapes', 0.7)) for (const z of [-1.6, 0.4, 2.2]) f.put('scrape' + z, 'sparks', on.at(1.02, 0.75, z), { yaw: on.yaw, size: 1.5 });
  // It comes down on all four, and on what hangs under it.
  if (f.recent('garage/lands', 1.5)) for (const x of [-0.8, 0.8]) f.put('belly' + x, 'sparks', on.at(x, 0.1, x > 0 ? 1.9 : -1.7), { yaw: on.yaw, size: 2 });
}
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
