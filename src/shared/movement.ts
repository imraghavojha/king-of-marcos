import { chest, outOfHull, stepUnder, stillUnder, TALL } from './under.ts';
import { borne, fall, G, hurl, jerked, OFF_FEET, pull as takes, rises, struck, taken, topple } from './bodies.ts';
import { drop, grab, stepStunt, swept } from './stunts.ts';
import { overSide, toDoor } from './boards.ts';
import { toThing } from './nears.ts';
import { vehicleHeight, withinVehicle } from './vehicle.ts';
import { ANIMS, TICK_DT as dt, UNITS } from './constants.ts';
import { drive, facing, gait, PACE, packRode, packWish, REEL, reel, reeling, stagger, steepness } from './gait.ts';
import { Button as B, type InputFrame, type PlayerState, type Snapshot, type Vec3 } from './types.ts';
import { CHEST, CLIMB, edge, over, STEP, VAULT } from './over.ts';

export interface MovementWorld {
  railTop?(x: number, y: number, z: number, height: number): number;
  /** Pieces that move, lips and lines. */
  course?: import('./course.ts').Course;
  groundHeight(x: number, z: number, maxY: number, sceneryOnly?: boolean): number;
  parkedAt?(x: number, y: number, z: number, r: number): number;
  blocked?(x: number, y: number, z: number, radius: number, height: number, sceneryOnly?: boolean): boolean;
  /** The same without trees. Nobody ducks for a trunk that stands at a slant, he stops at it. */
  hangs?(x: number, y: number, z: number, radius: number, height: number): boolean;
  vehicleTop?(x: number, z: number, limit: number, radius?: number): number;
  ladderAt?(x: number, y: number, z: number): { foot: Vec3; height: number; face?: number } | undefined;
  /** With y the water at that height, which can stand lower in a pocket of air. See dive.ts. */
  waterHeight?(x: number, z: number, y?: number): number;
  swimDepth?(x: number, z: number): number;
  deckAt?(x: number, y: number, z: number): number;
  deckHeight?(id: number): number;
  /** Whether he is over the boards of that boat, however high. */
  overDeck?(id: number, x: number, z: number): boolean;
  deckSpeed?(id: number): Readonly<Vec3> | undefined;
  climbExit?(x: number, y: number, z: number, dx: number, dz: number): Vec3 | undefined;
  missingRoof?(x: number, y: number, z: number): boolean;
  wavePush?(x: number, y: number, z: number): number;
  /** What he lies on, for how it rubs. */
  surfaceBelow?(x: number, y: number, z: number): import('./types.ts').SurfaceId | undefined;
  people?: Snapshot['people'];
  soldiers?: Snapshot['soldiers'];
  /** Only steer round friends when everyone shares the same clock. */
  steerCrew?: boolean;
  /** The same ground for somebody who walks on it at this tick, with the engine's answers (src/physics/walker.ts). Plain test grounds have none. */
  walk?(p: PlayerState): MovementWorld;
  /** One step over the ground, along whatever is in the way. The answer is only good until the next question. */
  slide?(p: PlayerState, dx: number, dz: number, r: number, h: number): Slid;
  /** The shortest way out of what somebody here would be in. */
  push?(x: number, y: number, z: number, r: number, h: number): readonly [number, number, number] | null;
  /** Whether nothing stands between two places. */
  reaches?(x: number, y: number, z: number, X: number, Y: number, Z: number, r: number, h: number): boolean;
  /** All vehicles that somebody can get into, by number. */
  boats?: readonly import('./types.ts').VehicleState[];
  /** Whoever falls out of a saddle is not held by what he sat on: that one is no wall for him during this step. Null: for everybody again. */
  lets?(p: Pick<PlayerState, 'floored' | 'position'> | null): void;
  /** Everybody who plays. */
  crew?: readonly Pick<PlayerState, 'id' | 'position' | 'velocity' | 'health' | 'vehicle' | 'stunt'>[];
  ladder?(x: number, y: number, z: number): boolean;
}
/** Where a step has led, which way the walls face that stopped it, and whether something that moves or turns on hinges was among them, or somebody. */
export interface Slid { x: number; z: number; walls: [number, number][]; holds: boolean; people: boolean }
export interface Motion {
  buttons: number;
  ticks: number;
  cooldown: number;
  grace: number;
  buffered: number;
  leavingLadder?: boolean;
  pressing?: number;
  /** Where he wants to go and how fast, two whole numbers in one, see `wished` in gait.ts. For the body that is drawn: it starts and stops with him and not after him. */
  wish?: number;
  /** Steps in which he still staggers from a blow. His keys count for little meanwhile. Set by `strike`. */
  thrown?: number;
  /** Ticks in which his own jump still has its own arc. Everybody who falls otherwise, or longer, falls like all things do. */
  leap?: number;
  /** The speed over the ground that a floor gave him as he left it, packed: in the air he keeps it, and what he does himself comes on top. */
  rode?: number;
  action: 'gap' | 'roll' | 'vault' | 'climb' | 'ladder' | 'slide' | 'dive' | '';
  x: number;
  y: number;
  z: number;
}
/**
 * Somebody else moves him: he is dragged, hangs on a hookman's rope or from a hand, or is carried. His own machine cannot know what
 * the other one does. So online it shows him as it shows a friend, and the server does not wait for his line.
 */
export const inOtherHands = (p: Pick<PlayerState, 'draggedBy' | 'hooked' | 'stunt'>) =>
  p.draggedBy !== undefined || p.hooked !== undefined || p.stunt?.kind === 'held' || p.stunt?.kind === 'lift' || p.stunt?.kind === 'carried';
/** A blow, a blast or something heavy sends him that way, metres per second. He staggers about a tenth of a second's worth of it. With `reels`
 * he keeps his feet and catches himself within so many steps, see REEL in gait.ts. */
export function strike(p: PlayerState, vx: number, vz: number, up = 0, reels = 0) {
  p.velocity[0] = vx;
  p.velocity[2] = vz;
  if (up) p.velocity[1] = up;
  if (gait.on) (p.motion ??= newMotion()).thrown = reels ? REEL.mark + Math.min(REEL.steps, reels) : 11;
}
/** Metres per second of somebody who has no reason to hurry. */
export const STROLL = 1.5;
/** Metres per second backwards with a friend by the collar. */
export const HAUL = 1.6;
/** How fast something heavy moves with so many hands on it. */
export const pull = (hands = 1) => HAUL * (hands > 2 ? 2.1 : hands > 1 ? 1.75 : 1);
/** What a crowd leaves of somebody's speed. */
export const PRESSED = [1, 0.55, 0.16, 0];
export function crowdLeaves(crush: number, x: number, z: number) {
  const sector = Math.round(Math.atan2(x, z) / (Math.PI / 4)) & 7;
  return PRESSED[(crush >> (sector * 2)) & 3];
}
export const flatWorld: MovementWorld = { groundHeight: () => 0 };
/** What pulls him down in a jump of his own, m/s², and for how many ticks: one on the flat takes that long. */
export const JUMPS = 18, LEAPS = 21;
/** How fast a floor may go from him, m/s, that his legs still run along with when he comes down on it. */
const LEGS = 6;
/** The way back from packRode() in gait.ts. */
const rodeX = (r: number) => ((r >> 12) - 2048) / 64, rodeZ = (r: number) => ((r & 4095) - 2048) / 64;
export const newMotion = (): Motion => ({
  buttons: 0,
  ticks: 0,
  cooldown: 0,
  grace: 0,
  buffered: 0,
  action: '',
  x: 0,
  y: 0,
  z: 0,
});

export function eyeHeight(p: PlayerState) {
  if (p.under) return 0.72;
  switch (p.stance) {
    case 'slide':
    case 'dive':
    case 'downed':
      return 0.72;
    case 'crouch':
      return 1.13;
    case 'dead':
      return 0.22;
    default:
      return 1.59;
  }
}

const spokes = Array.from({ length: 32 }, (_, j) => [Math.cos((j * Math.PI) / 16), Math.sin((j * Math.PI) / 16)]);
const rings = [0.04, 0.09, 0.17, 0.27, 0.39, 0.54, 0.72, 0.95, 1.23, 1.54, 1.9, 2.3, 2.8, 3.4, 4.2, 5.2, 6.5, 8];
/** Half the width of a crack his boots go over: opposite sides, along four lines. */
const CRACK = 0.12, ACROSS = [[CRACK, 0], [0, CRACK], [CRACK * 0.71, CRACK * 0.71], [CRACK * 0.71, -CRACK * 0.71]] as const;
export function support(w: MovementWorld, x: number, z: number, limit: number) {
  let h = w.groundHeight(x, z, limit);
  // Where two blocks of a grandstand meet at an angle there is a slit of some centimetres between their floors, and a point falls through it
  // (Mission 4, eight metres). With floor to the left and to the right of a crack narrower than a foot he stands on it.
  if (h < limit - 1.5) for (const [a, b] of ACROSS) {
    const one = w.groundHeight(x + a, z + b, limit);
    if (one < limit - 1) continue;
    const other = w.groundHeight(x - a, z - b, limit);
    if (other < limit - 1) continue;
    h = Math.min(one, other);
    break;
  }
  return w.vehicleTop ? Math.max(h, w.vehicleTop(x, z, limit)) : h;
}

/** Maximum correction per tick, including rounding to the network grid. */
const SQUIRMS = 0.0398;
/** Recover from an overlap caused by a moving object, spawn or correction.
 * Test the current storey first. Refine the first clear ring so a grazing
 * overlap moves by millimetres instead of a whole grid cell.
 * `lift` is how far up the way out may lead. */
