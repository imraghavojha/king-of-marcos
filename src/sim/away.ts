import { inOtherHands, newMotion } from '../shared/movement.ts';
import type { PlayerState, Vec3 } from '../shared/types.ts';
import type { Game } from './index.ts';
import { inventory } from './players.ts';
import type { Inventory } from './state.ts';
import { enter } from './vehicles.ts';
import { MAX_PLAYERS } from '../shared/constants.ts';
import { handling } from '../shared/vehicle.ts';

// Somebody whose line is gone is away: he is not in the game, and what he carries is kept for him. So nobody aims at him, nothing hurts him, nobody has
// to help him or waits for him, and there is one player fewer to fight. When he is back he stands beside a friend. Only a room says who is away.
// Whoever plays alone never is, and nothing here is asked.

export interface Away { step: number; player: PlayerState; kit: Inventory; /** Firm ground near him when he went. */ firm?: Vec3; /** Times he was asked for and there was no place. */ asked: number }
/** Ticks in which nothing hurts him after he is back. Ticks after which a friend who lies on the ground will do, and one on a moving piece. */
const SAFE = 60, LYING = 60, MOVING = 90;
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);

/** Can one stand here now and in the next two seconds? Not in the air, in deep water, in a wall or on what moves. The height of the ground, or null. */
function ground(g: Game, at: Vec3, moving = false, tall = 1.75): number | null {
  const w = g.world, [x, y, z] = at, h = w.groundHeight(x, z, y + 0.41), now = g.s.time;
  if (!Number.isFinite(h) || Math.abs(h - y) > 0.4 || w.blocked(x, h + 0.02, z, 0.31, tall)) return null;
  const water = w.waterHeight(x, z);
  if (Number.isFinite(water) && water - h > 0.9) return null;
  const { course } = w;
  if (course && !moving) {
    const i = course.top(x, z, h + 0.3, now) > h - 0.3 ? course.found : -1;
    if (i >= 0 && [0, 20, 40, 60].some((t) => course.moving(i, now + t))) return null;
  }
  return h;
}
const stands = (p: PlayerState) => p.vehicle === null && !p.stunt && !p.swimming && !inOtherHands(p) && (p.stance === 'stand' || p.stance === 'crouch' || p.stance === 'downed');
const firm = (g: Game, p: PlayerState, lying = false, moving = false) => stands(p) && (lying || p.health > 0) && ground(g, p.position, moving) !== null;

/** He crouches where nobody can stand up, or he swims. That can last for minutes, and whoever comes back does not wait for the end of it. */
const LOW = 1.29;
const crouches = (g: Game, p: PlayerState) => stands(p) && p.stance === 'crouch' && p.health > 0 && ground(g, p.position, true, LOW) !== null;
const swims = (p: PlayerState) => !!p.swimming && p.health > 0 && p.vehicle === null && p.deck === undefined && !p.stunt && !inOtherHands(p);
/** Water beside a swimmer, as deep as he is: over him there may be ice. */
function afloat(g: Game, friend: PlayerState): Vec3 {
  const w = g.world, [x, y, z] = friend.position;
  for (const far of [1.4, 0.9]) for (let k = 0; k < 8; k++) {
    const turn = friend.yaw + (k * Math.PI) / 4, X = x + Math.sin(turn) * far, Z = z + Math.cos(turn) * far, wet = w.waterHeight(X, Z);
    if (Number.isFinite(wet) && wet - w.groundHeight(X, Z, y + 0.41) > 1.5 && wet > y + 1 && !w.blocked(X, y, Z, 0.31, LOW) && !w.covered(x, y + 0.8, z, X, y + 0.8, Z)
      && g.s.players.every((q) => q === friend || flat(q.position, [X, y, Z]) > 0.6)) return [X, y, Z];
  }
  return [x, y, z];
}

/** Room for one more beside a friend, on the same floor and on his side of the wall. */
function beside(g: Game, friend: PlayerState, moving: boolean, tall = 1.75): Vec3 {
  const [x, y, z] = friend.position;
  for (const far of [1.2, 0.8, 1.8]) for (let k = 0; k < 8; k++) {
    // Behind him first.
    const turn = friend.yaw + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * (Math.PI / 4), X = x + Math.sin(turn) * far, Z = z + Math.cos(turn) * far, h = ground(g, [X, y, Z], moving, tall);
    if (h === null || g.world.covered(x, y + 1, z, X, h + 1, Z) || g.s.players.some((q) => q !== friend && flat(q.position, [X, h, Z]) < 0.6 && Math.abs(q.position[1] - h) < 1.5)) continue;
    return [X, h, Z];
  }
  // Two in the same place make room.
  return [x, y, z];
}

