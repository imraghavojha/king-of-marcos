import { CLIMB, edge, over } from './over.ts';
import { TICK_DT as dt } from './constants.ts';
import { freePosition, type MovementWorld } from './movement.ts';
import { Button as B, type InputFrame, type PlayerState, type Vec3, type VehicleState } from './types.ts';

// Under water. Everything that moves somebody there is here, because his own machine runs it before the server answers. See src/sim/UNDER.md.
// A mission without `under` never gets past the question whether there is a `world.under`.

declare module './types.ts' {
  interface PlayerState {
    /** He is under water. He swims in all three directions, with `swimming`, or a great wave has him (`swept`), without. */
    under?: true;
    /** Ticks of air left. Absent: his lungs are full. Read it with breathOf(). */
    air?: number;
  }
}
declare module './movement.ts' {
  interface MovementWorld {
    /** Where one can go under. Only in missions with `under`. */
    under?: Under;
  }
}
/** The same shape as Area in src/sim/mission.ts. */
interface Place { center: Vec3; radius: number; height?: number; points?: readonly (readonly [number, number])[] }
/**
 * A box in which the water stands at a height of its own. `level` at its floor or below: a dry room. Later ones win where two overlap.
 * Where one comes up into it from below, let the box reach 1.5 m under its level.
 */
export interface Pocket { id: string; at: Vec3; half: Vec3; level: number }
/** What a mission says about it. */
export interface Waters { under?: readonly Place[]; pockets?: readonly Pocket[]; breath?: number }
export interface Under { areas: readonly Place[]; pockets: readonly Pocket[]; /** Ticks of air in full lungs. */ full: number }

/** Seconds of air, and until they are full again. */
export const BREATH = 14, REFILL = 1.5;
/** Metres per second. */
export const SPEEDS = { swim: 2.4, sprint: 3.4, rise: 0.5, /** Outside every area the water carries him up. */ out: 1.5, hurt: 0.8 } as const;
/** He lies in the water, so he is no taller than somebody who crawls. FLOAT: how deep the feet are when the head is out. */
export const TALL = 0.89, FLOAT = 1.24;
const R = 0.31, STEP = 0.39,
  /** Less water than this and there is nowhere to go down to. */
  SHALLOW = 1.7,
  /** Whoever falls in faster than this goes under. */
  PLUNGE = -8.1,
  /** As much of a step as he takes in one tick. */
  GLIDE = 0.12,
  /** The point of a body that says which water it is in. */
  CHEST = 0.95,
  /** Share of the wanted speed he takes up in one tick. */
  GRIP = 0.2;

const lakes = new WeakMap<object, MovementWorld['waterHeight']>();
/** Called wherever a World is built for a mission, on the server and on every player's machine. */
export function installUnder(w: MovementWorld, m: Waters) {
  if (!m.under?.length) return;
  if (!lakes.has(w)) lakes.set(w, w.waterHeight?.bind(w));
  const lake = lakes.get(w), { pockets = [] } = m;
  w.under = { areas: m.under, pockets, full: Math.round(30 * (m.breath ?? BREATH)) };
  w.waterHeight = (x, z, y) => {
    if (y !== undefined) for (let i = pockets.length - 1; i >= 0; i--) if (within(pockets[i], x, y, z)) return pockets[i].level;
    return lake?.(x, z) ?? -Infinity;
  };
}
/** What movement asks with: the height of the water for a body whose feet are at y. */
export const chest = (y: number) => y + CHEST;
const within = ({ at, half }: Pocket, x: number, y: number, z: number) => Math.abs(x - at[0]) <= half[0] && Math.abs(y - at[1]) <= half[1] && Math.abs(z - at[2]) <= half[2];
export function mayGoUnder(d: Under, x: number, y: number, z: number) {
  return d.areas.some((a) => {
    if ((a.center[0] - x) ** 2 + (a.center[2] - z) ** 2 > a.radius ** 2 || Math.abs(y - a.center[1]) > (a.height ?? Infinity)) return false;
    if (!a.points) return true;
    let odd = false;
    for (let i = 0, j = a.points.length - 1; i < a.points.length; j = i++) {
      const p = a.points[i], q = a.points[j];
      if (p[1] > z !== q[1] > z && x < ((q[0] - p[0]) * (z - p[1])) / (q[1] - p[1]) + p[0]) odd = !odd;
    }
    return odd;
  });
}
/** Metres of water above a point. Less than nothing in the air, and -Infinity where there is no water at all. The one number for the picture and for sound. */
export const depthAt = (w: MovementWorld, x: number, y: number, z: number) => (w.waterHeight?.(x, z, y) ?? -Infinity) - y;
/** Keep the whole picture on one side, including the ripples across the lens. Metres. */
export const LENS_GAP = 0.3;
/**
 * How far the lens has to go up or down to be on the same side of the surface as the head it follows. `head` is the point beside his
 * shoulder that it turns about, `lens` where it would stand. A swimmer's side is known even while the shoulder changes height.
 */
