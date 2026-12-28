import { FIELDS, onRoad, readChassis, roundTo, STEPS, yawOf, type Chassis } from './car-grid.ts';
import { CARS, GROUND, ROAD, type CarSpec } from './car-specs.ts';
import { cars } from './solid.ts';
import { Button as B, type InputFrame, type VehicleId, type VehicleState } from './types.ts';
import { carried, handling, type DrivingState, type Impact, type Shove, type VehicleWorld } from './vehicle.ts';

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
/** Share of the g at which it would go over that a turned wheel may ask for. */
const UPRIGHT = 0.68;
/** What a foot on the brake uses of the grip there is. Less than in truth, because there is more grip than in truth: braking is to stay long. */
const FOOT = 0.84;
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

/** What goes in now of a push it still has to take. The last little bit goes in whole. */
function due(k: 'owedU' | 'owedW' | 'owedTurn') { const left = c[k], now = Math.abs(left) < 0.08 ? left : left * 0.25; c[k] = left - now; return now; }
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
function begin(v: DrivingState): number[] {
  for (const k in c) c[k as keyof Chassis] = 0;
  readChassis([], c);
  c.yaw = v.yaw; c.steer = v.steer; c.gear = 1;
  for (const k of TREAD) c[k] = v.speed;
  return onRoad(c);
}

/**
 * A key is 0 or 1 and stays that. A stick is fine near the middle and quick at its edge. It moves in a circle, so in its corner it gives
 * 0.7 of both: that is full gas already. And a thumb that slips down a little in a bend does not brake.
 */
const wheel = (x: number) => { const v = clamp(x, -1, 1); return v * (0.55 + 0.45 * Math.abs(v)); };
const soft = (t: number) => t * (0.4 + 0.6 * t);
const pedal = (y: number) => (y > 0 ? soft(clamp((y - 0.12) / 0.56, 0, 1)) : -soft(clamp((-y - 0.2) / 0.6, 0, 1))) || 0;

