import type { Game } from '../index.ts';
import type { PlayerState, Vec3 } from '../../shared/types.ts';
import { unit as U } from '../state.ts';
import type { Band, Plan } from '../bands.ts';

// Geometry for plans: where the middle of a formation is, and which ground it can stand on. Nothing here gives an
// order to anybody, starts a blow or remembers anything. That is all in ../bands.ts and in each plan.

/** The middle of a formation and where it looks. Part of a plan's state, so numbers only. */
export interface Front {
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Where it formed. */
  home: Vec3;
  /** Its men from the left to the right, as slots of the army. */
  row: number[];
  /** Thinks in a row in which it got nowhere. */
  stuck: number;
  /** How many it was. */
  of: number;
  /** It has been to the thing it is about. */
  there: boolean;
  /** Ticks for which it has been waiting out of his sight, in formation. */
  hid: number;
  /** Thinks for which it has waited for its shields. */
  held?: number;
  /** They and he have been in sight of each other. */
  met?: boolean;
}
/** Closer than this they do not wait round a corner, and not further away either. */
const NEAR = 10,
  WAITS = 38,
  PATIENCE = 300,
  /** Thinks for which a shield that cannot get to its place is waited for: two and a half seconds. */
  HELD = 15;
/** A plan whose men keep their order out of his sight while they wait. Nobody asks for this yet: patches/ready.patch. */
export interface Patient<S> extends Plan<S> {
  stays(c: Band, state: S): boolean;
}
export const patient = <S extends Front>(plan: Plan<S>): Patient<S> => ({ ...plan, stays: (_c, s) => s.hid > 0 });
/** Ticks between two thinks of a band. */
export const THINK = 5;
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const across = (g: Game, f: { yaw: number }, i: number) => g.s.army.view.x[i] * Math.cos(f.yaw) - g.s.army.view.z[i] * Math.sin(f.yaw);

export function front(c: Band, lead = c.men): Front {
  const [x, y, z] = c.centre(lead.length ? lead : c.men),
    p = c.player.position,
    f = { x, y, z, yaw: Math.atan2(x - p[0], z - p[2]), home: [x, y, z] as Vec3, row: [] as number[], stuck: 0, of: c.men.length, there: false, hid: 0 };
  f.row = [...c.men].sort((i, j) => across(c.g, f, i) - across(c.g, f, j) || i - j);
  return f;
}
/**
 * Those of a role who are still there, from the left to the right. Nobody ever has to cross the line. Whoever was afraid when it formed is not
 * in the row: he takes the end he stands nearer to when he is back. Without that he had no number, and with nobody else in his role no place at all.
 */
export const line = (c: Band, f: Front, role: string) => {
  const men = c.in(role);
  for (const i of men) if (!f.row.includes(i)) across(c.g, f, i) < f.x * Math.cos(f.yaw) - f.z * Math.sin(f.yaw) ? f.row.unshift(i) : f.row.push(i);
  return f.row.filter((i) => men.includes(i));
};
/**
 * Every hit throws a man with a big shield out of step. The front waits for them, or those behind would walk past their own
 * shields. `ahead`: where the shields should be. Whoever is far away or lies on the ground is not waited for.
 */
export function abreast(c: Band, f: Front, role: string, ahead: number) {
  const { view: v, stun } = c.g.s.army,
    there = c.in(role).every((i) => {
      const x = v.x[i] - f.x,
        z = v.z[i] - f.z;
      return stun[i] > 0 || c.cannot(i) || x * x + z * z > 25 || -x * Math.sin(f.yaw) - z * Math.cos(f.yaw) > ahead - 0.55;
    });
  // The corner of a house can keep a shield from its place for ever. They do not stand there to be shot, they go on and he follows.
  f.held = there ? 0 : (f.held ?? 0) + 1;
  return there || f.held > HELD;
}
/** Metres between two big shields. Closer, and they push each other apart. */
export const SHUT = 0.68;
/** The place of number `n` straight behind one of so many shields: metres to the right, and the row. Between two shields there is a gap. */
export function behind(n: number, shields: number): [right: number, row: number] {
  const k = Math.max(1, shields),
    // From the middle outwards.
    file = n % k,
    side = (file + 1) >> 1;
  return [((k % 2 ? 0 : 0.5) + (file % 2 ? -side : side)) * SHUT, Math.floor(n / k)];
}
/** Metres to the right of the middle and in front of it, in the world. */
export const spot = (f: Front, right: number, ahead: number): [number, number] => [
  f.x + Math.cos(f.yaw) * right - Math.sin(f.yaw) * ahead,
  f.z - Math.sin(f.yaw) * right - Math.cos(f.yaw) * ahead,
];
export function face(f: Front, x: number, z: number, most: number) {
  f.yaw = wrap(f.yaw + Math.max(-most, Math.min(most, wrap(Math.atan2(f.x - x, f.z - z) - f.yaw))));
}
export const off = (f: Front, x: number, z: number) => Math.hypot(x - f.x, z - f.z);
export const sees = (g: Game, x: number, y: number, z: number, p: PlayerState) =>
  !g.world.covered(x, y + 1.5, z, p.position[0], p.position[1] + 1.1, p.position[2]);