export function freePosition(w: MovementWorld, pos: Vec3, r: number, height: number, lift = 0.85) {
  if (!w.blocked || !w.blocked(pos[0], pos[1], pos[2], r, height)) return false;
  const [x, y, z] = pos;
  const step = Math.min(STEP, lift);
  const out = w.push?.(x, y, z, r, height);
  if (out) {
    const X = x + out[0], Y = y + out[1], Z = z + out[2], h = Math.max(Y, support(w, X, Z, y + step));
    if (h - y <= step && !w.blocked(X, h, Z, r, height)) { pos[0] = X; pos[1] = h; pos[2] = Z; return true; }
  }
  let best = Infinity,
    bx = x,
    by = y,
    bz = z;
  const up = support(w, x, z, y + lift);
  if (up > y && up <= y + lift && !w.blocked(x, up, z, r, height)) {
    best = (up - y) ** 2;
    by = up;
  }
  let previous = 0;
  for (const radius of rings) {
    if (previous * previous >= best) break;
    for (const [dx, dz] of spokes) {
      let lo = previous,
        hi = radius;
      let X = x + dx * hi,
        Z = z + dz * hi,
        Y = Math.max(y, support(w, X, Z, y + step));
      if (Y - y > step || w.blocked(X, Y, Z, r + 0.003, height)) continue;
      for (let k = 0; k < 6; k++) {
        const mid = (lo + hi) * 0.5,
          u = x + dx * mid,
          v = z + dz * mid,
          h = Math.max(y, support(w, u, v, y + step));
        if (h - y > step || w.blocked(u, h, v, r + 0.003, height)) lo = mid;
        else {
          hi = mid;
          X = u;
          Y = h;
          Z = v;
        }
      }
      let score = hi * hi + (Y - y) ** 2;
      // Behind a wall is only better than in it.
      if (score < best && w.reaches?.(x, y, z, X, Y, Z, r, height) === false) score += 100;
      if (score < best) {
        best = score;
        bx = X;
        by = Y;
        bz = Z;
      }
    }
    previous = radius;
  }
  if (!Number.isFinite(best)) return false;
  pos[0] = bx;
  pos[1] = by;
  pos[2] = bz;
  return true;
}

/** Fractions of a metre, and of a metre per second, in which a player's place and speed are counted. */
export const GRID = 4096;
const grid = (v: number) => Math.round(v * GRID) / GRID;
/**
 * Whether somebody slips through a door or catches on its frame is decided by less than a millimetre. So the server and his own
 * machine must count with the same numbers to the last digit, and those are the ones that fit on the wire exactly.
 */
export function onGrid(p: PlayerState) {
  for (let i = 0; i < 3; i++) {
    // Height is rounded up. A quarter of a millimetre under a floor is under it, for whoever asks who stands there.
    p.position[i] = i === 1 ? Math.ceil(p.position[i] * GRID - 1e-4) / GRID + 0 : grid(p.position[i]);
    p.velocity[i] = grid(p.velocity[i]);
  }
  const m = p.motion, { stunt } = p;
  if (m && (m.x || m.y || m.z)) {
    m.x = grid(m.x);
    m.y = grid(m.y);
    m.z = grid(m.z);
  }
  if (stunt) {
    stunt.u = grid(stunt.u);
    stunt.face = grid(stunt.face);
  }
}

/** On a ladder: he takes the rungs by himself with so much air under him, hangs so near to their middle, comes there so fast, pushes himself
 * off so fast, keeps so far below somebody's shoes and waits so many ticks for him. */
const LADDER = { drop: 1.2, near: 0.12, ease: 1.2, kick: 2.4, gap: 1.85, waits: 45, climbs: 3.3, slides: 6.4, lets: 16, brakes: 22 };
/** Nobody climbs into the one above him or down onto the one below: he goes as fast as that one does. Whoever only hangs there is passed after a while. */
function waitsOn(p: PlayerState, m: Motion, w: MovementWorld) {
  const [x, y, z] = p.position, v = p.velocity;
  let near = false;
  const behind = (X: number, Y: number, Z: number, up: number, first: boolean) => {
    if (Math.abs(X - x) > 0.45 || Math.abs(Z - z) > 0.45 || Math.abs(Y - y) >= LADDER.gap) return;
    if (v[1] > 0 ? Y < y - 0.01 || (Y < y + 0.01 && !first) : Y > y - 0.01) return;
    near = true;
    if (m.y < LADDER.waits) v[1] = v[1] > 0 ? Math.min(v[1], Math.max(0, up)) : Math.max(v[1], Math.min(0, up));
  };
  if (!v[1]) return;
  if (w.crew) for (const o of w.crew) if (o.id !== p.id && o.health > 0 && o.vehicle === null) behind(...o.position, o.velocity[1], o.id < p.id);
  const b = w.soldiers;
  if (b) for (let i = 0; i < b.count; i++) {
    if (b.flags[i] & 8) continue;
    const stance = ANIMS[b.anim[i]];
    if (stance !== 'death' && stance !== 'knockdown') behind(b.x[i], b.y[i], b.z[i], 0, true);
  }
  if (!near) m.y = 0;
  else if (!v[1] && m.y < LADDER.waits) m.y++;
}
/** Every 15 degrees, as sine and cosine. */
const ROUND = Array.from({ length: 24 }, (_, k) => [Math.sin((k * Math.PI) / 12), Math.cos((k * Math.PI) / 12)] as [number, number]);
/** Where he can stand beside the end of a ladder: the nearest place, and of those as near the one he goes for. The height is the one he crosses the edge at. */
function ladderOff(w: MovementWorld, [x, y, z]: Vec3, dx: number, dz: number): Vec3 | undefined {
  let best = Infinity, found: Vec3 | undefined;
  for (const [a, b] of ROUND)
    for (let r = 0.4; r < 1.95; r += 0.15) {
      const score = r - 0.7 * (a * dx + b * dz);
      if (score >= best) break;
      const X = x + a * r, Z = z + b * r, h = support(w, X, Z, y + 0.8);
      if (h < y - 1.45 || w.blocked?.(X, h, Z, 0.33, 1.75)) continue;
      // The end of a broken beam carries a foot, and with the next step he is down the hole again.
      const carries = (f: number, g: number) => support(w, X + (a * f - b * g) * 0.3, Z + (b * f + a * g) * 0.3, y + 0.8) >= y - 1.45;
      if (!carries(1, 0) || !carries(0, 0.8) || !carries(0, -0.8)) continue;
      const over = Math.max(y, h);
      let high: number | undefined;
      for (const up of [0, 0.4, 0.8]) {
        let clear = !w.blocked?.(x, over + up, z, 0.31, 1.29);
        for (let k = 1; clear && k <= 8; k++) clear = !w.blocked?.(x + (a * r * k) / 8, over + up, z + (b * r * k) / 8, 0.31, 1.75);
        if (clear) { high = over + up; break; }
      }
      if (high === undefined) continue;
      best = score;
      found = [X, high, Z];
      break;
    }
  return found;
}

/** One 30 Hz step. Omit out for pure prediction. The sim may reuse its state as out. */
export function stepMovement(state: PlayerState, input: InputFrame, world: MovementWorld = flatWorld, out?: PlayerState): PlayerState {
  world.lets?.(state);
  const p = walk(state, state.boards ? toDoor(state, input, world.boats) : state.nears ? toThing(state, input, world) : input, world, out);
  world.lets?.(null);
  // Whoever wants to go somewhere is on his way, even if his legs have only just begun.
  if (world.crew && world.steerCrew === false) giveWay(p, world);
  else if (world.crew && Math.abs(input.moveX) + Math.abs(input.moveY) < 0.1) makeRoom(p, world);
  onGrid(p);
  return p;
}
/** Poses in which somebody sits: 1 sit, 2 eat, 6 spectate. Metres from his hips to the middle between knee and shoe, and half as wide as his two legs are together. */
const SITS = new Set([1, 2, 6]), LAP = 0.38, SHINS = 0.2;
/** What two people need between their middles where one goes past the other, and past a pair of knees besides the width of the legs. */
const PASS = 0.59, KNEES = 0.34;
export const lap: [x: number, z: number, r: number] = [0, 0, 0];
/** The legs of somebody who sits. He was a post at his hips, as if he stood, and everybody walked through his shins. Where the next row sits close before him he takes them in, so that there is always
 *  a way between the rows: 400 sit in the hall of mission 16 with a metre between knee and back. Fills `lap`, false if he has none in the way. */
export function legs(b: NonNullable<Snapshot['soldiers']>, i: number): boolean {
  if (!SITS.has(b.pose?.[i] ?? 0) || b.flags[i] & 8) return false;
  const s = Math.sin(b.yaw[i]), c = Math.cos(b.yaw[i]), x = b.x[i] - s * LAP, z = b.z[i] - c * LAP;
  let wide = SHINS;
  for (let j = 0; j < b.count; j++) {
    const X = b.x[j] - x, Z = b.z[j] - z;
    if (X > 1.6 || X < -1.6 || Z > 1.6 || Z < -1.6 || j === i || Math.abs(b.y[j] - b.y[i]) > 1) continue;
    // Only who is before him: between neighbours on a bench nobody goes through.
    const d = Math.sqrt(X * X + Z * Z);
    if (-X * s - Z * c > 0.6 * d) wide = Math.min(wide, d - PASS - KNEES);
    // Two who sit face to face both take them in.
    if (!SITS.has(b.pose?.[j] ?? 0)) continue;
    const u = X - Math.sin(b.yaw[j]) * LAP, v = Z - Math.cos(b.yaw[j]) * LAP, k = Math.sqrt(u * u + v * v);
    if (-u * s - v * c > 0.6 * k) wide = Math.min(wide, k / 2 - KNEES);
  }
  if (wide < 0.04) return false;
  lap[0] = x; lap[1] = z; lap[2] = Math.floor(wide * 50) / 50;
  return true;
}
/** Which way a step goes past a friend or anybody else, and no further than it would have gone. At a head-on meeting both take their own right. */
const way: [number, number] = [0, 0];
function past(p: PlayerState, w: MovementWorld, dx: number, dz: number) {
  way[0] = dx; way[1] = dz;
  if (!p.health || p.deck !== undefined || p.swimming || p.floored || p.dragging !== undefined || p.draggedBy !== undefined) return way;
  const [x, y, z] = p.position;
  const pass = (X: number, Y: number, Z: number, gap: number, height = 0.65) => {
    if (Math.abs(Y - y) > height) return;
    const ox = X - x, oz = Z - z, d = Math.sqrt(ox * ox + oz * oz), [u, v] = way, step = Math.sqrt(u * u + v * v);
    if (d < 0.001 || d >= gap + step || u * ox + v * oz <= 0) return;
    const into = Math.min((u * ox + v * oz) / d, Math.max(0, d - gap));
    const side = (v * ox < u * oz ? -1 : 1) * Math.sqrt(Math.max(0, step * step - into * into)) * 0.76;
    way[0] = (into * ox - side * oz) / d;
    way[1] = (into * oz + side * ox) / d;
  };
  // A standing jump raises the knees into his friend's shoulders. Keep
  // the same metre of vertical overlap as mates() and giveWay().
  if (w.steerCrew && w.crew) for (const other of w.crew) {
    if (other.id === p.id || !other.health || other.vehicle !== null || other.stunt) continue;
    const lift = other.position[1] - y, air = other.velocity[1] !== 0 && lift > 0.15;
    pass(...other.position, 0.64 + (air ? Math.min(0.26, (lift - 0.15) * 0.5) : 0), air ? 1 : 0.65);
  }
  if (w.people) for (const h of w.people) if (h.mode !== 'carry' && h.mode !== 'drag' && !h.hang && h.grip === undefined && h.kind !== 'wounded') pass(...h.position, 0.6);
  const b = w.soldiers;
  if (b) for (let i = 0; i < b.count; i++) {
    if (Math.abs(b.x[i] - x) > 1 || Math.abs(b.z[i] - z) > 1 || b.flags[i] & 8 || b.engine?.[i]) continue;
    const stance = ANIMS[b.anim[i]];
    if (stance !== 'death' && stance !== 'knockdown' && stance !== 'climb' && UNITS[b.unit[i]] !== 'dog') {
      // Round hips and knees of a sitter in one: round each by itself led him into the notch between them, and there he stood.
      const k = legs(b, i) ? lap[2] / SHINS : 0, by = (k * 0.17) / LAP;
      pass(b.x[i] + (k && (lap[0] - b.x[i]) * by), b.y[i], b.z[i] + (k && (lap[1] - b.z[i]) * by), PASS + k * 0.16);
    }
  }
  return way;
}
/** Online, only move the player whose step we are predicting. Lower ids have already stepped this tick.
 * A late input still gets its own step, and an empty input queue cannot drift the player between acknowledgments. */