/** His friend sits in a booth, hangs from an edge or creeps along one, and that too can last for minutes. Then he stands on the nearest firm ground that friend can see, a floor higher or lower if it must be. */
function around(g: Game, friend: PlayerState): Vec3 | null {
  const w = g.world, [x, y, z] = friend.position;
  for (const far of [0.9, 1.4, 2, 2.8, 4, 6]) for (let k = 0; k < 12; k++) {
    const turn = friend.yaw + (k * Math.PI) / 6, X = x + Math.sin(turn) * far, Z = z + Math.cos(turn) * far, floor = w.groundHeight(X, Z, y + 2.4);
    if (Math.abs(floor - y) > 2.4) continue;
    const h = ground(g, [X, floor, Z]);
    if (h !== null && !w.covered(x, y + 1.2, z, X, h + 1.2, Z) && g.s.players.every((q) => flat(q.position, [X, h, Z]) > 0.6 || Math.abs(q.position[1] - h) > 1.5)) return [X, h, Z];
  }
  return null;
}

/**
 * His friends ride, and a horse carries one. So he gets a free one beside them: his own if it is still there, or else the nearest. Where none is left, or no
 * room for one, he stands there on foot after a while: without a body he would be out of the game for as long as they ride. False: ask again.
 */
function mounts(g: Game, me: PlayerState, friend: Game['s']['vehicles'][number], own: number | null, asked: number): boolean {
  const { s } = g, [x, y, z] = friend.position, yaw = friend.yaw;
  const free = s.vehicles.filter((v) => v.kind === 'horse' && !v.occupants.length && v.health > 0 && v.held === undefined && !(s.counters['shut/' + v.id] >= s.time))
    .sort((a, b) => Number(b.id === own) - Number(a.id === own) || flat(a.position, friend.position) - flat(b.position, friend.position))[0];
  // Beside him or behind him, a horse's length from every other.
  for (const [aside, back] of [[1.8, 0.6], [-1.8, 0.6], [0, 3.4], [2.2, 3], [-2.2, 3], [0, 6]]) {
    const X = x + Math.cos(yaw) * aside + Math.sin(yaw) * back, Z = z - Math.sin(yaw) * aside + Math.cos(yaw) * back, h = ground(g, [X, y, Z], false, 2.1);
    if (h === null || g.world.covered(x, y + 1, z, X, h + 1, Z) || s.players.some((q) => q !== me && Math.hypot(q.position[0] - X, q.position[2] - Z) < 1.3)) continue;
    if (!free) { if (asked < MOVING) return false; me.position = [X, h, Z]; return true; }
    // placed: nobody has sat on it since his line went, and it comes with him.
    Object.assign(free, { position: [X, h, Z], rotation: [...friend.rotation], velocity: [...friend.velocity], yaw, speed: friend.speed, driveSpeed: friend.driveSpeed });
    me.position = [X, h, Z];
    return enter(g, me, true, free);
  }
  if (asked < MOVING) return false;
  me.position = beside(g, s.players.find((q) => q.vehicle === friend.id) ?? me, true);
  return true;
}

export function goAway(g: Game, id: number, remove: () => void) {
  const i = g.playerIndex(id);
  if (i < 0 || g.gone.has(id)) return;
  const p = g.s.players[i], near = [p, ...g.s.players.filter((q) => q !== p).sort((a, b) => flat(a.position, p.position) - flat(b.position, p.position))].find((q) => firm(g, q));
  g.gone.set(id, { step: g.s.step, player: structuredClone(p), kit: structuredClone(g.s.kit[i]), asked: 0, ...(near && { firm: [...near.position] as Vec3 }) });
  remove();
}

