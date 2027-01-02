import { FIELDS, onRoad, readChassis, roundTo, STEPS, yawOf, type Chassis } from './car-grid.ts';
import { CARS, GROUND, ROAD, type CarSpec } from './car-specs.ts';
import { cars } from './solid.ts';
import { Button as B, type InputFrame, type VehicleId, type VehicleState } from './types.ts';
import { carried, outline, rides, type DrivingState, type Impact, type Meeting, type Motion, type Shove, type VehicleWorld } from './vehicle.ts';

// A car that stands on four tyres. The model on one page, what it remembers and why it is exact on every machine: CAR.md.
// Only + - * / and Math.sqrt, floor, abs, min, max here. Whatever is remembered is in the state; the arrays below are paper to count on
// and are filled anew in every step.

/** The switch, `?car=2` or KOM_CAR=2. There is one only, in solid.ts: cars with tyres, and cars that are solid for people on foot, go on together. */
export const car = cars;
export const hasTyres = (kind: VehicleId) => car.on && CARS[kind] !== undefined;

const PARTS = 4, STEP = 1 / 30, dt = STEP / PARTS, G = 9.81, PERSON = 80, CARGO = 25, CARGO_AT = FIELDS.findIndex(([name]) => name === 'cargo');
const TURN = 6.283185307179586, QUARTER = 1.5707963267948966;
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

/** Sine and cosine that give the same last digit everywhere. Good to a ten-millionth. */
export function sine(x: number): number {
  const k = Math.floor(x / QUARTER + 0.5), y = x - k * QUARTER, q = k - 4 * Math.floor(k / 4), z = y * y;
  const s = y * (1 - (z / 6) * (1 - (z / 20) * (1 - (z / 42) * (1 - z / 72)))), c = 1 - (z / 2) * (1 - (z / 12) * (1 - (z / 30) * (1 - z / 56)));
  return q === 0 ? s : q === 1 ? c : q === 2 ? -s : -c;
}
export const cosine = (x: number) => sine(x + QUARTER);
/** Angle of a slope, for |x| up to 1. Within half a degree. */
const angle = (x: number) => { const y = clamp(x, -1.5, 1.5); return y / (1 + 0.28 * y * y); };

/** Share of the grip a tyre gives at `q` times the slip at which it holds best. */
export const hold = (q: number, slide: number) => { const g = (2 * q) / (1 + q * q); return q <= 1 ? g : slide + (1 - slide) * g; };
/** Slip along and across at which a tyre holds best. */
const ALONG = 0.11, ACROSS = 0.14;
/** Nobody floors it backwards: the weight goes off the wheels that pull, and they would only spin. */
const BACKWARDS = 0.75;
/** But up a bank. There he gives it all, and reverse pulls like first gear: who had gone down one against a tree stood there with the foot down and the wheels did not even turn. From this slope on. */
const BANK = 0.12;
/** Help no real car gives: hung up on its belly, on a garden wall or the edge of a porch, it drags itself along slowly with this share of what lies on the belly. Its wheels hung in the air and spun, and no key
 * brought it off again. */
const HAULS = 0.6;
/** Share of the g at which it would go over that a turned wheel may ask for. */
const UPRIGHT = 0.68;
/** What a foot on the brake uses of the grip there is: 50 km/h is gone after ten metres, as in GTA V. */
const FOOT = 0.97;
/** And what the car loses by itself once the foot is off the gas. With an engine brake alone it rolled on for two hundred metres, and on keys nobody brakes lightly. */
const LIFTS = 0.12;
/** With nobody at the wheel, on the flat: in gear, no foot on anything. With the brake half on, as it stands on a hill, it was a wall for whoever came behind it: 25 km/h were gone in 1.2 s.
 * One that came to rest is `PARKED`, and whoever pushes it pushes locked wheels. On a slope it holds a little less than that, or it would count as parked from there on. */
const EMPTY = 0.2, CREEPS = 1.5, LEVEL = 0.1, PARKED = 0.5, HOLDS = 0.45;
const LEAD = 0.35, SHORT = 0.35;
/** How much of the engine it takes away from somebody who pushes wide, and how hard it brakes the wheel behind on the inside. */
const HELP_GAS = 1, HELP_BRAKE = 1.5;
/** Below this speed slip is counted as if it were this fast, or a car at rest would tremble. Metres per second. */
const SLOW = 2.2;

const c = {} as Chassis;
const g0 = [0, 0, 0, 0], g1 = [0, 0, 0, 0], grip = [0, 0, 0, 0], tread = [0, 0, 0, 0], press = [0, 0, 0, 0], load = [0, 0, 0, 0], A = [0, 0, 0, 0], Bs = [0, 0, 0, 0], still = [0, 0, 0, 0];
const TREAD = ['treadFL', 'treadFR', 'treadRL', 'treadRR'] as const, SPRING = ['springFL', 'springFR', 'springRL', 'springRR'] as const;
/** What the last step found out, for tests, the course and the picture. Nobody may count on it in the next step. */
export const last = { load, slipping: [0, 0, 0, 0], u: 0, w: 0, side: 0, along: 0, lock: 0 };

/** Weight with everybody and everything on board, and where that weight is. */
const all = { mass: 0, h: 0, ahead: 0, right: 0, Iz: 0, Iy: 0, Ix: 0 };
function weigh(s: CarSpec, people: number, cargo: number) {
  let m = s.mass, h = s.mass * s.h, a = s.mass * s.ahead, b = 0;
  for (let i = 0; i < people && i < s.seats.length; i++) { const at = s.seats[i]; m += PERSON; a += PERSON * at[0]; b += PERSON * at[1]; h += PERSON * at[2]; }
  if (cargo) { m += cargo; a += cargo * s.cargo[0]; h += cargo * s.cargo[1]; }
  all.mass = m; all.h = h / m; all.ahead = a / m; all.right = b / m;
  const more = m / s.mass;
  all.Iz = s.Iz * more; all.Iy = s.Iy * more; all.Ix = s.Ix * more + (m - s.mass) * 0.3;
}

