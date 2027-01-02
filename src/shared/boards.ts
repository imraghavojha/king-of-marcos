import { Button as B, type EntityId, type InputFrame, type PlayerState, type VehicleId, type VehicleState } from './types.ts';
import { PACE, packRode } from './gait.ts';
import type { MovementWorld } from './movement.ts';
import { CLIMB, over, STEP } from './over.ts';
import { floorOf, outline, withinVehicle } from './vehicle.ts';

// Getting into a vehicle. Whoever presses the key anywhere beside one walks round it to the door by himself, and only there he is in it: from behind a bus he
// was at its wheel within one step, eight metres further on. Both sides of the wire take these steps, so his own machine shows them at once.

/** On his way round a vehicle to the door he gets in by. */
export interface Boards { car: EntityId; /** 1: on its right, -1: on its left. */ side: 1 | -1; /** Metres ahead of its middle. */ fore: number; /** Metres from its flank, if there is less room than usual. */ tight?: number; /** Over the open stern of a boat, so many metres to the right of its middle. */ stern?: number }

/** Has he his hands free where he sits? A passenger has, and so has whoever steers a horse or a golf cart: one hand does that. A wheel, a boat and a dirt bike take both.
 * The host, the lens, the cross and the choice of weapons all ask this. */
export const canUseWeaponInSeat = (id: number, v: Pick<VehicleState, 'kind' | 'occupants'> | undefined) => !v || v.occupants[0] !== id || v.kind === 'horse' || v.kind === 'golfCart';
/** Metres above `position` from where he looks and shoots while he sits there: high on a horse, low in a cart. Everywhere else `eyeHeight` counts. */
export const seatEye = (v: Pick<VehicleState, 'kind'> | undefined) => (v?.kind === 'horse' ? 2.2 : v?.kind === 'golfCart' ? 1.35 : undefined);

/** Metres from its flank to the middle of whoever stands at the door. */
export const BESIDE = 0.58;
/** And where a wall leaves no more than 0.67 m: he goes sideways to the door. */
export const TIGHT = 0.36;
/** Metres from his place beside it within which he takes hold of it: he has to be out of the way of a door, and under the saddle. From a metre off his legs stayed behind while he was drawn up. A bus is entered on foot anyway. */
export const holds = (kind: VehicleId) => (kind === 'bus' ? 0.8 : 0.25);
type Door = readonly [side: 1 | -1, fore: number];
/** Where he stands for the front and for the rear seats, metres ahead of the middle: behind the arc of the door, which is up to 1.36 m long. In front of it the door went
 * through him when it opened, and again when it shut. The rear seats of a pickup are its bed. */
const CLEAR: Partial<Record<VehicleId, readonly [front: number, rear: number]>> = { pickup: [-0.625, -1.375], sedan: [-0.375, -1.25], suburban: [-0.25, -1.3125] };
const BUS: readonly Door[] = [[1, 4.82], [1, -0.86]];
/** Has this seat a door of its own that somebody has to open? The bed of a pickup, a saddle, a golf cart and a boat have none, and a bus opens its doors itself. */
export const hasDoor = (kind: VehicleId, seat: number) => kind === 'sedan' || kind === 'suburban' || (kind === 'pickup' && seat < 2);
/** Steps from the door until he sits at the wheel, as long as the picture of it takes (client/characters/players/boarding.ts): up two steps and round to the seat of a bus, over the back of a horse. */
export const sits = (kind: VehicleId) => (kind === 'bus' ? 43 : kind === 'horse' ? 22 : 13);
/** The doors by which one gets to this seat, the best one first. The first seat is on the left, the second on the right, two rows. A bus has both its doors on the
 * right, and through the rear one nobody gets to the wheel without walking through the whole bus. */
