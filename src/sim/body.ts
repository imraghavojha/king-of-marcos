import type { Game } from './index.ts';
import type { BodyEvent, PlayerState, Vec3 } from '../shared/types.ts';
import { gait } from '../shared/gait.ts';
import { handling, withinVehicle } from '../shared/vehicle.ts';
import { anim as A, counter, unit as U, type Cause, type Part } from './state.ts';
import { resting } from './control.ts';
import { topple } from './kick.ts';
import { HOLD, hold, run } from './nerve.ts';
import { mayHurl } from './slabs.ts';
import { mannered, TEAM, teamOf } from './manner.ts';

// What a hit, a push and a lost balance do to a body, and what of it lasts. The contract with whoever draws bodies
// is in BODY.md: here is the truth, on the screen is how it looks. Nobody gets more health from any of this.

/** Bits of army.maimed, and of `what` in snapshot.maimed. */
export const LEG_L = 1,
  LEG_R = 2,
  HAND = 4,
  SHIELD = 8,
  KNEE = 16,
  YIELD = 32,
  DEAD = 64;
export const LEGS = LEG_L | LEG_R;
/** Out of the fight, though alive. */
export const GONE = YIELD | DEAD;

const SEEN = 60,
  MOST = 24,
  /** What is left of a speed after each tick of a stagger, see army.ts. */
  DRAG = 0.79,
  /** Faster than this a shove moves nobody, and slower than this he keeps his feet. */
  FAST = 10,
  STEADY = 1.2,
  /** He takes others along. */
  HEAVY = 2.4;
export type Limb = NonNullable<BodyEvent['part']>;
type Told = Omit<BodyEvent, 'type' | 'who' | 'ticks' | 'metres'> & { ticks?: number; metres?: number };

/** Metres somebody goes who staggers with this speed for so many ticks. */
export const reel = (speed: number, ticks: number) => (speed * (1 - DRAG ** ticks)) / (1 - DRAG) / 30;

/** Tells it. Far away nobody can see it. */
export function contact(g: Game, i: number, e: Told) {
  const b = g.s.army.view,
    x = b.x[i],
    z = b.z[i];
  if (!g.s.players.some((p) => (p.position[0] - x) ** 2 + (p.position[2] - z) ** 2 < SEEN * SEEN)) return;
  g.events.push({ type: 'body', who: b.id[i], ticks: 0, metres: 0, ...e });
}
export function contactPlayer(g: Game, p: PlayerState, e: Told) {
  g.events.push({ type: 'body', who: p.id, player: true, ticks: 0, metres: 0, ...e });
}
/** The floor tips and he has lost his footing. In every tick in which he slides, with the way he goes in m/s. Told once. */
export function slips(g: Game, i: number, push: Vec3) {
  const a = g.s.army;
  if (a.slid[i] || a.thrown[i]) return;
  a.slid[i] = 1;
  contact(g, i, { what: 'fall', cause: 'floor', push });
}
/** Whoever slid gets up as soon as he is his own master again: he has found a hold, the floor is level, or he has left it. */
function footingBack(g: Game) {
  const a = g.s.army,
    b = a.view;
  for (let i = 0; i < b.count; i++) {
    if (!a.slid[i] || (a.hp[i] > 0 && a.stun[i])) continue;
    // Nobody gets up in the air.
    if (a.hp[i] > 0 && g.world.groundHeight(b.x[i], b.z[i], b.y[i] + 0.41) < b.y[i] - 0.6) continue;
    a.slid[i] = 0;
    // Thrown by then, the end of his flight says it.
    if (a.hp[i] > 0 && !a.thrown[i]) contact(g, i, { what: 'up', push: [0, 0, 0], ticks: 14 });
  }
}
/** At the end of a tick: one stagger for each man, and not more than anybody can see. */
export function tellBodies(g: Game) {
  if (g.world.course) footingBack(g);
  const list = g.events.filter((e): e is BodyEvent => e.type === 'body');
  if (list.length < 2) return;
  const drop = new Set<BodyEvent>(),
    last = new Map<number, BodyEvent>(),
    b = g.s.army.view;
  for (const e of list) {
    if (e.what !== 'stagger' || e.player) continue;
    const was = last.get(e.who);
    // Ten pellets are one blow, and the last one knows the whole speed.
    if (was) drop.add(was);
    last.set(e.who, e);
  }
  if (list.length - drop.size > MOST) {
    const at = new Map<number, number>();
    for (let i = 0; i < b.count; i++) at.set(b.id[i], i);
    const far = (e: BodyEvent) => {
      const i = e.player ? -1 : (at.get(e.who) ?? -1);
      return i < 0 ? 0 : Math.min(...g.s.players.map((p) => (p.position[0] - b.x[i]) ** 2 + (p.position[2] - b.z[i]) ** 2));
    };
    const kept = list.filter((e) => !drop.has(e)).map((e, n) => ({ e, n, d: far(e) })).sort((x, y) => x.d - y.d || x.n - y.n);
    for (const { e } of kept.slice(MOST)) drop.add(e);
  }
  if (drop.size) for (let n = g.events.length - 1; n >= 0; n--) if (drop.has(g.events[n] as BodyEvent)) g.events.splice(n, 1);
}