/** A body that is still swinging out will be lighter on the inside in a moment. */
const swing = (roll: number, rate: number) => Math.max(0, roll > 0 ? rate : -rate) * LEAD;
/** Newtons a spring gives per metre. */
const spring = (s: CarSpec) => (s.mass * (TURN * s.hz) * (TURN * s.hz)) / 4;
/** What it weighs now, with people and cargo, in kg. */
export const heft = (v: Pick<VehicleState, 'kind' | 'chassis' | 'occupants'>) => (CARS[v.kind]?.mass ?? 200) + PERSON * v.occupants.length + CARGO * (v.chassis?.[CARGO_AT] ?? 0);
/** Where its weight is, seen from the ground under the middle of the car: height, and metres ahead. The body turns about this point. */
export function balance(v: Pick<VehicleState, 'kind' | 'chassis' | 'occupants'>): { h: number; ahead: number } {
  weigh(CARS[v.kind]!, v.occupants.length, CARGO * (v.chassis?.[CARGO_AT] ?? 0));
  return all;
}
/**
 * How far the front wheels are turned, radians to the right. `drift` is where the front end is going, `light` how much of the weight has
 * left the wheels on the inside, `front` the grip there. One rule for the step and for the picture.
 */
function lock(s: CarSpec, steer: number, r: number, fast: number, drift: number, front: number, h: number, light: number, hand: boolean): number {
  // A top-heavy load, or one that sits to one side, would go over before the tyres let go. Hands know that and turn the wheel less.
  // And who feels the wheels on the inside go light opens the corner again. So it takes a kerb, a slope or a blow to turn a car over.
  const ease = clamp((light - 0.62) / 0.38, 0, 1), limit = Math.min(front, ((s.track - Math.abs(all.right)) / h) * UPRIGHT) * G * (1 - ease * 0.75), part = limit / (front * G);
  // The front wheels point the way the car goes by themselves, as they do when a driver lets the wheel run through his hands. Whoever
  // holds the key into the slide, or the handbrake, keeps it going.
  const share = hand ? 0.35 : steer * r < -0.02 ? 0.55 : 0.88;
  // As much lock as the tyres can use at this speed, and a little more. The rest would only push the nose out.
  // Where a tyre gives only that part of its grip, by the curve in `hold` read backwards.
  const slip = part > 0.999 ? 1.02 : (1 - Math.sqrt(1 - part * part)) / part, most = Math.min(s.lock, ACROSS * slip + (2 * s.base * limit * 0.62) / (fast * fast + 0.5));
  return clamp(drift * share * Math.min(1, (fast - 3) / 4) + steer * most, -s.lock, s.lock);
}
/**
 * For the picture: the angle of the front wheels, and in `rub` how fast each tyre is dragged over the road, metres per second.
 * The handbrake is not in the state; rear wheels that stand still while the car moves tell of it.
 */
export function wheels(v: Pick<VehicleState, 'kind' | 'driveSpeed' | 'slip' | 'occupants'>, of: Chassis, rub: number[]): number {
  const s = CARS[v.kind]!;
  weigh(s, v.occupants.length, CARGO * of.cargo);
  const u = v.driveSpeed ?? 0, w = v.slip ?? 0, r = of.yawRate, fast = Math.abs(u), hand = fast > 1 && !of.treadRL && !of.treadRR && of.treadFL !== 0;
  const left = of.springFL + of.springRL, right = of.springFR + of.springRR, light = (-Math.min(left, right) * spring(s)) / ((s.mass * G) / 2) + swing(of.roll, of.rollRate);
  const at = lock(s, of.steer, r, fast, fast > 3 && u > 0 ? angle((w - r * (s.base - all.ahead)) / fast) : 0, s.front, all.h, light, hand);
  for (let i = 0; i < 4; i++) {
    const x = (i < 2 ? s.base : -s.base) - all.ahead, y = (i % 2 ? s.track : -s.track) - all.right, vl = u + r * y, vw = w - r * x, turn = i < 2 ? at : 0;
    const along = vl * cosine(turn) + vw * sine(turn), across = vw * cosine(turn) - vl * sine(turn), run = of[TREAD[i]] - along;
    rub[i] = of[SPRING[i]] > -0.3 ? Math.sqrt(run * run + across * across) : 0;
  }
  return at;
}
/** The same heading, counted on from the last one. */
const nearTurn = (yaw: number, old: number) => yaw + Math.floor((old - yaw) / TURN + 0.5) * TURN;

/** Revolutions a minute, for sound and for the needle. */
export function revs(v: Pick<VehicleState, 'kind' | 'chassis' | 'occupants'>): number {
  const s = CARS[v.kind];
  if (!s || !v.chassis) return 0;
  readChassis(v.chassis, c);
  const wheels = s.awd ? (c.treadFL + c.treadFR + c.treadRL + c.treadRR) / 4 : (c.treadRL + c.treadRR) / 2;
  return clamp((Math.abs(wheels) / s.radius) * ratio(s, c.gear) * (60 / TURN), s.red * 0.14 + c.gas * s.red * 0.2, s.red * 1.05);
}
const ratio = (s: CarSpec, gear: number) => (gear < 0 ? s.reverse : s.gears[Math.max(0, Math.min(s.gears.length, gear) - 1)]);

/** What goes in now of a push it still has to take. The last little bit goes in whole, and all of it beside another car: whoever is met there must
 * meet it as fast as it really goes, or one crash is paid for two and three times. An empty saloon at a wall threw a bus back at 28 km/h. */
