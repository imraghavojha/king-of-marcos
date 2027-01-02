import { manned } from '../shared/solid.ts';
import { bumpParked } from './parked-combat.ts';
import { bump } from './cars.ts';
import { Button as B, type InputFrame, type PlayerState, type Vec3, type VehicleId } from '../shared/types.ts';
import { CARS } from '../shared/car-specs.ts';
import { gait, REEL } from '../shared/gait.ts';
import { freePosition, strike } from '../shared/movement.ts';
import { AFT, BESIDE, CATCH, doorsOf, floorAt, hasDoor, holds, isAboard, onFoot, ROLLS, sits, THERE, TIGHT, toSeat, walkToDoor } from '../shared/boards.ts';
import { AFLOAT, floorOf, handling, hull, integrateVehicle, outline, rainOf, reach, shapeOf, vehicleHeight, withinVehicle } from '../shared/vehicle.ts';
export { handling } from '../shared/vehicle.ts';
import { unit, dist, type Car } from './state.ts';
import type { Game } from './index.ts';
import { carryDeck } from './water.ts';
import { wound } from './combat.ts';
import { ram } from './ram.ts';
import { tip } from './stage-set.ts';
import { rolled, runaway } from './truck.ts';
import { halt, hasTyres, heft, shoved, slowed, willGo } from '../shared/car.ts';
import { UNITS } from '../shared/constants.ts';
import { FIELDS } from '../shared/car-grid.ts';
import { ownTick } from './own-tick.ts';
import { broken, leaveSeat, punctures, riders } from './bed.ts';
import { rises, tumbles, type Ram } from './tumble.ts';
import { behindDoor, jumpsOff, RUNS } from './felled.ts';

const field = (which: string) => FIELDS.findIndex(([name]) => name === which);
/** What a man or a beast weighs with everything he wears, kg. Everybody else 85. */
const WEIGHT: Partial<Record<(typeof UNITS)[number], number>> = { manAtArms: 105, knight: 130, sergeant: 110, pavise: 115, cavalry: 620, dog: 35 };
const weights = UNITS.map((u) => WEIGHT[u] ?? 85);
/** He does not only have to be set in motion, he goes under the bumper too. */
const UNDER = 1.35;
const WET = field('wet'), CARGO = field('cargo');
/**
 * What a mission does with a car that no player drives: its keys, and rain and cargo if they are not to be those of the world. Only the
 * host moves such a car, so nobody else has to know.
 */
export const hands = new WeakMap<Car, { frame?: InputFrame; wet?: number; cargo?: number }>();

export function addVehicle(g: Game, kind: VehicleId, at: Vec3, yaw = 0, tag?: string, dismounting?: number) {
  g.s.vehicles.push({
    id: g.s.vehicles.length,
    kind,
    tag,
    position: [...at],
    yaw,
    speed: 0,
    steer: 0,
    wheelSpin: 0,
    velocity: [0, 0, 0],
    rotation: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)],
    health: handling[kind].hp,
    occupants: [],
  });
  clearFootprint(g, g.s.vehicles[g.s.vehicles.length - 1], dismounting);
}

// Spawn and dismount can make a previously open footprint solid beneath
// an idle soldier. A stationary actor has no blocked movement to trigger recovery.
function clearFootprint(g: Game, v: Game['s']['vehicles'][number], dismounting?: number) {
  if (v.kind === 'glassBoat' || v.occupants.length) return;
  const a = g.s.army,
    b = a.view;
  for (let i = 0; i < b.count; i++) {
    // A rider coming off this very horse already has a swept path to the ground.
    if (v.kind === 'horse' && i === dismounting) continue;
    if (
      !a.hp[i] ||
      a.deck[i] ||
      b.y[i] + 1.66 <= v.position[1] ||
      b.y[i] >= v.position[1] + vehicleHeight[v.kind] ||
      !withinVehicle(v, b.x[i], b.z[i], 0.28)
    )
      continue;
    const spot: Vec3 = [b.x[i], b.y[i], b.z[i]];
    if (freePosition(g.world, spot, 0.28, 1.66)) {
      b.x[i] = spot[0];
      b.y[i] = spot[1];
      b.z[i] = spot[2];
      a.paths.delete(i);
      a.detour[i] = a.climb[i] = 0;
    }
  }
}
/**
 * Something solid between him and the car: on the way to its middle, and on the way to the side he stands at as well. Asked for the middle alone, a
 * parked car that a crash had pushed into it stood before every door, and with nothing else to drive nobody got on (mission 11, for ever).
 */