function giveWay(p: PlayerState, w: MovementWorld) {
  if (p.health <= 0 || p.vehicle !== null || p.stunt || p.dragging !== undefined || p.draggedBy !== undefined ||
      (p.motion?.ticks && !['dive', 'roll', 'slide'].includes(p.motion.action ?? ''))) return;
  const at = p.position;
  for (const other of w.crew!) {
    if (other.id >= p.id || other.health <= 0 || other.vehicle !== null || other.stunt || Math.abs(other.position[1] - at[1]) > 1) continue;
    const dx = at[0] - other.position[0], dz = at[2] - other.position[2];
    if (Math.abs(dx) >= 0.56 || Math.abs(dz) >= 0.56) continue;
    const d = Math.hypot(dx, dz);
    if (d >= 0.56) continue;
    // The further a runner can travel between snapshots, the less certain his neighbour's position is.
    const speed = Math.max(Math.hypot(p.velocity[0], p.velocity[2]), Math.hypot(other.velocity[0], other.velocity[2]));
    const step = Math.min(0.03 / (1 + speed), 0.56 - d), angle = p.id * 2.4 + 0.7;
    let ax = d > 0.03 ? dx / d : Math.cos(angle), az = d > 0.03 ? dz / d : Math.sin(angle);
    if (p.deck !== undefined) {
      // On a boat nobody is moved over the side, nor onto its very edge: there he goes along it.
      const room = (c: number, s: number) => w.deckAt?.(at[0] + c * (step + 0.15), at[1], at[2] + s * (step + 0.15)) === p.deck;
      if (!room(ax, az)) {
        const along = p.id & 1 ? 1 : -1;
        if (room(-az * along, ax * along)) [ax, az] = [-az * along, ax * along];
        else if (room(az * along, -ax * along)) [ax, az] = [az * along, -ax * along];
        else continue;
      }
      at[0] += ax * step; at[2] += az * step;
      continue;
    }
    const x = at[0] + ax * step, z = at[2] + az * step;
    const y = p.swimming || p.stance === 'air' ? at[1] : w.groundHeight(x, z, at[1] + 0.25);
    if (Math.abs(y - at[1]) <= 0.25 && !w.blocked?.(x, y, z, 0.3, 1.6)) {
      at[0] = x; at[1] = y; at[2] = z;
    }
  }
}
/** Slower than this he stands, as far as others are concerned. */
const still = (v: Vec3) => v[0] * v[0] + v[2] * v[2] < 0.36;
/**
 * Two people do not stand inside each other. The one with the higher number gives way, gently, on every machine alike. Who walks
 * is never pushed and pushes nobody: his friend's machine learns too late where he is, and would be corrected with every step.
 * Nobody is moved off a step or into a wall for it.
 */
function makeRoom(p: PlayerState, w: MovementWorld) {
  if (!p.health || p.vehicle !== null || p.deck !== undefined || p.swimming || p.stance === 'mantle' || p.stance === 'air' || p.stance === 'dead' || !still(p.velocity)) return;
  const q = p.position;
  for (const other of w.crew!) {
    if (other.id >= p.id || !other.health || other.vehicle !== null || !still(other.velocity) || Math.abs(other.position[1] - q[1]) > 0.52) continue;
    const dx = q[0] - other.position[0], dz = q[2] - other.position[2], d = Math.sqrt(dx * dx + dz * dz);
    if (d >= 0.58) continue;
    const step = Math.min(0.02, (0.59 - d) * 0.5);
    const x = q[0] + (d > 0.001 ? dx / d : Math.cos(p.yaw)) * step, z = q[2] + (d > 0.001 ? dz / d : -Math.sin(p.yaw)) * step;
    const y = w.groundHeight(x, z, q[1] + 0.32);
    if (Math.abs(y - q[1]) < 0.32 && !w.blocked?.(x, y, z, 0.31, 1.75)) { q[0] = x; q[2] = z; }
  }
}
/** He walks square at a wall: where it ends within so far of his middle, or a doorway begins there, he slips round it, that fast. */
const END = 0.3, SLIPS = 2.2;
/** How far along the wall (`tx`, `tz`) the way on is, metres, and 0 where the wall goes on, something stands beside it, or there is no floor to step on. */
function endOf(p: PlayerState, w: MovementWorld, tx: number, tz: number, ask: { x: number; z: number }, radius: number, height: number, off: number) {
  const pos = p.position, [x, y, z] = pos, asks = Math.sqrt(ask.x * ask.x + ask.z * ask.z), ux = (ask.x / asks) * 0.5, uz = (ask.z / asks) * 0.5;
  let best = 0;
  // To the side he leans to first. The other one only counts where it is nearer.
  for (const side of off < 0 ? [-1, 1] : [1, -1]) {
    const s = w.slide!(p, tx * side * (radius + END), tz * side * (radius + END), radius, height), room = Math.hypot(s.x - x, s.z - z);
    for (let far = 0.15; far <= room + 0.001 && (!best || far < Math.abs(best) - 0.01); far += (radius + END - 0.15) / 4) {
      const X = x + tx * side * far, Z = z + tz * side * far;
      if (Math.abs(support(w, X, Z, y + STEP) - y) > 0.3) break;
      pos[0] = X; pos[2] = Z;
      const on = w.slide!(p, ux, uz, radius, height), free = !on.walls.length && !on.people;
      pos[0] = x; pos[2] = z;
      if (free && Math.abs(support(w, X + ux, Z + uz, y + STEP) - y) <= 0.5) { best = side * far; break; }
    }
  }
  return best;
}
/**
 * One tick over the ground: `dx`, `dz` metres, of which his own speed is `v`. What stands in his way takes the part of both that goes into it.
 * `ask` is where he wants to go, for somebody on his own feet: a wall that stands almost square to that holds him, and along it goes only what
 * little of his wish points that way; speed he brought along is gone in a few steps. True: something was in his way.
 */