/** A roof over his head, or a bridge, or a tree. */
export function roofed(g: Game, p: PlayerState) {
  const [x, y, z] = p.position;
  return g.world.sheltered(x, y + 1.9, z, y + 40) || g.world.covered(x, y + 1.9, z, x, y + 12, z);
}
/** Whom it is about, if it is about a player at all. */
export function victim(c: Band) {
  const o = c.data.about;
  return (o && 'player' in o && c.g.s.players[c.g.playerIndex(o.player)]) || c.player;
}
/** Between him and his nearest friend, if those two are more than twelve metres apart. */
export function between(g: Game, p: PlayerState): Vec3 | null {
  let best: PlayerState | null = null,
    d = Infinity;
  for (const q of g.s.players) {
    const r = Math.hypot(q.position[0] - p.position[0], q.position[2] - p.position[2]);
    if (q !== p && q.health > 0 && r < d) [best, d] = [q, r];
  }
  if (!best || d <= 12 || d > 60) return null;
  const x = (p.position[0] + best.position[0]) / 2,
    z = (p.position[2] + best.position[2]) / 2;
  return [x, g.world.groundHeight(x, z, p.position[1] + 1), z];
}
/** Where it wants to go. At the player, unless its goal is about something else. Null: that is gone. */
export function target(c: Band, f: Front): Vec3 | null {
  // The director names the player who is to be cut off. The place is between him and the others.
  if (c.goal === 'cut') return between(c.g, victim(c)) ?? victim(c).position;
  if (c.goal === 'kill') return c.player.position;
  if (!c.data.about) return c.goal === 'hold' ? f.home : c.player.position;
  return c.about();
}
/**
 * Before anything else in a think. Out of sight of the player they come on by the ordinary way, each for himself, and
 * the middle goes with them. False: there is nothing to do in formation now.
 */