const WHY: Partial<Record<Cause, BodyEvent['cause']>> = { bullet: 'bullet', blast: 'blast', vehicle: 'vehicle', melee: 'hands', crush: 'body' };
/** From wound(): he lives, and he is not his own master for a.stun ticks. */
export function struck(g: Game, i: number, cause: Cause, hit?: { part?: Limb; at?: Vec3 }) {
  const a = g.s.army,
    b = a.view;
  if (b.engine[i]) return;
  let speed = Math.hypot(a.vx[i], a.vz[i]);
  if (speed > FAST) {
    a.vx[i] *= FAST / speed;
    a.vz[i] *= FAST / speed;
    speed = FAST;
  }
  const told = b.pose[i] ? 0 : a.stun[i];
  contact(g, i, { what: 'stagger', ...(hit?.part && { part: hit.part }), ...(hit?.at && { at: hit.at }), cause: WHY[cause], push: [a.vx[i], a.vy[i], a.vz[i]], ticks: told || 9, metres: told ? reel(speed, told) : 0 });
}
/** Which limb it is. `point` is where he was hit. */
export function limb(g: Game, i: number, part: Part, point: Vec3): Limb {
  if (part === 'head' || part === 'torso') return part;
  const b = g.s.army.view,
    right = (point[0] - b.x[i]) * Math.cos(b.yaw[i]) - (point[2] - b.z[i]) * Math.sin(b.yaw[i]) > 0;
  return part === 'arm' ? (right ? 'armR' : 'armL') : right ? 'legR' : 'legL';
}