function outOfReach(g: Game, p: PlayerState, v: Car) {
  const [x, y, z] = [p.position[0], p.position[1] + 1, p.position[2]],
    [vx, vy, vz] = [v.position[0], v.position[1] + 1, v.position[2]];
  if (!g.world.covered(x, y, z, vx, vy, vz)) return false;
  const o = outline[v.kind],
    s = Math.sin(v.yaw),
    c = Math.cos(v.yaw),
    side = Math.max(-o.wide, Math.min(o.wide, (x - vx) * c - (z - vz) * s)),
    end = Math.max(-o.front, Math.min(o.back, (x - vx) * s + (z - vz) * c));
  return g.world.covered(x, y, z, vx + side * c + end * s, floorOf(v, x, z) + 1, vz - side * s + end * c);
}
/** `withinVehicle` says no to every boat, because one stands on its deck. From the bank its bow and stern are as good as its side. */
function besideHull(v: Car, p: PlayerState, r: number) {
  if (v.kind !== 'glassBoat') return withinVehicle(v, p.position[0], p.position[2], r);
  const [x, , z] = hull(v, p.position);
  return Math.hypot(p.position[0] - x, p.position[2] - z) < r;
}
/** As high as the deck of this boat: on it, or on a jetty beside it. */
const onTop = (v: Car, p: PlayerState) => p.position[1] > v.position[1] + 0.3;
/** The vehicle he can get into from here, the nearest one. */
function inReach(g: Game, p: PlayerState, only?: Car): Car | undefined {
  if (p.vehicle !== null || !p.health) return;
  let best = Infinity, selected: Car | undefined;
  for (const v of g.s.vehicles) {
    if (only && v !== only) continue;
    const h = handling[v.kind],
      d = dist(p.position, v.position);
    if (
      v.held === undefined &&
      // A mission says anew every tick that nobody gets into this one now. Then nobody is offered to either.
      !(g.s.counters['shut/' + v.id] >= g.s.time) &&
      v.health > 0 &&
      v.occupants.length < h.seats &&
      // Nobody jumps from the road into one that drives past. Whoever stands on it does not have to, and the one that rolls off without a driver is meant to be caught.
      (Math.hypot(v.velocity[0], v.velocity[2]) <= CATCH || !!v.runaway || withinVehicle(v, p.position[0], p.position[2], 0.1)) &&
      (d < (outline[v.kind].wide + 2.1) ** 2 ||
        (Math.abs(p.position[1] - floorOf(v, p.position[0], p.position[2])) < 1.55 && besideHull(v, p, 1.6))) &&
      d < best &&
      !outOfReach(g, p, v)
    ) {
      selected = v;
      best = d;
    }
  }
  return selected;
}
/** Somebody stands before his place on a boat: from so far he takes it all the same, metres. */
const BESIDE_IT = 1;
/** Steps after which he gives it up. On the deck of a boat they begin anew: from behind her he swam to her side and stopped half way to the wheel. */
const GIVES_UP = 180;
/**
 * The use key beside a vehicle. He walks round it to the door of his seat, or to the one on the other side if that is nearer or his own is blocked, and
 * gets in there. True if there is something to get into.
 */
export function board(g: Game, p: PlayerState, apply = true, only?: Car) {
  const v = inReach(g, p, only);
  if (!v || !apply) return !!v && hasWay(g, p, v);
  if (!startWalk(g, p, v)) { if (!hasWay(g, p, v)) return false; getIn(g, p, v); }
  return true;
}
/** Into a boat the way leads over its side. Under its hull and beside one that glides past there is none: there the key took him to the helm in one tick. A mission that seats somebody asks enter(). */
const hasWay = (g: Game, p: PlayerState, v: Car) => v.kind !== 'glassBoat' || onTop(v, p) || !!walkToDoor(g.world, p, v);
/** Only the walk can begin in the middle of a batch of late steps, never a seat change. */
export function startWalk(g: Game, p: PlayerState, v: Car) {
  const route = walkToDoor(g.world, p, v);
  if (!route) return false;
  p.boards = route;
  g.s.counters[`boards/${p.id}`] = g.s.time;
  return true;
}
function getIn(g: Game, p: PlayerState, v: Car) {
  const first = !v.occupants.length;
  if (!enter(g, p, true, v)) return;
  if (first && Math.hypot(v.velocity[0], v.velocity[2]) <= ROLLS && v.kind !== 'glassBoat') v.settles = sits(v.kind);
}
/** After his step. Whoever turns away, wants his hands or is hit lets it be. */
export function boarding(g: Game, p: PlayerState, f: InputFrame, pressed: number) {
  const b = p.boards!, v = g.s.vehicles[b.car], since = g.s.time - (g.s.counters[`boards/${p.id}`] ?? 0), key = `boards/${p.id}/far`, came = `boards/${p.id}/way`;
  const stops = () => { delete p.boards; for (const k of [`boards/${p.id}`, key, came, deck]) delete g.s.counters[k]; };
  const aboard = v?.kind === 'glassBoat' && isAboard(p, v), deck = `boards/${p.id}/deck`;
  if (!v || !(v.health > 0) || p.health <= 0 || p.vehicle !== null || p.stunt || p.floored || (p.swimming && v.kind !== 'glassBoat') || p.hooked !== undefined || p.carrying || p.dragging !== undefined ||
    v.occupants.length >= handling[v.kind].seats || v.held !== undefined || (!aboard && Math.hypot(v.velocity[0], v.velocity[2]) > CATCH + 1) || since - (g.s.counters[deck] ?? 0) > GIVES_UP ||
    // Another press of the same key comes from impatience and is no change of mind: that he walks away is one.
    pressed & (B.jump | B.crouch | B.fire | B.aim | B.melee | B.throwItem)) return stops();
  const { x, z, far } = aboard ? toSeat(p, v) : onFoot(v, b, p.position[0], p.position[2]);
  // Over the side: from here the way is another one, and it begins when he has come down from the rail.
  if (aboard && !g.s.counters[deck]) { delete g.s.counters[key]; if (p.deck === v.id) g.s.counters[deck] = since; }
  if (v.kind === 'glassBoat' && p.motion?.ticks && p.motion.action === 'climb') return;
  if (v.kind === 'glassBoat' ? aboard && far < THERE : far < holds(v.kind) + Math.hypot(v.velocity[0], v.velocity[2]) * 0.1) { stops(); getIn(g, p, v); return; }
  const s = Math.sin(f.yaw), c = Math.cos(f.yaw), wx = f.moveX * c - f.moveY * s, wz = -f.moveX * s - f.moveY * c;
  // The key he came with is still down for a while, and it points at the car. Any other that leads away from the door is a change of mind.
  const asks = Math.hypot(wx, wz) > 0.5;
  if (since <= 5) g.s.counters[came] = asks ? Math.atan2(wx, wz) : 9;
  // Into a boat W means "go": he presses it while he still walks to her wheel, and the view has turned astern by then. He walked overboard. On her deck his legs know the way. On the way
  // to her side back and aside are a change of mind, and so is W for whoever swam past her with it all the time and still does.
  else if (asks && !(v.kind === 'glassBoat' && aboard) && wx * (x - p.position[0]) + wz * (z - p.position[2]) < 0) {
    const first = g.s.counters[came] ?? 9, off = Math.atan2(wx, wz) - first, goes = v.kind === 'glassBoat' && f.moveY > 0.5 && Math.abs(f.moveX) < 0.5;
    const turned = first > 8 || Math.cos(off) < 0.6;
    if (turned ? !goes : !aboard && wx * (v.position[0] - p.position[0]) + wz * (v.position[2] - p.position[2]) < 0) return stops();
  }
  // Something stands in the way round it. From here he gets in as well as he can.
  if (aboard ? g.s.counters[deck] && (since - g.s.counters[deck]) % 10 === 9 : since % 10 === 9) { const was = g.s.counters[key] ?? Infinity;
    // Further than before: a friend has sat down where he was going, and his way is to another place now.
    if (was - far < 0.15 && far < was + 0.5) { stops(); if ((v.kind !== 'glassBoat' || (aboard && far < BESIDE_IT)) && inReach(g, p, v)) getIn(g, p, v); return; } g.s.counters[key] = far; }
}
export function enter(g: Game, p: PlayerState, apply = true, only?: Car) {
  const v = inReach(g, p, only), selected = v ? v.id : -1;
  if (selected < 0) return false;
  if (apply) {
    p.vehicle = selected;
    g.s.vehicles[p.vehicle].occupants.push(p.id);
    delete g.s.vehicles[p.vehicle].fell;
    if (g.s.vehicles[p.vehicle].runaway) {
      delete g.s.vehicles[p.vehicle].runaway;
      p.holding ??= 'brick';
    }
    // A vault target is in world space. It cannot survive boarding or the
    // last step of a climb would snap a departing passenger back across town.
    if (p.motion) {
      p.motion.action = '';
      p.motion.ticks = p.motion.grace = p.motion.buffered = 0;
      delete p.motion.leavingLadder;
      delete p.motion.pressing;
    }
    p.stance = 'driving';
    delete p.deck;
    p.swimming = false;
  }
  return true;
}
function onBoat(v: Car, p: PlayerState, seat: number) {
  const [x, z] = AFT[seat] ?? AFT[0], c = Math.cos(v.yaw), s = Math.sin(v.yaw);
  p.position[0] = v.position[0] + x * c + z * s;
  p.position[1] = v.position[1] + 0.45;
  p.position[2] = v.position[2] + z * c - x * s;
}

