import { Button as B, type Vec3, type VehicleState, type VehicleId, type InputFrame, type WeatherId } from './types.ts';
import type { MovementWorld } from './movement.ts';
import { hasTyres, heft, rollCar } from './car.ts';
import { tiltOf, yawOf } from './car-grid.ts';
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
/** What one sees of it, in metres from its origin on the ground: half its width, how far it reaches to the front and to the back with its bumpers, its lower
 * edge as far as a step or a kerb counts, and its roof. This is what the engine has (src/physics), and it is measured on the models (client/vehicles/specs.ts). */
export const outline: Record<VehicleId, { wide: number; front: number; back: number; low: number; top: number }> = {
  pickup: { wide: 1, front: 2.52, back: 2.87, low: 0.2, top: 1.8 },
  sedan: { wide: 0.89, front: 2.36, back: 2.45, low: 0.2, top: 1.4 },
  suburban: { wide: 1, front: 2.66, back: 2.91, low: 0.2, top: 1.92 },
  golfCart: { wide: 0.61, front: 1.3, back: 1.3, low: 0.2, top: 1.8 },
  dirtBike: { wide: 0.36, front: 1.05, back: 1.05, low: 0.2, top: 1.12 },
  bus: { wide: 1.27, front: 5.9, back: 6.3, low: 0.2, top: 3.08 },
  glassBoat: { wide: 1.5, front: 4.7, back: 4.7, low: -0.4, top: 1.2 },
  horse: { wide: 0.35, front: 1.58, back: 1.2, low: 0.55, top: 1.65 },
};
/** A dirt bike that is broken, or whose rider has been thrown, lies on its side: as the picture has it, about its middle. And so does a horse that is dead or has fallen, its legs to one side. */
const LYING = { dirtBike: { wide: 0.56, front: 1.05, back: 1.05, low: 0.1, top: 0.5 }, horse: { wide: 0.7, front: 1.5, back: 1.2, low: 0.1, top: 0.65 } };
export const lies = (v: Pick<VehicleState, 'kind' | 'health' | 'held' | 'fell'>) => (v.kind === 'dirtBike' || v.kind === 'horse') && (!!v.fell || !(v.health > 0)) && v.held === undefined;
/** Metres a second in each second that a bike on its side loses to the road. */
const DRAGS = 6;
/** What one sees of this one, as it is now. */
export const shapeOf = (v: Pick<VehicleState, 'kind' | 'health' | 'held' | 'fell'>) => (lies(v) ? LYING[v.kind as 'horse'] : outline[v.kind]);
/** Metres from its middle to the end that goes ahead: forwards, or backwards below 0. */
/** Where something on a vehicle goes when that goes from one place to the other: with it and round with it. */
export function movedWith(from: Pick<VehicleState, 'position' | 'rotation'>, to: Pick<VehicleState, 'position' | 'rotation'>, at: Readonly<Vec3>): Vec3 {
  const turn = 2 * (Math.atan2(to.rotation[1], to.rotation[3]) - Math.atan2(from.rotation[1], from.rotation[3])), c = Math.cos(turn), s = Math.sin(turn), x = at[0] - from.position[0], z = at[2] - from.position[2];
  return [to.position[0] + x * c + z * s, to.position[1] + at[1] - from.position[1], to.position[2] + z * c - x * s];
}
export const reach = (kind: VehicleId, way: number) => (way < 0 ? outline[kind].back : outline[kind].front);
/** Its body in one step of 1/30 s: where it is and how it lies, metres and radians per second in the world, the turn to the left. */
export interface Motion { x: number; y: number; z: number; yaw: number; pitch: number; roll: number; vx: number; vz: number; turn: number }
/** What it met on its way. Of what it lost, metres per second to walls and to other cars; each car that was hit, and what that gave it (and its turn, and how much
 * that is altogether); each parked one, how fast that goes now, and how hard the blow was. */
