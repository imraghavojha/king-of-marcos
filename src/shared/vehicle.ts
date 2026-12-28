import { Button as B, type Vec3, type VehicleState, type VehicleId, type InputFrame, type WeatherId } from './types.ts';
import type { MovementWorld } from './movement.ts';
import { freed, hasTyres, heft, partly, rollCar } from './car.ts';
import { yawOf } from './car-grid.ts';
import { GROUND, ROAD } from './car-specs.ts';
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
  /** 0 to 1: how wet the roads are. */
  rain?: number;
  /** Parked cars, by the number that parkedAt() gives. */
  lot?: { bodies: ReadonlyMap<number, { state: { x: number; z: number }; c: number; s: number; hulls: readonly { width: number; front: number; back: number }[] }> };
  /** Trunks and posts. blocked() knows them too. */
  trees?: import('./trunks.ts').Trees;
  /** `bare`: without trunks and posts, for a hull that has glanced off them already. */
  blocked?(x: number, y: number, z: number, radius: number, height: number, sceneryOnly?: boolean, bare?: boolean): boolean;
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
  const yaw = state.chassis && hasTyres(state.kind) ? yawOf(state.chassis) : 2 * Math.atan2(state.rotation[1], state.rotation[3]);
  const speed = state.driveSpeed ?? -Math.sin(yaw) * state.velocity[0] - Math.cos(yaw) * state.velocity[2];
  const v: DrivingState = {
    ...state,
    position: [...state.position],
    rotation: [...state.rotation],
    velocity: [...state.velocity],
    occupants: [...state.occupants],
    yaw,
    speed,
  };
  integrateVehicle(v, f, world, impact);
  return v;
}

/** How far a car is set aside in one step at most, m. */
const ASIDE = 0.2;
/** The sides, the corners and the tail of a car meet walls and planters too, not only the middle of its bumper. `on: false` as before. */
export const hulls = { on: true };
/** Radius of the points along the edge. More than World.blocked() counts as a person, who also bumps into sign posts. */
const POINT = 0.46;
/** How many points along the edge of a car stand in a wall. Asked point by point only where something is near at all. */
function fouls(W: VehicleWorld, x: number, y: number, z: number, yaw: number, length: number, width: number) {
  if (!W.blocked?.(x, y, z, Math.hypot(length, width), 1.5, true)) return 0;
  const dx = -Math.sin(yaw), dz = -Math.cos(yaw), end = length - POINT, side = width - POINT, rows = Math.ceil(end / 0.4);
  let n = 0;
  for (let i = 0; i <= rows; i++) {
    const a = end * ((2 * i) / rows - 1);
    for (const b of i === 0 || i === rows ? [-side, 0, side] : [-side, side]) if (W.blocked(x + dx * a - dz * b, y, z + dz * a + dx * b, POINT, 1.5, true)) n++;
  }
  return n;
}
/**
 * Where a car goes whose side, corner or tail would come into a wall: on without turning, or up to ASIDE to one side, or not at all.
 * Whoever stands in one already is never held in it: only what makes it worse is refused.
 */