/**
 * Where he stands when he has got out: at his own door. All seats had one place, left of the middle, and four who got out stood in each other.
 * If somebody is there already, or a wall, a parked car or a drop, he takes the next door, on his own side first. Any place without a wall is
 * the last way out, as it always was, but for whoever only wants to (`asks`): he stays where he sits. Null: there is none.
 */
function beside(g: Game, p: PlayerState, v: Car, seat: number, asks = false): Vec3 | null {
  const h = handling[v.kind], W = g.world, sin = Math.sin(v.yaw), cos = Math.cos(v.yaw), [vx, vy, vz] = v.position;
  // His own door first, or a step further along, then the one on the other side.
  const more = v.kind === 'bus' ? [0, 0.7, -0.7] : h.length > 1.3 ? [0, -0.8, 0.8, -1.6] : [0, -0.7], ways: (readonly [number, number])[] = [];
  const doors = [...doorsOf(v.kind, seat)], looks = Math.sin(p.yaw - v.yaw);
  // Out of a saddle he comes down on the side he is seen from. On the other one the horse stood between him and the lens.
  if ((v.kind === 'horse' || v.kind === 'dirtBike') && Math.abs(looks) > 0.3) doors.sort((a, b) => (b[0] - a[0]) * looks);
  for (const [side, fore] of doors) for (const off of more) ways.push([side, fore + off]);
  // A bus that lies against something on that side lets them out on the other, by the window of the driver.
  if (v.kind === 'bus') for (const fore of [4.4, 0]) ways.push([-1, fore]);
  const o = shapeOf(v), at = (side: number, fore: number, out = BESIDE): Vec3 => {
    const x = vx + side * (o.wide + out) * cos - fore * sin, z = vz - side * (o.wide + out) * sin - fore * cos;
    return [x, floorAt(W, v, x, z, fore, 1.2, 0.41), z];
  };
  const { view: b, hp } = g.s.army;
  const taken = ([x, y, z]: Vec3) => {
    for (const q of g.s.players) if (q !== p && q.vehicle === null && q.stance !== 'dead' && Math.abs(q.position[1] - y) < 1.2 && Math.hypot(q.position[0] - x, q.position[2] - z) < 0.6) return true;
    for (const o of g.s.vehicles) if (o !== v && Math.abs(o.position[1] - y) < 2 && withinVehicle(o, x, z, 0.31)) return true;
    for (let i = 0; i < b.count; i++) if (hp[i] > 0 && Math.abs(b.y[i] - y) < 1.2 && Math.abs(b.x[i] - x) < 0.5 && Math.abs(b.z[i] - z) < 0.5) return true;
    return false;
  };
  const free = (to: Vec3, fore: number) => { const [x, y, z] = to; return y > -Infinity && !W.blocked(x, y, z, 0.31, 1.75) && !W.covered(vx - fore * sin, vy + 1, vz - fore * cos, x, y + 1, z) && !taken(to); };
  for (const [side, fore] of ways) { const to = at(side, fore); if (free(to, fore)) return to; }
  // Between two walls he goes sideways, and if there is no room at any door he climbs out over an end of it, while it stands.
  for (const [side, fore] of ways) { const to = at(side, fore, TIGHT); if (free(to, fore)) return to; }
  if (Math.abs(v.speed) < 1) for (const fore of [-o.back - TIGHT, o.front + TIGHT]) { const to = at(0, fore); if (free(to, fore)) return to; }
  // Never inside it and never through a wall: then he is on its roof.
  const roof = vy + vehicleHeight[v.kind];
  if (v.kind !== 'horse' && v.kind !== 'dirtBike' && !W.blocked(vx, roof + 0.03, vz, 0.31, 1.2)) return [vx, roof, vz];
  if (asks && v.health > 0) return null;
  // Never to the other side of a wall. Off a bike with one on every side he stood behind it.
  for (const [side, fore] of ways) { const to = at(side, fore); if (to[1] > -Infinity && !W.blocked(...to, 0.31, 1.75) && !W.covered(vx - fore * sin, vy + 1, vz - fore * cos, to[0], to[1] + 1, to[2])) return to; }
  return null;
}
/** What a bike with its rider, 200 kg, has left of its speed after a man on foot, and after a horse with somebody on it: by their weight. It went through cavalry and lost 8 km/h, and what throws its
 * rider off (bed.ts) asks how much it has lost. */