export function lensDip(w: MovementWorld, head: Readonly<Vec3>, lens: Readonly<Vec3>, submerged?: boolean) {
  const [x, y, z] = submerged === undefined ? head : lens;
  const level = w.waterHeight?.(x, z, y) ?? -Infinity;
  if (!Number.isFinite(level)) return 0;
  let target = lens[1];
  if (submerged !== undefined) target = submerged ? Math.min(target, level - LENS_GAP) : Math.max(target, level + LENS_GAP);
  else if (y < level - 0.2) target = Math.min(target, level - 0.2);
  else if (y > level + 0.12) target = Math.max(target, level + 0.12);
  return target === lens[1] || w.blocked?.(lens[0], target - 0.1, lens[2], 0.15, 0.2) ? 0 : target - lens[1];
}
/** 1 with full lungs, 0 when they are empty. `m`: the mission, if it has a `breath` of its own. */
export const breathOf = (p: PlayerState, m: Waters = {}) => (p.air === undefined ? 1 : p.air / Math.round(30 * (m.breath ?? BREATH)));

const support = (w: MovementWorld, x: number, z: number, limit: number) => Math.max(w.groundHeight(x, z, limit), w.vehicleTop?.(x, z, limit) ?? -Infinity);
/** Underside of a boat above him. One with people in it is no obstacle for walkers, and for him it is a roof all the same. */
const DRAUGHT = 0.35;
function hull(w: MovementWorld, x: number, y: number, z: number) {
  const { boats } = w as { boats?: readonly VehicleState[] };
  if (boats) for (const v of boats) {
    if (v.kind !== 'glassBoat' || !(v.health > 0) || v.position[1] < y) continue;
    const s = 2 * v.rotation[1] * v.rotation[3], c = 1 - 2 * v.rotation[1] ** 2, dx = x - v.position[0], dz = z - v.position[2];
    if (Math.abs(dx * c - dz * s) < 1.36 + R && Math.abs(dx * s + dz * c) < 3.2 + R && y + TALL > v.position[1] - DRAUGHT) return true;
  }
  return false;
}
/**
 * How far a piece of the course that moves reaches into him from above. The host measures everybody as if he crouched, 1.29 m, when it
 * decides who is caught between two pieces (src/sim/heave.ts). So he keeps that much from them, and gets on with less from what rests.
 */
function pressed(w: MovementWorld, x: number, y: number, z: number) {
  const c = w.course, deep = c ? c.overlap(x, y, z, R, 1.29) : 0;
  return deep > 0.005 && c!.normal[1] < 0 && c!.moving(c!.found) ? deep : 0;
}
/** Does he go under water here, or is he already so deep that his head is? `low`: he holds the key for it. */
export function goesUnder(p: PlayerState, w: MovementWorld, low: boolean) {
  if (!w.under || !w.waterHeight) return false;
  const [x, y, z] = p.position, level = w.waterHeight(x, z, chest(y));
  return mayGoUnder(w.under, x, y + 0.45, z) && ((low && p.stance !== 'downed' && !p.netTicks && p.hooked === undefined && p.carrying === undefined && level - support(w, x, z, y + STEP) > SHALLOW) || p.velocity[1] < PLUNGE || level - y > FLOAT + 0.45);
}
const shut = (w: MovementWorld, x: number, y: number, z: number) => !!w.blocked?.(x, y, z, R, TALL) || hull(w, x, y, z);

/**
 * One step of somebody in the water of a mission with `under`. False: he is not under it, and walks and swims as everywhere.
 * `b` are the keys that count, `fresh` those that are new.
 */