function stride(p: PlayerState, w: MovementWorld, dx: number, dz: number, dt: number, radius: number, height: number, ask?: { x: number; z: number }) {
  const pos = p.position, v = p.velocity, [x, y, z] = pos;
  if (gait.on) [dx, dz] = past(p, w, dx, dz);
  const whole = Math.sqrt(dx * dx + dz * dz);
  if (whole < 1e-7) return false;
  if (!w.slide) {
    // A plain ground asks nobody but itself: one axis after the other.
    let touches = false;
    for (const axis of [0, 2]) {
      const X = pos[0] + (axis ? 0 : dx), Z = pos[2] + (axis ? dz : 0), floor = support(w, X, Z, y + STEP);
      if (floor > y + STEP || w.blocked?.(X, Math.max(y, floor), Z, radius, height)) { v[axis] = 0; touches = true; }
      else pos[axis] = axis ? Z : X;
    }
    if (touches && ask) { v[0] = along(v[0], ask.x); v[2] = along(v[2], ask.z); }
    return touches;
  }
  let s = w.slide(p, dx, dz, radius, height), round = false;
  // Through something narrow he goes with one shoulder first: at once where two walls face each other, as in a doorway he runs through.
  if (radius > 0.31 && s.walls.length && ((p.motion?.pressing ?? 0) >= 5 || s.walls.some(([a, b]) => s.walls.some(([c, d]) => a * c + b * d < -0.5))) && Math.hypot(s.x - x, s.z - z) < 0.3 * whole) s = w.slide(p, dx, dz, (radius = 0.31), height);
  if (s.walls.length) {
    const [nx, nz] = s.walls[s.walls.length - 1];
    if (ask) {
      const tx = -nz, tz = nx, asks = Math.sqrt(ask.x * ask.x + ask.z * ask.z), has = v[0] * tx + v[2] * tz;
      // Off square by the angle whose sine this is. Up to 6 degrees he simply holds against it, from 12 he slides. A door and whatever moves he holds, however it stands.
      const off = asks > 0.05 ? (ask.x * tx + ask.z * tz) / asks : 0, firm = s.holds ? 0 : Math.max(0, Math.min(1, (Math.abs(off) - 0.1) / 0.1));
      let goes = along(has, asks * off * firm);
      if (Math.abs(goes) < 0.03) goes = 0;
      const into = dx * nx + dz * nz;
      let side = dx * tx + dz * tz;
      // Half a step beside a doorway nobody runs on the spot.
      const feels = asks > 0.5 && Math.abs(off) < 0.2 && !s.holds && !s.people && s.walls.length === 1 && (p.motion?.pressing ?? 0) >= 2, end = feels ? endOf(p, w, tx, tz, ask, radius, height, off) : 0;
      if (end) {
        goes = has + (Math.max(-SLIPS, Math.min(SLIPS, end / dt)) - has) * 0.5;
        s = w.slide(p, tx * goes * dt, tz * goes * dt, radius, height);
        round = true; side = 0;
      } else if (feels) s = w.slide(p, dx, dz, radius, height);
      if (s.walls.length > 1 && s.x === x && s.z === z) goes = 0;
      if (Math.abs(goes) < Math.abs(has) - 1e-4 && Math.abs(side) > 1e-7) { const k = has ? goes / has : 0; s = w.slide(p, nx * into + tx * side * k, nz * into + tz * side * k, radius, height); }
      if (into < 0 || !asks) { v[0] = tx * goes; v[2] = tz * goes; }
    } else for (const [a, b] of s.walls) { const into = v[0] * a + v[2] * b; if (into < 0) { v[0] -= into * a; v[2] -= into * b; } }
    for (const [a, b] of s.walls) if (v[0] * a + v[2] * b < -0.02) v[0] = v[2] = 0;
  }
  let { x: X, z: Z } = s;
  const touches = round || s.walls.length > 0, floor = support(w, X, Z, y + STEP);
  // A step up needs as much more room over his head, and a bank of earth that is too steep is a wall as well.
  if (floor > y + STEP) { X = x; Z = z; v[0] = v[2] = 0; }
  else if (floor > y + 0.02 && w.blocked!(X, floor, Z, radius, height)) {
    s = w.slide(p, dx, dz, radius, height + floor - y);
    X = s.x; Z = s.z;
    const h = support(w, X, Z, y + STEP);
    if (h > y + 0.02 && w.blocked!(X, h, Z, radius, height)) { X = x; Z = z; v[0] = v[2] = 0; }
  }
  // He shoulders past somebody and loses a little speed by it, not all of it.
  if (s.people && !p.motion?.thrown) for (const i of [0, 2]) v[i] += (((i ? Z - z : X - x) / dt) - v[i]) * 0.09;
  pos[0] = X; pos[2] = Z;
  return touches;
}
/** Something draws him to that place, faster than he walks and also over steps, but not through anything. Metres that are missing. */
function pulled(p: PlayerState, w: MovementWorld, at: Vec3, height: number) {
  const pos = p.position, [x, y, z] = pos, parts = Math.max(1, Math.ceil(Math.hypot(at[0] - x, at[2] - z) / 0.25));
  for (let i = 0; i < parts; i++) {
    const s = w.slide!(p, (at[0] - x) / parts, (at[2] - z) / parts, 0.31, height), Y = Math.max(y + ((at[1] - y) * (i + 1)) / parts, support(w, s.x, s.z, pos[1] + STEP));
    // What he is drawn over lifts him, and a ceiling keeps him down.
    if (!w.blocked!(s.x, Y, s.z, 0.3, height)) { pos[0] = s.x; pos[1] = Y; pos[2] = s.z; }
    else if (!w.blocked!(s.x, pos[1], s.z, 0.3, height)) { pos[0] = s.x; pos[2] = s.z; }
  }
  for (let i = 0; i < 3; i++) p.velocity[i] = (pos[i] - [x, y, z][i]) / dt;
  return Math.hypot(at[0] - pos[0], at[2] - pos[2]);
}
/** Leaning on a wall he holds himself by it: what speed he has along it goes to what he wants there within a step or two. */
const along = (has: number, wants: number) => (has * wants < 0 || Math.abs(has) > Math.abs(wants) ? wants + (has - wants) * 0.5 : has);
/** Stairs and slopes cost speed, up more than down. */
function hill(w: MovementWorld, p: PlayerState, dx: number, dz: number, pace: number) {
  const [x, y, z] = p.position, l = Math.sqrt(dx * dx + dz * dz), ux = dx / l, uz = dz / l, ahead = support(w, x + ux * 0.6, z + uz * 0.6, y + 0.6), behind = support(w, x - ux * 0.3, z - uz * 0.3, y + STEP);
  return ahead < y - 0.8 || behind < y - 0.8 ? 1 : steepness((ahead - behind) / 0.9, pace);
}
function walk(state: PlayerState, input: InputFrame, world: MovementWorld, out?: PlayerState): PlayerState {
  // The host already has live collision boxes. A remote predictor only
  // receives player state on every ACK, so retain nearby parked footprints.
  if (state.parked?.length && !('boats' in world && world.boats)) {
    const source = world,
      parked = state.parked;
    world = Object.create(source) as MovementWorld;
    world.blocked = (x, y, z, r, h) =>
      !!source.blocked?.(x, y, z, r, h) ||
      parked.some(
        (v) => y + h > v.position[1] && y < v.position[1] + vehicleHeight[v.kind] - 0.01 && withinVehicle(v, x, z, r),
      );
    world.vehicleTop = (x, z, limit, radius = 0) => {
      let top = -Infinity;
      for (const v of parked) {
        const y = v.position[1] + vehicleHeight[v.kind];
        if (y <= limit && y > top && withinVehicle(v, x, z, radius)) top = y;
      }
      return top;
    };
  }
  const p = out ?? { ...state, position: [...state.position] as Vec3, velocity: [...state.velocity] as Vec3 };
  if (p !== state) {
    const position = p.position,
      velocity = p.velocity,
      motion = out?.motion ?? newMotion();
    Object.assign(p, state);
    p.position = position;
    p.velocity = velocity;
    for (let i = 0; i < 3; i++) {
      position[i] = state.position[i];
      velocity[i] = state.velocity[i];
    }
    p.motion = Object.assign(motion, state.motion ?? newMotion());
    if (state.stroll === undefined) delete p.stroll;
    if (state.dragging === undefined) delete p.dragging;
    if (state.hands === undefined) delete p.hands;
    if (state.draggedBy === undefined) delete p.draggedBy;
    if (state.floored === undefined) delete p.floored;
    if (state.crush === undefined) delete p.crush;
    if (state.swept === undefined) delete p.swept;
    if (state.hooked === undefined) delete p.hooked;
    if (state.pack === undefined) delete p.pack;
    if (state.holding === undefined) delete p.holding;
    if (state.arming === undefined) delete p.arming;
    if (state.stunt === undefined) delete p.stunt;
    if (state.clock === undefined) delete p.clock;
    if (state.under === undefined) delete p.under;
    if (state.air === undefined) delete p.air;
  }
  const m = (p.motion ??= newMotion());
  if (m.wish !== undefined) delete m.wish;
  const staggers = m.thrown;
  if (m.thrown && (!--m.thrown || m.thrown === REEL.mark)) delete m.thrown;
  if (p.netTicks) p.netTicks--;
  let floored = !!p.floored;
  /** Nobody leads him while he falls and lies: bodies.ts. With somebody's hands or a net on him it is as it was. */
  const free = () => gait.on && !!p.floored && p.vehicle === null && p.deck === undefined && p.draggedBy === undefined && p.hooked === undefined;
  if (floored && !free() && !--p.floored!) delete p.floored;
  if (p.markedTicks) p.markedTicks--;
  if (p.blindTicks) p.blindTicks--;
  const trapped = !!p.netTicks;
  const walking = gait.on ? (p.stroll ? PACE.walk : PACE.jog) : p.stroll ? STROLL : 4.8,
    creeping = gait.on ? (p.stroll ? PACE.creep : PACE.crouch) : p.stroll ? 1.1 : 2.65,
    fastest = gait.on ? PACE.sprint : 7.65,
    aimed = gait.on ? PACE.aim : Math.min(3.1, walking);
  // Beside somebody on the ground, use and backwards means he takes hold. The server says so a moment later, but he is slow at once.
  const hauling = p.dragging !== undefined || (!!(input.buttons & B.use) && input.moveY < -0.3 && (p.use === 'help' || p.use === 'drag')),
    hooked = p.hooked !== undefined,
    hauled = p.draggedBy !== undefined || hooked;
  const b = trapped || hauling || floored || hooked ? input.buttons & ~(B.dive | B.jump | B.sprint) : /* Nobody hops or rolls with a full bowl on both hands. */ p.holding === 'tray' ? input.buttons & ~(B.dive | B.jump) : input.buttons,
    pressed = b & ~m.buttons,
    /** He is down because something hangs low, not because the key was held. */
    ducked = p.stance === 'crouch' && !(m.buttons & B.crouch);
  m.buttons = input.buttons;
  p.ackSeq = input.seq;
  p.yaw = input.yaw;
  p.pitch = input.pitch;
  p.aiming = !!(b & B.aim) && !floored && !p.carrying && reeling(staggers) <= REEL.sure;
  const course = world.course;
  // Every question about moving ground is about the tick this step leads to.
  if (course) course.now = p.clock = (p.clock ?? 0) + 1;
  if (p.stance === 'dead' || p.vehicle !== null) {
    delete p.stunt;
    delete p.deck;
    p.swimming = false;
    return p;
  }
  if (world.walk) world = world.walk(p);
  const pos = p.position,
    v = p.velocity;
  // Allow for the shoulders when walking. Keep the previous clearance on
  // ladders, in stunts and when leaving an already tight space.
  // A rounded coordinate can be a fraction of a millimetre into a wall.
  // That must not collapse the shoulder clearance for the entire next step.
  const shoulders = b & B.sprint || p.stance === 'air' ? 0.4 : 0.36;
  const radius = gait.on && (p.stance === 'stand' || p.stance === 'crouch' || p.stance === 'air') && !p.stunt && !p.floored &&
    !world.blocked?.(pos[0], pos[1], pos[2], shoulders - 2 / GRID, 1.29) ? shoulders : 0.31;
  const sin = Math.sin(p.yaw),
    cos = Math.cos(p.yaw);
  const len = Math.sqrt(input.moveX ** 2 + input.moveY ** 2);
  const dx = (input.moveX * cos - input.moveY * sin) / Math.max(1, len);
  const dz = (-input.moveX * sin - input.moveY * cos) / Math.max(1, len);
  const wish = { x: dx, z: dz, strength: len },
    /** Metres a moving piece has just carried him. */
    ridden: Vec3 = [0, 0, 0];
  let wedged = false, buried = false;
  // The load he has jumped off or stepped off has gone on in this tick and he has not yet: below he goes with it. What he is in counts from there,
  // or the crate at his back would be in him, and that costs him the speed he has from it.
  const fared = m.rode !== undefined && p.stance === 'air' ? [rodeX(m.rode) * dt, rodeZ(m.rode) * dt] : undefined;
  const rides = (way: 1 | -1) => { if (fared) { pos[0] += way * fared[0]; pos[2] += way * fared[1]; } };
  if (course?.state.throws?.length && gait.on && p.stance !== 'mantle' && struck(p, course)) floored = true;
  if (free()) {
    m.ticks = m.buffered = 0;
    m.action = '';
    p.aiming = false;
    if (fall(p, input, world)) return p;
    floored = false;
  }
  if (course) {
    if (course.state.sweeps.length && p.stance !== 'downed') swept(p, course);
    const flow = course.state.streams?.length ? course.flow([pos[0], pos[1] + 0.9, pos[2]]) : null;
    if (p.stance !== 'downed' || p.swimming) taken(p, b, world, flow);
    if (p.stunt?.kind === 'borne') {
      p.stunt = { ...p.stunt };
      m.ticks = m.buffered = m.grace = 0;
      m.action = '';
      if (borne(p, b, wish, world)) return p;
    }
    if (p.stunt && p.stunt.kind !== 'skid') {
      m.ticks = m.buffered = m.grace = 0;
      delete m.leap;
      delete m.rode;
      m.action = '';
      if (p.stance === 'downed' || trapped || floored || hooked) drop(p);
      else if (stepStunt(p, input, pressed, wish, course, (at, h) => !world.blocked?.(...at, radius, h), world.crew, (x, z, max) => world.groundHeight(x, z, max), world.slide && ((at, h) => pulled(p, world, at, h)))) {
        // The clips there are, until each of these has its own.
        const kind = (p.stunt as typeof p.stunt | undefined)?.kind;
        stillUnder(p, world);
        m.action = kind === 'hang' || kind === 'climb' || kind === 'held' ? 'ladder' : kind === 'pull' || kind === 'lift' ? 'climb' : '';
        return p;
      }
      if (!p.health) p.stance = 'downed';
    }
    // Who has left a moving floor has its speed in his own until he comes down (`rode`): a floor a few centimetres below him must not carry him as well, nor give it to him again.
    // Whoever stood on it until now and is pushed up in this very tick leaves it now, and takes its speed along like whoever jumps. Whoever is in the air has no floor before his feet are on it.
    const air = p.stance === 'air' && v[1] !== 0;
    const on = m.rode === undefined && (gait.on ? !air : v[1] <= 0) ? course.under(pos, course.now - 1) : -1;
    if (on >= 0) {
      const [a, c, e] = pos, was = gait.on ? course.speedAt(on, pos, course.now - 1) : undefined;
      course.carry(on, pos);
      ridden[0] = pos[0] - a;
      ridden[1] = pos[1] - c;
      ridden[2] = pos[2] - e;
      // It falls away faster than he does.
      if (ridden[1] < -0.55) pos[1] = c;
      // A jerk makes him stumble, a dead stop throws him.
      const now = ridden.map((d) => d / dt) as Vec3, steps = was && !p.stunt && p.stance !== 'mantle' && !hooked && p.draggedBy === undefined ? jerked(p, was, now) : 0;
      if (steps < 0) { if (fall(p, input, world, now)) return p; }
      else if (steps && reeling(m.thrown) < steps) m.thrown = REEL.mark + steps;
    }
    rides(1);
    // A wall or a slab that comes at him takes him along, and one from above presses him down.
    const tall = p.under ? TALL : p.stance === 'stand' || p.stance === 'air' ? 1.75 : 1.29;
    for (let k = 0; k < 3; k++) {
      let deep = course.overlap(pos[0], pos[1], pos[2], radius, tall);
      if (deep <= 0.005) break;
      const [a, c, e] = course.normal, hit = course.found;
      // One that is suddenly there, like the body of a wagon that has just come to a stand, eases him out of itself: he used to be 1.5 m further on in one tick.
      // That is so when the middle of him is in it. A shoulder between two struts is not, and one that moves takes him along or throws him off as fast as it goes.
      const by = gait.on && deep > 0.16 ? course.speedAt(hit, pos) : undefined, rests = deep > 0.31 && !!by && by[0] * by[0] + by[1] * by[1] + by[2] * by[2] < 1;
      buried = rests && c <= -0.5; // Out through the floor: he goes sideways below.
      // The same when it has gone right through him and is on its way from him, like a painted wall that falls on him: it does not carry him through itself in one tick.
      const gone = !!by && by[0] * a + by[1] * c + by[2] * e < -3;
      if ((gone || (rests && Math.abs(c) < 0.5)) && deep > 0.16) { deep = 0.16; k = 3; }
      // Against a low side board the rounded bottom of the capsule points up.
      // Giving ground along that normal lifts his feet off the bed and lets him
      // walk over the board. Clear the edge sideways while he still stands on it.
      const side = a * a + e * e;
      // Only the crown of his head is in it, and the nearest way out is up: that is a beam and no step. Pushed up along it, whoever rose from under the edge of the
      // floating door stood on top of it in one tick, 1.3 m higher (Mission 7, as the river comes). Like a beam of a house it is for his next step to duck or slide along.
      if (c > 0 && tall > 1.3 && course.overlap(pos[0], pos[1], pos[2], radius, 1.29) <= 0.005) break;
      // The same for a slab that has come down on him: he gets no higher than a step, and than the two of them have moved towards each other in this tick.
      if (c > 0 && c * deep > STEP + Math.max(0, course.speedAt(hit, pos)[1] - v[1]) * dt) break;
      if (on >= 0 && hit === on && c > 0 && side > 0.04 && deep < 0.04 && course.poseAt(on, course.now).r[4] > 0.999) {
        pos[0] += a * deep / side;
        pos[2] += e * deep / side;
        continue;
      }
      // Who throws himself against it gives way straight back and is not turned aside by it.
      const against = gait.on && len > 0.2 && Math.abs(c) < 0.3 ? -(a * dx + e * dz) / Math.sqrt(dx * dx + dz * dz) : 0;
      if (against > 0.6) {
        const back = deep / against / Math.sqrt(dx * dx + dz * dz);
        pos[0] -= dx * back;
        pos[2] -= dz * back;
      } else {
        pos[0] += a * deep;
        pos[2] += e * deep;
      }
      if (c > 0) pos[1] += c * deep;
      else if (c < 0) {
        pos[1] = Math.max(pos[1] + c * deep, Math.min(pos[1], support(world, pos[0], pos[2], pos[1] + STEP)));
        v[1] = Math.min(v[1], 0);
      }
    }
    // Caught between two of them there is no way out. The host decides what that costs.
    wedged = course.overlap(pos[0], pos[1], pos[2], radius, 1.29) > 0.03 && course.moving(course.found);
    rides(-1);
  }
  if (p.boards && overSide(p, world.boats?.[p.boards.car], dt)) return p;
  if (p.swimming && !inOtherHands(p) && outOfHull(p, world)) return p;
  if (world.under && stepUnder(p, input, b, pressed, world)) return p;
  const onRung = m.action === 'ladder' && world.ladder?.(pos[0], pos[1], pos[2]);
  const clearance =
    p.stance === 'downed' || m.action === 'slide' || m.action === 'dive' || m.action === 'roll' ? 0.89 : 1.29;
  rides(1);
  const [wasX, wasY, wasZ] = pos;
  // A position that came over the wire is rounded, and beside a wall it can lie a hair inside. That is no collision and costs no speed.
  // Whoever falls past a rail with his chest against it goes out sideways, not up: with the step onto its foot on top of that he stood on the rail
  // in one tick, 64 cm higher (Mission 12, the stair).
  const wayOut = () => (gait.on && p.stance === 'air' && freePosition(world, pos, radius, clearance, 0.05)) || freePosition(world, pos, radius, clearance);
  if (!onRung && !wedged && wayOut() && Math.hypot(pos[0] - wasX, pos[1] - wasY, pos[2] - wasZ) > 0.01) {
    // Recover a moving obstacle overlap gradually. A floor correction or a
    // step up is vertical and remains the responsibility of support().
    const far = Math.hypot(pos[0] - wasX, pos[2] - wasZ);
    const most = buried ? 0.16 : SQUIRMS;
    if (gait.on && far > most) {
      pos[0] = wasX + (pos[0] - wasX) * most / far;
      pos[2] = wasZ + (pos[2] - wasZ) * most / far;
      pos[1] = wasY;
    }
    // Clearing a wall sideways in mid-air is not a landing. Keep
    // falling until the feet actually meet a surface below them.
    v[0] = v[2] = 0;
    if (!gait.on || p.stance !== 'air' || pos[1] !== wasY || v[1] > 0) v[1] = 0;
    m.ticks = m.buffered = 0;
    m.action = '';
  }
  rides(-1);
  const x = pos[0],
    y = pos[1],
    z = pos[2];
  const down = p.stance === 'downed',
    low = !!(b & B.crouch);
  const deck = world.deckAt?.(x, y, z) ?? -1;
  // A step down can be 40 cm, but the shins only clear 39. When the
  // centre has left a low crate, keep the trailing foot on its rim until
  // the capsule can actually stand on the paving. Never arrest a fall.
  const planted = gait.on && v[1] === 0 && p.stance !== 'air';
  const footing = (X: number, Z: number) => {
    const h = support(world, X, Z, y + STEP);
    // Stepping off a parked roof: the centre clears the side before
    // the trailing foot does. Dropping then puts him inside the door,
    // and freePosition returns him to the roof on the very next tick.
    if (planted && y - h > STEP && world.vehicleTop) {
      const roof = world.vehicleTop(X, Z, y + .01, radius);
      if (Math.abs(y - roof) < .01) return roof;
    }
    return planted && y - h > 0.39 && y - h < STEP &&
      world.blocked?.(X, h, Z, radius, 1.29) && !world.blocked(X, y, Z, radius, 1.29) ? y : h;
  };
  const ground = deck >= 0 ? world.deckHeight!(deck) : footing(x, z);
  const wet = (world.waterHeight?.(x, z, chest(y)) ?? -Infinity) - y;
  // On his way over the rim he is out of it, or the water would take the climb from him in every tick.
  const swimming = deck < 0 && !(m.ticks && m.action === 'climb') && wet > 1.05 && wet + y - ground > (world.swimDepth?.(x, z) ?? 1.35);
  p.swimming = swimming;
  if (swimming) delete m.rode;
  const flow = course?.state.streams?.length && gait.on ? course.flow([x, y + 0.9, z]) : null;
  const drift = deck >= 0 || flow?.kind === 'water' ? 0 : (world.wavePush?.(x, y, z) ?? 0);
  const grounded = swimming || (y <= ground + 0.055 && v[1] <= 0 && m.rode === undefined);
  /** He was in the air until now: also when the floor has come up to him between two ticks. */
  const flew = !grounded || p.stance === 'air';
  // Unless he aims or shoots his body turns to where he goes, so he can run any way.
  const faces = p.aiming || !!(b & B.fire);
  const sprint = !!(b & B.sprint) && !p.aiming && (gait.on ? len > 0.2 && !faces : input.moveY > 0.2) && wet < 0.32;
  // Under a low ceiling the lens is close and there is no room for a full stride.
  const run = sprint && gait.on && grounded && deck < 0 && world.blocked?.(x, y + 1.8, z, 0.15, 1.55) ? PACE.jog : fastest;
  m.grace = grounded ? 3 : Math.max(0, m.grace - 1);
  m.buffered = pressed & B.jump ? 4 : Math.max(0, m.buffered - 1);
  if (m.cooldown) --m.cooldown;
  /** In the water he reaches for a rim when he wants up, or has gone against it for a moment. */
  const reaches = swimming && !down && !trapped && !floored && !hooked && !hauled && (m.buffered > 0 || (len > 0.25 && (m.pressing ?? 0) >= 7));
  if (down || trapped || swimming || floored || hooked) {
    m.ticks = m.buffered = 0;
    m.action = '';
  }
  if (course && !down && !trapped && !hauling && !hauled && !floored && !p.stunt && grab(p, b, wish, course, grounded, world.crew)) return p;
  // How steep the ground under him is, and how much of his footing that costs. All of it from 25 degrees.
  /** The speed he wants, as `drive` gets it. */
  let askX = 0,
    askZ = 0;
  let slip = 0,
    downX = 0,
    downZ = 0;
  if (course && grounded && !swimming && course.top(x, z, y + STEP) > ground - 0.01 && !course.laid(course.found)) {
    [downX, , downZ] = course.normal;
    slip = Math.max(0, Math.min(1, (Math.hypot(downX, downZ) - 0.2) / 0.22));
    downX *= course.normal[1];
    downZ *= course.normal[1];
  }
  const ladder = world.ladderAt?.(x, y, z);
  const inReach = !!ladder || world.ladder?.(x, y, z);
  if (!inReach && m.leavingLadder) delete m.leavingLadder;
  const rungs = m.action === 'ladder', overLip = m.action === 'climb' && m.ticks > 0;
  const bottom = ladder ? y <= ladder.foot[1] + 0.11 : grounded;
  const top = !ladder && inReach && !world.ladder?.(x, y + 0.04, z);
  const outX = ladder ? x - ladder.foot[0] : 0, outZ = ladder ? z - ladder.foot[2] : 0, beside = Math.hypot(outX, outZ);
  const away = outX * dx + outZ * dz > 0.04;
  // Pressing slantwise at the rungs is still going for them. He used to walk through them instead.
  const towards = !!ladder && len > 0.2 && outX * dx + outZ * dz < -0.7 * beside * Math.hypot(dx, dz);
  if (!ladder) {
    if (inReach && ((bottom && (input.moveY < 0 || Math.abs(input.moveX) > 0.5 || away)) || (top && input.moveY >= 0) || b & B.jump)) m.leavingLadder = true;
  } else if (rungs) {
    if (input.moveY <= 0) m.x = 0;
    // A jump lets go, away from the rungs. With the key up held it is only a careless thumb, and nobody falls ten metres for that.
    if (pressed & B.jump && input.moveY <= 0.2) {
      m.leavingLadder = true;
      m.buffered = m.grace = 0;
      const far = len > 0.2 ? Math.hypot(dx, dz) : 1;
      v[0] = (len > 0.2 ? dx / far : sin) * LADDER.kick;
      v[2] = (len > 0.2 ? dz / far : cos) * LADDER.kick;
    } else if (bottom && (input.moveY < 0 || (m.x === 1 && input.moveY > 0) || (!input.moveY && y <= ladder.foot[1] + 0.05))) m.leavingLadder = true;
  } else if (m.leavingLadder && towards && input.moveY > 0.2 && m.x !== 1 && (bottom || !grounded)) delete m.leavingLadder; // He has changed his mind.
  if (m.leavingLadder && m.x === 1 && input.moveY <= 0) m.x = 0;
  /** So much air under him that he takes hold of the rungs by himself, whatever he presses. Who crouches means to drop. */
  // A runner is over a small hole before he falls into it, and who has been falling for a while with no key held does not catch them any more.
  const drops = !grounded && y - ground > LADDER.drop && !low && (len > 0.2 || v[1] > -3) && (v[0] ** 2 + v[2] ** 2 < 9 || !ladder || y < ladder.foot[1] + ladder.height - 0.3);
  /** At its upper end: whoever walks at it there is on his way over the edge and not up. */
  const high = !!ladder && y > ladder.foot[1] + ladder.height - 0.6;
  const grips = ladder
    ? rungs || (bottom && grounded ? input.moveY > 0.2 && (towards || beside <= LADDER.near) : grounded ? towards && (input.moveY < -0.2 || (input.moveY > 0.2 && !high)) : drops || (towards && input.moveY > 0.2 && !high))
    : !!input.moveY || rungs;
  if (!down && !trapped && !hooked && !overLip && inReach && !m.leavingLadder && grips) {
    if (!rungs) {
      // Over the edge from above with the key forward he goes on the way he goes, which is down, until he lets go of the key.
      m.x = ladder && !bottom && !grounded && v[1] <= 0 && y > ladder.foot[1] + ladder.height * 0.5 && input.moveY > 0 && (beside > LADDER.near || v[0] ** 2 + v[2] ** 2 > 1) ? 1 : 0;
      m.y = m.z = 0;
    }
    p.stance = 'mantle';
    m.action = 'ladder';
    m.ticks = m.buffered = 0;
    v[0] = v[2] = 0;
    const floor = ladder?.foot[1] ?? ground, went = v[1];
    v[1] = (m.x === 1 ? -1 : 1) * input.moveY * LADDER.climbs;
    // Down with the key for running held he lets himself slide between his hands, and grips again before the ground.
    if (rungs && ladder && b & B.sprint && !p.aiming && v[1] < -0.8 * LADDER.climbs) v[1] = -Math.max(LADDER.climbs, Math.min(LADDER.slides, LADDER.lets * dt - went, Math.sqrt(LADDER.climbs ** 2 + 2 * LADDER.brakes * Math.max(0, y - floor - 0.3))));
    if (ladder) {
      waitsOn(p, m, world);
      // The rungs are in front of his chest and not an arm's length beside him.
      // Which side of it he belongs on is known where the ladder has a face: whoever came over the edge from above goes round to it.
      const side = ladder.face === undefined ? 0 : LADDER.near - 0.02, offX = outX - (side && side * Math.sin(ladder.face!)), offZ = outZ - (side && side * Math.cos(ladder.face!)), off = Math.hypot(offX, offZ), rest = side ? 0 : LADDER.near;
      if (off > rest + 1e-4) {
        const step = Math.min(off - rest, LADDER.ease * dt) / off, X = x - offX * step, Z = z - offZ * step;
        if (!world.blocked?.(X, y, Z, 0.31, 1.29) || world.blocked(x, y, z, 0.31, 1.29)) { pos[0] = X; pos[2] = Z; }
      }
      if (bottom && v[1] <= 0) { p.stance = 'stand'; v[1] = 0; }
    }
    pos[1] = Math.max(floor, y + v[1] * dt);
    if (ladder && pos[1] >= floor + ladder.height) {
      pos[1] = floor + ladder.height;
      v[1] = 0;
      const stands = support(world, pos[0], pos[2], pos[1] + STEP) >= pos[1] - STEP, 
        // A broken beam across the hole carries him, but no step from it does.
        firm = stands && [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].every(([a, c]) => support(world, pos[0] + a, pos[2] + c, pos[1] + STEP) > pos[1] - 1.45),
        off = !firm && ladderOff(world, pos, dx, dz);
      if (!stands && !off) {
        // Nowhere to go up there. Off a low one he steps forward, off a high one or at a wall he stays on the last rung.
        if (pos[1] - ground > 3 || world.blocked?.(x + dx * 0.6, pos[1], z + dz * 0.6, radius, 1.29)) { pos[1] -= 0.02; return p; }
        v[0] = dx * 4.6;
        v[1] = 2.9;
        v[2] = dz * 4.6;
      }
      m.leavingLadder = true;
      m.action = '';
      p.stance = 'stand';
      m.x = 0;
      if (off) {
        // The last pull over the edge, to where there is a floor, whichever way he looks meanwhile.
        m.action = 'climb';
        m.ticks = CLIMB;
        m.grace = 0;
        [m.x, m.y, m.z] = off;
        p.stance = 'mantle';
        v[1] = 3.3;
      }
    }
    return p;
  }
  if (m.action === 'ladder') { v[1] = 0; if (ladder && m.leavingLadder) m.action = ''; }
  const ways = {
    top: (X: number, Z: number, limit: number) => support(world, X, Z, limit),
    blocked: (X: number, Y: number, Z: number) => !!world.blocked?.(X, Y, Z, radius, (stoops ??= stooped()) ? 1.29 : 1.75),
  };
  // Crouched he goes over low as well, under a flight of stairs or a beam, and comes down crouched. Where he can only stand crouched, here or there, he
  // stays so until he is over, whatever the key does meanwhile: let go of half way it would drop him.
  let stoops: boolean | undefined;
  const stooped = () => low || !!world.blocked?.(x, y, z, radius, 1.75) || (m.ticks > 0 && (m.action === 'vault' || m.action === 'climb') && !!world.blocked?.(m.x, m.y, m.z, radius, 1.75));
  if (reaches) {
    const far = Math.sqrt(dx * dx + dz * dz), keys = len > 0.25 && far > 0.01;
    if (edge(ways, x, y, z, keys ? -dx / far : sin, keys ? -dz / far : cos, 0, m, !keys, world) > 0) {
      m.action = 'climb';
      m.ticks = CLIMB;
      m.grace = 0;
      p.swimming = false;
    }
  }
  // Crossing an open edge of a damaged deck does not commit a mantle.
  // Reach for a lip when jumping or pressing into the side of the hole.
  if (!down && !trapped && !swimming && grounded && !m.ticks && ((len > 0.25 && m.pressing) || m.buffered)) {
    const lip = world.climbExit?.(x, y, z, dx, dz);
    if (lip) {
      m.action = 'climb';
      m.ticks = CLIMB;
      m.buffered = m.grace = 0;
      m.x = lip[0];
      m.y = lip[1];
      m.z = lip[2];
    }
  }
  if (!m.ticks && !swimming) {
    if (m.action === 'ladder') m.grace = 2;
    m.action = '';
    if (m.buffered && m.grace) {
      m.grace = m.buffered = 0;
      const high = p.holding === 'tray' ? 0 : edge(ways, x, y, z, sin, cos, grounded ? -v[0] * sin - v[2] * cos : 0, m, len <= 0.2, world);
      if (high > 0) {
        m.action = high < CHEST ? 'vault' : 'climb';
        m.ticks = high < CHEST ? VAULT : CLIMB;
      } else if (high === 0 && (wet > 0.4 || !world.blocked?.(x, y, z, radius, 1.75) || world.blocked(x, y, z, radius, 1.29))) { // Where he cannot stand up there is nothing to jump into: his head went through the boards and they threw him out at the side.
        v[1] = wet > 0.4 ? 4.1 : 6.05;
        m.leap = LEAPS;
      }
    } else if (
      !down &&
      grounded &&
      !m.cooldown &&
      wet < 0.45 &&
      p.holding !== 'tray' &&
      (pressed & B.dive || (pressed & B.crouch && (gait.on ? v[0] ** 2 + v[2] ** 2 > 16 : sprint || v[0] ** 2 + v[2] ** 2 > 31)))
    ) {
      const dive = !!(pressed & B.dive);
      m.action = dive ? 'dive' : 'slide';
      m.ticks = dive ? 14 : 18;
      m.cooldown = 30;
      const speed = gait.on ? (dive ? 6.6 : 7.4) : dive ? 9 : 10.2;
      let ax = len > 0.1 ? dx : -sin, az = len > 0.1 ? dz : -cos;
      // Going down he keeps the way he runs. He can bend it by 35 degrees, but the keys
      // cannot throw a sprinting man into a slide the other way.
      const now = Math.sqrt(v[0] * v[0] + v[2] * v[2]), wide = Math.sqrt(ax * ax + az * az);
      if (gait.on && !dive && now > 2) {
        const hx = v[0] / now, hz = v[2] / now, along = (hx * ax + hz * az) / wide;
        if (along < 0) { ax = hx; az = hz; }
        else if (along < 0.82) {
          const side = hx * az - hz * ax > 0 ? 0.572 : -0.572;
          ax = hx * 0.82 - hz * side; az = hz * 0.82 + hx * side;
        }
      }
      v[0] = ax * speed;
      v[2] = az * speed;
      v[1] = dive ? 3.8 : 0;
      if (dive) m.leap = LEAPS;
    }
  }
  // Somebody has put him elsewhere in the middle of it. The edge he was climbing is not here, and he must not fly there.
  if (m.ticks && (m.action === 'vault' || m.action === 'climb') && Math.hypot(m.x - x, m.y - y, m.z - z) > 4) {
    m.ticks = 0;
    m.action = '';
  }
  if (m.ticks && (m.action === 'vault' || m.action === 'climb')) {
    const far = Math.sqrt((m.x - x) ** 2 + (m.z - z) ** 2),
      ask = len > 0.2 ? (far > 0.02 ? (dx * (m.x - x) + dz * (m.z - z)) / far : 0) * (sprint ? run : walking) : 0,
      went = over(ways, m, pos, v, ask, dt, len > 0.2),
      // He is up when a floor carries him, and not a foot's length before it: off a ladder he fell back through the hole he had just come out of.
      goes = went === 'up' && m.action === 'climb' && far > 0.1 && support(world, pos[0], pos[2], pos[1] + STEP) < pos[1] - 0.5 ? 'on' : went;
    if (goes === 'off') m.ticks = 0;
    else {
      p.stance = goes !== 'up' && --m.ticks ? 'mantle' : low || world.blocked?.(pos[0], pos[1], pos[2], radius, 1.75) ? 'crouch' : 'stand';
      if (goes === 'up') m.ticks = 0;
      return p;
    }
  }
  // Nobody runs his forehead into a beam. Where only the head is in the way of the next step, he ducks before it.
  const push = Math.hypot(dx, dz),
    nx = x + (dx / push) * 0.4,
    nz = z + (dz / push) * 0.4;
  // What only his shoulder brushes, like the next flight of a stair beside him, is a wall to slide along. He ducks for it when he gets no further.
  // Once he has ducked for it he stays down as long as his shoulders would touch it: slantwise at the edge of a stage he used to bob up and down ten times a second.
  const skull = gait.on && (m.pressing ?? 0) < 12 && !ducked ? 0.15 : radius;
  const hangs = (X: number, Z: number, r: number) => !!(world.hangs ? world.hangs(X, y, Z, r, 1.75) : world.blocked?.(X, y, Z, r, 1.75));
  const beam =
    grounded && !swimming && !down && !low && push > 0.3 && hangs(nx, nz, skull) && !world.blocked!(nx, y, nz, radius, 1.29);
  // Somebody who crept in under it stays down there.
  const under = p.stance === 'crouch' ? !!world.blocked?.(x, y, z, radius, 1.75) : hangs(x, z, radius);
  const crouch = low || beam || (under && (skull === radius || world.blocked!(x, y, z, skull, 1.75)));
  const height = down || floored || (m.ticks && m.action !== 'gap') ? 0.89 : crouch || under ? 1.29 : 1.75;
  if (m.ticks) {
    const drag = m.action === 'dive' ? 0.994 : 0.953;
    v[0] *= drag;
    v[2] *= drag;
    if (m.action !== 'gap') {
      p.stance = m.action === 'slide' ? 'slide' : 'dive';
      --m.ticks;
    }
  } else {
    const speed =
      (p.carrying ? 0.6 : 1) *
      (trapped ? 0.32 : down ? (gait.on ? PACE.crawl : 1.3) : crouch ? (gait.on && p.aiming ? PACE.creep : creeping) : p.aiming ? aimed : sprint ? run : walking) *
      (wet > 0.6 ? 0.45 : wet > 0.15 ? 0.72 : 1);
    // A jump keeps its takeoff velocity. There is a little steering in
    // flight, but releasing the stick cannot plant a foot in mid-air.
    const air = !gait.on || swimming ? 0.091 : floored || !len ? 0 : 0.012;
    const a = grounded ? (len || slip > 0.3 ? 0.49 : 0.64) * (1 - 0.91 * slip) : air;
    // Somebody else's arms move him, at the velocity the host gave him.
    if (!hauled) {
      const pace = (floored ? 0 : hauling ? Math.min(speed, pull(p.hands)) : speed) * (p.crush && len ? crowdLeaves(p.crush, dx, dz) : 1);
      if (gait.on && grounded && !swimming) {
        const on = len > 0.05 && !down ? pace * (faces ? facing((-dx * sin - dz * cos) / Math.sqrt(dx * dx + dz * dz)) : 1) * (slip < 1 ? 1 - (1 - hill(world, p, dx, dz, pace)) * (1 - slip) : 1) : pace;
        m.wish = packWish(dx * on, dz * on);
        askX = dx * on;
        askZ = dz * on;
        if (reeling(staggers)) reel(v, dx * on, dz * on, staggers!);
        else if (staggers) stagger(v, dx * on, dz * on);
        // Between other people's feet there is no room to dig in: a crowd carries off whoever runs against it.
        else drive(v, dx * on, dz * on, (1 - 0.91 * slip) * (p.crush ? 0.66 : 1), dt, faces || crouch || !!p.crush);
        // On a floor that tips his shoes hold against the pull, and the further he slides the more, but the less the steeper it is.
        if (slip) {
          const steep = Math.sqrt(downX * downX + downZ * downZ), a = downX / steep, b = downZ / steep, back = (v[0] - dx * on) * a + (v[2] - dz * on) * b;
          if (back > 0) {
            // Sprinting back up the slope, dig in against the slide. Without
            // this he stands and runs downhill backwards for another second.
            // Only brake the downhill component, never add climbing speed.
            let hold = back * 0.49 * (1 - 0.91 * slip) * Math.min(1, slip * 3);
            const downhill = v[0] * a + v[2] * b - hold, uphill = -dx * a - dz * b;
            if (sprint && on > PACE.jog && !staggers && downhill > 0 && uphill > 0) hold += Math.min(downhill, 7 * dt) * uphill * slip;
            v[0] -= a * hold;
            v[2] -= b * hold;
          }
        }
      } else {
        const rode = grounded || swimming ? undefined : m.rode;
        v[0] += (dx * pace + (rode ? rodeX(rode) : 0) - v[0]) * a;
        v[2] += (dz * pace + (rode ? rodeZ(rode) : 0) - v[2]) * a;
      }
    }
    p.stance = down ? 'downed' : floored ? 'dive' : crouch ? 'crouch' : 'stand';
  }
  if (slip) {
    // Who works his way up on all he has gets a quarter less of the pull.
    const pull = 18 * dt * slip * (gait.on && len > 0.2 && dx * downX + dz * downZ < 0 ? 1 - 0.25 * slip : 1);
    v[0] += downX * pull;
    v[2] += downZ * pull;
  }
  // Two who slide down the same slope in each other's place steer apart, to the sides: the one with the smaller number to the left.
  if (slip > 0.6 && p.stunt?.kind === 'skid' && world.crew) {
    const steep = Math.hypot(downX, downZ) || 1, sideX = -downZ / steep, sideZ = downX / steep;
    for (const q of world.crew) {
      if (q.id === p.id || q.stunt?.kind !== 'skid' || q.stunt.on !== p.stunt.on || Math.hypot(x - q.position[0], y - q.position[1], z - q.position[2]) > 0.65) continue;
      const d = (x - q.position[0]) * sideX + (z - q.position[2]) * sideZ, push = 9 * dt * (Math.abs(d) > 0.03 ? Math.sign(d) : p.id < q.id ? -1 : 1);
      v[0] += sideX * push;
      v[2] += sideZ * push;
    }
  }
  if (slip > 0.6 && !down && !floored && !m.ticks && v[1] <= 0 && v[0] * downX + v[2] * downZ > 2.2 * Math.hypot(downX, downZ)) {
    p.stunt = { kind: 'skid', on: course!.found, t: p.stunt ? p.stunt.t + 1 : 0, n: 0, u: 0, face: Math.atan2(-v[0], -v[2]) };
    p.stance = 'slide';
  } else if (p.stunt) delete p.stunt;
  // A running approach to a missing roof section can carry across a
  // short gap. Require both a supported landing and clearance along the
  // entire arc. A deliberate crouched drop and an open edge stay drops.
  if (
    grounded &&
    !m.ticks &&
    !down &&
    !trapped &&
    !swimming &&
    deck < 0 &&
    !p.aiming &&
    input.moveY > 0.45 &&
    (!low || b & B.use) &&
    v[1] <= 0 &&
    world.missingRoof
  ) {
    const speed = Math.hypot(v[0], v[2]);
    if (speed > 1.25) {
      const ux = v[0] / speed,
        uz = v[2] / speed;
      const x1 = x + ux * 0.32,
        z1 = z + uz * 0.32;
      if (support(world, x1, z1, y + STEP) < y - 1.5 && world.missingRoof(x1, y, z1)) {
        for (let span = 1.2; span <= 4.81; span += 0.2) {
          const tx = x + ux * span,
            tz = z + uz * span,
            top = support(world, tx, tz, y + 0.48);
          if (
            Math.abs(y - top) > 0.48 ||
            Math.abs(support(world, tx - ux * 0.23, tz - uz * 0.23, top + 0.4) - top) > 0.35
          )
            continue;
          const ticks = Math.max(12, Math.ceil(span / (7.2 * dt)));
          let clear = true;
          for (let j = 1; j <= ticks; j++) {
            const t = j / ticks,
              h = y + (top - y) * t + 9 * (ticks * dt) ** 2 * t * (1 - t);
            if (world.blocked?.(x + ux * span * t, h, z + uz * span * t, radius, 1.75)) {
              clear = false;
              break;
            }
          }
          if (!clear) continue;
          m.action = 'gap';
          m.ticks = ticks;
          m.grace = m.buffered = 0;
          m.x = (ux * span) / (ticks * dt);
          m.z = (uz * span) / (ticks * dt);
          v[1] = (top - y) / (ticks * dt) + 9 * dt * (ticks + 1);
          break;
        }
      }
    }
  }
  if (flow && deck < 0) {
    // What flows takes hold of as much of him as stands in it, and he leans against it. Where it pulls harder than shoes hold he goes down.
    const share = flow.kind === 'water' ? Math.max(0, Math.min(1, (Math.max(wet, flow.level - y)) / 1.1)) : 1, [a, , c] = v;
    takes(v, flow, share);
    if (grounded && !swimming && !down && Math.hypot(v[0] - a, v[2] - c) > 0.75 * G * dt) { hurl(p, [0, 0, 0]); return p; }
  }
  if (m.action === 'gap' && m.ticks) {
    v[0] = m.x;
    v[2] = m.z;
    p.stance = 'air';
    m.ticks--;
  }
  // In the air over a load that moves he goes with it first, in one step, and only what he does himself is split below. One axis at a time he would be
  // beside the load for half of the step, its rail would hold him there, and he would lose that half of its speed.
  let ridesX = 0, ridesZ = 0;
  if (m.rode && !grounded && !swimming) {
    let toX = pos[0] + rodeX(m.rode) * dt, toZ = pos[2] + rodeZ(m.rode) * dt;
    const free = () => { const h = support(world, toX, toZ, y + STEP); return h <= y + STEP && !world.blocked?.(toX, Math.max(y, h), toZ, radius, height); };
    let goes = free();
    // What he touches there may be a rail or a chain of the load itself. That goes the same way: it pushes him aside and does not stop him.
    if (!goes && course) {
      const deep = course.overlap(toX, y, toZ, radius, height);
      if (deep > 0 && deep < 0.15 && course.moving(course.found)) {
        toX += course.normal[0] * (deep + 0.002);
        toZ += course.normal[2] * (deep + 0.002);
        goes = free();
      }
    }
    if (goes) {
      ridesX = rodeX(m.rode);
      ridesZ = rodeZ(m.rode);
      pos[0] = toX;
      pos[2] = toZ;
    }
  }
  v[0] -= ridesX;
  v[2] -= ridesZ;
  const feet = grounded && !swimming && !m.ticks && !down;
  const touches = stride(p, world, (v[0] + (p.swept ? p.swept[0] : 0)) * dt, (v[2] + drift + (p.swept ? p.swept[1] : 0)) * dt, dt, radius, height, gait.on && feet && !m.thrown && !inOtherHands(p) ? { x: askX, z: askZ } : undefined);
  v[0] += ridesX;
  v[2] += ridesZ;
  // Whoever lies on the ground does not move because he lies, not because a wall holds him.
  // Nor does he in somebody else's hands or at the end of a rope: there he walked off for one tick and was pulled back in the next.
  // Gliding along the side of a hole he reaches for its edge just as well.
  if (touches && (feet || (swimming && !m.ticks)) && !floored && !hauled && len > 0.2) m.pressing = Math.min(12, (m.pressing ?? 0) + 1);
  else if (m.pressing) delete m.pressing;
  // Whoever has the speed of a boat he left is a step of it ahead of the boat here, which goes after him. Counted like that he was over its boards again and stood there with all of that speed.
  const ahead = m.rode === undefined ? 0 : dt;
  const boarding = world.deckAt?.(pos[0] - (ahead && rodeX(m.rode!) * ahead), y, pos[2] - (ahead && rodeZ(m.rode!) * ahead)) ?? -1;
  if (boarding >= 0 && v[1] <= 0) {
    p.deck = boarding;
    p.swimming = false;
    delete m.leap;
    if (m.rode !== undefined) {
      // On the boards his speed is the one he has over them.
      const way = world.deckSpeed?.(boarding);
      if (way) { v[0] -= way[0]; v[2] -= way[2]; }
      delete m.rode;
    }
    pos[1] = world.deckHeight!(boarding);
    v[1] = 0;
    return p;
  }
  if (p.deck !== undefined) {
    // Whoever jumps on a boat under way stays with it as long as he is over its boards: carryDeck() and the pictures of all players hang on `deck`. It let go of him with
    // the jump, at 14 m/s he came down nine metres behind it. Beside the boards he has left it, and its speed is his until he comes down, like that of any load he jumps off.
    const boat = p.deck, onward = !swimming && !hauled && !!world.overDeck?.(boat, pos[0], pos[2]) && y > world.deckHeight!(boat) - 0.12;
    if (!onward) {
      delete p.deck;
      const way = swimming || hauled ? undefined : world.deckSpeed?.(boat);
      if (way && way[0] * way[0] + way[2] * way[2] > 0.01) {
        v[0] += way[0];
        v[2] += way[2];
        if (gait.on) m.rode = packRode(way[0], way[2]);
        // It carries nobody any more in this tick, so he goes this step of it himself.
        const x = pos[0] + way[0] * dt, z = pos[2] + way[2] * dt;
        if (!world.blocked?.(x, y, z, radius, height)) { pos[0] = x; pos[2] = z; }
      }
    }
  }
  if (swimming) {
    const level = world.waterHeight!(pos[0], pos[2], chest(y));
    const bed = support(world, pos[0], pos[2], y + STEP);
    if (level - bed > (world.swimDepth?.(pos[0], pos[2]) ?? 1.35)) {
      pos[1] = Math.max(bed, y + Math.max(-0.15, Math.min(0.24, level - 1.24 - y)));
      v[1] = 0;
      return p;
    }
  }
  // A jump of his own is over as soon as it is on the flat. Whatever goes on after that is a fall.
  v[1] -= (m.leap || m.action === 'gap' ? JUMPS : G) * dt;
  if (m.leap && !--m.leap) delete m.leap;
  const floor = footing(pos[0], pos[2]);
  const ny = y + v[1] * dt;
  if (ny <= floor || (grounded && v[1] <= 0 && y - floor < 0.4)) {
    const came = flew && m.rode === undefined;
    let differs = 0;
    delete m.leap;
    delete m.rode;
    // On something that moves, his speed is the one he has over it.
    const onto = gait.on && flew && course ? course.under([pos[0], floor, pos[2]], course.now) : -1;
    if (onto >= 0) {
      const [a, d, c] = course!.speedAt(onto, [pos[0], floor, pos[2]], course!.now);
      v[0] -= a;
      v[1] = Math.min(0, v[1] - d);
      v[2] -= c;
      // He did not come from it: what his legs cannot run along with takes hold of his feet.
      if (came && !down && !hauled && !floored && m.action !== 'dive' && a * a + c * c > 0.25) {
        const run = Math.max(0, Math.min(LEGS, v[0] * dx + v[2] * dz)) * (len > 0.05 ? 1 : 0);
        differs = Math.sqrt((v[0] - dx * run) ** 2 + (v[2] - dz * run) ** 2);
      }
    }
    // Out of more than four metres no legs hold him: he goes down, and gets up again like anybody else.
    if (gait.on && !down && !hauled && v[1] < -9 && m.action !== 'dive') {
      const into = -v[1];
      pos[1] = floor;
      v[0] *= 0.7;
      v[1] = 0;
      v[2] *= 0.7;
      topple(p, rises(into), false);
      p.stance = 'dive';
      return p;
    }
    if (differs >= OFF_FEET) {
      pos[1] = floor;
      v[1] = 0;
      topple(p, rises(differs * 0.6), false);
      p.stance = 'dive';
      return p;
    }
    if (differs > 1) m.thrown = REEL.mark + Math.min(REEL.steps, Math.round(3 + 5 * differs));
    if (!down && (v[1] < -7.6 || (m.action === 'dive' && v[1] < -2))) {
      m.action = 'roll';
      m.ticks = 8;
      p.stance = 'dive';
    }
    if (m.action === 'gap') {
      m.ticks = 0;
      m.action = '';
      p.stance = 'stand';
    }
    pos[1] = floor;
    v[1] = 0;
  } else {
    if (v[1] > 0 && world.blocked?.(pos[0], ny, pos[2], radius, height)) v[1] = 0;
    else pos[1] = ny;
    if (!down && !m.ticks) p.stance = 'air';
    // What carried him gives him its speed when he leaves it.
    if (ridden[0] || ridden[1] || ridden[2]) {
      // All of it: whoever jumps off a load that sinks sinks with it, and lands on it again.
      for (let i = 0; i < 3; i++) v[i] += ridden[i] / dt;
      if (gait.on) m.rode = packRode(ridden[0] / dt, ridden[2] / dt);
      if (p.stunt) delete p.stunt;
    }
  }
  return p;
}

export { stepVehicle } from './vehicle.ts';