const ON_FOOT = 0.8, HORSED = 0.26;
/** Metres a second at which he can still put a bike on its stand as he gets off, and from which a blow knocks one off it. */
const STANDS_BY = 1.5;
/** Ticks until he goes, where he goes so fast that he rolls (RUNS): he was outside, upright beside a shut door, in the next picture, and it opened behind him.
 * The door moves from the tick of the key on, so he is seen to obey at once (boarding.ts opens it and draws the jump). */
const OPENS = 8;
/** He presses the key where he sits. */
export function getsOut(g: Game, p: PlayerState) {
  if (p.vehicle === null || p.leaves) return;
  const v = g.s.vehicles[p.vehicle], seat = v.occupants.indexOf(p.id);
  if (!hasDoor(v.kind, seat) || !v.health || !gait.on || Math.hypot(v.velocity[0], v.velocity[2]) <= RUNS) return exit(g, p, true);
  if (!beside(g, p, v, seat, true)) return;
  p.leaves = true;
  g.s.counters[`leaves/${p.id}`] = g.s.time + OPENS;
}
/** And then he goes, whatever has become of the car meanwhile. */
export function leaving(g: Game, p: PlayerState) {
  if (!p.leaves || g.s.time < g.s.counters[`leaves/${p.id}`]) return;
  delete p.leaves;
  delete g.s.counters[`leaves/${p.id}`];
  exit(g, p, true);
}
export function exit(g: Game, p: PlayerState, voluntary = false) {
  if (p.leaves) { delete p.leaves; delete g.s.counters[`leaves/${p.id}`]; }
  if (p.vehicle === null) return;
  const v = g.s.vehicles[p.vehicle],
    h = handling[v.kind];
  const index = v.occupants.indexOf(p.id),
    { moves } = g.s.kit[g.s.players.indexOf(p)] ?? {},
    place = () => beside(g, p, v, Math.max(0, index), voluntary);
  // Walls on every side: he can only drive out.
  if (voluntary && v.health > 0 && v.kind !== 'glassBoat' && !place()) return;
  if (index === 0 && moves) v.owes = moves.length;
  if (index >= 0) {
    leaveSeat(v, index);
    v.occupants.splice(index, 1);
    // On its stand it stands only if he has put it there. It stayed upright by itself at 70 km/h, without the rider it had thrown.
    if (v.kind === 'dirtBike' && !v.occupants.length && (!voluntary || Math.hypot(v.velocity[0], v.velocity[2]) > STANDS_BY)) v.fell = true;
    if (!index) delete v.settles;
  }
  clearFootprint(g, v);
  if (v.kind === 'glassBoat' && v.health) {
    onBoat(v, p, index);
    p.deck = v.id;
    p.vehicle = null;
    p.stance = 'stand';
    p.velocity = [0, 0, 0];
    return;
  }
  // Once more, now that whoever stood in it has made room.
  const ground = place();
  p.position = ground ?? p.position;
  p.vehicle = null;
  p.stance = 'stand';
  p.velocity = [0, 0, 0];
  // Getting out at speed takes a few steps along the road. Let the ordinary
  // mover brake or steer each one, with the same walls and footing as a run.
  // A forced ejection supplies its own impulse.
  if (voluntary && ground && gait.on) {
    const [x, , z] = v.velocity, speed = Math.hypot(x, z);
    if (speed > RUNS) jumpsOff(g, p, v, x, z, hasDoor(v.kind, index));
    else if (speed > 1) {
      const keep = Math.min(1, 10 / speed), c = Math.cos(v.yaw), s = Math.sin(v.yaw);
      // It rolls backwards, and its open door comes after him: his steps lead away from it.
      const clear = behindDoor(v, x, z, hasDoor(v.kind, index)) * (Math.sign((ground[0] - v.position[0]) * c - (ground[2] - v.position[2]) * s) || 1);
      strike(p, x * keep + c * clear, z * keep - s * clear, 0, Math.min(REEL.steps, Math.max(clear ? 12 : 0, Math.ceil(speed * 2))));
    }
  }
  // It does not run over whoever has just got out of it.
  g.s.counters[`car/left/${p.id}`] = g.s.time;
}
function patrol(g: Game, v: Game['s']['vehicles'][number]) {
  if (!v.route?.length || !v.health) return null;
  let j = v.waypoint ?? 0;
  if (dist(v.position, v.route[j]) < 6) j = v.waypoint = (j + 1) % v.route.length;
  const at = v.route[j],
    heading = Math.atan2(v.position[0] - at[0], v.position[2] - at[2]);
  const error = Math.atan2(Math.sin(v.yaw - heading), Math.cos(v.yaw - heading));
  const f = g.autoDrive, tyres = hasTyres(v.kind);
  f.moveX = Math.min(1, Math.max(-1, error * 2));
  f.moveY = v.speed < (Math.abs(error) > 1 ? (tyres ? 4 : 1.6) : (v.cruise ?? 2.5)) ? 1 : 0;
  // A corner tighter than the wheels turn: whoever drives for a living pulls the handbrake.
  f.buttons = tyres && Math.abs(error) > 0.6 && v.speed > 4 ? B.crouch : 0;
  if (tyres) {
    const { counters, time } = g.s, waits = `car/waits/${v.id}`;
    // Once it brakes for him it goes on braking, and does not pump.
    if (!inTheWay(g, v, counters[waits] === undefined ? 0 : 3)) delete counters[waits];
    else {
      // Three seconds of patience. Then it creeps on, and that slowly it pushes him aside and does him no harm (cars.ts): nobody who has
      // gone to make tea holds up a mission. Never into reverse because of it.
      const creeps = time - (counters[waits] ??= time) > 90 + STOPS;
      f.moveY = creeps ? (v.speed < 1.2 ? 0.4 : v.speed > 2 ? -1 : 0) : v.speed > 0.7 ? -1 : 0;
    }
    if (counters[waits] === undefined) backs(g, v, error);
  }
  return f;
}
/** Ticks at a standstill with the foot down after which something is in the way for good, and how long one backs away from it at most. */
const STUCK = 18, BACKS = 80;
/**
 * No car turns on the spot. Where the road is too narrow to come round in one go, or its nose stands against something, it backs with the wheel over the other way
 * until it points about where it wants to go, or until it touches something behind it, and tries again.
 */
