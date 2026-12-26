import { inOtherHands, newMotion } from '../shared/movement.ts';
import type { PlayerState, Vec3 } from '../shared/types.ts';
import type { Game } from './index.ts';
import { inventory } from './players.ts';
import type { Inventory } from './state.ts';
import { enter } from './vehicles.ts';

// Somebody whose line is gone is away: he is not in the game, and what he carries is kept for him. So nobody aims at him, nothing hurts him, nobody has
// to help him or waits for him, and there is one player fewer to fight. When he is back he stands beside a friend. Only a room says who is away.
// Whoever plays alone never is, and nothing here is asked.

export interface Away { player: PlayerState; kit: Inventory; /** Firm ground near him when he went. */ firm?: Vec3; /** Times he was asked for and there was no place. */ asked: number }
/** Ticks in which nothing hurts him after he is back. Ticks after which a friend who lies on the ground will do, and one on a moving piece. */
const SAFE = 60, LYING = 60, MOVING = 300;
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);

/** Can one stand here now and in the next two seconds? Not in the air, in deep water, in a wall or on what moves. The height of the ground, or null. */
function ground(g: Game, at: Vec3, moving = false): number | null {
  const w = g.world, [x, y, z] = at, h = w.groundHeight(x, z, y + 0.4), now = g.s.time;
  if (!Number.isFinite(h) || Math.abs(h - y) > 0.4 || w.blocked(x, h + 0.02, z, 0.31, 1.75)) return null;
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

/** Room for one more beside a friend, on the same floor and on his side of the wall. */
function beside(g: Game, friend: PlayerState, moving: boolean): Vec3 {
  const [x, y, z] = friend.position;
  for (const far of [1.2, 0.8, 1.8]) for (let k = 0; k < 8; k++) {
    // Behind him first.
    const turn = friend.yaw + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * (Math.PI / 4), X = x + Math.sin(turn) * far, Z = z + Math.cos(turn) * far, h = ground(g, [X, y, Z], moving);
    if (h === null || g.world.covered(x, y + 1, z, X, h + 1, Z) || g.s.players.some((q) => q !== friend && flat(q.position, [X, h, Z]) < 0.6 && Math.abs(q.position[1] - h) < 1.5)) continue;
    return [X, h, Z];
  }
  // Two in the same place make room.
  return [x, y, z];
}

export function goAway(g: Game, id: number, remove: () => void) {
  const i = g.playerIndex(id);
  if (i < 0 || g.gone.has(id)) return;
  const p = g.s.players[i], near = [p, ...g.s.players.filter((q) => q !== p).sort((a, b) => flat(a.position, p.position) - flat(b.position, p.position))].find((q) => firm(g, q));
  g.gone.set(id, { player: structuredClone(p), kit: structuredClone(g.s.kit[i]), asked: 0, ...(near && { firm: [...near.position] as Vec3 }) });
  remove();
}

/** False: there is no firm ground beside anybody just now. Ask again. */
export function comeBack(g: Game, id: number): boolean {
  const was = g.gone.get(id);
  if (!was) return true;
  const { player: p, kit: k } = was, { s } = g, near = s.players.toSorted((a, b) => flat(a.position, p.position) - flat(b.position, p.position)), n = was.asked++;
  const friend = near.find((q) => firm(g, q)) ?? (n >= LYING ? near.find((q) => firm(g, q, true)) : undefined) ?? (n >= MOVING ? near.find((q) => firm(g, q, true, true)) : undefined);
  // On the road he would only see them drive on.
  const drives = friend ? undefined : near.find((q) => q.vehicle !== null && q.health > 0);
  // Nobody is here at all: the world has stood still since the last one went.
  const at = friend ? beside(g, friend, n >= MOVING) : drives ? drives.position : near.length ? null : ground(g, p.position) !== null ? p.position : was.firm ?? p.position;
  if (!at) return false;
  const yaw = friend?.yaw ?? drives?.yaw ?? p.yaw, health = p.health > 0 ? p.health : 45;
  const me: PlayerState = {
    id, character: p.character, position: [...at], velocity: [0, 0, 0], yaw, pitch: 0, stance: 'stand', health, use: null, weapon: p.weapon, ammo: p.ammo, reserve: p.reserve,
    ...(p.unarmed && { unarmed: true }), ...(p.stroll && { stroll: true }), reloading: false, aiming: false, vehicle: null, ackSeq: p.ackSeq, motion: newMotion(), ...(g.world.course && { clock: s.time }),
  };
  s.players.push(me);
  s.kit.push({
    ...inventory([...k.guns], yaw), clips: k.clips, spare: k.spare, slot: k.slot, lastFirearm: k.lastFirearm, grenades: k.grenades,
    ...(k.fell !== undefined && { fell: k.fell }), ...(k.beside && { beside: k.beside }), safe: { until: s.time + SAFE, health },
  });
  if (drives && !enter(g, me)) { s.players.pop(); s.kit.pop(); return false; }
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
