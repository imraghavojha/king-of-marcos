import { Button as B, type Vec3, type VehicleState, type VehicleId, type InputFrame } from './types.ts';
import type { MovementWorld } from './movement.ts';
import { hasTyres, heft, rollCar } from './car.ts';
import { yawOf } from './car-grid.ts';
interface Handling {
  max: number;
  accel: number;
  turn: number;
  hp: number;
  seats: number;
  width: number;
  length: number;
}
function car(max: number, accel: number, turn: number, hp: number, seats: number, width: number, length: number) {
  return { max, accel, turn, hp, seats, width, length };
}
export const handling: Record<VehicleId, Handling> = {
  pickup: car(32, 9, 1.75, 540, 4, 1, 2.45),
  sedan: car(38, 10, 1.96, 350, 4, 0.9, 2.2),
  suburban: car(31, 8, 1.6, 660, 4, 1.06, 2.65),
  golfCart: car(15, 7, 2.6, 135, 4, 0.69, 1.35),
  dirtBike: car(39, 14, 2.9, 110, 2, 0.36, 1),
  bus: car(24, 5, 1.04, 1050, 4, 1.29, 5.2),
  glassBoat: car(14, 4, 0.93, 315, 4, 1.36, 3.2),
  horse: car(13, 8, 2.54, 150, 1, 0.46, 1.22),
};

export const vehicleHeight: Record<VehicleId, number> = {
  pickup: 1.84,
  sedan: 1.43,
  suburban: 1.94,
  golfCart: 1.72,
  bus: 3.16,
  dirtBike: 1.12,
  horse: 1.65,
  glassBoat: 0,
};
export function withinVehicle(
  v: Pick<VehicleState, 'kind' | 'position' | 'rotation'>,
  x: number,
  z: number,
  r: number,
) {
  if (v.kind === 'glassBoat') return false;
  const h = handling[v.kind],
    dx = x - v.position[0],
    dz = z - v.position[2];
  if (dx * dx + dz * dz > (h.length + h.width + r) ** 2) return false;
  const s = 2 * v.rotation[1] * v.rotation[3],
    c = 1 - 2 * v.rotation[1] ** 2;
  const side = Math.abs(dx * c - dz * s) - h.width,
    end = Math.abs(dx * s + dz * c) - h.length;
  if (side <= 0 && end <= 0) return true;
  return Math.max(0, side) ** 2 + Math.max(0, end) ** 2 < r * r;
}

/** What a car asks of the place it is in. A World of the simulation has all of it, a plain in a test nothing but the height of the ground. */
export type VehicleWorld = MovementWorld & {
  ground?: { surfaceAt(x: number, z: number, layer: number): import('./types.ts').SurfaceId };
  ray?(x: number, y: number, z: number, dx: number, dy: number, dz: number, limit: number): number;
  distance?: number;
  normal?: Vec3;
  /** Parked cars, by the number that parkedAt() gives. */
  lot?: { bodies: ReadonlyMap<number, { state: { x: number; z: number }; c: number; s: number; hulls: readonly { width: number; front: number; back: number }[] }> };
  /** All cars that somebody can drive, himself included. */
  boats?: readonly VehicleState[];
};
/** Somebody else is hit: how much faster he goes for it, in metres per second, how much he turns, and how hard the blow was. */
export type Shove = (other: VehicleState, dvx: number, dvz: number, turn: number, blow: number) => void;
export type DrivingState = VehicleState & { yaw: number; speed: number };
export type Impact<T> = (state: T, dx: number, dz: number, vx: number, vz: number) => void;
const level: VehicleWorld = { groundHeight: () => 0 };

/** Client replay of one 30 Hz driver input. The input objects are never changed.
 * The server can omit yaw/speed on the wire. Quaternion + longitudinal speed
 * reconstruct the wheel frame without estimating it from a screen position. */
export function stepVehicle(state: VehicleState, f: InputFrame | null, world: VehicleWorld = level, impact?: Impact<DrivingState>): DrivingState {
  const v = driven(state);
  integrateVehicle(v, f, world, impact);
  return v;
}
/** A copy that integrateVehicle can move. */
export function driven(state: VehicleState): DrivingState {
  const yaw = state.chassis && hasTyres(state.kind) ? yawOf(state.chassis) : 2 * Math.atan2(state.rotation[1], state.rotation[3]);
  const speed = state.driveSpeed ?? -Math.sin(yaw) * state.velocity[0] - Math.cos(yaw) * state.velocity[2];
  return {
    ...state,
    position: [...state.position],
    rotation: [...state.rotation],
    velocity: [...state.velocity],
    occupants: [...state.occupants],
    yaw,
    speed,
  };
}
/** What a blow does to the car that is hit, one without tyres: `shove` of integrateVehicle says how much. The host and the machine of whoever hits it do the same. */
export function pushed(v: DrivingState, dvx: number, dvz: number, turn: number, blow: number) {
  const dx = -Math.sin(v.yaw), dz = -Math.cos(v.yaw);
  v.speed = v.driveSpeed = v.speed + dvx * dx + dvz * dz;
  v.slip = (v.slip ?? 0) + dvz * dx - dvx * dz;
  v.yaw += Math.max(-0.12, Math.min(0.12, turn * 0.08));
  // At once, not with its next step: only this goes over the wire.
  v.rotation[1] = Math.sin(v.yaw / 2); v.rotation[3] = Math.cos(v.yaw / 2);
  // Whoever is hit next in this tick meets it as fast as it goes now.
  v.velocity[0] += dvx; v.velocity[2] += dvz;
  // A blow alone wrecks nobody's car.
  if (blow > 4) v.health = Math.max(Math.min(v.health, 1), v.health - (blow - 4) * 0.85);
}