function backs(g: Game, v: Car, error: number) {
  const { counters, time } = g.s, f = g.autoDrive, still = `car/still/${v.id}`, from = `car/backs/${v.id}`;
  if (counters[from] === undefined) {
    if (f.moveY <= 0 || Math.abs(v.speed) > 0.35) { delete counters[still]; return; }
    if (time - (counters[still] ??= time) < STUCK) return;
    delete counters[still];
    counters[from] = time;
  }
  const since = time - counters[from];
  if (since > BACKS || (since > 12 && Math.abs(error) < 0.5) || (since > STUCK && v.speed > -0.2)) { delete counters[from]; return; }
  f.moveX = -Math.sign(error) * Math.min(1, Math.abs(error) * 2);
  f.moveY = v.speed > -2.6 ? -1 : 0;
  f.buttons = 0;
}
// ---- A car and people. The car's side is here: it is never inside a person, pays for him, and says so. The body's side reads carMeets()
// at the end of the tick, and it alone moves people, throws them and hurts players.
export interface CarMeets {
  /** One of the two: a player by id, or a soldier by his place in the army. */
  player?: number; soldier?: number;
  car: number;
  /** How fast it comes at him, m/s. His own way in the same direction is taken off. */
  speed: number;
  /** Where the car goes, length one. */
  dir: [x: number, z: number];
  /** On his body, in the world. */
  at: Vec3;
  side: 'front' | 'back' | 'left' | 'right';
  /** Metres before the middle of the car. */
  along: number;
  /** He was not touched in the tick before. */
  first: boolean;
}
const told = new WeakMap<Game, CarMeets[]>();
/** Everybody a car touches in this tick, new in every tick. With cars on tyres (`?car=2`) cars.ts finds them itself, and this is empty. */
export const carMeets = (g: Game): readonly CarMeets[] => told.get(g) ?? [];
/** From here on he is thrown, 15 km/h. Slower he is pushed. */
export const THROWS = 15 / 3.6;
/** Slower than this a car meets nobody: he walks into it, not it into him. */
const MEETS = 0.3, BODY = 0.31,
  /** Held by somebody, it goes on pressing with a walking pace. Without that nobody would push him, and both would stand there for ever. */
  PRESSES = 1.2,
  /** Ticks after getting out in which the car does not touch him. */
  LEFT = 21;