/** Repeatable, without spending the shared random numbers. */
const chance = (g: Game, i: number, salt: number) => {
  let h = Math.imul(g.s.army.view.look[i] + 1, 0x9e3779b1) ^ Math.imul(g.s.time + salt, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return ((h ^ (h >>> 13)) >>> 0) % 100;
};
const whole = (g: Game, i: number) => {
  const a = g.s.army,
    b = a.view;
  return !b.engine[i] && !a.boss[i] && !(b.flags[i] & 8) && b.unit[i] !== U.dog && b.unit[i] !== U.boss && b.unit[i] !== U.porter && !a.deck[i];
};
/** He carries it with his left arm, so that one is no use without it. What he strikes, shoots and throws with is in the right. */
export function letGo(g: Game, i: number, left: boolean, push: Vec3, at?: Vec3) {
  const a = g.s.army,
    b = a.view;
  if (left) {
    if (!b.shield[i]) return false;
    b.shield[i] = 0;
    b.flags[i] &= ~1;
    a.maimed[i] |= SHIELD;
  } else {
    if (a.maimed[i] & HAND) return false;
    a.maimed[i] |= HAND;
    a.wind[i] = a.hurl[i] = a.special[i] = 0;
    // A hook, a net or a lamp is gone for good. Everybody else has his fists.
    if (b.unit[i] >= U.pavise) a.disabled[i] = 1;
  }
  contact(g, i, { what: 'drop', part: left ? 'armL' : 'armR', cause: 'bullet', push, ...(at && { at }) });
  counter(g.s, left ? 'body/shield' : 'body/hand');
  return true;
}
/** A bullet went through this limb, and he lives. */
export function maim(g: Game, i: number, where: Limb, damage: number, push: Vec3, at: Vec3) {
  const s = g.s,
    a = s.army,
    b = a.view;
  if (damage < 20 || !(a.hp[i] > 0) || !whole(g, i)) return;
  if (where === 'armL' || where === 'armR') {
    // A weapon in both hands falls whichever arm it is. A shield keeps the arm behind it busy.
    if (!letGo(g, i, where === 'armL' && b.shield[i] > 0, push, at)) return;
    if (!(a.maimed[i] & HAND)) return;
    const team = teamOf(g, i);
    if (team === TEAM.lantern || b.unit[i] === U.penitent || a.rage[i]) return;
    a.morale[i] -= 18;
    // Two in three go on with their fists. A pilgrim who loses his
    // nerve kneels, as he does when his morale breaks in army.ts.
    if (chance(g, i, 3) < 33) {
      if (team === TEAM.pilgrims && mannered(g, i)) hold(g, i, HOLD.pray, 90 + (b.look[i] % 70));
      else run(g, i, 170 + (b.look[i] % 90));
    }
  } else if (where === 'legL' || where === 'legR') {
    const again = (a.maimed[i] & LEGS) > 0;
    a.maimed[i] |= where === 'legL' ? LEG_L : LEG_R;
    a.coast[i] = a.cast[i] = 0;
    const down = again || chance(g, i, 7) < 45;
    if (down) {
      a.maimed[i] |= KNEE;
      a.kneeUntil[i] = s.time + 200 + (b.look[i] % 160);
    }
    contact(g, i, { what: down ? 'kneel' : 'limp', part: where, cause: 'bullet', push, at });
    counter(s, down ? 'body/kneel' : 'body/limp');
  }
}
const REACH = 14;
/**
 * Two in three go on with their fists after that, and they stood there, ten metres off, with empty hands. Whoever has nobody at his throat runs to one who has
 * fallen, kneels, and gets up with a weapon again. Until he has it he can be stopped like anybody else. True while he looks for it on his knees.
 */
export function rearm(g: Game, i: number, p: PlayerState, d: number) {
  const { army: a, time } = g.s,
    b = a.view;
  if (!(a.maimed[i] & HAND) || a.maimed[i] & (LEGS | KNEE | GONE) || b.unit[i] >= U.pavise || a.panic[i] || a.rage[i] || a.boss[i] || a.orders[i] || a.band[i] || d < 5.5) return false;
  if ((time + i) % 6) return false;
  const x = b.x[i],
    y = b.y[i],
    z = b.z[i];
  let best = REACH,
    of = -1;
  for (let j = 0; j < b.count; j++) {
    if (a.hp[j] > 0 || b.unit[j] >= U.pavise || Math.abs(b.y[j] - y) > 0.6) continue;
    const far = Math.hypot(b.x[j] - x, b.z[j] - z);
    // Not one who lies at the feet of the man with the gun.
    if (far < best && Math.hypot(b.x[j] - p.position[0], b.z[j] - p.position[2]) > 5) [best, of] = [far, j];
  }
  if (of < 0) return false;
  if (best < 1) {
    a.sourceX[i] = b.x[of];
    a.sourceZ[i] = b.z[of];
    a.coverUntil[i] = 0;
    hold(g, i, HOLD.arm, 30);
    return true;
  }
  if (a.coverUntil[i] > time) return false;
  const X = b.x[of] + ((x - b.x[of]) / best) * 0.55,
    Z = b.z[of] + ((z - b.z[of]) / best) * 0.55;
  if (g.world.blocked(X, y + 0.1, Z, 0.28, 1.6) || g.world.covered(x, y + 0.6, z, X, y + 0.6, Z)) return false;
  a.coverX[i] = X;
  a.coverZ[i] = Z;
  a.coverUntil[i] = time + 30 + Math.round(best * 9);
  return false;
}
/** He has it. */
export function armedAgain(g: Game, i: number) {
  g.s.army.maimed[i] &= ~HAND;
  counter(g.s, 'body/rearmed');
}
/** Shot in the leg he goes at half his pace, in both at a third. */
export const legsLeft = (maimed: number) => ((maimed & LEGS) === LEGS ? 0.34 : maimed & LEGS ? 0.52 : 1);

/** From the ground to his feet, 1.2 s, and from one knee somewhat less. Whoever has just been shot does not spring up. */
export const UP = 36,
  FROM_KNEE = 20;
/** He begins to get up. While he does he strikes nobody, and whoever hits him has him down again. A shot or a fall stays with him: he limps from then on. */
export function rises(g: Game, i: number, ticks = UP, hurt = true) {
  const a = g.s.army;
  a.rising[i] = ticks;
  a.wind[i] = a.press[i] = a.pressKind[i] = a.special[i] = 0;
  if (hurt && whole(g, i) && !(a.maimed[i] & LEGS)) a.maimed[i] |= a.view.look[i] & 1 ? LEG_L : LEG_R;
  contact(g, i, { what: 'up', push: [0, 0, 0], ticks });
}
/** Every tick of it. True while that is all he does. */
export function rising(g: Game, i: number) {
  const a = g.s.army,
    b = a.view;
  if (!a.rising[i]) return false;
  const left = --a.rising[i];
  b.anim[i] = A.getUp;
  b.phase[i] = 1 - left / UP;
  if (left) return true;
  a.delay[i] = Math.max(a.delay[i], 8);
  return false;
}

/** On one knee. He turns, strikes whoever comes close, and throws what he has. True while that is all he does. */
export function kneeling(g: Game, i: number, k: number, p: PlayerState, d: number) {
  const a = g.s.army,
    b = a.view;
  if (!(a.maimed[i] & KNEE)) return false;
  if (g.s.time >= a.kneeUntil[i]) {
    a.maimed[i] &= ~KNEE;
    rises(g, i, FROM_KNEE);
    return rising(g, i);
  }
  a.panic[i] = a.sentry[i] = 0;
  if (!(a.maimed[i] & HAND) && mayHurl(g, i, k, p, d)) return true;
  b.yaw[i] = Math.atan2(b.x[i] - p.position[0], b.z[i] - p.position[2]);
  b.anim[i] = A.kneel;
  b.phase[i] = (b.phase[i] + 0.02) % 1;
  return true;
}

/**
 * Every tick of a stagger. Where the ground falls away he loses his balance: down the stairs, over the edge. Whoever
 * stands in his way is taken along, and may go over himself. True if he has fallen.
 */
export function sway(g: Game, i: number) {
  const a = g.s.army,
    b = a.view,
    w = g.world,
    speed = Math.hypot(a.vx[i], a.vz[i]);
  if (speed < STEADY || a.aboard[i] || b.flags[i] & 8 || b.engine[i]) return false;
  const dx = a.vx[i] / speed,
    dz = a.vz[i] / speed,
    x = b.x[i],
    y = b.y[i],
    z = b.z[i];
  if (w.boxes.length || w.ground || w.lot) {
    const reach = Math.min(1.1, reel(speed, a.stun[i])) + 0.25;
    for (let r = 0.3; r <= reach; r += 0.25) {
      const X = x + dx * r,
        Z = z + dz * r;
      if (w.blocked(X, y, Z, 0.2, 1.4)) break;
      if (w.groundHeight(X, Z, y + 0.41) > y - 0.18 - r * 0.24) continue;
      const push = Math.max(3.4, speed);
      if (!topple(g, i, dx, dz, push)) return false;
      contact(g, i, { what: 'fall', cause: 'kerb', push: [a.vx[i], a.vy[i], a.vz[i]], ticks: 36, metres: push * 0.159 });
      counter(g.s, 'body/overbalanced');
      return true;
    }
  }
  if (speed < HEAVY) return false;
  let taken = 0;
  for (let j = 0; j < b.count && taken < 2; j++) {
    const u = b.x[j] - x,
      v = b.z[j] - z;
    if (u > 0.75 || u < -0.75 || v > 0.75 || v < -0.75 || j === i || !(a.hp[j] > 0) || Math.abs(b.y[j] - y) > 1) continue;
    const d = Math.hypot(u, v);
    if (d > 0.72 || u * dx + v * dz < d * 0.3 || a.stun[j] || a.thrown[j] || a.climb[j] || b.pose[j] || !whole(g, j)) continue;
    // Onward, and a little aside. What he gives away he no longer has.
    a.vx[j] += dx * speed * 0.7 + (d > 0.05 ? (u / d) * 0.8 : 0);
    a.vz[j] += dz * speed * 0.7 + (d > 0.05 ? (v / d) * 0.8 : 0);
    a.stun[j] = 6;
    a.wind[j] = a.press[j] = a.coast[j] = 0;
    a.vx[i] *= 0.6;
    a.vz[i] *= 0.6;
    taken++;
    contact(g, j, { what: 'shove', cause: 'body', by: b.id[i], push: [a.vx[j], 0, a.vz[j]], ticks: 6, metres: reel(Math.hypot(a.vx[j], a.vz[j]), 6) });
    counter(g.s, 'body/taken');
  }
  return false;
}

/** A ledge behind him is not an impact. Let him step over it and fall only if the ground actually drops away. */
export function shoved(g: Game, p: PlayerState, i: number, dx: number, dz: number, speed: number, hard: boolean) {
  if (hard && gait.on) return false;
  const d = Math.max(0.01, Math.hypot(dx, dz)),
    push: Vec3 = [(dx / d) * speed, 0, (dz / d) * speed],
    by = g.s.army.view.id[i];
  contactPlayer(g, p, { what: 'shove', part: 'torso', cause: 'hands', by, push, metres: speed * 0.035 });
  return false;
}
/** A moving car that brushes a player on foot. Only told, once in half a second: nothing is taken from him and nobody is moved. */
export function brushed(g: Game) {
  const s = g.s;
  for (const v of s.vehicles) {
    const [vx, , vz] = v.velocity,
      speed = Math.hypot(vx, vz);
    if (speed < 1.5) continue;
    for (const p of s.players) {
      const [x, y, z] = p.position;
      if (p.health <= 0 || p.vehicle !== null || p.deck !== undefined || p.stance === 'air' || resting(g, p) || y > v.position[1] + 1 || y < v.position[1] - 1.5 || !withinVehicle(v, x, z, 0.55)) continue;
      // Not one who walks along behind it: it has to come towards him, or past him.
      if ((x - v.position[0]) * vx + (z - v.position[2]) * vz < -1.2 * speed) continue;
      const key = `brush/${p.id}`;
      if (s.time - (s.counters[key] ?? -99) < 15) continue;
      const ox = x - v.position[0],
        oz = z - v.position[2],
        along = (ox * vx + oz * vz) / speed;
      // Its middle is past him: what is left of its side touches nobody again whom it has already pushed.
      if (along < 0 && s.time - (s.counters[key] ?? -99) < 75) continue;
      // Straight before it he is about to be thrown (cars.ts), and that tells itself.
      if (gait.on && !s.softCars && speed >= 15 / 3.6 && along > 0 && Math.abs(ox * vz - oz * vx) / speed < handling[v.kind].width + 0.31) continue;
      const // Away from its side, and a good part of the way it goes.
        ax = ox - (vx / speed) * along,
        az = oz - (vz / speed) * along,
        l = Math.max(0.2, Math.hypot(ax, az)),
        k = Math.min(9, speed * 0.6);
      s.counters[key] = s.time;
      contactPlayer(g, p, { what: 'shove', part: 'torso', cause: 'vehicle', at: [x - (ax / l) * 0.3, y + 0.95, z - (az / l) * 0.3], push: [(ax / l) * k * 0.7 + (vx / speed) * k * 0.7, 0, (az / l) * k * 0.7 + (vz / speed) * k * 0.7] });
    }
  }
}
/** For whoever joins late: [{ id, what }], see BODY.md. */
export function maimedList(g: Game) {
  const a = g.s.army,
    b = a.view,
    out: { id: number; what: number }[] = [];
  for (let i = 0; i < b.count; i++) if (a.maimed[i] && a.hp[i] > 0) out.push({ id: b.id[i], what: a.maimed[i] });
  return out;
}