export function stepUnder(p: PlayerState, input: InputFrame, b: number, fresh: number, w: MovementWorld): boolean {
  const d = w.under!, pos = p.position, v = p.velocity, m = p.motion!, [x, y, z] = pos;
  const level = w.waterHeight!(x, z, chest(y)), depth = level - y, bed = support(w, x, z, y + STEP);
  const wet = (w.deckAt?.(x, y, z) ?? -1) < 0 && depth > 1.05 && level - bed > (w.swimDepth?.(x, z) ?? 1.35), here = mayGoUnder(d, x, y + 0.45, z);
  const down = p.stance === 'downed', held = !!p.netTicks || p.hooked !== undefined || p.draggedBy !== undefined, low = !!(b & B.crouch) && !down;
  const busy = held || p.carrying !== undefined || p.dragging !== undefined || !!p.floored;
  if (!wet || (!p.under && !(here && ((low && !busy && level - bed > SHALLOW) || v[1] < PLUNGE || depth > FLOAT + 0.45)))) {
    delete p.under;
    if (p.air !== undefined && (p.air += Math.ceil(d.full / (30 * REFILL))) >= d.full) delete p.air;
    return wet && here && !down && !busy && heave(p, input, fresh, w);
  }
  p.under = true;
  p.swimming = true;
  p.aiming = false;
  p.stance = down ? 'downed' : 'crouch';
  delete p.deck;
  m.ticks = m.buffered = m.grace = 0;
  m.action = '';
  delete m.pressing;
  // Whoever is out cold does not breathe. He keeps enough for the way up, for himself or for the friend who wakes him.
  p.air = Math.max(down ? Math.ceil(d.full / 3) : 0, (p.air ?? d.full) - 1);
  if (freePosition(w, pos, R, TALL) && Math.hypot(pos[0] - x, pos[1] - y, pos[2] - z) > 0.01) v[0] = v[1] = v[2] = 0;

  // Forward is where he looks, up and down too.
  const sin = Math.sin(p.yaw), cos = Math.cos(p.yaw), flat = Math.cos(p.pitch), f = p.floored ? 0 : input.moveY, side = p.floored ? 0 : input.moveX;
  let X = side * cos - f * sin * flat, Y = f * Math.sin(p.pitch) + (b & B.jump ? 1 : 0) - (low ? 1 : 0), Z = -side * sin - f * cos * flat;
  const length = Math.sqrt(X * X + Y * Y + Z * Z), quick = !!(b & B.sprint) && f > 0.2;
  const speed = (down || held ? SPEEDS.hurt : quick ? SPEEDS.sprint : SPEEDS.swim) / Math.max(1, length);
  X *= speed;
  Z *= speed;
  Y = length > 0.05 ? Y * speed : SPEEDS.rise;
  if (down) Y = Math.max(Y, SPEEDS.hurt);
  if (!here) Y = SPEEDS.out;
  // Just below the surface the head comes out by itself, unless he means to stay down.
  else if (!low && level - pos[1] < FLOAT + 0.35 && Y > -0.6) Y = Math.max(Y, 1.2);
  // What flows takes him with it, slowly at first, and he swims in it.
  const flow = w.course?.state.streams?.length ? w.course.flow([pos[0], pos[1] + 0.45, pos[2]]) : null, [a, e, c] = flow?.kind === 'water' ? flow.v : [0, 0, 0], grip = flow?.kind === 'water' ? GRIP * 0.4 : GRIP;
  v[0] += (X + a - v[0]) * grip;
  v[1] += (Y + e - v[1]) * grip;
  v[2] += (Z + c - v[2]) * grip;

  const push = pressed(w, ...pos);
  if (push) {
    pos[1] = Math.max(pos[1] - push, Math.min(pos[1], support(w, pos[0], pos[2], pos[1] + STEP)));
    v[1] = Math.min(v[1], 0);
  }
  const move = [v[0] * dt, 0, (v[2] + (flow?.kind === 'water' ? 0 : (w.wavePush?.(pos[0], pos[1], pos[2]) ?? 0))) * dt];
  let lifted = false;
  const go = (dx: number, dz: number) => {
    const floor = support(w, pos[0] + dx, pos[2] + dz, pos[1] + STEP), h = Math.max(pos[1], floor);
    if (floor > pos[1] + STEP || shut(w, pos[0] + dx, h, pos[2] + dz)) return false;
    // Over a bench or a step he glides. All at once would be a jerk.
    if (floor > pos[1] + GLIDE && !shut(w, pos[0], pos[1] + GLIDE, pos[2])) {
      if (!lifted) pos[1] += GLIDE;
      return (lifted = true);
    }
    pos[0] += dx;
    pos[1] = h;
    pos[2] += dz;
    return true;
  };
  const along = go(move[0], 0), across = go(0, move[2]);
  if (!along && !across) {
    // A wall that stands at an angle. He glides along it: a corner that holds on to him would cost him his air.
    const far = Math.hypot(move[0], move[2]);
    for (const turn of [0.4, -0.4, 0.8, -0.8, 1.2, -1.2]) {
      const c = Math.cos(turn), s = Math.sin(turn);
      if (far > 0.004 && go((move[0] * c - move[2] * s) * c, (move[2] * c + move[0] * s) * c)) break;
    }
  }
  if (!along) v[0] = 0;
  if (!across) v[2] = 0;

  const floor = support(w, pos[0], pos[2], pos[1] + STEP), next = pos[1] + v[1] * dt;
  if (next <= floor) {
    pos[1] = floor;
    if (v[1] < 0) v[1] = 0;
  } else if (!shut(w, pos[0], next, pos[2])) {
    if (v[1] > 0 && pressed(w, pos[0], next, pos[2])) v[1] = 0;
    else pos[1] = next;
  }
  else {
    // The rim of a hole. He slips round it if there is room beside.
    const free = RIM.find(([dx, dz]) => !shut(w, pos[0] + dx, next, pos[2] + dz) && !shut(w, pos[0] + dx, pos[1], pos[2] + dz) && support(w, pos[0] + dx, pos[2] + dz, pos[1] + STEP) <= Math.max(next, pos[1]));
    if (free) {
      pos[0] += free[0];
      pos[1] = next;
      pos[2] += free[1];
    } else v[1] = 0;
  }
  const top = w.waterHeight!(pos[0], pos[2], chest(pos[1])) - FLOAT;
  if (pos[1] >= top && v[1] >= 0) {
    // Air is only where a head fits.
    if (w.blocked?.(pos[0], top, pos[2], R, 1.6) || hull(w, pos[0], top, pos[2])) pos[1] = Math.min(pos[1], Math.max(top, floor) + 0.25);
    else {
      pos[1] = Math.max(top, floor);
      v[1] = 0;
      delete p.under;
      if (!down) p.stance = 'stand';
    }
  }
  return true;
}
/**
 * Something else holds him, and he does not swim. Only a wave can have somebody and leave him under water. His breath waits meanwhile:
 * he can do nothing about it.
 */