/** What a person costs a car that throws him, as it always was with soldiers. */
const costs1 = (kind: VehicleId) => (kind === 'bus' ? 0.979 : kind === 'pickup' || kind === 'suburban' ? 0.925 : 0.875);
/** Somebody or something else has him, or no car gets at him there. */
function apart(g: Game, p: PlayerState) {
  return p.vehicle !== null || p.stance === 'dead' || p.stance === 'mantle' || p.deck !== undefined || p.draggedBy !== undefined || p.hooked !== undefined || p.swimming ||
    (!!p.stunt && p.stunt.kind !== 'skid') || g.s.time - (g.s.counters[`car/left/${p.id}`] ?? -LEFT) < LEFT;
}
/** Where he touches the car that came from `was`, or null. Whoever it has jumped over in one tick, on a bad line, counts as met with its front. */
function touch(v: Car, x: number, z: number, was: Vec3) {
  const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), ox = x - v.position[0], oz = z - v.position[2], along = ox * fx + oz * fz, side = oz * fx - ox * fz;
  const went = (v.position[0] - was[0]) * fx + (v.position[2] - was[2]) * fz, way = went < 0 ? -1 : 1, front = reach(v.kind, way) + BODY - along * way, flank = outline[v.kind].wide + BODY - Math.abs(side), tail = -reach(v.kind, -way) - BODY;
  if (flank <= 0 || front <= 0 || along * way + Math.abs(went) < tail) return null;
  const before = front - Math.abs(went), head = before < 0.12 || front < flank;
  // Behind its tail only if it has just come over him.
  if (along * way < tail && before >= 0.12) return null;
  return { along, side, head, way, front, first: before < -1e-4 || (!head && flank < 0.2) };
}
/** Tells it, takes off what he costs, and sets the car back to where it only touches whoever is not thrown. */
function meetPeople(g: Game, v: Car, was: Vec3) {
  const s = g.s, p = v.position, list = told.get(g)!, [vx, , vz] = v.velocity, fast = Math.hypot(vx, vz);
  if (fast < MEETS || v.kind === 'glassBoat' || hasTyres(v.kind)) return;
  const dir: [number, number] = [vx / fast, vz / fast];
  let back = 0, keeps = 1, holds = false;
  const meet = (who: { player: number } | { soldier: number }, x: number, y: number, z: number, own: number, lies: boolean, stops: boolean) => {
    if (y > p[1] + vehicleHeight[v.kind] - 0.35 || y < p[1] - 1.2) return;
    const t = touch(v, x, z, was);
    if (!t) return;
    const speed = fast - own, fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), to = t.head ? [-fx * t.way, -fz * t.way] : [fz * Math.sign(t.side), -fx * Math.sign(t.side)];
    if (speed <= 0 && !t.head) return;
    list.push({ ...who, car: v.id, speed: Math.max(0, speed), dir, at: [x + to[0] * BODY, y + (lies ? 0.2 : 0.8), z + to[1] * BODY], side: t.head ? (t.way > 0 ? 'front' : 'back') : t.side > 0 ? 'right' : 'left', along: t.along, first: t.first });
    if (!stops || !t.head) return;
    // Whoever lies there already, or flies, is not a wall.
    if (lies) { if (t.first) keeps *= 0.94; return; }
    // Thrown, he is ahead of it in the next tick. If he is not, because a wall is behind him, that tick stops it.
    if (t.first && speed >= THROWS) {
      // Once for each throw, also if it catches up with him before he is out of its way.
      const paid = `car/paid/${(who as { player: number }).player}`;
      if (s.time - (s.counters[paid] ?? -LEFT) >= LEFT) { keeps *= costs1(v.kind); s.counters[paid] = s.time; }
      return;
    }
    // He has just stumbled before it and gets off to the side (cars.ts): that stops no car, unless there is no way out for him.
    if ('player' in who && speed >= THROWS && s.time - (s.counters[`car/hit/${who.player}`] ?? -LEFT) < LEFT && (s.bumps.find((b) => b[0] === v.id)?.[1] ?? 0) < 1) return;
    back = Math.max(back, t.front);
    holds ||= !t.first;
  };
  if (!s.softCars) for (const q of s.players) if (!apart(g, q)) meet({ player: q.id }, q.position[0], q.position[1], q.position[2], q.velocity[0] * dir[0] + q.velocity[2] * dir[1], !!q.floored || q.stance === 'downed' || q.stance === 'air', true);
  // Soldiers only for a car that a player drives. Those of the missions go on through their own men as before.
  if (v.occupants.length) {
    const a = s.army, b = a.view, far = (reach(v.kind, -1) + 3) ** 2;
    for (let i = 0; i < b.count; i++) if (a.hp[i] > 0 && !a.drag[i] && !a.deck[i] && !a.thrown[i] && (b.x[i] - p[0]) ** 2 + (b.z[i] - p[2]) ** 2 < far) meet({ soldier: i }, b.x[i], b.y[i], b.z[i], a.vx[i] * dir[0] + a.vz[i] * dir[1], a.stun[i] > 0, false);
  }
  if (back > 0) {
    // Never farther than it has come in this tick: it gives way to nobody, it only does not go on.
    const wx = p[0] - was[0], wz = p[2] - was[2], went = Math.hypot(wx, wz), k = went > 0 ? Math.min(1, back / went) : 0;
    p[0] -= wx * k; p[2] -= wz * k;
    // He was against it already and has not made room: only as fast as he goes.
    if (holds) { const goes = Math.max(PRESSES, went * (1 - k) * 30); if (goes < Math.abs(v.speed)) v.speed = Math.sign(v.speed) * goes; }
  }
  v.speed *= keeps;
}
/** Ticks it takes to come to a stand. */
const STOPS = 45;
/** Is one of the enemy's men in it, or on it? */
function theirs(g: Game, v: Car) {
  const { hp, view: b } = g.s.army;
  for (let i = 0; i < b.count; i++) if (hp[i] && Math.abs(b.y[i] - v.position[1]) < 2 && withinVehicle(v, b.x[i], b.z[i], 0)) return true;
  return false;
}
/** A player on foot ahead, so near that whoever sits at the wheel has to brake now to stand in front of him. The other side does not brake for you. */
function inTheWay(g: Game, v: Car, more: number) {
  if (g.s.softCars) return false;
  const sin = Math.sin(v.yaw), cos = Math.cos(v.yaw), fast = Math.max(0, v.speed), room = reach(v.kind, 1) + 2 + fast * 0.4 + (fast * fast) / 11 + more;
  for (const p of g.s.players) {
    if (p.vehicle !== null || p.stance === 'dead' || p.deck !== undefined) continue;
    const x = p.position[0] - v.position[0], z = p.position[2] - v.position[2], ahead = -x * sin - z * cos;
    if (ahead > 0 && ahead < room && Math.abs(x * cos - z * sin) < outline[v.kind].wide + 0.45 && Math.abs(p.position[1] - v.position[1]) < 2) return !theirs(g, v);
  }
  return false;
}
export function drive(g: Game) {
  const s = g.s,
    a = s.army,
    b = a.view,
    W = g.world;
  punctures(g);
  told.set(g, []);
  W.rain = rainOf(s.weather);
  for (const v of s.vehicles) {
    if (v.held !== undefined) continue;
    if (v.occupants.length || v.route?.length) delete v.parks;
    if (v.fell && v.kind === 'horse') rises(g, v);
    if (W.course) {
      // Into the depths with it.
      if (W.course.def.pit !== undefined && v.position[1] < W.course.def.pit) v.health = 0;
    }
    const h = handling[v.kind],
      p = v.position,
      boat = v.kind === 'glassBoat';
    const oldX = p[0],
      oldZ = p[2],
      oldYaw = v.yaw;
    const driver = g.playerIndex(v.occupants[0]),
      self = runaway(g, v),
      // As on foot: none while the driver's line is stuck, and all of them when it comes free.
      alone = self ?? (driver < 0 ? (hands.get(v)?.frame ?? patrol(g, v)) : s.kit[driver].frame),
      steps = (!self && driver >= 0 && s.kit[driver].moves) || Array.from({ length: driver < 0 ? (v.owes ?? 1) : 1 }, () => alone),
      before = hasTyres(v.kind) ? willGo(v)[0] : v.speed,
      was: Vec3 = [...v.velocity];
    delete v.owes;
    // Somebody on foot was in the way in the last tick. cars.ts says which share that costs. Whoever is wedged in front of it stops it.
    const met = hasTyres(v.kind) ? bump(g, v) : 0;
    if (met >= 1) halt(v); else if (met > 0) slowed(v, 1 - met);
    if (v.chassis) burden(g, v, v.chassis);
    let crash: Ram | undefined;
    steps.forEach((step) => {
    // Counted like the steps of whoever drives.
    if (W.course) v.clock = ownTick(v.clock, s.time, W.course, p);
    integrateVehicle(
      v,
      step,
      W,
      (body, _dx, _dz, vx, vz, panels) => ram(W, body, panels, (j, force) => breaks(g, j, force, [vx, 2, vz], hasTyres(v.kind), p)),
      (id, vx, vz, speed) => {
        // A glancing hit pushes the wreck off the road instead of dragging it
        // indefinitely straight ahead of the bumper.
        const car = W.lot!.bodies.get(id)!.state;
        const side = ((car.z - p[2]) * vx - (car.x - p[0]) * vz) / Math.max(0.1, Math.hypot(vx, vz));
        const push = Math.max(-0.85, Math.min(0.85, side * 0.75));
        bumpParked(g, id, vx - vz * push, vz + vx * push, speed);
      },
      (other, dvx, dvz, turn, blow) => struck(g, other as Car, dvx, dvz, turn, blow),
      driver >= 0 && !self,
      (soldier, x, z) => { if (x * x + z * z > (crash ? crash.x * crash.x + crash.z * crash.z : 1)) crash = { soldier, x, z }; },
    );
    });
    const dx = -Math.sin(v.yaw),
      dz = -Math.cos(v.yaw);
    if (boat) carryDeck(g, v, oldX, oldZ, oldYaw);
    meetPeople(g, v, [oldX, 0, oldZ]);

    let load = 0;
    for (let i = 0; i < b.count; i++)
      if (a.drag[i] === v.id + 1) {
        const side = a.dragSide[i],
          fore = (reach(v.kind, v.speed) + 0.15) * Math.sign(v.speed) - 0.25 * load;
        const tx = p[0] + dx * fore - dz * side,
          tz = p[2] + dz * fore + dx * side;
        if (!a.dragTime[i]-- || Math.abs(v.speed) < 2 || W.blocked(tx, p[1], tz, 0.24, 0.6, true)) {
          a.drag[i] = a.dragTime[i] = 0;
          a.pile[i] = 90;
          continue;
        }
        b.x[i] = tx;
        b.z[i] = tz;
        b.y[i] = p[1] + Math.min(0.42, 0.085 * load++);
      }
    const tyres = hasTyres(v.kind), mass = tyres ? heft(v) : boat ? AFLOAT : 1;
    // Whoever is dragged along scrapes over the road: six tenths of his weight.
    if (tyres || boat) v.speed -= Math.sign(v.speed) * Math.min(Math.abs(v.speed), (load * 85 * 0.6 * 9.81 * steps.length) / mass / 30);
    else v.speed *= Math.max(0.9, 1 - 0.006 * load);

    // A car that slides sideways sweeps up as much as one that drives.
    const [go, over] = tyres ? willGo(v) : [v.speed, 0];
    // How fast it will be when they have all had their share, and that share. With tyres it takes it over a few steps.
    let pace = go, aside = over, keeps = 1;
    const costs = (left: number) => { pace *= left; aside *= left; keeps *= left; };
    if (Math.abs(pace) + Math.abs(aside) > 3) {
      s.noise = Math.max(s.noise, Math.abs(pace) * 2);
      for (let i = 0; i < b.count; i++) {
        if (a.drag[i] || a.deck[i] || a.stun[i] || (!a.hp[i] && !a.pile[i]) || Math.abs(b.y[i] - p[1]) > 1.8) continue;
        const u = b.x[i] - p[0],
          t = b.z[i] - p[2];
        if (Math.abs(u * dz - t * dx) > outline[v.kind].wide + 0.32 || Math.abs(u * dx + t * dz) > reach(v.kind, u * dx + t * dz) + 0.35) continue;
        if (b.unit[i] === unit.spearman && Math.cos(b.yaw[i] - v.yaw) * Math.sign(pace) < -0.3) {
          // It nearly stops the car, and that is the end of the spear and of whoever leaned on it. Otherwise the same man
          // would stop it again with every start, until it is a wreck.
          const speed = pace;
          if (tyres) costs(Math.min(1, 4 / Math.abs(speed))); else pace = Math.sign(speed) * 4;
          v.health = Math.max(0, v.health - 55);
          if (a.hp[i]) {
            g.events.push({ type: 'mission', id: g.mission.id, phase: 'spear/breaks', at: [b.x[i], b.y[i] + 1, b.z[i]] });
            wound(g, i, 999, [dx * speed * 0.6, 3, dz * speed * 0.6], 'vehicle');
          } else a.pile[i] = 0;
          break;
        }
        if (!a.hp[i]) {
          costs(tyres || boat ? mass / (mass + 60) : 0.94);
          a.pile[i] = 0;
          continue;
        }
        if (b.unit[i] === unit.pavise && b.shield[i]) {
          costs(tyres || boat ? mass / (mass + 700) : 0.68);
          v.health = Math.max(0, v.health - 28);
          b.shield[i] = 0;
          b.flags[i] &= ~1;
        }
        const speed = pace, hard = aside ? Math.hypot(speed, aside) : Math.abs(speed);
        wound(g, i, hard * 11, [dx * speed - dz * aside, hard * 0.58, dz * speed + dx * aside], 'vehicle', { at: [b.x[i] - dx * Math.sign(speed) * BODY, b.y[i] + 0.8, b.z[i] - dz * Math.sign(speed) * BODY] });
        if (!a.hp[i]) {
          a.pile[i] = 90;
          if (Math.abs(u * dz - t * dx) < h.width * 0.74 && load < 5) {
            a.drag[i] = v.id + 1;
            a.dragTime[i] = 10 + (b.look[i] % 18);
            a.dragSide[i] = t * dx - u * dz;
            load++;
          }
        }
        // A boat of four tons lost an eighth of its way with every man under its bow.
        if (tyres || boat) costs(mass / (mass + weights[b.unit[i]] * UNDER));
        else pace *= v.kind === 'dirtBike' ? (b.flags[i] & 8 ? HORSED : ON_FOOT) : v.kind === 'bus' ? 0.979 : v.kind === 'pickup' || v.kind === 'suburban' ? 0.925 : 0.875;
        if (Math.abs(pace) + Math.abs(aside) < 3) break;
      }
    }
    if (!tyres) v.speed = pace; else if (keeps < 1) slowed(v, keeps);
    if (v.runaway || s.tanks.length) rolled(g, v, before, tyres ? willGo(v)[0] : v.speed);
    v.driveSpeed = v.speed;
    if (crash) tumbles(g, v, crash, was);
    riders(g, v, was, steps.length);
    if (!v.health) broken(g, v, was);
    for (let j = v.occupants.length - 1; j >= 0; j--) {
      const rider = s.players[g.playerIndex(v.occupants[j])];
      if (!rider) continue;
      const seat = CARS[v.kind]?.seats[j], side = seat ? seat[1] : h.width * (j % 2 ? 1 : -1) * 0.48,
        fore = seat ? seat[0] : j > 1 ? -0.7 : 0.4;
      if (boat) onBoat(v, rider, j);
      else {
        rider.position[0] = p[0] - dz * side + dx * fore;
        rider.position[2] = p[2] + dx * side + dz * fore;
        rider.position[1] = p[1] + 0.15;
      }
      for (let k = 0; k < 3; k++) rider.velocity[k] = v.velocity[k];
    }
  }
}