export function doorsOf(kind: VehicleId, seat: number): readonly Door[] {
  if (kind === 'bus') return seat < 2 ? BUS : [BUS[1], BUS[0]];
  const own = seat % 2 ? 1 : -1, fore = CLEAR[kind]?.[seat > 1 ? 1 : 0] ?? 0;
  return [[own, fore], [-own as 1 | -1, fore]];
}
const place = (v: Pick<VehicleState, 'position' | 'rotation'>, right: number, ahead: number): [number, number] => {
  const s = 2 * v.rotation[1] * v.rotation[3], c = 1 - 2 * v.rotation[1] ** 2;
  return [v.position[0] + right * c - ahead * s, v.position[2] - right * s - ahead * c];
};
export const doorAt = (v: Pick<VehicleState, 'kind' | 'position' | 'rotation'>, side: number, fore: number, beside = BESIDE) => place(v, side * (outline[v.kind].wide + beside), fore);
/** The floor at a place beside it. On a slope the front door of a bus is a metre and a half higher than its middle, and that is no wall and no drop: so it is compared with the
 * ground under the bus at that door, and may lie further from its middle the further off the door is. -Infinity: a drop, or a wall. */
export function floorAt(world: Pick<MovementWorld, 'groundHeight'>, v: Pick<VehicleState, 'kind' | 'position' | 'rotation'>, x: number, z: number, fore: number, most = 1, up = 0.6) {
  const from = v.position[1], more = STEEP * Math.abs(fore);
  const [X, Z] = place(v, 0, fore), under = world.groundHeight(X, Z, from + up + more), floor = world.groundHeight(x, z, Math.max(from, under) + up);
  return Math.abs(floor - from) <= most + more && Math.abs(floor - under) <= most ? floor : -Infinity;
}
/** Metres up for each metre along: the steepest road a car stands on. */
const STEEP = 0.36;
/** The way round it on foot: where to go next, and how far it is in all. */
export function wayRound(v: Pick<VehicleState, 'kind' | 'position' | 'rotation'>, x: number, z: number, side: number, fore: number, beside = BESIDE): { x: number; z: number; far: number } {
  const o = outline[v.kind], s = 2 * v.rotation[1] * v.rotation[3], c = 1 - 2 * v.rotation[1] ** 2, dx = x - v.position[0], dz = z - v.position[2];
  // Its own frame, the door always on the right.
  const right = (dx * c - dz * s) * side, ahead = -dx * s - dz * c, out = o.wide + beside;
  let to: [number, number] = [out, fore], far = Math.sqrt((right - out) ** 2 + (ahead - fore) ** 2);
  // He touches its side, on the side of the door: a step away from it and along. He was sent round its end, with his shoulder against it, and stood there: beside the boat of mission 5 with "Get in" before him.
  if (right >= o.wide && right < o.wide + Math.min(0.38, beside - 0.02) && ahead < o.front && ahead > -o.back) to = [out, ahead + Math.max(right - out, Math.min(out - right, fore - ahead))];
  else if (right < o.wide + Math.min(0.38, beside - 0.02)) {
    far = Infinity;
    for (const end of [o.front + BESIDE, -o.back - BESIDE]) {
      const past = end > 0 ? ahead > end - 0.25 : ahead < end + 0.25, last = out + Math.abs(end - fore);
      // Beside it on the wrong side he first has to come to its end.
      const near = past || right > -o.wide - 0.05 ? Math.sqrt((out - right) ** 2 + (end - ahead) ** 2) + last - out : Math.sqrt((out + right) ** 2 + (end - ahead) ** 2) + out + last;
      if (near >= far) continue;
      far = near; to = past || right > -o.wide - 0.05 ? [out, end] : [-out, end];
    }
  }
  const [X, Z] = place(v, to[0] * side, to[1]);
  return { x: X, z: Z, far };
}
/** Faster than this it does not stand any more. */
export const ROLLS = 1.5;
/** Up to this speed he runs beside it to its door, 5.2 m/s at most. What is faster nobody gets into from the road: from two metres beside a car that passed at 60 km/h he sat in it within one tick. */
export const CATCH = 4;
/** The door with the shortest way to it. Behind the one there may be a wall or a drop. */
export function walkToDoor(world: MovementWorld, p: PlayerState, v: VehicleState): Boards | undefined {
  if (v.kind === 'glassBoat') return isAboard(p, v) ? (toSeat(p, v).far > THERE ? { car: v.id, side: 1, fore: 0 } : undefined) : toSide(world, p, v);
  if (Math.hypot(v.velocity[0], v.velocity[2]) > CATCH || p.swimming || p.position[1] > floorOf(v, p.position[0], p.position[2]) + 0.6 || withinVehicle(v, p.position[0], p.position[2], 0)) return;
  let best: Boards & { far: number } | null = null;
  for (const beside of [BESIDE, TIGHT]) {
    for (const [side, fore] of doorsOf(v.kind, v.occupants.length)) {
      const [x, z] = doorAt(v, side, fore, beside), y = floorAt(world, v, x, z, fore);
      if (y === -Infinity || world.blocked?.(x, y, z, 0.29, 1.7)) continue;
      const { far } = wayRound(v, p.position[0], p.position[2], side, fore, beside);
      if (!best || far < best.far) best = { car: v.id, side, fore, far, ...(beside === TIGHT && { tight: TIGHT }) };
      if (v.kind === 'bus') break;
    }
    if (best) break;
  }
  if (!best || best.far < holds(v.kind)) return;
  const { far: _, ...way } = best;
  return way;
}
/** Metres his middle is away from her side when he begins to climb: 0.31 is how wide he is. */
const ARMS = 0.34;
/** The rail of a boat, metres above its origin, and how far inside of it he comes down: on the bench along its side. */
const RAIL = 0.78, BENCH = 0.3, /** Metres ahead of and behind its middle where the side is low and straight. */ LOW = 2.6;
type Seen = Pick<VehicleState, 'kind' | 'position' | 'rotation'>;
/** In its own frame: metres to the right of its middle and ahead of it. */
const seen = (v: Seen, x: number, z: number) => { const s = 2 * v.rotation[1] * v.rotation[3], c = 1 - 2 * v.rotation[1] ** 2, dx = x - v.position[0], dz = z - v.position[2]; return [dx * c - dz * s, -dx * s - dz * c] as const; };
/** Metres from its side, less than nothing inside. */
const off = (v: Seen, x: number, z: number) => { const [right, ahead] = seen(v, x, z), o = outline[v.kind]; return Math.max(Math.abs(right) - o.wide, ahead - o.front, -ahead - o.back); };
/** A boat has no door. From the water or the shore he goes to its side where he is, or to the other one, and over it with his hands. He used to rise through its bottom. */
function toSide(world: MovementWorld, p: PlayerState, v: VehicleState): Boards | undefined {
  const [x, y, z] = p.position, [right, ahead] = seen(v, x, z);
  if (Math.hypot(v.velocity[0], v.velocity[2]) > ROLLS || y > v.position[1] + RAIL || y < v.position[1] + RAIL - 2.6 || off(v, x, z) < 0) return;
  // Behind her he goes in over the stern, which is open. Her side was the only way, and where she lay with the stern to the bank he walked against the stones and gave up.
  if (ahead < -outline[v.kind].back && Math.abs(right) < outline[v.kind].wide + 0.4) {
    const stern = Math.max(-CORNER, Math.min(CORNER, right)), [X, Z] = place(v, stern, -outline[v.kind].back - BESIDE), floor = Math.max(y, world.groundHeight(X, Z, y + STEP));
    if (floor - y <= STEP && !world.blocked?.(X, floor, Z, 0.29, 1.7)) return { car: v.id, side: right < 0 ? -1 : 1, fore: -LOW, stern };
  }
  const near = right < 0 ? -1 : 1, fore = Math.max(-LOW, Math.min(LOW, ahead));
  for (const side of [near, -near] as (1 | -1)[]) {
    const [X, Z] = doorAt(v, side, fore), floor = Math.max(y, world.groundHeight(X, Z, y + STEP));
    if (floor - y <= STEP && !world.blocked?.(X, floor, Z, 0.29, 1.7)) return { car: v.id, side, fore };
  }
}
/** At the stern he keeps so far from her middle at most, metres. */
const CORNER = 0.9, /** And comes down so far inside: there is no bench, and one that drifts on slid out from under him. */ WELL_IN = 0.9;
/** Where he goes over, so far outside or (less than nothing) inside. */
const rim = (v: Seen, b: Boards, beside = BESIDE) => b.stern === undefined ? doorAt(v, b.side, b.fore, beside) : place(v, b.stern, -outline[v.kind].back - beside);
/** Where he goes next from here on the way to a place beside it, and how far it is in all. */
export function onFoot(v: Seen, b: Boards, x: number, z: number): { x: number; z: number; far: number } {
  if (b.stern === undefined) return wayRound(v, x, z, b.side, b.fore, b.tight);
  const [X, Z] = rim(v, b);
  return { x: X, z: Z, far: Math.sqrt((X - x) ** 2 + (Z - z) ** 2) };
}
/** His step while he goes over the side. False: he is not there yet, and walks or swims. */
export function overSide(p: PlayerState, v: VehicleState | undefined, dt: number): boolean {
  const b = p.boards!, m = p.motion!;
  if (v?.kind !== 'glassBoat') return false;
  if (!(m.ticks && m.action === 'climb')) {
    const [x, z] = rim(v, b);
    // Not with his chest against her: from there his arms do not get over the rail, and he tried for ever.
    if (Math.hypot(p.position[0] - x, p.position[2] - z) > 0.3 || p.position[1] > v.position[1] + RAIL || off(v, p.position[0], p.position[2]) < ARMS) return false;
    m.action = 'climb';
    m.ticks = CLIMB;
    m.buffered = m.grace = 0;
  }
  const rail = v.position[1] + RAIL;
  // It lies on the water and is never quite still: the place he goes to goes with it.
  [m.x, m.z] = rim(v, b, b.stern === undefined ? -BENCH : -WELL_IN);
  m.y = rail;
  const goes = over({ top: (x, z, limit) => (off(v, x, z) < 0 && rail <= limit ? rail : -Infinity), blocked: (x, y, z) => y < rail - STEP + 0.01 && off(v, x, z) < 0.31 }, m, p.position, p.velocity, 0, dt, false);
  m.ticks = goes === 'on' ? m.ticks - 1 : 0;
  if (!m.ticks) m.action = '';
  // From her edge on she takes him along: she drifted on while he came down from it, and he was in the water again.
  const [vx, , vz] = v.velocity;
  if (!m.ticks && vx * vx + vz * vz > 0.01) { p.velocity[0] += vx; p.velocity[2] += vz; m.rode = packRode(vx, vz); }
  p.swimming = false;
  p.stance = m.ticks ? 'mantle' : 'stand';
  return true;
}
/** Foot positions under the seats of a boat, metres to the right of its middle and behind it. The last passenger stands just inside the stern edge of the walkable deck. */
export const AFT = [[-0.55, -2.55], [-1.05, -0.8], [1.05, -0.8], [0, 3]] as const;
/** So near his place on the deck he is there, metres. */
export const THERE = 0.3;
/** On a boat: where the place is that is free for him, and how far he still has to go along the deck. He vanished at the stern and was at the wheel 5.5 m away in the same instant. */
export function toSeat(p: PlayerState, v: VehicleState) {
  const [right, ahead] = seen(v, p.position[0], p.position[2]), back = -ahead, to = AFT[v.occupants.length] ?? AFT[0], lane = right < 0 ? -SIDE : SIDE, off = Math.abs(right - lane), way: (readonly [number, number])[] = [];
  // The well with its glass floor is in the middle. He goes along beside it, and round its end. Before the well stands whoever steers: only he crosses there, everybody else behind it.
  const seat = Math.sign(to[0]), stern = to === AFT[1] || to === AFT[2];
  if (back > BOW && back < (stern ? BEHIND : STERN)) {
    // Slantwise to the side, or he runs over the edge.
    if (off > 0.12) way.push([lane, Math.max(BOW, back - off * 2.2)]);
    if (to === AFT[3]) way.push([lane, STERN]);
    else if (stern) { if (seat !== lane / SIDE) way.push([lane, ROUND], [seat * SHY, ROUND]); }
    else if (to[0] !== lane * (SEAT / SIDE)) way.push([lane, BOW], [Math.sign(to[0]) * Math.min(SIDE, Math.abs(to[0])), BOW]);
  } else if (!stern && to !== AFT[3] && back >= STERN) {
    // From behind the well as well. He went straight for the wheel and stood at its edge.
    if (Math.abs(right) < SHY) way.push([Math.sign(lane) * (SHY + 0.1), Math.max(ROUND - 0.2, back - off * 2.2)]);
    way.push([lane, BOW]);
    if (to[0] !== lane * (SEAT / SIDE)) way.push([Math.sign(to[0]) * Math.min(SIDE, Math.abs(to[0])), BOW]);
  } else if (stern && back <= BOW) {
    const here = right < AFT[0][0] ? -1 : 1;
    if (Math.abs(right - to[0]) > 0.25 || seat !== here) way.push([here * SIDE, BOW + 0.1]);
    if (seat !== here) way.push([here * SIDE, ROUND], [seat * SHY, ROUND]);
  } else if (stern && right * seat < SHY - 0.1) way.push([seat * SHY, ROUND]);
  way.push(to);
  let far = 0, x = right, z = back;
  for (const [a, b] of way) { far += Math.sqrt((a - x) ** 2 + (b - z) ** 2); x = a; z = b; }
  const next = place(v, way[0][0], -way[0][1]);
  return { x: next[0], z: next[1], far, /** He crosses the deck before the well and has to stop at its other side: so far is that. */ near: way.length > 1 && (back <= BOW || (!stern && back >= STERN && off > 0.3)) ? Math.abs(way[0][0] - right) : far };
}
/** Metres to the side at which one walks along beside the well of a boat, and of the benches there. */
const SIDE = 1, SEAT = 1.05, /** Where the well ends, metres behind the middle. */ BOW = -2.05, STERN = 2.9, /** And where one crosses the deck behind it. */ ROUND = 3.8, BEHIND = 3.4, /** Across the deck he is at a trot and goes on a foot further than he means to: at the edge he fell off it. */ SHY = 0.8;
/** Is he over it and aboard? */
export const isAboard = (p: PlayerState, v: Seen) => p.motion?.action !== 'climb' && p.position[1] > v.position[1] + 0.2 && off(v, p.position[0], p.position[2]) < 0;
/** What his legs do instead of what his hand says, as long as he is on his way there. */
export function toDoor(p: PlayerState, f: InputFrame, boats?: readonly VehicleState[]): InputFrame {
  const v = boats?.[p.boards!.car];
  if (!v) return f;
  const aboard = v.kind === 'glassBoat' && isAboard(p, v), to: { x: number; z: number; far: number; near?: number } = aboard ? toSeat(p, v) : onFoot(v, p.boards!, p.position[0], p.position[2]), dx = to.x - p.position[0], dz = to.z - p.position[2], d = Math.sqrt(dx * dx + dz * dz);
  if (d < 0.02) return { ...f, moveX: 0, moveY: 0, buttons: f.buttons & ~LEGS };
  const s = Math.sin(f.yaw), c = Math.cos(f.yaw), [cx, , cz] = v.velocity;
  // It rolls: its way on top of his own, or he would never reach the door. The deck of a boat takes him along by itself.
  if (!aboard && cx * cx + cz * cz > 0.09) {
    const own = (Math.min(1, 0.4 + to.far * 0.5) * PACE.jog) / d, wx = dx * own + cx, wz = dz * own + cz, w = Math.sqrt(wx * wx + wz * wz), runs = w > PACE.jog, k = Math.min(1, w / (runs ? PACE.sprint : PACE.jog)) / (w || 1);
    return { ...f, moveX: (wx * c - wz * s) * k, moveY: -(wx * s + wz * c) * k, buttons: (f.buttons & ~LEGS) | (runs ? B.sprint : 0) };
  }
  const pace = Math.min(1, 0.4 + (to.near ?? to.far) * 0.5) / d;
  return { ...f, moveX: (dx * c - dz * s) * pace, moveY: -(dx * s + dz * c) * pace, buttons: (f.buttons & ~LEGS) | (to.far > 3 && !aboard ? B.sprint : 0) };
}
const LEGS = B.sprint | B.jump | B.crouch;