/** False: there is no firm ground beside anybody just now. Ask again. */
export function comeBack(g: Game, id: number): boolean {
  const was = g.gone.get(id);
  if (!was) return true;
  const { player: p, kit: k } = was, { s } = g, near = s.players.toSorted((a, b) => flat(a.position, p.position) - flat(b.position, p.position)), n = was.asked++;
  const friend = near.find((q) => firm(g, q)) ?? (n >= LYING ? near.find((q) => firm(g, q, true)) : undefined) ?? (n >= MOVING ? near.find((q) => firm(g, q, true, true)) : undefined);
  const low = friend || n < LYING ? undefined : near.find((q) => crouches(g, q)) ?? (n >= MOVING ? near.find((q) => stands(q) && q.stance === 'crouch' && q.health > 0 && Math.abs(g.world.groundHeight(q.position[0], q.position[2], q.position[1] + 0.41) - q.position[1]) < 0.4) : undefined), swimmer = friend || low || n < LYING ? undefined : near.find(swims);
  // On the road he would only see them drive on.
  const drives = friend ? undefined : near.find((q) => q.vehicle !== null && q.health > 0);
  // Nobody is here at all: the world has stood still since the last one went.
  // A short interruption on the same stretch should leave him exactly where he stopped.
  // Do not put him behind a door that has closed, on a moving piece, inside somebody or a long way behind.
  const here = friend && was.step === s.step && firm(g, p) && flat(friend.position, p.position) <= 12 &&
    Math.abs(friend.position[1] - p.position[1]) < 1.5 &&
    !near.some(q => flat(q.position, p.position) < 0.65 && Math.abs(q.position[1] - p.position[1]) < 1.5) &&
    !g.world.covered(p.position[0], p.position[1] + 1, p.position[2], friend.position[0], friend.position[1] + 1, friend.position[2]);
  const at = here ? p.position : friend ? beside(g, friend, n >= MOVING) : drives ? drives.position : low ? beside(g, low, true, LOW) : swimmer ? afloat(g, swimmer) : near.length ? (n >= MOVING ? near.reduce<Vec3 | null>((found, q) => found ?? (q.stunt && q.vehicle === null && q.health > 0 && !inOtherHands(q) ? around(g, q) : null), null) : null) : ground(g, p.position) !== null ? p.position : was.firm ?? p.position;
  if (!at) return false;
  const yaw = here ? p.yaw : (friend ?? drives ?? low ?? swimmer)?.yaw ?? p.yaw, health = p.health > 0 ? p.health : 45;
  const me: PlayerState = {
    id, character: p.character, position: [...at], velocity: [0, 0, 0], yaw, pitch: here ? p.pitch : 0, stance: (here && p.stance === 'crouch') || (low && !drives) ? 'crouch' : 'stand', health, use: null, weapon: p.weapon, ammo: p.ammo, reserve: p.reserve,
    ...(p.unarmed && { unarmed: true }), ...(p.stroll && { stroll: true }), reloading: false, aiming: false, vehicle: null, ackSeq: p.ackSeq, motion: newMotion(), ...(g.world.course && { clock: s.time }),
  };
  s.players.push(me);
  s.kit.push({
    ...inventory([...k.guns], yaw), clips: k.clips, spare: k.spare, slot: k.slot, lastFirearm: k.lastFirearm, grenades: k.grenades,
    self: k.self, ...(k.half && { half: k.half }), ...(k.lent && { lent: true }),
    ...(k.fell !== undefined && { fell: k.fell }), ...(k.beside && { beside: k.beside }), safe: { until: s.time + SAFE, health },
  });
  if (drives) {
    // A mission can fill the free seats with nobody, so that no one gets on at that speed (11, a cooler among them). He was in the game before: one of
    // those seats is his. Never the first, somebody drives there.
    const car = s.vehicles[drives.vehicle!], all = car.occupants, empty = all.length < handling[car.kind].seats ? -1 : all.findLastIndex((q, i) => i > 0 && q >= MAX_PLAYERS && !s.players.some((x) => x.id === q));
    if (empty > 0) car.occupants = all.filter((_, i) => i !== empty);
    if (!enter(g, me) && !(car.kind === 'horse' && mounts(g, me, car, p.vehicle, n))) { car.occupants = all; s.players.pop(); s.kit.pop(); return false; }
  }
  // Alone in his car, and the world has waited: he sits in it again.
  if (!near.length && p.vehicle !== null) enter(g, me);
  g.gone.delete(id);
  delete s.acts.fallen[id]; delete s.acts.crew.apart[id]; delete s.acts.crew.busy[id];
  if (s.acts.big) delete s.acts.big.reaching[id];
  // The events of the tick before are cleared as the next one begins, so it is told then.
  g.back.push({ id, yaw });
  return true;
}
/** At the end of a tick. Some scenes take health without asking anybody. */
export function keepSafe(g: Game) {
  g.s.kit.forEach((k, i) => {
    if (!k.safe) return;
    const p = g.s.players[i];
    if (g.s.time >= k.safe.until || k.safe.until > g.s.time + SAFE) delete k.safe;
    else if (p.health > 0) p.health = Math.max(p.health, k.safe.health);
  });
}