/** Rain on the road, and tanks on the bed. Written between two steps, the driver's own machine hears of it with the next answer. */
function burden(g: Game, v: Car, chassis: number[]) {
  const own = hands.get(v), w = g.s.weather, rain = own?.wet ?? rainOf(w);
  const wet = Math.round(rain * 15);
  // A road gets wet in half a minute and not at once.
  if (chassis[WET] !== wet && (own || g.s.time % 60 === 0)) chassis[WET] += own ? wet - chassis[WET] : Math.sign(wet - chassis[WET]);
  let kg = own?.cargo ?? 0;
  for (const tank of g.s.tanks) if (tank.on === v.id) kg += 35;
  chassis[CARGO] = Math.min(255, Math.round(kg / 25));
}

/** Another car has run into this one. Along and across are its own. */
function struck(g: Game, v: Car, dvx: number, dvz: number, turn: number, blow: number) {
  const dx = -Math.sin(v.yaw), dz = -Math.cos(v.yaw);
  if (!v.occupants.length && !v.route?.length && Math.hypot(v.velocity[0], v.velocity[2]) < 1) v.parks = true;
  if (v.kind === 'dirtBike' && !v.occupants.length && !v.route?.length && blow > STANDS_BY) v.fell = true;
  // Its driver's own machine knows nothing of the other one, so it comes in over a few steps.
  if (hasTyres(v.kind)) shoved(v, dvx * dx + dvz * dz, dvz * dx - dvx * dz, Math.max(-3, Math.min(3, turn)));
  else {
    v.speed = v.driveSpeed = v.speed + dvx * dx + dvz * dz;
    v.slip = (v.slip ?? 0) + dvz * dx - dvx * dz;
    v.yaw += Math.max(-0.12, Math.min(0.12, turn * 0.08));
    // Whoever is hit next in this tick meets it as fast as it goes now.
    v.velocity[0] += dvx; v.velocity[2] += dvz;
    // A blow alone wrecks nobody's car.
    if (blow > 4) v.health = Math.max(Math.min(v.health, 1), v.health - (blow - 4) * 0.85);
    return;
  }
  if (blow > 4) v.health = Math.max(0, v.health - blow * blow * 0.18);
}