export interface Meeting { wall: number; car: number; cars: [car: VehicleState, dvx: number, dvz: number, turn: number, blow: number][]; parked: [id: number, vx: number, vz: number, blow: number][]; /** Riders of the enemy that a horse has run into: id, and what that gave them. */ riders: [id: number, dvx: number, dvz: number][] }

/** Which way it stands, as a quaternion. One on tyres has its heading in the chassis, to the last digit: the rotation that comes over the wire is coarser. */
export function heading(v: Pick<VehicleState, 'kind' | 'chassis' | 'rotation'>): readonly [number, number, number, number] {
  if (!v.chassis || !hasTyres(v.kind)) return v.rotation;
  const half = yawOf(v.chassis) / 2;
  return [0, Math.sin(half), 0, Math.cos(half)];
}

/** How high its floor is beside this place. On a road of eighteen degrees the front door of a bus is a metre and a half below its middle, and who stands there stands beside it. */
export function floorOf(v: Pick<VehicleState, 'kind' | 'position' | 'rotation' | 'chassis'>, x: number, z: number) {
  if (!v.chassis || !hasTyres(v.kind)) return v.position[1];
  const [nose, side] = tiltOf(v.chassis), o = outline[v.kind], s = 2 * v.rotation[1] * v.rotation[3], c = 1 - 2 * v.rotation[1] ** 2, dx = x - v.position[0], dz = z - v.position[2];
  const near = (at: number, least: number, most: number) => Math.max(least, Math.min(most, at)), up = (a: number) => near(a, -0.4, 0.4);
  return v.position[1] + near(-dx * s - dz * c, -o.back, o.front) * up(nose) + near(dx * c - dz * s, -o.wide, o.wide) * up(side);
}
/** The place on its hull that is nearest to somebody, at the height of a handle. Its middle is three metres away from whoever stands at the rear light. */
export function hull(v: Pick<VehicleState, 'kind' | 'position' | 'rotation' | 'health' | 'held'>, [x, , z]: readonly [number, number, number]): [number, number, number] {
  const o = shapeOf(v), s = 2 * v.rotation[1] * v.rotation[3], c = 1 - 2 * v.rotation[1] ** 2, dx = x - v.position[0], dz = z - v.position[2],
    side = Math.max(-o.wide, Math.min(o.wide, dx * c - dz * s)), end = Math.max(-o.front, Math.min(o.back, dx * s + dz * c));
  return [v.position[0] + side * c + end * s, v.position[1] + Math.min(1.1, (lies(v) ? o.top : vehicleHeight[v.kind]) * 0.6), v.position[2] - side * s + end * c];
}