function due(k: 'owedU' | 'owedW' | 'owedTurn', whole: boolean) { const left = c[k], now = whole || Math.abs(left) < 0.08 ? left : left * 0.25; c[k] = left - now; return now; }
/** Another one is so near that they may touch in this step. */
function crowded(v: DrivingState, W: VehicleWorld) {
  const a = outline[v.kind], long = Math.max(a.front, a.back) + a.wide;
  return !!W.boats?.some((o) => { if (o.id === v.id || o.held !== undefined) return false; const b = outline[o.kind], far = long + Math.max(b.front, b.back) + b.wide, dx = o.position[0] - v.position[0], dz = o.position[2] - v.position[2]; return dx * dx + dz * dz < far * far; });
}
/** How fast it goes over the ground once it has taken what it is owed: for whoever runs into it, on the host and on every other machine alike. */
export function goes(v: VehicleState): [x: number, z: number] {
  if (!v.chassis || !hasTyres(v.kind)) return [v.velocity[0], v.velocity[2]];
  // The heading to its last digit. The rotation is rounded on the wire, and with it the driver's machine pushed the other car a quarter of a millimetre further than the host did.
  const [u, w] = afterwards(v.driveSpeed ?? 0, v.slip ?? 0, v.chassis), yaw = yawOf(v.chassis), s = sine(yaw), k = cosine(yaw);
  return [-s * u + k * w, -k * u - s * w];
}
const OWED = FIELDS.findIndex(([name]) => name === 'owedU'), LOSS = OWED + 3;
/** How fast it goes along and across once it has taken what it is owed, metres per second. */
export const willGo = (v: DrivingState) => afterwards(v.speed, v.slip ?? 0, v.chassis);
/** For a car as it came over the wire, which has no `speed`. */
function afterwards(u: number, w: number, c: readonly number[] | undefined): [along: number, across: number] {
  const left = 1 - (c?.[LOSS] ?? 0) / 1024;
  return [(u + (c?.[OWED] ?? 0) / 512) * left, (w + (c?.[OWED + 1] ?? 0) / 512) * left];
}
/**
 * For the server, between two steps, whatever the driver's own machine cannot know: another car has hit it. Metres and radians per
 * second. It comes in over the next steps and not at once, and the driver's machine counts the rest of it by itself.
 */
export function shoved(v: DrivingState, along: number, across: number, turn: number) {
  if (!v.chassis) { v.speed += along; v.slip = (v.slip ?? 0) + across; return; }
  for (let i = 0; i < 3; i++) { const [, steps, least, most] = FIELDS[OWED + i], sum = v.chassis[OWED + i] + (i ? (i > 1 ? turn : across) : along) * steps; v.chassis[OWED + i] = Math.floor(clamp(sum, least * steps, most * steps) + 0.5) + 0; }
}
/** The same for what it loses to people under its wheels: `keeps` is the share of its speed that it has left in the end. */
export function slowed(v: DrivingState, keeps: number) {
  if (v.chassis) v.chassis[LOSS] = Math.floor(1024 - (1024 - v.chassis[LOSS]) * clamp(keeps, 0, 1) + 0.5);
  else { v.speed *= keeps; v.slip = (v.slip ?? 0) * keeps; }
}
/** Wedged: it stands, now. */
export function halt(v: DrivingState) { v.speed = v.slip = 0; if (v.chassis) for (let i = OWED; i <= LOSS; i++) v.chassis[i] = 0; }

/** The first state of a car that has none, from what is known of it. */
function begin(v: DrivingState, W: VehicleWorld): number[] {
  for (const k in c) c[k as keyof Chassis] = 0;
  readChassis([], c);
  c.yaw = v.yaw; c.steer = v.steer; c.gear = 1;
  for (const k of TREAD) c[k] = v.speed;
  if (!v.speed && !v.slip) { c.brake = PARKED; stands(v, W); }
  return onRoad(c);
}
/** Whatever is put down on a road stands on its four wheels from the first moment, on a hill as well. Put down level it had its tail in the road, a bus by a metre and a half
 * at fifteen degrees, and was thrown out of it and over on its side. Over a ledge, in the air or among things it is put down level, as it was. */
function stands(v: DrivingState, W: VehicleWorld) {
  const s = CARS[v.kind]!, [x, y, z] = v.position, si = sine(v.yaw), co = cosine(v.yaw);
  weigh(s, v.occupants.length, 0);
  const { h, ahead, right } = all, top = (gx: number, gz: number, reach: number) => Math.max(W.groundHeight(gx, gz, reach, true), W.course?.top(gx, gz, reach) ?? -Infinity);
  const middle = top(x, z, y + 0.64);
  if (!(Math.abs(middle - y) < 0.3)) return;
  let f = 0, r = 0, mean = 0;
  for (let k = 0; k < 3; k++) {
    const near = cosine(angle(f)), beside = cosine(angle(r)), g = [0, 1, 2, 3].map((i) => {
      const a = i < 2 ? s.base : -s.base, b = i % 2 ? s.track : -s.track, fa = a * near, fb = b * beside;
      return top(x - si * fa + co * fb, z - co * fa - si * fb, middle + 0.3 + (k ? f * fa + r * fb : 0.4 * Math.abs(a)));
    });
    mean = (g[0] + g[1] + g[2] + g[3]) / 4; f = (g[0] + g[1] - g[2] - g[3]) / (4 * s.base * near); r = (g[1] + g[3] - g[0] - g[2]) / (4 * s.track * beside);
    if (!(Math.abs(f) < 0.4 && Math.abs(r) < 0.4 && Math.abs(g[0] + g[3] - g[1] - g[2]) < 0.2 && Math.abs(mean - middle) < 0.15)) return;
  }
  c.pitch = angle(f); c.roll = angle(r);
  const cp = cosine(c.pitch);
  v.position[1] = mean - h + ahead * sine(c.pitch) + (right * sine(c.roll) + h * cosine(c.roll)) * cp;
}

/**
 * A key is 0 or 1 and stays that. A stick is fine near the middle and quick at its edge. It moves in a circle, so in its corner it gives
 * 0.7 of both: that is full gas already. And a thumb that slips down a little in a bend does not brake.
 */
const wheel = (x: number) => { const v = clamp(x, -1, 1); return v * (0.55 + 0.45 * Math.abs(v)); };
const soft = (t: number) => t * (0.4 + 0.6 * t);
const pedal = (y: number) => (y > 0 ? soft(clamp((y - 0.12) / 0.56, 0, 1)) : -soft(clamp((-y - 0.2) / 0.6, 0, 1))) || 0;