/** A window whose wall is gone is coming down already and takes no more damage, but it is solid until it lies there. A car does not wait
 * for that, and its driver's own machine does not either. */
function breaks(g: Game, j: number, force: number, impulse: Vec3, through: boolean, at: Readonly<Vec3>) {
  const W = g.world, own = W.boxes[W.boxes[j].owner].panel.furnishing ? W.boxes[j].owner : j, hp = W.hp[own];
  if (W.boxes[own].panel.tips) return through && tip(g, own, impulse[0], impulse[2], [at[0], at[2]]);
  if (W.damage(g, j, force, impulse, W.boxes[j].panel.center)) return true;
  if (!through || !(hp > 0) || W.hp[own] !== hp || force < hp) return false;
  W.settle(g, W.boxes[own].b, [W.boxes[own].id], g.random());
  return true;
}

export function parkedFootprints(g: Game) {
  for (const p of g.s.players) {
    const list = p.parked;
    let n = 0;
    if (p.vehicle === null)
      for (const v of g.s.vehicles) {
        if (v.kind === 'glassBoat' || manned(v) || dist(p.position, v.position) > 144) continue;
        const bodies = (p.parked ??= []);
        const box = (bodies[n] ??= { kind: v.kind, position: v.position, rotation: v.rotation });
        box.kind = v.kind;
        box.position = v.position;
        box.rotation = v.rotation;
        n++;
      }
    if (list) list.length = n;
  }
}