export function withinVehicle(
  v: Pick<VehicleState, 'kind' | 'position' | 'rotation'> & Partial<Pick<VehicleState, 'health' | 'held'>>,
  x: number,
  z: number,
  r: number,
) {
  if (v.kind === 'glassBoat') return false;
  const { wide, front, back } = v.health === undefined ? outline[v.kind] : shapeOf(v as VehicleState),
    dx = x - v.position[0],
    dz = z - v.position[2];
  if (dx * dx + dz * dz > (Math.max(front, back) + wide + r) ** 2) return false;
  const s = 2 * v.rotation[1] * v.rotation[3],
    c = 1 - 2 * v.rotation[1] ** 2, along = dx * s + dz * c;
  const side = Math.abs(dx * c - dz * s) - wide,
    end = along < 0 ? -along - front : along - back;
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
  /** The engine's step for the body of a vehicle, src/physics/driver.ts. Null: nothing was in its way. A plain in a test has none, and nothing on it either. */
  drive?(v: VehicleState, at: Motion, mass: number, inertia: number, ahead?: number, strikes?: (panels: readonly number[], stems: readonly number[]) => boolean): Meeting | null;
  /** What stands there round and upright. The first `trees` of them are trees, the rest lamps and signs. */
  trees?: { trees: number; gives(i: number): boolean; energy(i: number): number; fell(i: number, vx: number, vz: number): void };
  /** All cars that somebody can drive, himself included. */
  boats?: readonly VehicleState[];
};
/** Somebody else is hit: how much faster he goes for it, in metres per second, how much he turns, and how hard the blow was. */
export type Shove = (other: VehicleState, dvx: number, dvz: number, turn: number, blow: number) => void;
export type DrivingState = VehicleState & { yaw: number; speed: number; /** Nobody is in it and it stood when something ran into it: its handbrake is on. */ parks?: boolean };
/** It is about to run into these panels. Whoever breaks them takes from its speed what that costs. */
export type Impact<T> = (state: T, dx: number, dz: number, vx: number, vz: number, panels: readonly number[]) => void;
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
/** From this speed on a blow between two cars costs health, metres per second, and how much for each one above it. As with parked cars. */
const DENTS = 4, COSTS = 0.85, ROOMS = 1.2, ASIDE = 3;
/** Health for each metre per second that a stem takes from it, as with a wall. */
const SPLINTERS = 3;
/** Young trees: what it brings along is enough to break the stem, or that stands and stops it. Host and driver both reckon this, and the list of what lies puts right who was wrong. A lamp
 * stops it: the picture cannot lay one down. So does every stem a horse. */
function snaps(v: DrivingState, W: VehicleWorld, at: Motion, mass: number, stems: readonly number[]) {
  const t = W.trees;
  if (!t || v.kind === 'horse') return;
  for (const i of stems) {
    const was = Math.abs(v.speed), rest = was * was - (2 * t.energy(i)) / mass;
    if (!t.gives(i) || !(rest > 0)) continue;
    const left = Math.sqrt(rest);
    t.fell(i, at.vx, at.vz);
    v.health = Math.max(0, v.health - (was - left) * SPLINTERS);
    v.slip = (v.slip ?? 0) * (left / was); v.speed = Math.sign(v.speed) * left;
  }
}
/**
 * The body of a vehicle goes where its wheels have pointed it, and the engine says where that is. Whoever is hit is told, by weight, and what cannot
 * hold it breaks first.
 */