/** Metres of a step that a tyre takes without being held back by it. */
const KERB = 0.15;
/** One step of 1/30 s. Changes `v`. `f` is null when nobody drives. */
export function rollCar<T extends DrivingState>(v: T, f: InputFrame | null, W: VehicleWorld, impact?: Impact<T>, bump?: (id: number, vx: number, vz: number, speed: number) => void, shove?: Shove, /** A player sits at the wheel, not the computer. */ person = true) {
  const s = CARS[v.kind]!, p = v.position, alive = v.health > 0;
  readChassis(v.chassis ?? (v.chassis = begin(v, W)), c);
  // Where it is, how fast it goes and where it points may have been changed by somebody since the last step. That counts.
  p[0] = roundTo(p[0], STEPS); p[1] = roundTo(p[1], STEPS); p[2] = roundTo(p[2], STEPS);
  // The ground itself may move, and takes it along.
  if (W.course) { v.yaw = roundTo(v.yaw, 16384); const old = v.yaw; carried(v, W.course); v.yaw = nearTurn(v.yaw, old); }
  const x0 = p[0], y0 = p[1], z0 = p[2];
  let u = roundTo(v.speed, STEPS), w = roundTo(v.slip ?? 0, STEPS), r = c.yawRate, yaw = roundTo(v.yaw, 16384);
  const yaw0 = yaw;
  if (c.owedU || c.owedW || c.owedTurn || c.owedLoss) {
    const near = crowded(v, W), more = due('owedU', near), left = 1 - c.owedLoss, keeps = left > 0.97 ? left : Math.sqrt(Math.sqrt(left));
    u = (u + more) * keeps; w = (w + due('owedW', near)) * keeps; r = clamp(r + due('owedTurn', near), -8, 8);
    c.owedLoss = left > 0 ? 1 - left / keeps : 0;
    // Wheels that turn go along with it, those that stand are dragged.
    for (const k of TREAD) { const t = c[k]; if (t) c[k] = (t > 0 ? Math.max(0, t + more) : Math.min(0, t + more)) * keeps; }
  }
  weigh(s, v.occupants.length, c.cargo * CARGO);
  const { mass: m, h, ahead, right, Iz, Iy, Ix } = all;

  // ---- Hands and feet
  const x = f ? wheel(f.moveX) : 0, y = f ? pedal(f.moveY) : 0, hand = !!(f && f.buttons & B.crouch), fast = Math.abs(u);
  // Back to the middle and across it quickly, outwards with some patience, and with more of it the faster the car goes.
  const out = x * c.steer >= 0 && Math.abs(x) > Math.abs(c.steer), pace = (out ? 5.2 / (1 + fast * 0.035) : 8.5) * STEP;
  c.steer += clamp(x - c.steer, -pace, pace);
  let gas = 0, brake = 0;
  if (y > 0) { if (u > -0.6) gas = y; else brake = y; } else if (y < 0) { if (u > 0.6) brake = -y; else gas = -y; }
  if (v.throttleLocked || !alive) gas = 0;
  if (gas && y < 0 && c.gear !== -1) { c.gear = -1; c.shift = 0; } else if ((y > 0 || u > 1.5) && c.gear < 1) { c.gear = 1; c.shift = 0; }
  // Whoever leaves the wheel leaves it in gear with the brake half on. That holds on every ramp, and lets go when the ground tips to more than twenty degrees. And nobody rolls backwards down a hill because he let go of the keys.
  if (!f) brake = Math.abs(c.pitch) > 0.36 ? 0.1 : !alive || fast < CREEPS || Math.abs(c.brake - PARKED) < 0.01 ? PARKED : Math.abs(c.pitch) < LEVEL ? EMPTY : HOLDS; else if (!y) brake = fast < 0.7 ? 0.5 : LIFTS;
  // A broken car has no engine any more, but a wheel and a brake, and whoever sits in it wants to get out: his foot is on it. It rolled on for eight seconds and burned him, whatever he pressed.
  if (f && !alive) brake = Math.max(brake, BROKEN);
  if (hand && !y) brake = Math.max(brake, Math.abs(x) < 0.15 ? 0.75 : 0);
  c.gas += clamp(gas - c.gas, -10 * STEP, 5.5 * STEP); c.brake += clamp(brake - c.brake, -12 * STEP, 9 * STEP);

  // ---- The ground at the end of this step, which both sides know
  const s0 = sine(yaw), c0 = cosine(yaw), yaw1 = yaw + r * STEP, s1 = sine(yaw1), c1 = cosine(yaw1);
  let cx = x0 - s0 * ahead, cz = z0 - c0 * ahead;
  const vx0 = -s0 * u + c0 * w, vz0 = -c0 * u - s0 * w, nx = cx + vx0 * STEP, nz = cz + vz0 * STEP, { course } = W, sp0 = sine(c.pitch), sr0 = Math.abs(c.roll) < 1 ? sine(c.roll) : 0, middle = y0 + 0.64;
  // On a slope the wheels stand closer together, seen from above.
  const onEnd = Math.abs(c.pitch) > STANDS, near = Math.max(0.5, cosine(c.pitch)), beside = Math.max(0.5, Math.abs(c.roll) < 1 ? cosine(c.roll) : 1);
  let grounded = false, cliff = 0, soft = 0;
  const wet = c.wet;
  for (let i = 0; i < 4; i++) {
    A[i] = (i < 2 ? s.base : -s.base) - ahead; Bs[i] = (i % 2 ? s.track : -s.track) - right;
    const fa = A[i] * near, fb = Bs[i] * beside, gx = nx - s1 * fa + c1 * fb, gz = nz - c1 * fa - s1 * fb;
    // On end half of it is under the road for a moment, and the wheels down there found no ground over them: it was told that the road stands as steep as it does, and stood on its nose for good, turning like a top.
    const sunk = middle + A[i] * sp0 + Bs[i] * sr0, reach = onEnd ? Math.max(sunk, middle) : sunk;
    let top = W.groundHeight(gx, gz, reach, true), on: readonly [number, number, number] = ROAD;
    if (course) { const t = course.top(gx, gz, reach); if (t > top) { top = t; on = GROUND[course.surface] ?? ROAD; } }
    // One wheel is asked for what it stands on in each step for itself: roads end where one wheel is still on them.
    if (on === ROAD && W.ground) on = GROUND[W.ground.surfaceAt(gx, gz, top + 0.1)] ?? ROAD;
    // Too high for any wheel: a wall of earth.
    if (top > reach) { cliff |= i < 2 ? 1 : 2; top = reach - 0.64; }
    const flat = Math.floor(c.flat / (1 << i)) % 2;
    g1[i] = top - flat * 0.07;
    grip[i] = (i < 2 ? s.front : s.rear) * on[0] * (1 - (on[1] * wet) / 15) * (flat ? 0.62 : 1);
    still[i] = on[2] + flat * 0.1;
    if (i > 1) soft = Math.max(soft, clamp((on[2] - 0.02) * 100, 0, 1));
    tread[i] = c[TREAD[i]]; press[i] = c[SPRING[i]];
  }
  const floor = W.groundHeight(nx, nz, middle, true), under = Math.min(middle, course ? Math.max(floor, course.top(nx, nz, middle)) : floor);

  // ---- Springs of this car
  const K = spring(s), D = 2 * s.damping * Math.sqrt(K * s.mass / 4), bend = (s.lean * TURN) / 360;
  // What the springs leave to be done against leaning is done by the bars, more of it in front: that is why it pushes its nose out first.
  const bars = Math.max(0, s.mass * G * s.h * (1 / bend + 1) - 4 * K * s.track * s.track) / (8 * s.track * s.track), stop = s.travel;
  const rest = (i: number) => (s.mass * G * (i < 2 ? s.base + s.ahead : s.base - s.ahead)) / (4 * s.base);
  const front0 = rest(0), rear0 = rest(2);
  let up = y0, vy = c.rise, pitch = c.pitch, vp = c.pitchRate, roll = c.roll, vr = c.rollRate;
  let ground = 0;
  for (let i = 0; i < 4; i++) { ground += g1[i] / 4; }
  // Slope along and across, from where the four wheels stand.
  const slopeF = clamp((g1[0] + g1[1] - g1[2] - g1[3]) / (4 * s.base * near), -0.9, 0.9), slopeR = clamp((g1[1] + g1[3] - g1[0] - g1[2]) / (4 * s.track * beside), -0.9, 0.9);

  // ---- At rest nothing moves, whatever the last digit says
  if (!c.owedU && !c.owedW && !c.owedTurn && !gas && !hand && brake && fast < 0.12 && Math.abs(w) < 0.12 && Math.abs(r) < 0.05 && Math.abs(vy) < 0.12 && Math.abs(vp) < 0.06 && Math.abs(vr) < 0.06 && Math.abs(slopeF) + Math.abs(slopeR) < grip[2] * 0.55) {
    let same = true;
    const sp = sine(pitch), sr = sine(roll), cr = cosine(roll), cp = cosine(pitch);
    for (let i = 0; i < 4; i++) { const now = g1[i] - up - h - (A[i] * sp + (Bs[i] * sr - h * cr) * cp); if (Math.abs(now - press[i]) > 0.004) same = false; }
    if (same && Math.abs(rest4(front0, rear0, K, m)) < m * 0.6) {
      u = w = r = vy = vp = vr = 0;
      for (const k of TREAD) c[k] = 0;
      c.yaw = yaw; c.yawRate = c.rise = c.pitchRate = c.rollRate = 0;
      // Whoever leans on it pushes it along.
      set(x0, y0, z0, yaw, 0, 0, 0);
      if (rides(v, W, at, m, Iz, ahead, impact, bump, shove)) { c.yaw = at.yaw = nearTurn(at.yaw, yaw); return finish(v, c, x0, y0, z0, at.x, at.z, 0, 0); }
      return finish(v, c, x0, y0, z0, x0, z0, 0, 0);
    }
  }

  // ---- What the wheels want
  const heavyR = press[1] + press[3], heavyL = press[0] + press[2], light = (-Math.min(heavyL, heavyR) * K) / (front0 + rear0) + swing(roll, vr), into = c.steer * r < -0.02;
  // On a road that falls to one side it does not follow the slope: whoever sits at the wheel holds against it without thinking.
  const drift = fast > 3 ? (angle((w - r * A[0]) / fast) + (slopeR * ACROSS) / (2 * grip[0])) * (u > 0 ? 1 : 0) : 0, steerAt = lock(s, c.steer, r, fast, drift, grip[0], h, light, hand);
  last.lock = steerAt;
  // Somebody holds the key and the nose still pushes wide: the car helps, as real ones do. The engine eases off and the wheel behind on
  // the inside brakes, until the bend is possible. Whoever slides on purpose, with the handbrake or the tail out, is left alone.
  const wants = clamp((c.steer * (u > 0 ? 1 : -1) * (r > 0 ? -1 : 1) - 0.75) / 0.2, 0, 1), help = hand || u < 6 || Math.abs(w) > fast * 0.13 ? 0 : wants * clamp((fast * Math.abs(r) / (grip[0] * G) - 0.7) / 0.2, 0, 1), inside = c.steer > 0 ? 3 : 2;
  const sd = sine(steerAt), cd = cosine(steerAt);
  const gearRatio = ratio(s, c.gear), turns = (Math.abs(u) / s.radius) * gearRatio * (60 / TURN);
  if (c.shift > 0) c.shift--;
  else if (c.gear > 0) {
    if (c.gear < s.gears.length && turns > s.red * (0.5 + 0.42 * c.gas)) { c.gear++; c.shift = 7; }
    else if (c.gear > 1 && turns * (ratio(s, c.gear - 1) / gearRatio) < s.red * (0.32 + 0.42 * c.gas)) { c.gear--; c.shift = 5; }
  }
  // On soft ground and slowly the axle in front is driven as well, as whoever sits in a pickup would put it in. From behind alone, in the rain, it stood on a grass bank of a fifth
  // with howling wheels, and a ditch held it. On a road, at speed and with the handbrake it stays what it is.
  const locks = hand ? 0 : soft * (1 - clamp((fast - CRAWLS) / CRAWLS, 0, 1)), four = s.awd + (0.5 - s.awd) * locks;
  // Wheels that spin take the engine with them, up to where it cuts out. Counted from the road alone they would run away.
  const inFront = s.awd ? 0.5 : four, spun = ((tread[0] + tread[1]) * inFront + (tread[2] + tread[3]) * (1 - inFront)) / 2, spin = (Math.abs(spun) / s.radius) * gearRatio * (60 / TURN);
  const stall = s.red * 0.34, rpm = Math.max(stall, turns, spin), off = (rpm - s.best) / (s.red * 0.92), most2 = c.gear < 0 ? s.back : s.most;
  // The converter pulls harder while it slips. Near the top speed the foot comes off by itself.
  let pull = rpm > s.red * 1.04 ? 0 : s.torque * (1 - off * off) * (1 + 0.5 * (1 - Math.min(1, turns / stall))) * c.gas;
  pull *= clamp((most2 - fast) / 1.5, 0, 1) * (c.shift ? 0.1 : 1) * (v.health < 60 ? 0.6 : 1) * (c.gear < 0 ? BACKWARDS + (s.gears[0] / s.reverse - BACKWARDS) * clamp(-slopeF / BANK, 0, 1) : 1) * (1 - help * HELP_GAS);
  const thrust = ((pull * gearRatio * 0.88) / s.radius) * (c.gear < 0 ? -1 : 1), engineBrake = c.gas > 0.05 ? 0 : (s.torque * 0.09 * gearRatio) / s.radius;
  // Straight ahead the foot gives what the tyres hold and little more, or on wet grass the car stands there with howling wheels. In a full
  // bend, with the handbrake or the tail out it does not: that is how one slides on purpose.
  const tame = hand || Math.abs(w) > Math.max(1, fast * 0.13) ? 0 : 1 - clamp((Math.abs(c.steer) - 0.5) / 0.3, 0, 1);
  const inertia = (m * 0.0065 + 3) * 1, geared = inertia + (s.torque * 0.00045 * gearRatio * gearRatio) / (s.radius * s.radius) / 2;

  // A little help that no real car gives: a spin dies down when nobody asks for it. More of it the farther the tail is out.
  const wide = fast + Math.abs(w) > 3 ? Math.min(1, (Math.abs(w) * 2.2) / (fast + Math.abs(w))) : 0, calm = 0.35 + (hand ? 0 : wide * (into ? 0.9 : 2.4));
  let slipping = 0;
  // Over on its side or on end it has only the swing it came with: see below.
  const over = onEnd || Math.abs(c.roll) > 1, had = over ? G * up + (u * u + w * w + vy * vy + (Ix * vr * vr + Iy * vp * vp) / m) / 2 : 0; let sunk = 0;
  for (let k = 0; k < PARTS; k++) {
    const sp = sine(pitch), cp = cosine(pitch), sr = sine(roll), cr = cosine(roll), t = (k + 1) / PARTS;
    let Fu = 0, Fw = 0, Fy = 0, Mz = 0, Mp = 0, Mr = 0;
    // Springs first, both sides of an axle know of each other through the bar.
    for (let i = 0; i < 4; i++) {
      // From where the wheel has been to where the ground will be.
      if (!k) g0[i] = Math.min(g1[i] + 0.6, Math.max(g1[i] - 0.6, press[i] <= -0.499 ? g1[i] : press[i] + up + h + (A[i] * sp + (Bs[i] * sr - h * cr) * cp)));
      const at = g0[i] + (g1[i] - g0[i]) * t, now = at - up - h - (A[i] * sp + (Bs[i] * sr - h * cr) * cp);
      // Dampers hold back harder than they give way, and the rubber at the end of the way keeps what it takes: coming back it gives no more than the spring at its end. It gave more, and a sedan jumped a metre and a half over half a metre of brickwork.
      const rate = clamp((now - press[i]) / dt, -3, 3);
      load[i] = rate * D * (rate < 0 ? 1.35 : 0.8) + now * K + (i < 2 ? front0 : rear0) + (now > stop ? (now - stop) * K * (rate < 0 ? -1 : 8) : 0);
      press[i] = clamp(now, -0.5, 0.5);
    }
    if (cr > 0.4) {
      const f1 = (press[0] - press[1]) * bars * 1.25, f2 = (press[2] - press[3]) * bars * 0.75;
      if (load[0] > 0 && load[1] > 0) { load[0] += f1; load[1] -= f1; } else if (press[0] > -0.4 && press[1] > -0.4) { load[0] += load[0] > 0 ? f1 : 0; load[1] -= load[1] > 0 ? f1 : 0; }
      if (load[2] > 0 && load[3] > 0) { load[2] += f2; load[3] -= f2; } else if (press[2] > -0.4 && press[3] > -0.4) { load[2] += load[2] > 0 ? f2 : 0; load[3] -= load[3] > 0 ? f2 : 0; }
    }
    // And there the two wheels of an axle are tied to each other, but for what a bend needs. One hind wheel without weight ran at 47 m/s and took the whole engine with it, and the other three stood.
    if (locks) for (let i = 0; i < 4; i += 2) {
      const apart = (tread[i] - tread[i + 1]) / 2, more = (apart - clamp(apart, -TIED, TIED)) * locks;
      tread[i] -= more; tread[i + 1] += more;
    }
    grounded = false; slipping = 0;
    for (let i = 0; i < 4; i++) {
      const front = i < 2, a = A[i], b = Bs[i] * cr + h * sr, driven = front ? four * 0.5 : (1 - four) * 0.5;
      const N = cr > 0.4 ? clamp(load[i], 0, m * G * 2.2) : 0;
      load[i] = N;
      // Wheel and engine turn together, so the wheel takes its share of what the engine weighs.
      const heavy = driven ? geared : inertia;
      const vl = u + r * b, vw = w - r * a, along = front ? vl * cd + vw * sd : vl, across = front ? -vl * sd + vw * cd : vw;
      const base = N / ((s.mass * G) / 4), mu = grip[i] * Math.max(0.5, 1 - s.sensitive * (base - 1));
      const most3 = mu * N, slow = Math.max(Math.abs(along), Math.abs(tread[i]), SLOW), sx = (tread[i] - along) / slow, sy = -across / slow;
      const q = Math.sqrt((sx / ALONG) * (sx / ALONG) + (sy / ACROSS) * (sy / ACROSS)), stiff = q < 0.001 ? 2 : hold(q, s.slide) / q;
      const kx = (most3 * stiff) / (ALONG * slow), ky = (most3 * stiff) / (ACROSS * slow), step = dt / heavy;
      // The wheel, at once with the force it causes: it is far too light to be asked one after the other.
      const push = thrust * driven, most4 = most3 * (1.02 - 0.4 * clamp((Math.abs(tread[i]) - Math.abs(along) * 1.12 - 1) / 4, 0, 1));
      let turn = (tread[i] + step * (push + (clamp(push, -most4, most4) - push) * tame + kx * along)) / (1 + step * kx);
      // A foot that knows how hard it may press, and a handbrake that does not.
      const halt = (i === inside ? Math.max(c.brake, help * HELP_BRAKE) : c.brake) * most3 * (s.foot ?? FOOT) + (hand && !front ? most3 * 2.5 : 0) + (driven && c.gas <= 0.05 ? engineBrake * driven : 0) + still[i] * N, take = (step * halt) / (1 + step * kx);
      turn = Math.abs(turn) <= take ? 0 : turn - (turn > 0 ? take : -take);
      tread[i] = turn;
      const Fa = kx * (turn - along), Fc = -ky * across, Ff = front ? Fa * cd - Fc * sd : Fa, Fr = front ? Fa * sd + Fc * cd : Fc;
      if (N > 0) { grounded = true; if (q > 1.15 && fast > 1.5) slipping = Math.floor(slipping) | (1 << i); }
      // A step higher than a kerb, which the tyre swallows, holds the wheel back as it lifts it, at most like a slope of one in one: what throws the car up is taken from its way. It went over half a metre of brickwork at 29 km/h and came out of it faster.
      const climbs = clamp((g1[i] - g0[i] - Math.abs(slopeF * u) * STEP - KERB) / Math.max(0.05, Math.abs(u) * STEP), 0, 1);
      Fu += Ff - N * slopeF - Math.min(N * climbs, Math.abs(u) * m / dt / 4) * (u > 0 ? 1 : -1); Fw += Fr - N * slopeR; Fy += N;
      Mz += -a * Fr + b * Ff; Mp += a * N; Mr += b * N;
    }
    const air = s.drag * u * Math.abs(u);
    // The tyres pull at the road, a height below its centre: it squats, dives and leans.
    let Mu = Fu, Mw = Fw;
    // Past the lean of any ordinary bend it acts a little higher up, and so with a shorter arm: a slide on a flat road frightens and does
    // not turn a car over. Kerbs, ramps, ditches and blows still do.
    Mp += Mu * h * cr; Mr += Mw * h * cr * (1 - SHORT * clamp((Math.abs(roll) - 0.16) / 0.14, 0, 1));
    // The belly, and when it lies on its side or its roof, the edges of the body.
    let hung = 0;
    if (under > up + s.belly - 0.02 || roll > 0.75 || roll < -0.75 || pitch > 0.35 || pitch < -0.35) {
      for (let j = 0; j < 9; j++) {
        const a = j === 8 ? 0 : (j < 4 ? s.long : -s.long) * 0.9 - ahead, b0 = j === 8 ? 0 : (j % 2 ? s.wide : -s.wide) * (j % 4 > 1 ? 0.82 : 1) - right, e = (j < 8 && j % 4 > 1 ? s.tall : s.belly) - h;
        const upright = b0 * sr + e * cr, lat = b0 * cr - e * sr, high = a * sp + upright * cp;
        let at = j === 8 ? under : ground + slopeF * a + slopeR * lat, deep = at - (up + h + high);
        // Between the wheels and beyond them the ground is not always as they have it. With its hind wheels on a planter the tail was told that the planter goes on under it, and was thrown up with six times its weight.
        if (deep > 0 && j < 8 && j % 4 < 2) { const fa = a * near, fb = lat * beside; at = Math.min(at, W.groundHeight(nx - s1 * fa + c1 * fb, nz - c1 * fa - s1 * fb, at + 0.1, true)); if (course) at = Math.max(at, Math.min(up + h + high + deep, course.top(nx - s1 * fa + c1 * fb, nz - c1 * fa - s1 * fb, at + deep + 0.1))); deep = at - (up + h + high); }
        if (deep <= 0) continue;
        if (deep > sunk) sunk = deep;
        const rate = vy + a * vp + lat * vr, N = clamp(deep * m * 260 - rate * m * 9, 0, m * G * 3), px = u + r * lat, pw = w - r * a, sl = Math.sqrt(px * px + pw * pw), drag = (N * 0.5) / Math.max(sl, 1.2);
        if (j === 8 || j % 4 < 2) hung += N;
        Fy += N; Fu -= drag * px; Fw -= drag * pw; Mz += a * drag * pw - lat * drag * px; Mp += a * N - drag * px * (h + high) * 0.3; Mr += lat * N - drag * pw * (up + h - at) * 0.5; grounded = true;
      }
    }
    if (hung && c.gas && !hand && Math.abs(roll) < 0.6) Fu += (c.gear < 0 ? -1 : 1) * c.gas * HAULS * Math.min(hung, m * G) * (1 - clamp((fast - CRAWLS) / CRAWLS, 0, 1));
    const du = (Fu - air) / m + -w * r, dw = Fw / m + u * r;
    u += du * dt; w += dw * dt;
    r += (Mz / Iz - r * (grounded ? calm : 0.05)) * dt;
    vy += (Fy / m - G) * dt;
    vp += (Mp / Iy) * dt; vr += (Mr / Ix) * dt;
    if (!grounded) { vp *= 0.995; vr *= 0.995; }
    pitch += vp * dt; roll += vr * dt; up += vy * dt; yaw += r * dt;
    if (roll > 3.141592653589793) roll -= TURN; else if (roll < -3.141592653589793) roll += TURN;
    pitch = clamp(pitch, -1.2, 1.2);
    const sy = sine(yaw), cy = cosine(yaw);
    cx += (-sy * u + cy * w) * dt; cz += (-cy * u - sy * w) * dt;
    last.along = du + w * r; last.side = dw - u * r;
  }
  last.u = u; last.w = w;
  // On a steep bank its edges meet the ground anew with every turn, and each time that threw it on: a golf cart with nobody in it rolled five metres uphill, over and over, and a bus eight. What lies there
  // and turns gains nothing by itself. Only if it has sunk in it comes out again, slowly.
  if (over) {
    const may = had + (sunk > 0.1 ? G * 0.02 : 0), goes = (u * u + w * w + vy * vy + (Ix * vr * vr + Iy * vp * vp) / m) / 2, left = may - G * up;
    if (goes > left) { const k = left > 0 ? Math.sqrt(left / goes) : 0; u *= k; w *= k; vy *= k; vr *= k; vp *= k; if (left < 0) up = may / G; }
  }
  // Never under the ground, whatever happened.
  if (up < under - 0.3) { up = under - 0.3; vy = Math.max(0, vy); }

  // ---- On its side or its roof. Whoever sits in it rocks it over with the keys for left and right, or gets out. It stood up by itself after a second and a half. Only the computer's come back by themselves:
  // nobody loses a mission to a ditch.
  if (Math.abs(roll) > 1 && u * u + w * w < 6) {
    const rocks = !f ? 0 : person ? (Math.abs(x) > 0.3 ? 3 : 0) : x || y ? 3 : 1;
    c.over = rocks ? Math.min(255, c.over + rocks) : Math.max(0, c.over - 2);
    if (rocks && c.over > 60) { vr += clamp(-roll * 2.6 - vr * 1.4, -6, 6) * STEP * 2.6; vy = Math.max(vy, Math.abs(roll) > 1.4 ? 1.2 : 0.3); r *= 0.9; }
  } else if (Math.abs(roll) < 0.6) c.over = 0;

  for (let i = 0; i < 4; i++) { c[TREAD[i]] = tread[i]; c[SPRING[i]] = press[i]; last.slipping[i] = Math.floor(slipping / (1 << i)) % 2; }
  // ---- What stands in the way
  v.speed = u; v.slip = w;
  const cx0 = x0 - s0 * ahead, cz0 = z0 - c0 * ahead;
  let ex = cx + sine(yaw) * ahead, ez = cz + cosine(yaw) * ahead;
  c.bumped = c.bumpedFor = 0;
  if ((cliff & 1 && u > 0) || (cliff & 2 && u < 0)) {
    // A wall of earth: there it stays.
    if (fast > 4) v.health = Math.max(0, v.health - fast * fast * s.tender);
    u *= -BOUNCE; w *= 0.3; r = 0; yaw = yaw0; ex = x0; ez = z0;
  } else {
    set(x0, up, z0, yaw0, (cx - cx0) / STEP, (cz - cz0) / STEP, (yaw - yaw0) / STEP);
    // As it leaned when this step began, which is how everybody sees it who runs into it in this step.
    at.pitch = pitch; at.roll = roll;
    const met: Meeting | null = rides(v, W, at, m, Iz, ahead, impact, bump, shove);
    if (met) {
      const a = sine(at.yaw), b = cosine(at.yaw), was = u;
      u = -a * at.vx - b * at.vz; w = b * at.vx - a * at.vz; r = clamp(at.turn, -4, 4); yaw = nearTurn(at.yaw, yaw0); ex = at.x; ez = at.z;
      const blow = Math.min(met.wall, fast + Math.abs(v.slip!));
      if (blow > 4) v.health = Math.max(0, v.health - blow * blow * s.tender);
      if (met.car > 4) v.health = Math.max(0, v.health - met.car * met.car * s.tender * 1.4);
      // A hard blow stops the wheels as well. Else they went on at the old speed and pushed the car along the wall without any gas.
      if (Math.abs(was - u) > 3) for (const t of TREAD) c[t] = clamp(c[t], Math.min(0, u), Math.max(0, u));
    }
  }
  const water = W.waterHeight?.(ex, ez) ?? -Infinity;
  if (water > up + 0.65) { u *= 0.89; w *= 0.89; }
  c.yaw = yaw; c.yawRate = r; c.pitch = pitch; c.pitchRate = vp; c.roll = roll; c.rollRate = vr; c.rise = vy;
  finish(v, c, x0, y0, z0, ex, ez, u, w, up);
}