export function gathered(c: Band, f: Front, lead = c.men) {
  const { g } = c,
    v = g.s.army.view,
    p = c.player.position;
  if (sees(g, f.x, f.y, f.z, c.player)) return found(c, f);
  if (!c.men.length) return false;
  // Something to do that is not killing him: bandErrand() in bands.ts. They go there and do it, and at the place
  // itself they wait as long as it takes.
  if (c.goal === 'hold' || (c.goal !== 'kill' && c.data.about)) {
    const to = target(c, f);
    if (to && off(f, to[0], to[2]) < 3) {
      f.hid += THINK;
      face(f, p[0], p[2], 0.15);
    } else f.hid = 0;
    return true;
  }
  const [x, , z] = c.centre(lead.length ? lead : c.men),
    d = off(f, p[0], p[2]);
  // Close by, but round a corner: they stand there in order and wait for him, and not for ever. Only once he knows of them: the drum of 6 stood behind the wall
  // of the lobby for ten seconds without a sound, and waited for somebody who had never seen it.
  if (f.met && Math.hypot(x - f.x, z - f.z) < 3 && d > NEAR && d < WAITS && f.hid < PATIENCE) {
    f.hid += THINK;
    face(f, p[0], p[2], 0.15);
    return true;
  }
  // The man closest to the middle of them stands on real ground. The middle itself may be inside a wall.
  let best = c.men[0];
  for (const i of c.men) if (Math.hypot(v.x[i] - x, v.z[i] - z) < Math.hypot(v.x[best] - x, v.z[best] - z)) best = i;
  f.x = v.x[best];
  f.y = v.y[best];
  f.z = v.z[best];
  face(f, c.player.position[0], c.player.position[2], 0.3);
  // They came for him round the corner, and there he is. The order begins again where that man stands.
  return sees(g, f.x, f.y, f.z, c.player) && found(c, f);
}
/** In sight again after they had waited, or had come round the corner to him. Walking resumes where it paused. A new warning still gets its full time in sight. */
function found(c: Band, f: Front) {
  if (f.hid && c.phase === 'walk') c.data.since = Math.min(c.g.s.time, c.data.since + f.hid);
  else if (f.hid && c.phase !== 'form') {
    const { phase } = c;
    c.data.phase = '';
    c.enter(phase);
  }
  f.hid = 0;
  f.met = true;
  return true;
}
/** One step of the middle, if a man could stand there. Where a corner, a car or a hedge is in the way it goes along it, as long as that brings it nearer. */
export function step(g: Game, f: Front, x: number, z: number, most: number) {
  const dx = x - f.x,
    dz = z - f.z;
  for (const turn of TURNS) if (stride(g, f, f.x + dx * Math.cos(turn) - dz * Math.sin(turn), f.z + dx * Math.sin(turn) + dz * Math.cos(turn), most)) return true;
  return false;
}
const TURNS = [0, 0.6, -0.6, 1.2, -1.2];
function stride(g: Game, f: Front, x: number, z: number, most: number) {
  const d = off(f, x, z),
    k = Math.min(1, most / Math.max(0.01, d)),
    X = f.x + (x - f.x) * k,
    Z = f.z + (z - f.z) * k,
    Y = g.world.groundHeight(X, Z, f.y + 0.5);
  if (Math.abs(Y - f.y) > 0.6 || g.world.blocked(X, Y, Z, 0.28, 1.6)) return false;
  f.x = X;
  f.y = Y;
  f.z = Z;
  return true;
}
/** They stand at the thing they came for. Said once, as `band/<plan>/there`: what becomes of it is up to the mission. */
export function reached(c: Band, f: Front, to: Vec3, near = 3) {
  if (c.goal === 'kill' || c.goal === 'hold' || !c.data.about || off(f, to[0], to[2]) > near) return false;
  if (!f.there) c.g.events.push({ type: 'mission', id: c.g.mission.id, phase: `band/${c.data.plan}/there`, at: [...to] });
  return (f.there = true);
}
/** Metres of level ground in a direction, for something as wide as `r`: no step, no wall, no deep water. */
export function runway(g: Game, x: number, y: number, z: number, dx: number, dz: number, far: number, r = 0.42, h = 2.3) {
  const w = g.world;
  for (let t = 0; t <= far; t += 0.8) {
    const X = x + dx * t,
      Z = z + dz * t,
      Y = w.groundHeight(X, Z, y + 0.45);
    if (Math.abs(Y - y) > 0.42 || w.blocked(X, Y, Z, r, h) || w.waterHeight(X, Z) > Y + 0.5) return Math.max(0, t - 0.8);
    y = Y;
  }
  return far;
}
/** How wide the line can be here, both ways together. */
export const room = (g: Game, f: Front, best: number) =>
  runway(g, f.x, f.y, f.z, Math.cos(f.yaw), -Math.sin(f.yaw), best / 2, 0.22, 1.5) + runway(g, f.x, f.y, f.z, -Math.cos(f.yaw), Math.sin(f.yaw), best / 2, 0.22, 1.5);
/** Somebody on foot beside the front or behind it, closer than `near`. */
export const flanked = (g: Game, f: Front, near: number) =>
  g.s.players.some((p) => {
    const dx = p.position[0] - f.x,
      dz = p.position[2] - f.z,
      d = Math.hypot(dx, dz);
    return p.health > 0 && d > 0.5 && d < near && Math.abs(p.position[1] - f.y) < 2 && -dx * Math.sin(f.yaw) - dz * Math.cos(f.yaw) < 0.2 * d;
  });
/** A car that drives into it. */
export const rammed = (g: Game, f: Front, near: number) =>
  g.s.vehicles.some((v) => Math.hypot(v.position[0] - f.x, v.position[2] - f.z) < near && Math.hypot(v.velocity[0], v.velocity[2]) > 4);
/** Is one of them in the air or on his back from a boot? */
export const kicked = (c: Band, men: number[]) => men.some((i) => c.g.s.army.thrown[i] > 0);
/** How many of them are on fire or have been knocked down. */
export const down = (c: Band, men: number[]) => men.filter((i) => c.g.s.army.burn[i] || c.g.s.army.stun[i] > 8).length;
/** Alone, a man with a big shield plants it and shoots from behind it. In a formation he carries it. */
export function carry(c: Band) {
  const { army: a } = c.g.s;
  for (const i of c.men)
    if (a.view.unit[i] === U.pavise) {
      a.disabled[i] = 1;
      a.deployed[i] = a.special[i] = 0;
      a.view.shield[i] = 15;
      a.view.flags[i] |= 1;
    }
}