/** What stands on a piece goes with it and turns with it. True if it stands on one. */
export function carried(v: DrivingState, course: NonNullable<MovementWorld['course']>) {
  const p = v.position,
    now = (course.now = v.clock = (v.clock ?? 0) + 1),
    on = course.under(p, now - 1);
  if (on < 0) return false;
  const ahead: Vec3 = [p[0] - Math.sin(v.yaw), p[1], p[2] - Math.cos(v.yaw)];
  if (course.carry(on, p)) {
    course.carry(on, ahead);
    v.yaw = Math.atan2(p[0] - ahead[0], p[2] - ahead[2]);
  }
  return true;
}
/** And it rolls or slides once the piece tips. */
function aboard(v: DrivingState, course: NonNullable<MovementWorld['course']>) {
  if (!carried(v, course)) return;
  const p = v.position;
  if (course.top(p[0], p[2], p[1] + 0.64) === -Infinity) return;
  const [nx, ny, nz] = course.normal,
    slope = Math.hypot(nx, nz);
  // A brake holds a while. From about 17 degrees nothing does, and then it goes sideways too.
  if (slope < 0.05) return;
  const fx = -Math.sin(v.yaw),
    fz = -Math.cos(v.yaw),
    loose = Math.max(0, Math.min(1, (slope - 0.22) / 0.16));
  v.speed += (nx * fx + nz * fz) * ny * 9.8 * (v.occupants.length ? 1 : loose) / 30;
  const slide = (nx * -fz + nz * fx) * ny * loose * 0.3;
  if (course.overlap(p[0] - fz * slide * 4, p[1] + 0.3, p[2] + fx * slide * 4, 0.3, 1) > 0.05) return;
  p[0] -= fz * slide;
  p[2] += fx * slide;
}

/** What a car that nobody drives scrapes off in a step, pushed sideways, metres per second: eight tenths of a g. */
const SCRAPES = 0.27;
const met = { x: 0, z: 0, deep: 0, at: 0 };
/** How deep a car standing at x, z is in the other one, and which way out: three circles along it against the box of the other. */
function meets(v: DrivingState, x: number, z: number, dx: number, dz: number, o: VehicleState) {
  const h = handling[v.kind], O = handling[o.kind], reach = Math.max(0, h.length - h.width), [X, Y, Z, w4] = o.rotation, s = 2 * (Y * w4 + X * Z), c = 1 - 2 * (Y * Y + X * X);
  met.deep = 0;
  for (let k = -1; k < 2; k++) {
    const u = x + dx * reach * k - o.position[0], w = z + dz * reach * k - o.position[2], side = u * c - w * s, end = u * s + w * c;
    const over = Math.abs(side) - O.width, far = Math.abs(end) - O.length;
    if (over >= h.width || far >= h.width) continue;
    let a = 0, b = 0, deep: number;
    if (over > 0 && far > 0) { const d = Math.sqrt(over * over + far * far); deep = h.width - d; a = (Math.sign(side) * over) / d; b = (Math.sign(end) * far) / d; }
    else if (over > far) { deep = h.width - over; a = Math.sign(side) || 1; }
    else { deep = h.width - far; b = Math.sign(end) || 1; }
    if (deep > met.deep) { met.deep = deep; met.x = a * c + b * s; met.z = b * c - a * s; met.at = reach * k; }
  }
  return met.deep > 0;
}
/** From this speed on a blow between two cars costs health, metres per second, and how much for each one above it. As with parked cars. */
const DENTS = 4, COSTS = 0.85;
/**
 * Cars do not drive through each other. Whoever moves shares his push with the other one by weight, and only as long as they come nearer,
 * so nobody is ever held. Two cars without a soul in them are left alone: missions send those along their ways.
 * True if `v` has another speed now.
 */