export function rides<T extends DrivingState>(v: T, W: VehicleWorld, at: Motion, mass: number, inertia: number, ahead: number, impact?: Impact<T>, bump?: (id: number, vx: number, vz: number, speed: number) => void, shove?: Shove): Meeting | null {
  if (!W.drive) { at.x += at.vx / 30; at.z += at.vz / 30; at.yaw += at.turn / 30; return null; }
  const empty = !v.occupants.length, led = empty && !!(v as { route?: unknown[] }).route?.length;
  const met = W.drive(v, at, mass, inertia, ahead, impact && Math.abs(v.speed) > 4 ? (panels, stems) => {
    const was = v.speed;
    if (panels.length) impact(v, -Math.sin(at.yaw), -Math.cos(at.yaw), at.vx, at.vz, panels);
    if (stems.length) snaps(v, W, at, mass, stems);
    if (v.speed === was) return false;
    const left = v.speed / was;
    at.vx *= left; at.vz *= left;
    return Math.abs(v.speed) > 4;
  } : undefined);
  if (met) {
    // Two on their ways through a scene with nobody of ours in them would hold each other up for ever. Each makes room to its own right.
    if (led && met.cars.some(([o]) => !o.occupants.length && (o as { route?: unknown[] }).route?.length)) { at.vx += Math.cos(at.yaw) * ROOMS; at.vz -= Math.sin(at.yaw) * ROOMS; }
    for (const [o, dvx, dvz, turn, blow] of met.cars) {
      if (!led || o.occupants.length) { shove?.(o, dvx, dvz, turn, blow); continue; }
      // One with nobody in it that is in the way of a mission goes off the road to the side it stands on, or it would be pushed along to the end of it.
      const rx = Math.cos(at.yaw), rz = -Math.sin(at.yaw), side = (o.position[0] - at.x) * rx + (o.position[2] - at.z) * rz < 0 ? -1 : 1, more = Math.max(0, ASIDE - (o.velocity[0] * rx + o.velocity[2] * rz) * side) * side;
      shove?.(o, dvx + rx * more, dvz + rz * more, turn, blow);
    }
    for (const [id, vx, vz, blow] of met.parked) bump?.(id, vx, vz, blow);
  }
  return met;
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
/** What two wheels and four legs can do, metres per second in a second: how hard it pulls away, how hard it stops, what it loses when nobody asks for anything, how hard
 * it leans into a bend; and how fast it goes backwards. Until 31 December a dirt bike stopped from 50 km/h within 2.6 m, went backwards at 51 and turned at three times its
 * weight, and a horse stood within four metres of a gallop. */
const LIMITS: Partial<Record<VehicleId, { pull: number; stops: number; rolls: number; leans: number; back: number }>> = {
  dirtBike: { pull: 8.5, stops: 8.8, rolls: 1.7, leans: 9.8, back: 1.5 },
  horse: { pull: 5.2, stops: 7, rolls: 2.4, leans: 10.5, back: 1.4 },
};
/**
 * A horse goes where its rider looks and points, as he does on his own feet: ahead is where the picture looks, and with the key for left it comes round to the left of
 * that. It was steered like a car, while the picture stayed where it was. Back pulls it up and then a few steps backwards. With his arm up he looks at whom he
 * shoots at: then the keys turn the horse itself, and it goes on along its way.
 */
function reined(f: InputFrame, yaw: number, speed: number): InputFrame {
  const m = Math.min(1, Math.sqrt(f.moveX * f.moveX + f.moveY * f.moveY));
  if (m < 0.15 || f.moveY < -0.1 || f.buttons & B.aim) return f;
  const to = f.yaw - Math.atan2(f.moveX, f.moveY) - yaw, off = Math.atan2(Math.sin(to), Math.cos(to));
  // Half round it goes at a walk, or it would need the whole street for it, and from a standstill it wheels where it stands.
  return { ...f, moveX: Math.max(-1, Math.min(1, -off * 2.2)), moveY: Math.abs(off) > 1 && speed > 3.5 ? 0 : Math.abs(off) > 1 ? Math.min(m, speed < 1.5 ? 0.15 : 0.6) : m };
}
/** Metres before its nose at which a horse stands before a wall, how much harder than on the rein it stops for one, and how squarely that has to lie across its way. */
const SHIES = 0.35, BALKS = 1.25, SQUARE = 0.5;
/** No horse gallops into a wall, whatever its rider wants. So fast may it still go here, metres per second. */
function shies(W: VehicleWorld, v: DrivingState) {
  if (!W.ray || v.speed <= 0) return Infinity;
  const { front, wide } = outline.horse, dx = -Math.sin(v.yaw), dz = -Math.cos(v.yaw), [x, y, z] = v.position, stops = LIMITS.horse!.stops * BALKS, sees = front + SHIES + (v.speed * v.speed) / (2 * stops) + 0.5;
  let most = Infinity;
  // At the height of its breast, past both shoulders: a door that it fits through is none.
  for (const side of [-wide, wide]) {
    const hit = W.ray(x + dz * side, y + 1.15, z - dx * side, dx, 0, dz, sees), n = W.normal;
    if (hit < 0 || !n || Math.abs(n[0] * dx + n[2] * dz) < SQUARE) continue;
    most = Math.min(most, Math.sqrt(2 * stops * Math.max(0, W.distance! - front - SHIES)));
  }
  return most;
}
/** The share of its turning that a horse has where it stands. A car needs way on it for that. */
const WHEELS = 0.6;
/** What a boat weighs, with everything in it: kilograms. */
export const AFLOAT = 4000;
/** Metres a second that a boat loses in every second with its screw astern. */
const ASTERN = 5;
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
  /** His horse has run into a rider of the enemy. */
  rams?: (soldier: number, dvx: number, dvz: number) => void,
) {
  // He is still sitting down: a foot on the brake and no hand on the wheel yet.
  if (v.settles) { if (!--v.settles) delete v.settles; f = f && { ...f, moveX: 0, moveY: 0, buttons: 0 }; }
  if (hasTyres(v.kind)) return rollCar(v, f, W, impact, bump, shove, person);
  const h = handling[v.kind],
    p = v.position,
    boat = v.kind === 'glassBoat',
    course = boat ? undefined : W.course;
  if (course) aboard(v, course);
  const oldX = p[0],
    oldZ = p[2],
    oldYaw = v.yaw;
  if (person && f && v.kind === 'horse') f = reined(f, v.yaw, v.speed);
  const brake = !!(f && f.buttons & B.crouch), hand = locks.on && brake && !boat && v.kind !== 'horse', turned = Math.abs(f?.moveX ?? 0) > 0.15, sharp = v.kind === 'golfCart' || v.kind === 'dirtBike', fast = (hand && !sharp ? Math.hypot(v.speed, v.slip ?? 0) : Math.abs(v.speed)) > 5;
  const gas = f && !v.throttleLocked && v.health > 0 && !(hand && f.moveY * v.speed >= 0 && !(turned && fast)) ? f.moveY : 0;
  const legs = LIMITS[v.kind];
  if (!legs) v.speed += (gas * h.accel * (v.speed * gas < 0 ? (boat ? 1.5 : 2.4) : 1)) / 30;
  const drift = brake && !boat && v.kind !== 'horse' && (hand ? fast : Math.abs(v.speed) > 5) && turned;
  if (!f && v.parks) v.speed -= Math.sign(v.speed) * Math.min(Math.abs(v.speed), SCRAPES);
  // Those two turn on the spot: their slide costs what it always did, or it would be over sooner.
  if (legs) {
    const holds = v.kind === 'horse' ? 1 : gripOn(W, p), was = v.speed, fast = Math.abs(was);
    // On its side it scrapes along, and no wheel steers it.
    if (lies(v)) { v.speed -= Math.sign(v.speed) * Math.min(fast, DRAGS / 30); v.steer = 0; }
    else if (brake || v.speed * gas < 0) v.speed -= Math.sign(v.speed) * Math.min(fast, ((drift ? 0.35 : brake ? 1 : Math.abs(gas)) * legs.stops * holds) / 30);
    else if (gas) v.speed += (gas * legs.pull * Math.max(0, 1 - (fast / (h.max * 1.06)) ** 2) * (gas < 0 ? 0.4 : 1)) / 30;
    else v.speed -= Math.sign(v.speed) * Math.min(fast, (legs.rolls * (0.6 + fast / h.max)) / 30);
    // Whoever drags it back by hand holds it back when he pushes it off as well.
    if (v.speed < -legs.back) v.speed = Math.min(-legs.back, v.speed + 0.2);
    if (v.kind === 'horse' && person) v.speed = Math.min(v.speed, Math.max(shies(W, v), was - (legs.stops * BALKS * 1.4) / 30));
  } else if (boat) {
    // Four tonnes on the water have no brake, only a screw that turns the other way. It stood within three metres from 45 km/h.
    if (brake) v.speed -= Math.sign(v.speed) * Math.min(Math.abs(v.speed), ASTERN / 30);
    v.speed *= gas ? 0.996 : 0.976;
  } else if (!hand || (sharp && drift) || v.speed * gas < 0) v.speed *= drift ? 0.976 : brake && !hand ? 0.85 : gas ? 0.996 : 0.982;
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
  const reverse = road ? Math.min(4.25, h.max * 0.17) : legs ? 99 : h.max * 0.36;
  v.speed = Math.max(-reverse, Math.min(v.speed, h.max));
  v.steer += ((f?.moveX ?? 0) - v.steer) * 0.29;
  const comes = (v.steer * h.turn * (drift ? 1.62 : left && !against ? 0.5 : 1) * Math.max(v.kind === 'horse' && turned ? WHEELS : 0, Math.min(1, Math.abs(v.speed) / 3))) / (30 + Math.abs(v.speed) * 0.86),
    most = legs ? (legs.leans * (v.kind === 'horse' ? 1 : gripOn(W, p)) * (drift ? 1.5 : 1)) / (30 * Math.max(0.5, Math.abs(v.speed))) : Infinity;
  v.yaw -= Math.max(-most, Math.min(most, comes)) * (v.kind === 'horse' ? (v.speed < -0.2 ? -1 : 1) : Math.sign(v.speed));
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
  // Uphill its nose is up, and it goes over what its wheels go over.
  const long = h.length * 0.68, tilt = (k: number) => W.groundHeight(p[0] + dx * long * k, p[2] + dz * long * k, p[1] + 0.64 + long * 0.3, true),
    at: Motion = { x: p[0], y: p[1], z: p[2], yaw: oldYaw, pitch: boat || !W.drive ? 0 : slope(tilt(1), tilt(-1), p[1], long), roll: 0, vx: dx * v.speed - dz * v.slip, vz: dz * v.speed + dx * v.slip, turn: turn * 30 }, fast0 = Math.hypot(v.speed, v.slip);
  const met = v.held === undefined ? rides(v, W, at, boat ? AFLOAT : v.kind === 'horse' ? 500 : heft(v), (boat ? AFLOAT : v.kind === 'horse' ? 500 : heft(v)) * (h.length * h.length + 1) / 3, 0, impact, bump, shove) : null;
  const { x, z } = at;
  const water = W.waterHeight?.(x, z) ?? -Infinity,
    floor = Math.max(W.groundHeight(x, z, p[1] + 0.64, true), course ? course.top(x, z, p[1] + 0.64) : -Infinity);
  // A wall of earth, or for a boat the shore.
  if ((boat && W.waterHeight && W.ground !== undefined && water <= floor) || (!boat && floor > p[1] + 0.64)) {
    if (Math.abs(v.speed) > 4) v.health = Math.max(0, v.health - v.speed * v.speed * 0.28);
    v.speed *= -0.21;
    v.slip = 0;
    delete v.slide;
  } else {
    if (met) {
      for (const [id, dvx, dvz] of met.riders) rams?.(id, dvx, dvz);
      v.yaw = at.yaw;
      if (road && met.cars.length && !f && !v.occupants.length) v.parks = true;
      const fx = -Math.sin(at.yaw), fz = -Math.cos(at.yaw);
      v.speed = at.vx * fx + at.vz * fz;
      v.slip = at.vz * fx - at.vx * fz;
      if (met.wall > 1) delete v.slide;
      // What its bodywork has taken. Scraping along costs little, a wall a lot.
      const lost = Math.max(0, fast0 - Math.hypot(v.speed, v.slip));
      if (met.wall > 4) v.health = Math.max(0, v.health - Math.min(met.wall, fast0) ** 2 * 0.28);
      else if (met.wall > 0 && fast0 > 4 && lost > 0) v.health = Math.max(0, v.health - Math.min((fast0 - 4) * 0.15, lost));
      if (met.car > DENTS) v.health = Math.max(0, v.health - (met.car - DENTS) * COSTS);
    }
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
/** How far its nose is up between two heights `long` before and behind its middle. A step in one of them is a kerb or an edge and no slope. */
function slope(front: number, back: number, y: number, long: number) {
  const a = Math.abs(front - y) < long * 0.4 ? front : y, b = Math.abs(back - y) < long * 0.4 ? back : y;
  return Math.atan((a - b) / (2 * long));
}