export function stillUnder(p: PlayerState, w: MovementWorld) {
  if (p.under && (p.stunt?.kind !== 'swept' || depthAt(w, p.position[0], p.position[1] + CHEST, p.position[2]) < 0)) delete p.under;
}
const RIM = Array.from({ length: 8 }, (_, k) => [Math.cos((k * Math.PI) / 4) * 0.1, Math.sin((k * Math.PI) / 4) * 0.1]);

/** Out of the water over an edge: a jetty, the rim of a hatch, the floor of a dry room. Up to 0.7 m above the water. */
function heave(p: PlayerState, input: InputFrame, fresh: number, w: MovementWorld): boolean {
  const m = p.motion!, pos = p.position, [x, y, z] = pos, ways = { top: (X: number, Z: number, limit: number) => support(w, X, Z, limit), blocked: (X: number, Y: number, Z: number) => !!w.blocked?.(X, Y, Z, R, 1.75) };
  if (!(m.ticks && m.action === 'climb')) {
    if (!(fresh & B.jump) || w.ladder?.(x, y, z)) return false;
    const sin = Math.sin(p.yaw), cos = Math.cos(p.yaw), length = Math.hypot(input.moveX, input.moveY) || 1, f = length === 1 && !input.moveX && !input.moveY ? 1 : input.moveY / length, side = input.moveX / length;
    const ax = side * cos - f * sin, az = -side * sin - f * cos;
    if (!edge(ways, x, y, z, -ax, -az, 0, m)) return false;
    m.action = 'climb';
    m.ticks = CLIMB;
    m.buffered = m.grace = 0;
  }
  // As in movement.ts, which takes over as soon as he is out of the water.
  const goes = over(ways, m, pos, p.velocity, 0, dt);
  if (goes === 'off') {
    m.ticks = 0;
    m.action = '';
    return false;
  }
  if (goes === 'up') m.ticks = 1;
  p.swimming = false;
  p.stance = --m.ticks ? 'mantle' : 'stand';
  return true;
}