function shares(v: DrivingState, x: number, z: number, dx: number, dz: number, boats: readonly VehicleState[], shove?: Shove) {
  let hit = false;
  for (const o of boats) {
    if (o.id === v.id || o.kind === 'glassBoat' || o.kind === 'horse' || (!v.occupants.length && !o.occupants.length)) continue;
    const u = x - o.position[0], w = z - o.position[2], near = handling[v.kind].length + handling[o.kind].length + 1.4;
    if (u * u + w * w > near * near || Math.abs(o.position[1] - v.position[1]) > 1.5 || !meets(v, x, z, dx, dz, o)) continue;
    const closing = -((dx * v.speed - dz * (v.slip ?? 0) - o.velocity[0]) * met.x + (dz * v.speed + dx * (v.slip ?? 0) - o.velocity[2]) * met.z);
    if (closing <= 0) continue;
    // One that the mission holds in its place, such as a wreck across the road, gives no way at all.
    // A tenth of it comes back, the rest is bent metal. Whoever is deeper in it than this step can have brought him gets no further.
    const m = heft(v), M = heft(o), his = o.held === undefined ? (1.1 * closing * m) / (m + M) : 0, own = met.deep > 0.25 + closing / 30 ? closing : 1.1 * closing - his;
    v.speed += (met.x * dx + met.z * dz) * own;
    v.slip = (v.slip ?? 0) + (met.z * dx - met.x * dz) * own;
    v.health = Math.max(0, v.health - Math.max(0, own - DENTS) * COSTS);
    hit = true;
    if (o.held !== undefined) continue;
    // Met before or behind the middle of the other one, it turns.
    const lat = (x + dx * met.at - met.x * handling[v.kind].width - o.position[0]) * met.z - (z + dz * met.at - met.z * handling[v.kind].width - o.position[2]) * met.x;
    shove?.(o, -met.x * his, -met.z * his, (-lat * his) / (handling[o.kind].length ** 2 * 0.45), his);
  }
  return hit;
}
/** Changes `v`. Only the host really breaks walls. Whoever predicts can say in `impact` what he expects to give way. */
// ---- Braking and sliding. Everything that belongs to it is below this line and in the lines of integrateVehicle that name these.
/** What the brake and the handbrake take off, metres per second and second. From 60 km/h: 10.6 m and 8.4 m. */
const FOOT = 11, HAND = 16;
/** Faster than this sideways, metres per second, tyres slide. No bend alone gets there, only the handbrake or a blow. Then they rub off so much in a
 *  step and no more, a bus less, and front wheels that slide as well turn the car on by only so much. Without that it would slide on for as long as
 *  somebody holds the wheel. Steering the other way works in full: so he catches it. */