function clear(p: ArrayLike<number>, x: number, z: number, was: number, yaw: number, length: number, width: number, W: VehicleWorld) {
  const y = p[1], least = fouls(W, p[0], y, p[2], was, length, width), trees = least ? W.trees : undefined,
    // A post is thinner than the points are apart: their number stays the same while it goes in deeper and deeper. So of trunks and posts it is the depth that counts.
    bark = (X: number, Z: number, turn: number) => trees!.inside(X, y, Z, -Math.sin(turn), -Math.cos(turn), length, width), held = trees ? bark(p[0], p[2], was) + 0.0005 : 0,
    fits = (X: number, Z: number, turn: number) => fouls(W, X, y, Z, turn, length, width) <= least && (!trees || bark(X, Z, turn) <= held);
  if (fits(x, z, yaw)) return;
  if (fits(x, z, was)) return { x, z, yaw: was, stops: false, aside: 0, inside: least > 0 };
  // Never farther aside than it goes ahead in this step: a car that hardly moves does not creep along a wall sideways.
  // Unless it stands in something already: then it has to get out.
  const most = least ? ASIDE : Math.min(ASIDE, Math.hypot(x - p[0], z - p[2]));
  for (const turn of [yaw, was])
    for (let n = 1; n <= 4; n++)
      for (const side of [1, -1]) {
        const s = (most * n) / 4;
        const X = x - Math.cos(turn) * side * s, Z = z + Math.sin(turn) * side * s;
        if (fits(X, Z, turn)) return { x: X, z: Z, yaw: turn, stops: false, aside: s, inside: least > 0 };
      }
  return { x: p[0], z: p[2], yaw: was, stops: true, aside: 0, inside: least > 0 };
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
  const h = handling[v.kind], O = handling[o.kind], reach = Math.max(0, h.length - h.width), s = 2 * o.rotation[1] * o.rotation[3], c = 1 - 2 * o.rotation[1] ** 2;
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
    if (o.id === v.id || o.held !== undefined || o.kind === 'glassBoat' || o.kind === 'horse' || (!v.occupants.length && !o.occupants.length)) continue;
    const u = x - o.position[0], w = z - o.position[2], near = handling[v.kind].length + handling[o.kind].length + 1.4;
    if (u * u + w * w > near * near || Math.abs(o.position[1] - v.position[1]) > 1.5 || !meets(v, x, z, dx, dz, o)) continue;
    const closing = -((dx * v.speed - dz * (v.slip ?? 0) - o.velocity[0]) * met.x + (dz * v.speed + dx * (v.slip ?? 0) - o.velocity[2]) * met.z);
    if (closing <= 0) continue;
    // A tenth of it comes back, the rest is bent metal. Whoever is deeper in it than this step can have brought him gets no further.
    const m = heft(v), M = heft(o), own = met.deep > 0.25 + closing / 30 ? closing : (1.1 * closing * M) / (m + M), his = (1.1 * closing * m) / (m + M);
    v.speed += (met.x * dx + met.z * dz) * own;
    v.slip = (v.slip ?? 0) + (met.z * dx - met.x * dz) * own;
    v.health = Math.max(0, v.health - Math.max(0, own - DENTS) * COSTS);
    // Met before or behind the middle of the other one, it turns.
    const lat = (x + dx * met.at - met.x * handling[v.kind].width - o.position[0]) * met.z - (z + dz * met.at - met.z * handling[v.kind].width - o.position[2]) * met.x;
    shove?.(o, -met.x * his, -met.z * his, (-lat * his) / (handling[o.kind].length ** 2 * 0.45), his);
    hit = true;
  }
  return hit;
}
/** The handbrake slide. From 35 km/h on a player who steers with the handbrake pulled brings the tail round, and it goes on sliding for up to
 * SLIDES steps after he lets go. RUBS: metres a second the road takes from it in each step, CAUGHT: so much when he steers against it.
 * Nothing else ever starts one: no blow, no bend, no driver of the computer. `on: false` drives as before, to the last digit. */
export const slides = { on: true };
/** The handbrake holds the rear wheels and nothing else. They scrape over the road and take LOCKED metres a second from it in every second, on dry
 * asphalt; on other ground and in the rain as much less as the tyres hold less there. Wheels that stand still drive nothing either. The foot brake
 * stops sooner on any ground. `on: false`: it takes 15 of 100 in every step, at 58 km/h seven times the weight of the car, as it did before. */
export const locks = { on: true };
const LOCKED = 8.7,
  /** In a slide only what goes sideways costs speed: this share of it in a step. So it lasts as long as it did with 0.976, or longer. */
  SCRUBS = 0.015,
  /** A tail on locked wheels does not run quite straight: radians in a step at most, two to four degrees until it stands. */
  SWAYS = 0.0018;
/** How wet the roads are in this weather, 0 to 1. */
export const rainOf = (w: WeatherId | undefined) => (w === 'storm' ? 1 : w === 'rain' ? 0.8 : w === 'lightSnow' ? 0.6 : w === 'mist' ? 0.2 : 0);
/** How whoever drives by himself stops a car: with the foot. The handbrake lets it roll on. Boats and horses have only the one key. */
export function stops(f: InputFrame, v: VehicleState) {
  if (v.kind === 'glassBoat' || v.kind === 'horse') { f.buttons |= B.crouch; return; }
  const speed = v.driveSpeed ?? -Math.sin(2 * Math.atan2(v.rotation[1], v.rotation[3])) * v.velocity[0] - Math.cos(2 * Math.atan2(v.rotation[1], v.rotation[3])) * v.velocity[2];
  if (Math.abs(speed) < 1) f.buttons |= B.crouch; else f.moveY = -Math.sign(speed);
}
/** What the ground under a car leaves of the grip on dry asphalt. */
function gripOn(W: VehicleWorld, p: ArrayLike<number>) {
  const on = (W.course ? GROUND[W.course.surface] : W.ground && GROUND[W.ground.surfaceAt(p[0], p[2], p[1] + 0.1)]) ?? ROAD;
  return on[0] * (1 - on[1] * (W.rain ?? 0));
}
const FROM = 35 / 3.6, SLIDES = 26, RUBS = 0.37, CAUGHT = 0.6;