/** One step of 1/30 s. Changes `v`. `f` is null when nobody drives. */
export function rollCar<T extends DrivingState>(v: T, f: InputFrame | null, W: VehicleWorld, impact?: Impact<T>, bump?: (id: number, vx: number, vz: number, speed: number) => void, shove?: Shove) {
  const s = CARS[v.kind]!, p = v.position, alive = v.health > 0;
  readChassis(v.chassis ?? (v.chassis = begin(v)), c);
  // Where it is, how fast it goes and where it points may have been changed by somebody since the last step. That counts.
  p[0] = roundTo(p[0], STEPS); p[1] = roundTo(p[1], STEPS); p[2] = roundTo(p[2], STEPS);
  // The ground itself may move, and takes it along.
  if (W.course) { v.yaw = roundTo(v.yaw, 16384); const old = v.yaw; carried(v, W.course); v.yaw = nearTurn(v.yaw, old); }
  const x0 = p[0], y0 = p[1], z0 = p[2];
  let u = roundTo(v.speed, STEPS), w = roundTo(v.slip ?? 0, STEPS), r = c.yawRate, yaw = roundTo(v.yaw, 16384);
  if (c.owedU || c.owedW || c.owedTurn || c.owedLoss) {
    const more = due('owedU'), left = 1 - c.owedLoss, keeps = left > 0.97 ? left : Math.sqrt(Math.sqrt(left));
    u = (u + more) * keeps; w = (w + due('owedW')) * keeps; r = clamp(r + due('owedTurn'), -8, 8);
    c.owedLoss = left > 0 ? 1 - left / keeps : 0;
    // Wheels that turn go along with it, those that stand are dragged.
    for (const k of TREAD) { const t = c[k]; if (t) c[k] = (t > 0 ? Math.max(0, t + more) : Math.min(0, t + more)) * keeps; }
  }
  weigh(s, v.occupants.length, c.cargo * CARGO);
  const { mass: m, h, ahead, right, Iz, Iy, Ix } = all;

  // ---- Hands and feet
  const x = f && alive ? wheel(f.moveX) : 0, y = f && alive ? pedal(f.moveY) : 0, hand = !!(f && f.buttons & B.crouch), fast = Math.abs(u);
  // Back to the middle and across it quickly, outwards with some patience, and with more of it the faster the car goes.
  const out = x * c.steer >= 0 && Math.abs(x) > Math.abs(c.steer), pace = (out ? 5.2 / (1 + fast * 0.035) : 8.5) * STEP;
  c.steer += clamp(x - c.steer, -pace, pace);
  let gas = 0, brake = 0;
  if (y > 0) { if (u > -0.6) gas = y; else brake = y; } else if (y < 0) { if (u > 0.6) brake = -y; else gas = -y; }
  if (v.throttleLocked || !alive) gas = 0;
  if (gas && y < 0 && c.gear !== -1) { c.gear = -1; c.shift = 0; } else if ((y > 0 || u > 1.5) && c.gear < 1) { c.gear = 1; c.shift = 0; }
  // Whoever leaves the wheel leaves it in gear with the brake half on. That holds on every ramp, and lets go when the ground tips to more than twenty degrees. And nobody rolls backwards down a hill because he let go of the keys.
  if (!f) brake = Math.abs(c.pitch) > 0.36 ? 0.1 : 0.5; else if (!y && fast < 0.7) brake = 0.5;
  if (hand && !y) brake = Math.max(brake, Math.abs(x) < 0.15 ? 0.75 : 0);
  c.gas += clamp(gas - c.gas, -10 * STEP, 5.5 * STEP); c.brake += clamp(brake - c.brake, -12 * STEP, 9 * STEP);

  // ---- The ground at the end of this step, which both sides know
  const s0 = sine(yaw), c0 = cosine(yaw), yaw1 = yaw + r * STEP, s1 = sine(yaw1), c1 = cosine(yaw1);
  let cx = x0 - s0 * ahead, cz = z0 - c0 * ahead;
  const vx0 = -s0 * u + c0 * w, vz0 = -c0 * u - s0 * w, nx = cx + vx0 * STEP, nz = cz + vz0 * STEP, { course } = W, sp0 = sine(c.pitch), sr0 = Math.abs(c.roll) < 1 ? sine(c.roll) : 0, middle = y0 + 0.64;
  // On a slope the wheels stand closer together, seen from above.
  const near = Math.max(0.5, cosine(c.pitch)), beside = Math.max(0.5, Math.abs(c.roll) < 1 ? cosine(c.roll) : 1);
  let grounded = false, cliff = 0;
  const wet = c.wet;
  for (let i = 0; i < 4; i++) {
    A[i] = (i < 2 ? s.base : -s.base) - ahead; Bs[i] = (i % 2 ? s.track : -s.track) - right;
    const fa = A[i] * near, fb = Bs[i] * beside, gx = nx - s1 * fa + c1 * fb, gz = nz - c1 * fa - s1 * fb;
    const reach = middle + A[i] * sp0 + Bs[i] * sr0;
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
      partly(v, W, x0, y0, z0, s0, c0, m);
      return finish(v, c, x0, y0, z0, x0 + freed.x, z0 + freed.z, 0, 0);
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
  // Wheels that spin take the engine with them, up to where it cuts out. Counted from the road alone they would run away.
  const spun = s.awd ? (tread[0] + tread[1] + tread[2] + tread[3]) / 4 : (tread[2] + tread[3]) / 2, spin = (Math.abs(spun) / s.radius) * gearRatio * (60 / TURN);
  const stall = s.red * 0.34, rpm = Math.max(stall, turns, spin), off = (rpm - s.best) / (s.red * 0.92), most2 = c.gear < 0 ? s.back : s.most;
  // The converter pulls harder while it slips. Near the top speed the foot comes off by itself.
  let pull = rpm > s.red * 1.04 ? 0 : s.torque * (1 - off * off) * (1 + 0.5 * (1 - Math.min(1, turns / stall))) * c.gas;
  pull *= clamp((most2 - fast) / 1.5, 0, 1) * (c.shift ? 0.1 : 1) * (v.health < 60 ? 0.6 : 1) * (c.gear < 0 ? BACKWARDS : 1) * (1 - help * HELP_GAS);
  const thrust = ((pull * gearRatio * 0.88) / s.radius) * (c.gear < 0 ? -1 : 1), engineBrake = c.gas > 0.05 ? 0 : (s.torque * 0.09 * gearRatio) / s.radius;
  // Straight ahead the foot gives what the tyres hold and little more, or on wet grass the car stands there with howling wheels. In a full
  // bend, with the handbrake or the tail out it does not: that is how one slides on purpose.
  const tame = hand || Math.abs(w) > Math.max(1, fast * 0.13) ? 0 : 1 - clamp((Math.abs(c.steer) - 0.5) / 0.3, 0, 1);
  const inertia = (m * 0.0065 + 3) * 1, geared = inertia + (s.torque * 0.00045 * gearRatio * gearRatio) / (s.radius * s.radius) / 2;

  // A little help that no real car gives: a spin dies down when nobody asks for it. More of it the farther the tail is out.
  const wide = fast + Math.abs(w) > 3 ? Math.min(1, (Math.abs(w) * 2.2) / (fast + Math.abs(w))) : 0, calm = 0.35 + (hand ? 0 : wide * (into ? 0.9 : 2.4));
  let slipping = 0;
  for (let k = 0; k < PARTS; k++) {
    const sp = sine(pitch), cp = cosine(pitch), sr = sine(roll), cr = cosine(roll), t = (k + 1) / PARTS;
    let Fu = 0, Fw = 0, Fy = 0, Mz = 0, Mp = 0, Mr = 0;
    // Springs first, both sides of an axle know of each other through the bar.
    for (let i = 0; i < 4; i++) {
      // From where the wheel has been to where the ground will be.
      if (!k) g0[i] = Math.min(g1[i] + 0.6, Math.max(g1[i] - 0.6, press[i] <= -0.499 ? g1[i] : press[i] + up + h + (A[i] * sp + (Bs[i] * sr - h * cr) * cp)));
      const at = g0[i] + (g1[i] - g0[i]) * t, now = at - up - h - (A[i] * sp + (Bs[i] * sr - h * cr) * cp);
      // Dampers hold back harder than they give way, and the rubber at the end of the way keeps most of what it takes.
      const rate = clamp((now - press[i]) / dt, -3, 3);
      load[i] = rate * D * (rate < 0 ? 1.35 : 0.8) + now * K + (i < 2 ? front0 : rear0) + (now > stop ? (now - stop) * K * (rate < 0 ? 1.5 : 8) : 0);
      press[i] = clamp(now, -0.5, 0.5);
    }
    if (cr > 0.4) {
      const f1 = (press[0] - press[1]) * bars * 1.25, f2 = (press[2] - press[3]) * bars * 0.75;
      if (load[0] > 0 && load[1] > 0) { load[0] += f1; load[1] -= f1; } else if (press[0] > -0.4 && press[1] > -0.4) { load[0] += load[0] > 0 ? f1 : 0; load[1] -= load[1] > 0 ? f1 : 0; }
      if (load[2] > 0 && load[3] > 0) { load[2] += f2; load[3] -= f2; } else if (press[2] > -0.4 && press[3] > -0.4) { load[2] += load[2] > 0 ? f2 : 0; load[3] -= load[3] > 0 ? f2 : 0; }
    }
    grounded = false; slipping = 0;
    for (let i = 0; i < 4; i++) {
      const front = i < 2, a = A[i], b = Bs[i] * cr + h * sr, driven = front ? s.awd * 0.5 : (1 - s.awd) * 0.5;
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
      const halt = (i === inside ? Math.max(c.brake, help * HELP_BRAKE) : c.brake) * most3 * FOOT + (hand && !front ? most3 * 2.5 : 0) + (driven && c.gas <= 0.05 ? engineBrake * driven : 0) + still[i] * N, take = (step * halt) / (1 + step * kx);
      turn = Math.abs(turn) <= take ? 0 : turn - (turn > 0 ? take : -take);
      tread[i] = turn;
      const Fa = kx * (turn - along), Fc = -ky * across, Ff = front ? Fa * cd - Fc * sd : Fa, Fr = front ? Fa * sd + Fc * cd : Fc;
      if (N > 0) { grounded = true; if (q > 1.15 && fast > 1.5) slipping = Math.floor(slipping) | (1 << i); }
      Fu += Ff - N * slopeF; Fw += Fr - N * slopeR; Fy += N;
      Mz += -a * Fr + b * Ff; Mp += a * N; Mr += b * N;
    }
    const air = s.drag * u * Math.abs(u);
    // The tyres pull at the road, a height below its centre: it squats, dives and leans.
    let Mu = Fu, Mw = Fw;
    // Past the lean of any ordinary bend it acts a little higher up, and so with a shorter arm: a slide on a flat road frightens and does
    // not turn a car over. Kerbs, ramps, ditches and blows still do.
    Mp += Mu * h * cr; Mr += Mw * h * cr * (1 - SHORT * clamp((Math.abs(roll) - 0.16) / 0.14, 0, 1));
    // The belly, and when it lies on its side or its roof, the edges of the body.
    if (under > up + s.belly - 0.02 || roll > 0.75 || roll < -0.75 || pitch > 0.35 || pitch < -0.35) {
      for (let j = 0; j < 9; j++) {
        const a = j === 8 ? 0 : (j < 4 ? s.long : -s.long) * 0.9 - ahead, b0 = j === 8 ? 0 : (j % 2 ? s.wide : -s.wide) * (j % 4 > 1 ? 0.82 : 1) - right, e = (j < 8 && j % 4 > 1 ? s.tall : s.belly) - h;
        const upright = b0 * sr + e * cr, lat = b0 * cr - e * sr, high = a * sp + upright * cp;
        const at = j === 8 ? under : ground + slopeF * a + slopeR * lat, deep = at - (up + h + high);
        if (deep <= 0) continue;
        const rate = vy + a * vp + lat * vr, N = clamp(deep * m * 260 - rate * m * 9, 0, m * G * 3), px = u + r * lat, pw = w - r * a, sl = Math.sqrt(px * px + pw * pw), drag = (N * 0.5) / Math.max(sl, 1.2);
        Fy += N; Fu -= drag * px; Fw -= drag * pw; Mz += a * drag * pw - lat * drag * px; Mp += a * N - drag * px * (h + high) * 0.3; Mr += lat * N - drag * pw * (up + h - at) * 0.5; grounded = true;
      }
    }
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
  // Never under the ground, whatever happened.
  if (up < under - 0.3) { up = under - 0.3; vy = Math.max(0, vy); }

  // ---- On its side or its roof. Whoever steers rocks it, and after a while it comes back by itself: nobody loses a mission to a ditch.
  if (Math.abs(roll) > 1 && u * u + w * w < 6) {
    c.over = Math.min(255, c.over + (x || y ? 3 : 1));
    if (c.over > 60) { vr += clamp(-roll * 2.6 - vr * 1.4, -6, 6) * STEP * 2.6; vy = Math.max(vy, Math.abs(roll) > 1.4 ? 1.2 : 0.3); r *= 0.9; }
  } else if (Math.abs(roll) < 0.6) c.over = 0;

  for (let i = 0; i < 4; i++) { c[TREAD[i]] = tread[i]; c[SPRING[i]] = press[i]; last.slipping[i] = Math.floor(slipping / (1 << i)) % 2; }
  // ---- What stands in the way
  v.speed = u; v.slip = w;
  body.x = cx; body.z = cz; body.yaw = yaw; body.turn = r;
  meet(v, s, W, x0 - s0 * ahead, z0 - c0 * ahead, yaw1 - r * STEP, up, cliff, impact, bump, shove);
  // A hard blow stops the wheels as well. Else they went on at the old speed and pushed the car along the wall without any gas.
  if (Math.abs(u - v.speed) > 3) for (const t of TREAD) c[t] = clamp(c[t], Math.min(0, v.speed), Math.max(0, v.speed));
  u = v.speed; w = v.slip; yaw = body.yaw;
  const water = W.waterHeight?.(body.x, body.z) ?? -Infinity;
  if (water > up + 0.65) { u *= 0.89; w *= 0.89; }
  c.yaw = yaw; c.yawRate = body.turn; c.pitch = pitch; c.pitchRate = vp; c.roll = roll; c.rollRate = vr; c.rise = vy;
  const sy = sine(yaw), cy = cosine(yaw), ex = body.x + sy * ahead, ez = body.z + cy * ahead;
  partly(v, W, ex, up, ez, sy, cy, m);
  finish(v, c, x0, y0, z0, ex + freed.x, ez + freed.z, u, w, up);
}

/** Centre of mass, heading and yaw rate while a step looks for its end. */
const body = { x: 0, z: 0, yaw: 0, turn: 0 };
const way = { x: 0, z: 0 };
/** Weight of a car that stands somewhere and has no kind of its own. */
const PARKED = 1500;
/** Of the speed at which two things meet, so much they have left when they part. */
const BOUNCE = 0.12, SCRAPE = 0.35;

/** Walls, parked cars and other cars. The front and the back of a car are a circle each, as wide as the car. */
function meet<T extends DrivingState>(v: T, s: CarSpec, W: VehicleWorld, oldX: number, oldZ: number, oldYaw: number, y: number, cliff: number, impact?: Impact<T>, bump?: (id: number, vx: number, vz: number, speed: number) => void, shove?: Shove) {
  const H = handling[v.kind], r = H.width, reach = Math.max(0, H.length - r), { mass: m, ahead, Iz } = all;
  if (c.bumpedFor > 0 && --c.bumpedFor === 0) c.bumped = 0;
  const lead = v.speed < 0 ? -1 : 1, moves = Math.abs(v.speed) + Math.abs(v.slip!) + Math.abs(body.turn) * reach;
  if (moves < 0.02) return;
  nose = sine(clamp(c.pitch, -1, 1)) * reach * 1.3; side = sine(clamp(c.roll, -1, 1)) * r;
  for (let n = 0; n < 2; n++) {
    const end = n ? -lead : lead, a = end * reach - ahead;
    // The other end only when it swings about.
    if (n && Math.abs(v.slip! - body.turn * a) < 0.8) break;
    let sy = sine(body.yaw), cy = cosine(body.yaw), x = body.x - sy * a, z = body.z - cy * a;
    const vw = v.slip! - body.turn * a, vx = -sy * v.speed + cy * vw, vz = -cy * v.speed - sy * vw, fast = Math.sqrt(vx * vx + vz * vz);
    let stopped = !!(cliff & (end > 0 ? 1 : 2)) || solid(W, x, y, z, r, a, sy, cy, end);
    if (stopped && !cliff && impact && n === 0 && Math.abs(v.speed) > 4) {
      impact(v, -sy, -cy, vx, vz);
      stopped = solid(W, x, y, z, r, a, sy, cy, end);
    }
    if (stopped) {
      // Where the wall is and which way it faces, asked from where this end was a moment ago.
      const so = sine(oldYaw), co = cosine(oldYaw), ox = oldX - so * a, oz = oldZ - co * a;
      if (n && solid(W, ox, y, oz, r, a, so, co, end)) continue;
      const mx = fast > 0.05 ? vx / fast : -sy * end, mz = fast > 0.05 ? vz / fast : -cy * end;
      facing(W, ox, y, oz, r, mx, mz);
      const blow = knock(v, way.x, way.z, a, ox, oz, r, oldYaw, m, Iz, 0, 0, 0);
      if (blow > 4) v.health = Math.max(0, v.health - blow * blow * s.tender);
      // On along the wall if there is room, else it stays where it is.
      const yaw = oldYaw + body.turn * STEP; sy = sine(yaw); cy = cosine(yaw);
      const px = oldX + (-sy * v.speed + cy * v.slip!) * STEP, pz = oldZ + (-cy * v.speed - sy * v.slip!) * STEP;
      x = px - sy * a; z = pz - cy * a;
      if (!cliff && !solid(W, x, y, z, r, a, sy, cy, end)) { body.x = px; body.z = pz; body.yaw = yaw; }
      else { body.x = oldX; body.z = oldZ; body.yaw = oldYaw; body.turn = 0; v.speed *= 0.5; v.slip! *= 0.3; }
      continue;
    }
    const id = W.parkedAt ? W.parkedAt(x, y, z, r) : -1;
    if (id >= 0 && c.bumped !== id + 1) {
      const it = W.lot?.bodies.get(id), hull = it?.hulls[0];
      if (it && hull) boxed(x, z, it.state.x, it.state.z, it.s, it.c, hull.width, hull.front, hull.back); else { way.x = -vx / (fast || 1); way.z = -vz / (fast || 1); }
      const slow = Math.abs(v.speed) < 3.5, before = v.speed, blow = knock(v, way.x, way.z, a, x, z, r, body.yaw, m, Iz, PARKED, 0, 0);
      if (blow > 0) {
        if (slow) {
          // In low gear a driver can keep nudging a wreck aside. At walking speed that is pressure and not thirty crashes a second.
          v.speed = before * 0.93;
          bump?.(id, vx * Math.min(2.5, 2.8 / Math.max(0.5, fast)), vz * Math.min(2.5, 2.8 / Math.max(0.5, fast)), 0);
        } else {
          const give = m / (m + PARKED), k = blow * give * (1 + BOUNCE);
          bump?.(id, vx * 0.25 * give - way.x * k, vz * 0.25 * give - way.z * k, Math.max(0, fast - 3.5));
          if (blow > 4) v.health = Math.max(0, v.health - (blow - 4) * 1.6 * (PARKED / (m + PARKED)) * 2);
          c.bumped = id + 1; c.bumpedFor = 10;
        }
      }
    }
    if (W.boats) for (const o of W.boats) {
      if (o.id === v.id || o.held !== undefined || o.kind === 'glassBoat' || o.kind === 'horse') continue;
      const dx = x - o.position[0], dz = z - o.position[2], O = handling[o.kind];
      if (dx * dx + dz * dz > (O.length + O.width + r) * (O.length + O.width + r) || Math.abs(o.position[1] - y) > 1.6) continue;
      // A car with tyres sends its heading and speed exactly. Its rotation and velocity are rounded more coarsely on the wire.
      const exact = o.chassis && hasTyres(o.kind) ? yawOf(o.chassis) : null;
      const os = exact === null ? 2 * o.rotation[1] * o.rotation[3] : sine(exact), oc = exact === null ? 1 - 2 * o.rotation[1] * o.rotation[1] : cosine(exact);
      if (!boxed(x, z, o.position[0], o.position[2], os, oc, O.width, -O.length, O.length, r)) continue;
      // With what it is owed already: else it would be hit again and again until it gets going.
      let ovx = o.velocity[0], ovz = o.velocity[2];
      if (exact !== null) { const [ou, ow] = afterwards(roundTo(o.driveSpeed ?? 0, STEPS), roundTo(o.slip ?? 0, STEPS), o.chassis); ovx = oc * ow - os * ou; ovz = -oc * ou - os * ow; }
      const M = heft(o), blow = knock(v, way.x, way.z, a, x, z, r, body.yaw, m, Iz, M, ovx, ovz);
      if (blow <= 0) continue;
      if (blow > 4) v.health = Math.max(0, v.health - blow * blow * s.tender * 0.5 * (M / (m + M)) * 2);
      const push = hit.push / M, lat = (x - way.x * r - o.position[0]) * way.z - (z - way.z * r - o.position[2]) * way.x;
      shove?.(o, -way.x * push, -way.z * push, (-lat * hit.push) / (M * O.length * O.length * 0.45), blow);
    }
  }
}
/** How much of a step goes into getting out of another car, metres at most and as a share of what is still in it, and what they may touch. */
const OUT = 0.12, EASES = 0.6, TOUCHING = 0.03;
/** So deep two cars nobody sits in may stand in each other: a mission has put them there. */
const PLACED = 0.2;
export const freed = { x: 0, z: 0 };
/**
 * A blow changes how fast two cars go, and not where they are: whoever kept his foot down stood two metres deep in the other one, and both
 * stayed there after everybody had got out. So whoever is in another car goes out of it by the shortest way, the lighter one more of it,
 * unless a wall is there. Two horses do the same; a horse and a car are sim/horse-car.ts. Into `freed`, metres. The other one does its own part when its turn comes.
 */
export function partly(v: DrivingState, W: VehicleWorld, x: number, y: number, z: number, sy: number, cy: number, m: number) {
  freed.x = freed.z = 0;
  if (!W.boats) return;
  const H = handling[v.kind];
  for (const o of W.boats) {
    if (o.id === v.id || o.held !== undefined || o.kind === 'glassBoat' || (o.kind === 'horse') !== (v.kind === 'horse')) continue;
    // Whoever a mission sends along a way of its own follows that and nothing else. The empty car in front of it gives way.
    const empty = !v.occupants.length && !o.occupants.length, comes = empty && !!(o as { route?: unknown }).route;
    if (empty && (v as { route?: unknown }).route) continue;
    const O = handling[o.kind], dx = x + freed.x - o.position[0], dz = z + freed.z - o.position[2], near = H.length + H.width + O.length + O.width;
    if (dx * dx + dz * dz > near * near || Math.abs(o.position[1] - y) > 1.6) continue;
    const exact = o.chassis && hasTyres(o.kind) ? yawOf(o.chassis) : null;
    const os = exact === null ? 2 * o.rotation[1] * o.rotation[3] : sine(exact), oc = exact === null ? 1 - 2 * o.rotation[1] * o.rotation[1] : cosine(exact);
    // Two boxes seen from above: the side on which they are the least in each other.
    const turned = Math.abs(sy * os + cy * oc), aside = Math.abs(cy * os - sy * oc);
    let deep = 99, nx = 0, nz = 0;
    for (let k = 0; k < 4; k++) {
      const ax = k === 0 ? sy : k === 1 ? cy : k === 2 ? os : oc, az = k === 0 ? cy : k === 1 ? -sy : k === 2 ? oc : -os, along = k % 2 === 0;
      const mine = k < 2 ? (along ? H.length : H.width) : along ? H.length * turned + H.width * aside : H.length * aside + H.width * turned;
      const his = k > 1 ? (along ? O.length : O.width) : along ? O.length * turned + O.width * aside : O.length * aside + O.width * turned;
      const far = dx * ax + dz * az, over = mine + his - Math.abs(far);
      if (over < deep) { deep = over; nx = far < 0 ? -ax : ax; nz = far < 0 ? -az : az; }
      if (over <= 0) break;
    }
    if (deep <= (empty && !comes ? PLACED : TOUCHING)) continue;
    const M = heft(o), step = Math.min(OUT, deep * EASES * (comes ? 1 : Math.min(1, (1.4 * M) / (m + M)))), X = x + freed.x + nx * step, Z = z + freed.z + nz * step, reach = Math.max(0, H.length - H.width);
    let free = true;
    for (let k = -1; k < 2 && free; k++) if (W.blocked?.(X - sy * reach * k, y, Z - cy * reach * k, H.width, 1.5, true)) free = false;
    if (free) { freed.x += nx * step; freed.z += nz * step; }
  }
}
const hit = { push: 0 };
/** How much higher the nose is than the middle, and the right edge. */
let nose = 0, side = 0;
/** Is there anything here that does not give way? */
function solid(W: VehicleWorld, x: number, y: number, z: number, r: number, a: number, sy: number, cy: number, end: number) {
  if (W.blocked?.(x, y, z, r, 1.5, true)) return true;
  // At the height of the bumper, which has gone up with the wheels if it is on a ramp.
  if (W.course) for (let k = -0.7; k < 1; k += 0.7) if (W.course.overlap(x - sy * end * 0.3 * Math.abs(a) + cy * k * r, y + 0.34 + Math.max(0, nose * end) + Math.max(0, side * k), z - cy * end * 0.3 * Math.abs(a) - sy * k * r, 0.3, 1.2) > 0.05) return true;
  return false;
}
/** Which way the wall faces that somebody has run into who went along mx, mz. */
function facing(W: VehicleWorld, x: number, y: number, z: number, r: number, mx: number, mz: number) {
  way.x = -mx; way.z = -mz;
  let near = r + 1.4;
  // A trunk is round: it throws him off to the side on which he meets it.
  const t = W.trees;
  if (t && t.nearest(x, y, z, near) >= 0 && t.nx * mx + t.nz * mz < -0.05) { near = Math.max(0.01, t.distance); way.x = t.nx; way.z = t.nz; }
  if (!W.ray || !W.normal) return;
  for (let k = 0; k < 5; k++) for (let e = 0.55; e < 1.4; e += 0.7) {
    // Ahead, half left, half right, left, right.
    const co = k === 0 ? 1 : k < 3 ? 0.7071 : 0.1736, si = k === 0 ? 0 : (k % 2 ? 1 : -1) * (k < 3 ? 0.7071 : 0.9848);
    const dx = mx * co - mz * si, dz = mz * co + mx * si;
    if (W.ray(x, y + e, z, dx, 0, dz, near) < 0 || W.distance! < 0.01 || W.distance! >= near) continue;
    const nx = W.normal[0], nz = W.normal[2], l = Math.sqrt(nx * nx + nz * nz);
    // Only what he runs towards can have stopped him.
    if (l < 0.5 || nx * mx + nz * mz > -0.05 * l) continue;
    near = W.distance!; way.x = nx / l; way.z = nz / l;
  }
}
/** Nearest point of a box to a circle: the way out of it. False if they are apart by more than `r`. */
function boxed(x: number, z: number, bx: number, bz: number, s: number, co: number, wide: number, front: number, back: number, r = 99) {
  const dx = x - bx, dz = z - bz, u = dx * co - dz * s, t = dx * s + dz * co, pu = clamp(u, -wide, wide), pt = clamp(t, front, back);
  let eu = u - pu, et = t - pt, l = Math.sqrt(eu * eu + et * et);
  if (l > r) return false;
  if (l < 0.001) {
    // Inside: out by the shortest way.
    const side = wide - Math.abs(u), end = Math.min(t - front, back - t);
    if (side < end) { eu = u < 0 ? -1 : 1; et = 0; } else { eu = 0; et = t - front < back - t ? -1 : 1; }
    l = 1;
  }
  eu /= l; et /= l;
  way.x = eu * co + et * s; way.z = -eu * s + et * co;
  return true;
}
/**
 * A blow against the end of the car that is `a` ahead of its centre of mass and at x, z, from something that faces nx, nz. Changes how
 * it goes and turns, and says how fast they met. `M` is the weight of the other one, 0 for a wall, `ox, oz` how fast that one goes.
 */
function knock(v: DrivingState, nx: number, nz: number, a: number, x: number, z: number, r: number, yaw: number, m: number, Iz: number, M: number, ox: number, oz: number) {
  const sy = sine(yaw), cy = cosine(yaw), nf = -sy * nx - cy * nz, ns = cy * nx - sy * nz, tf = -ns, ts = nf;
  // Where they touch, seen from the centre of mass.
  const pa = a - nf * r, pb = -ns * r, vf = v.speed + body.turn * pb + sy * ox + cy * oz, vs = v.slip! - body.turn * pa - cy * ox + sy * oz;
  const into = -(vf * nf + vs * ns);
  hit.push = 0;
  if (into <= 0) return 0;
  const arm = pb * nf - pa * ns, armT = pb * tf - pa * ts, other = M ? 1.3 / M : 0;
  const push = ((1 + BOUNCE) * into) / (1 / m + (arm * arm) / Iz + other);
  const along = vf * tf + vs * ts, rub = clamp(-along / (1 / m + (armT * armT) / Iz + other), -push * SCRAPE, push * SCRAPE);
  v.speed += (push * nf + rub * tf) / m; v.slip = v.slip! + (push * ns + rub * ts) / m;
  body.turn = clamp(body.turn + (push * arm + rub * armT) / Iz, -4, 4);
  hit.push = push;
  return into;
}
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