/** Radians of its nose up or down from which it stands on end. No road is half as steep. */
const STANDS = 0.7;
/** How hard somebody brakes in a car that has broken, of all it has. */
const BROKEN = 0.6;
/** Metres a second up to which all four wheels pull on soft ground. At twice that only its own do. */
const CRAWLS = 6;
/** Half of what the two wheels of an axle may differ in speed on soft ground, metres a second. The tightest bend at a walking pace needs so much. */
const TIED = 0.5;
/** Of the speed at which it runs into a slope of earth, so much is left backwards. */
const BOUNCE = 0.12;
const at: Motion = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, vx: 0, vz: 0, turn: 0 };
function set(x: number, y: number, z: number, yaw: number, vx: number, vz: number, turn: number) { at.x = x; at.y = y; at.z = z; at.yaw = yaw; at.pitch = at.roll = 0; at.vx = vx; at.vz = vz; at.turn = turn; }
/** What the springs lack to carry the weight as it is now: at rest it is nothing. */
function rest4(front0: number, rear0: number, K: number, m: number) { return 2 * front0 + 2 * rear0 + (press[0] + press[1] + press[2] + press[3]) * K - m * G; }

function finish(v: DrivingState, c: Chassis, x0: number, y0: number, z0: number, x: number, z: number, u: number, w: number, y = y0) {
  const p = v.position;
  p[0] = roundTo(x, STEPS); p[1] = roundTo(y, STEPS); p[2] = roundTo(z, STEPS);
  v.velocity[0] = (p[0] - x0) * 30; v.velocity[1] = (p[1] - y0) * 30; v.velocity[2] = (p[2] - z0) * 30;
  v.speed = v.driveSpeed = roundTo(u, STEPS) + 0; v.slip = roundTo(w, STEPS) + 0;
  v.chassis = onRoad(c);
  v.yaw = c.yaw; v.steer = c.steer;
  // The picture turns every wheel as if it had a radius of 0.35 m.
  v.wheelSpin += (c.treadFL + c.treadFR) / 2 / 10.5;
  const half = c.yaw / 2;
  v.rotation[1] = sine(half); v.rotation[3] = cosine(half);
}