/** Changes `v`. Only the host really breaks walls. Whoever predicts can say in `impact` what he expects to give way. */
export function integrateVehicle<T extends DrivingState>(
  v: T,
  f: InputFrame | null,
  W: VehicleWorld,
  impact?: Impact<T>,
  bump?: (id: number, vx: number, vz: number, speed: number) => void,
  shove?: Shove,
  /** A player sits at the wheel, not the computer. */
  person = true,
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
  const brake = !!(f && f.buttons & B.crouch), hand = locks.on && brake && !boat && v.kind !== 'horse', turned = Math.abs(f?.moveX ?? 0) > 0.15, sharp = v.kind === 'golfCart' || v.kind === 'dirtBike', fast = (hand && !sharp ? Math.hypot(v.speed, v.slip ?? 0) : Math.abs(v.speed)) > 5;
  const gas = f && !v.throttleLocked && v.health > 0 && !(hand && f.moveY * v.speed >= 0 && !(turned && fast)) ? f.moveY : 0;
  v.speed += (gas * h.accel * (v.speed * gas < 0 ? 2.4 : 1)) / 30;
  const drift = brake && !boat && v.kind !== 'horse' && (hand ? fast : Math.abs(v.speed) > 5) && turned;
  // Those two turn on the spot: their slide costs what it always did, or it would be over sooner.
  if (!hand || (sharp && drift) || v.speed * gas < 0) v.speed *= drift ? 0.976 : brake && !hand ? 0.85 : gas ? 0.996 : boat ? 0.968 : 0.982;
  else {
    const takes = gripOn(W, p) * (drift ? SCRUBS * Math.abs(v.slip ?? 0) : LOCKED / 30);
    v.speed -= Math.sign(v.speed) * Math.min(Math.abs(v.speed), takes);
    if (!drift) v.yaw += SWAYS * Math.sin(v.wheelSpin * 0.06) * Math.min(1, Math.abs(v.speed) / 8);
  }
  // For the picture and the sound: the rear wheels stand still.
  if (hand && Math.abs(v.speed) + Math.abs(v.slip ?? 0) > 0.5) v.hand = 1;
  else delete v.hand;
  const road = !boat && v.kind !== 'horse' && v.kind !== 'dirtBike';
  // In `v.slide`, so that the driver's own machine goes on from it exactly.
  let left = road && person && slides.on && f ? v.slide ?? 0 : 0;
  if (road && person && slides.on && drift && v.speed > FROM) left = SLIDES;
  else if (left) left--;
  const against = (f?.moveX ?? 0) * (v.slip ?? 0) > 0;
  const reverse = road ? Math.min(4.25, h.max * 0.17) : h.max * 0.36;
  v.speed = Math.max(-reverse, Math.min(v.speed, h.max));
  v.steer += ((f?.moveX ?? 0) - v.steer) * 0.29;
  v.yaw -=
    (v.steer * h.turn * (drift ? 1.62 : left && !against ? 0.5 : 1) * Math.min(1, Math.abs(v.speed) / 3) * Math.sign(v.speed)) /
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
  const across = v.slip ?? 0, went = v.speed;
  v.slip = (v.slip ?? 0) * Math.cos(turn) + v.speed * Math.sin(turn);
  // A car that nobody drives scrapes along in front of whoever pushes it.
  if (road && !f && !v.occupants.length && Math.abs(v.slip) > 0.85) v.slip -= Math.sign(v.slip) * SCRAPES;
  else if (left && !drift) {
    const rubs = (against ? CAUGHT : RUBS) * (v.kind === 'bus' ? 0.6 : 1);
    if (Math.abs(v.slip) > rubs) v.slip -= Math.sign(v.slip) * rubs;
    else v.slip = left = 0;
  } else v.slip *= drift ? 0.963 : boat ? 0.83 : hand && fast ? 0.86 : 0.68;
  // Coming round turns the way it goes, it does not make it faster.
  if (hand && drift && !sharp) {
    const most = Math.hypot(went, across), now = Math.hypot(v.speed, v.slip);
    if (now > most) v.speed = Math.sign(v.speed) * Math.sqrt(Math.max(0, most * most - v.slip * v.slip));
  }
  if (left) v.slide = left;
  else delete v.slide;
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
  // A hull is round and rides on water: at a trunk in a flooded park it glances off, turns aside and goes on.
  if (boat && W.trees) {
    const t = W.trees, half = h.length - h.width;
    let deep = 0;
    for (const k of [half, 0, -half, half]) {
      if (t.nearest(x + dx * k, p[1], z + dz * k, h.width) < 0) continue;
      const push = h.width - t.distance + 0.002, aside = t.nx * dz - t.nz * dx;
      x += t.nx * push;
      z += t.nz * push;
      if (k) v.yaw += Math.max(-0.05, Math.min(0.05, (aside * push) / k));
      deep = Math.max(deep, -(t.nx * vx + t.nz * vz));
    }
    // What went straight into the bark is lost.
    if (deep > 0) v.speed *= 1 - Math.min(0.5, (0.5 * deep * deep) / (vx * vx + vz * vz + 1));
  }
  let blocked = W.blocked?.(x + dx * front, p[1], z + dz * front, h.width, 1.5, true, boat);

  if (blocked && impact && Math.abs(v.speed) > 4) {
    impact(v, dx, dz, vx, vz);
    blocked = W.blocked?.(x + dx * front, p[1], z + dz * front, h.width, 1.5, true, boat);
  }
  if (course && !blocked)
    for (const side of [0, -0.7, 0.7])
      if (course.overlap(x + dx * front * 1.3 - dz * side * h.width, p[1] + 0.25, z + dz * front * 1.3 + dx * side * h.width, 0.3, 1.2) > 0.05) blocked = true;
  // A boat somebody steers goes through no tin box and no wall that belongs to a set piece, with its side as little as with its bow. Whoever is in one
  // already gets out: only what brings it in deeper is refused. The boats of a mission keep to the course they were given.
  if (boat && person && !blocked && W.course) {
    const half = h.length - h.width, deep = (X: number, Z: number, yaw: number) => Math.max(...[-half, -half / 2, 0, half / 2, half].map((k) => W.course!.overlap(X - Math.sin(yaw) * k, p[1] + 0.25, Z - Math.cos(yaw) * k, h.width, 1.2)));
    const now = deep(x, z, v.yaw);
    if (now > 0.05 && now > deep(oldX, oldZ, oldYaw) + 0.001) { blocked = true; v.yaw = oldYaw; }
  }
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
  // Held by the nose it does not turn on the spot either, or its side goes into what it stands beside.
  if (hulls.on && road && blocked && !v.chassis && v.yaw !== oldYaw && fouls(W, p[0], p[1], p[2], v.yaw, h.length, h.width) > fouls(W, p[0], p[1], p[2], oldYaw, h.length, h.width)) v.yaw = oldYaw;
  let free = hulls.on && road && !blocked && !v.chassis ? clear(p, x, z, oldYaw, v.yaw, h.length, h.width, W) : undefined;
  // What a car can break, it breaks with its corner too.
  if (free && impact && Math.abs(v.speed) > 4) {
    impact(v, dx, dz, vx, vz);
    free = clear(p, x, z, oldYaw, v.yaw, h.length, h.width, W);
  }
  if (free) {
    const speed = Math.abs(v.speed);
    x = free.x;
    z = free.z;
    v.yaw = free.yaw;
    // It scrapes along, or is caught with a corner and stands.
    v.speed *= free.stops ? 0.35 : free.aside && !free.inside ? 0.9 : 0.97;
    if (free.stops) v.slip = 0;
    else v.slip *= 0.8;
    if (speed > 4) v.health = Math.max(0, v.health - (free.stops ? speed * speed * 0.1 : (speed - 4) * 0.15));
  }
  if (
    (boat && W.waterHeight && W.ground !== undefined && water <= floor) ||
    (!boat && floor > p[1] + 0.64) ||
    blocked
  ) {
    if (Math.abs(v.speed) > 4) v.health = Math.max(0, v.health - v.speed * v.speed * 0.28);
    v.speed *= -0.21;
    v.slip = 0;
    delete v.slide;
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
  // The blow has changed how fast they go. What is still in the other one comes out of it now.
  if (!boat && v.held === undefined && W.boats) {
    partly(v, W, p[0], p[1], p[2], Math.sin(v.yaw), Math.cos(v.yaw), heft(v));
    p[0] += freed.x;
    p[2] += freed.z;
  }
  v.driveSpeed = v.speed;
  v.wheelSpin += v.speed / 10.5;
  v.rotation[1] = Math.sin(v.yaw / 2);
  v.rotation[3] = Math.cos(v.yaw / 2);
}