const LOOSE = 3, RUBS = 0.5, WIDE = 0.25;
export function integrateVehicle<T extends DrivingState>(
  v: T,
  f: InputFrame | null,
  W: VehicleWorld,
  impact?: Impact<T>,
  bump?: (id: number, vx: number, vz: number, speed: number) => void,
  shove?: Shove,
) {
  if (hasTyres(v.kind)) return rollCar(v, f, W, impact, bump, shove);
  const h = handling[v.kind],
    p = v.position,
    boat = v.kind === 'glassBoat',
    course = boat ? undefined : W.course;
  if (course) aboard(v, course);
  const oldX = p[0],
    oldZ = p[2],
    oldYaw = v.yaw;
  const gas = f && !v.throttleLocked && v.health > 0 ? f.moveY : 0;
  const road = !boat && v.kind !== 'horse' && v.kind !== 'dirtBike';
  const foot = road && v.speed * gas < 0 ? Math.min(FOOT, h.accel * 2.4) : 0;
  v.speed += foot ? (gas * foot) / 30 : (gas * h.accel * (v.speed * gas < 0 ? 2.4 : 1)) / 30;
  const brake = !!(f && f.buttons & B.crouch);
  const drift = brake && !boat && v.kind !== 'horse' && Math.abs(v.speed) > 5 && Math.abs(f?.moveX ?? 0) > 0.15;
  if (road && brake && !drift) v.speed -= Math.sign(v.speed) * Math.min(Math.abs(v.speed) * 0.15, (HAND - foot) / 30);
  else v.speed *= drift ? 0.976 : brake ? 0.85 : gas ? 0.996 : boat ? 0.968 : 0.982;
  const reverse = road ? Math.min(4.25, h.max * 0.17) : h.max * 0.36;
  v.speed = Math.max(-reverse, Math.min(v.speed, h.max));
  v.steer += ((f?.moveX ?? 0) - v.steer) * 0.29;
  const loose = road && !drift && Math.abs(v.slip ?? 0) > LOOSE;
  v.yaw -=
    (v.steer * h.turn * (drift ? 1.62 : loose && v.steer * v.speed * v.slip! < 0 ? WIDE : 1) * Math.min(1, Math.abs(v.speed) / 3) * Math.sign(v.speed)) /
    (30 + Math.abs(v.speed) * 0.86);
  // Rear steering corrections oversteer at the top of reverse gear.
  if (road && v.speed < -2) {
    const load = (-v.speed - 2) / Math.max(0.5, reverse - 2);
    v.yaw += load * load * (v.steer * 0.037 + Math.sin(v.wheelSpin * 0.74) * 0.014);
  }
  const dx = -Math.sin(v.yaw),
    dz = -Math.cos(v.yaw);
  // Rotate the old momentum into the new wheel frame, then bleed
  // lateral speed slowly under handbrake and quickly when grip returns.
  const turn = v.yaw - oldYaw;
  v.slip = (v.slip ?? 0) * Math.cos(turn) + v.speed * Math.sin(turn);
  // A car that nobody drives scrapes along in front of whoever pushes it.
  if (road && !f && !v.occupants.length && Math.abs(v.slip) > 0.85) v.slip -= Math.sign(v.slip) * SCRAPES;
  else if (loose) v.slip -= Math.sign(v.slip) * RUBS * (v.kind === 'bus' ? 0.6 : 1);
  else v.slip *= drift ? 0.963 : boat ? 0.83 : 0.68;
  let vx = dx * v.speed - dz * v.slip,
    vz = dz * v.speed + dx * v.slip,
    x = p[0] + vx / 30,
    z = p[2] + vz / 30;
  if (!boat && v.kind !== 'horse' && W.boats && shares(v, x, z, dx, dz, W.boats, shove)) {
    vx = dx * v.speed - dz * v.slip;
    vz = dz * v.speed + dx * v.slip;
    x = p[0] + vx / 30;
    z = p[2] + vz / 30;
  }
  const water = W.waterHeight?.(x, z) ?? -Infinity,
    floor = Math.max(W.groundHeight(x, z, p[1] + 0.64, true), course ? course.top(x, z, p[1] + 0.64) : -Infinity);
  const front = Math.sign(v.speed) * Math.max(0, h.length - h.width);
  let blocked = W.blocked?.(x + dx * front, p[1], z + dz * front, h.width, 1.5, true);

  if (blocked && impact && Math.abs(v.speed) > 4) {
    impact(v, dx, dz, vx, vz);
    blocked = W.blocked?.(x + dx * front, p[1], z + dz * front, h.width, 1.5, true);
  }
  if (course && !blocked)
    for (const side of [0, -0.7, 0.7])
      if (course.overlap(x + dx * front * 1.3 - dz * side * h.width, p[1] + 0.25, z + dz * front * 1.3 + dx * side * h.width, 0.3, 1.2) > 0.05) blocked = true;
  if (!boat && !blocked && W.parkedAt && Math.abs(v.speed) > 0.1) {
    const id = W.parkedAt(x + dx * front, p[1], z + dz * front, h.width);
    if (id >= 0) {
      const speed = Math.abs(v.speed);
      if (v.kind === 'dirtBike' || v.kind === 'horse' || v.kind === 'golfCart') blocked = true;
      else {
        const force = v.kind === 'bus' ? 0.91 : v.kind === 'pickup' || v.kind === 'suburban' ? 0.76 : 0.54;
        // In low gear a driver can keep nudging a wreck aside. A contact
        // at walking speed is sustained pressure, not 30 crashes per second.
        const nudge = Math.max(force, Math.min(2.5, 2.8 / speed));
        bump?.(id, vx * nudge, vz * nudge, Math.max(0, speed - 3.5));
        v.speed *= speed < 3.5 ? 0.93 : force;
        v.health = Math.max(0, v.health - Math.max(0, speed - 4) * 0.85);
      }
    }
  }
  if (
    (boat && W.waterHeight && W.ground !== undefined && water <= floor) ||
    (!boat && floor > p[1] + 0.64) ||
    blocked
  ) {
    if (Math.abs(v.speed) > 4) v.health = Math.max(0, v.health - v.speed * v.speed * 0.28);
    v.speed *= -0.21;
    v.slip = 0;
  } else {
    p[0] = x;
    p[2] = z;
    v.velocity[1] -= 0.5;
    p[1] = Math.max(p[1] + v.velocity[1] / 30, boat ? Math.max(floor, water) : floor);
    if (p[1] <= Math.max(floor, boat ? water : -Infinity)) v.velocity[1] = 0;
    if (!boat && water > p[1] + 0.65) v.speed *= 0.89;
  }

  v.velocity[0] = (p[0] - oldX) * 30;
  v.velocity[2] = (p[2] - oldZ) * 30;
  v.driveSpeed = v.speed;
  v.wheelSpin += v.speed / 10.5;
  v.rotation[1] = Math.sin(v.yaw / 2);
  v.rotation[3] = Math.cos(v.yaw / 2);
}
