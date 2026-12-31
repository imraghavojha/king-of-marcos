import type { Game } from './index.ts';
import type { PlayerState, Vec3 } from '../shared/types.ts';
import { anim as A, unit as U, counter } from './state.ts';
import { wound } from './combat.ts';
import { idle, pose, poses } from './roles.ts';
import { contact, UP } from './body.ts';

// A kick turns a man into something that hits other things: his friends, a window,
// a railing, the bottom of the stairs. From the kick until he is back on his feet he
// belongs to this file. army.ts asks flying() and leaves him alone while it says yes.

const PUSH = 12,
  DAMAGE = 55,
  /** What a man passes on to the next one, and how many one kick can bowl over. */
  SHARE = 0.6,
  LINKS = 4,
  TOUCH = 0.7,
  /** Slower than this he bounces off a window. */
  BREAK = 5,
  EDGE = 1.4,
  /** A tumble this deep hurts. Falling 4 m in one go kills, as it always did. */
  DEEP = 2.5,
  FLOORED = 45,
  DOWN = 24,
  WARY = 150,
  KEEP = 2;
const FLYING = 1,
  LYING = 2;
/** He falls as everything falls. From 2.25 m he no longer slides on where he lands, 4 m kill him: the same heights as before, only the speeds are those of 9.81. */
const FALLS = 9.81,
  SLIDES = 6.6,
  KILLS = 8.9;

/** Not everybody can be kicked off his feet. */
function steadfast(g: Game, i: number) {
  const a = g.s.army,
    b = a.view;
  return !!(b.engine[i] || a.boss[i] || b.flags[i] & 8 || a.deck[i] || a.diver[i] === 2 || (b.unit[i] === U.porter && b.shield[i]));
}

/** Does the ground fall away within 1.5 m on this side? An edge, or stairs going down. */
export function brink(g: Game, x: number, y: number, z: number, dx: number, dz: number) {
  for (let k = 1; k < 4; k++)
    if (g.world.groundHeight(x + dx * k * 0.5, z + dz * k * 0.5, y + 0.41) < y - 0.2 - k * 0.14) return true;
  return false;
}

function throwMan(g: Game, i: number, dx: number, dz: number, push: number, lift: number, root: number) {
  const a = g.s.army,
    b = a.view;
  if (b.pose[i]) pose(g, i, 'join');
  a.passive[i] = a.wind[i] = a.press[i] = a.pressKind[i] = a.special[i] = a.climb[i] = a.hold[i] = a.flinch[i] = a.dazed[i] = 0;
  a.vx[i] = dx * push;
  a.vz[i] = dz * push;
  a.vy[i] = lift;
  a.stun[i] = 2;
  a.thrown[i] = FLYING;
  a.thrownTicks[i] = 0;
  a.thrownRoot[i] = root + 1;
  a.thrownPush[i] = push;
  a.thrownTop[i] = b.y[i];
  // Over backwards if he saw it coming, on his face if not.
  const seen = Math.sin(b.yaw[i]) * dx + Math.cos(b.yaw[i]) * dz > 0 ? 1 : -1;
  b.yaw[i] = Math.atan2(dx * seen, dz * seen);
}

/** He loses his balance and goes over: down the stairs, over an edge, or flat on the ground. False for somebody too heavy. */
export function topple(g: Game, i: number, dx: number, dz: number, push: number) {
  const a = g.s.army;
  if (steadfast(g, i) || a.thrown[i] || !(a.hp[i] > 0)) return false;
  a.doomed[i] = a.thrownLinks[i] = 0;
  throwMan(g, i, dx, dz, push, 1.2, i);
  return true;
}
/** The floor under a posed man is gone. He falls as he stood, gets up below and fights. Who only watched, or was never meant to fight, runs. False if he falls the ordinary way. */
export function drop(g: Game, i: number) {
  const a = g.s.army,
    b = a.view,
    runs = b.pose[i] === poses.indexOf('spectate') || !!a.calm[i];
  if (steadfast(g, i)) {
    // A rider, a boss, a man behind a great shield: without a pose army.ts lets him down.
    b.pose[i] = 0;
    if (!a.boss[i]) a.passive[i] = 0;
    return false;
  }
  a.doomed[i] = a.thrownLinks[i] = a.coast[i] = 0;
  throwMan(g, i, Math.sin(b.yaw[i]), Math.cos(b.yaw[i]), 0, 0, i);
  if (runs) pose(g, i, 'flee');
  b.anim[i] = A.knockdown;
  return true;
}
/** False for someone too heavy, who takes the blow the ordinary way. */
export function kickAway(g: Game, p: PlayerState, i: number, dx: number, dz: number) {
  if (steadfast(g, i)) return false;
  const a = g.s.army,
    b = a.view,
    at: Vec3 = [b.x[i], b.y[i], b.z[i]],
    edge = brink(g, ...at, dx, dz),
    push = PUSH * (edge ? EDGE : 1);
  // A man this blow kills still flies first. He dies where he ends up.
  const fatal = a.hp[i] <= DAMAGE || a.dazed[i] > 0;
  wound(g, i, fatal ? Math.max(0, a.hp[i] - 1) : DAMAGE, [0, 3, 0], 'melee');
  a.doomed[i] = fatal ? 1 : 0;
  a.thrownLinks[i] = 0;
  throwMan(g, i, dx, dz, push, 3, i);
  g.events.push({ type: 'kick', player: p.id, soldier: b.id[i], position: at, direction: [dx, 0, dz], push, edge });
  counter(g.s, edge ? 'kick/edge' : 'kick');
  return true;
}

/** Breaks what a body can break. Stone holds. A steel shutter takes a few men. */
function smash(g: Game, i: number, dx: number, dz: number, speed: number) {
  const w = g.world,
    b = g.s.army.view;
  let through = false;
  for (const h of [0.35, 0.8, 1.25]) {
    const j = w.ray(b.x[i], b.y[i] + h, b.z[i], dx, 0, dz, 0.9);
    if (j < 0) continue;
    const { panel, owner } = w.boxes[j];
    if (panel.furnishing || (panel.surface !== 'glass' && panel.kind !== 'rail' && panel.kind !== 'window' && panel.build !== 'rollDoor')) continue;
    const d = w.distance;
    if (w.damage(g, owner, 60 + 8 * (speed - BREAK), [dx * speed, 2, dz * speed], [b.x[i] + dx * d, b.y[i] + h, b.z[i] + dz * d]))
      through = true;
  }
  return through;
}

function tumble(g: Game, i: number, what: 'struck' | 'through' | 'over' | 'landed', by: number) {
  const a = g.s.army,
    b = a.view;
  g.events.push({ type: 'tumble', soldier: b.id[i], what, position: [b.x[i], b.y[i], b.z[i]], velocity: [a.vx[i], a.vy[i], a.vz[i]], by: b.id[by] });
  counter(g.s, 'kick/' + what);
}

/** Whoever saw a friend go over keeps away from that edge for a while. */
function witness(g: Game, i: number, dx: number, dz: number) {
  const s = g.s,
    a = s.army,
    b = a.view,
    x = b.x[i],
    y = a.thrownTop[i],
    z = b.z[i];
  for (let j = 0; j < b.count; j++) {
    if (j === i || !a.hp[j] || a.thrown[j] || b.pose[j] || b.engine[j] || Math.abs(b.y[j] - y) > 2) continue;
    if ((b.x[j] - x) ** 2 + (b.z[j] - z) ** 2 > 196 || g.world.covered(b.x[j], b.y[j] + 1.5, b.z[j], x, y + 0.8, z)) continue;
    a.wary[j] = s.time + WARY;
    a.lipX[j] = x;
    a.lipZ[j] = z;
    a.lipYaw[j] = Math.atan2(dx, dz);
  }
}
/** How far back along the edge's normal a step from (x, z) to (X, Z) must be taken, in metres. The normal is lipYaw. */
export function shy(g: Game, i: number, x: number, z: number, X: number, Z: number) {
  const a = g.s.army;
  if (a.wary[i] <= g.s.time) return 0;
  const nx = Math.sin(a.lipYaw[i]),
    nz = Math.cos(a.lipYaw[i]),
    u = X - a.lipX[i],
    v = Z - a.lipZ[i],
    depth = u * nx + v * nz;
  if (depth > 1 || Math.abs(u * nz - v * nx) > 8) return 0;
  const now = (x - a.lipX[i]) * nx + (z - a.lipZ[i]) * nz;
  return Math.max(0, depth - Math.max(-KEEP, now - 0.06));
}

function bowl(g: Game, i: number, x: number, z: number, speed: number) {
  const a = g.s.army,
    b = a.view,
    root = a.thrownRoot[i] - 1,
    X = b.x[i],
    Z = b.z[i],
    l2 = Math.max(1e-6, (X - x) ** 2 + (Z - z) ** 2),
    dx = a.vx[i] / speed,
    dz = a.vz[i] / speed;
  for (let j = 0; j < b.count && a.thrownLinks[root] < LINKS; j++) {
    if (j === i || !a.hp[j] || a.thrown[j] || Math.abs(b.y[j] - b.y[i]) > 1.2) continue;
    const t = Math.max(0, Math.min(1, ((b.x[j] - x) * (X - x) + (b.z[j] - z) * (Z - z)) / l2)),
      u = b.x[j] - x - (X - x) * t,
      v = b.z[j] - z - (Z - z) * t,
      d = Math.hypot(u, v);
    // Those he has already passed are safe.
    if (d > TOUCH || (b.x[j] - x) * dx + (b.z[j] - z) * dz < 0 || steadfast(g, j)) continue;
    a.thrownLinks[root]++;
    // Like skittles: mostly onward, a little to the side.
    const ox = dx + (d > 0.05 ? (u / d) * 0.4 : 0),
      oz = dz + (d > 0.05 ? (v / d) * 0.4 : 0),
      l = Math.max(0.01, Math.hypot(ox, oz));
    a.doomed[j] = 0;
    // The brink helps him along too, but nobody flies further than the man who hit him.
    const push = SHARE * (brink(g, b.x[j], b.y[j], b.z[j], ox / l, oz / l) ? EDGE : 1);
    throwMan(g, j, ox / l, oz / l, a.thrownPush[i] * Math.min(1, push), 2, root);
    tumble(g, j, 'struck', i);
  }
}

function lie(g: Game, i: number, ticks: number) {
  const a = g.s.army;
  a.thrown[i] = LYING;
  a.thrownTicks[i] = Math.max(ticks, 6) + UP - 11;
  a.vx[i] = a.vz[i] = a.vy[i] = 0;
}

/** Moves a kicked man. True while he is not his own master. */
export function flying(g: Game, i: number) {
  const a = g.s.army,
    b = a.view,
    w = g.world;
  if (!a.thrown[i]) return false;
  if (a.thrown[i] === LYING) {
    const left = (a.stun[i] = --a.thrownTicks[i]);
    // Over one knee and one hand, and not up in a third of a second as if nothing had been.
    b.anim[i] = left >= UP ? A.knockdown : A.getUp;
    b.phase[i] = left >= UP ? 1 : 1 - left / UP;
    if (left === UP - 1) contact(g, i, { what: 'up', push: [0, 0, 0], ticks: UP });
    if (!left) {
      a.thrown[i] = 0;
      // Nobody else sets the picture of a man with a pose: he ran on as one who gets up.
      if (b.pose[i]) b.anim[i] = idle[b.pose[i]];
    }
    return true;
  }
  const ticks = ++a.thrownTicks[i],
    x0 = b.x[i],
    z0 = b.z[i],
    before = w.groundHeight(x0, z0, b.y[i] + 0.41);
  a.stun[i] = 2;
  b.anim[i] = A.knockdown;
  b.phase[i] = Math.min(1, ticks / 12);
  let speed = Math.hypot(a.vx[i], a.vz[i]);
  const steps = Math.max(1, Math.ceil(speed / 7));
  for (let k = 0; k < steps && speed > 0.05; k++) {
    const dx = a.vx[i] / speed,
      dz = a.vz[i] / speed,
      X = b.x[i] + a.vx[i] / 30 / steps,
      Z = b.z[i] + a.vz[i] / 30 / steps;
    if (w.blocked(X, b.y[i], Z, 0.28, 1)) {
      let lift = -1;
      if (speed > BREAK && smash(g, i, dx, dz, speed)) {
        // A window has a sill. Whoever goes through one goes over it.
        for (const h of [0, 0.35, 0.7, 1.05])
          if (!w.blocked(X, b.y[i] + h, Z, 0.28, 1)) {
            lift = h;
            break;
          }
        tumble(g, i, 'through', a.thrownRoot[i] - 1);
        a.vx[i] *= 0.85;
        a.vz[i] *= 0.85;
        speed *= 0.85;
      }
      if (lift < 0) {
        a.vx[i] = a.vz[i] = speed = 0;
        break;
      }
      b.y[i] += lift;
    }
    b.x[i] = X;
    b.z[i] = Z;
  }
  if (speed > 3) bowl(g, i, x0, z0, speed);
  const floor = w.groundHeight(b.x[i], b.z[i], b.y[i] + 0.41),
    over = floor < b.y[i] - 1;
  if (over && !a.falling[i]) {
    a.falling[i] = 1;
    if (floor < b.y[i] - 1.5) {
      tumble(g, i, 'over', a.thrownRoot[i] - 1);
      if (speed > 0.05) witness(g, i, a.vx[i] / speed, a.vz[i] / speed);
    }
  }
  a.vy[i] -= FALLS / 30;
  const y = b.y[i] + a.vy[i] / 30,
    down = y <= floor;
  b.y[i] = down ? floor : y;
  // Friction on a floor, much less down a flight of stairs, none over a drop: he keeps what the blow gave him.
  const drag = over ? 1 : floor < before - 0.02 ? 0.92 : 0.79;
  a.vx[i] *= drag;
  a.vz[i] *= drag;
  if (!down && ticks < 240) return true;
  const hard = a.vy[i],
    depth = a.thrownTop[i] - floor,
    wet = w.waterHeight(b.x[i], b.z[i]) - floor > 0.8;
  a.vy[i] = 0;
  a.falling[i] = 0;
  if (hard > -SLIDES && speed * drag > 0.9 && ticks < 240) return true;
  if (depth > 1.5) tumble(g, i, 'landed', a.thrownRoot[i] - 1);
  const dead = !wet && hard < -KILLS,
    hurt = !wet && depth >= DEEP;
  if (dead || hurt || a.doomed[i]) wound(g, i, dead ? 150 : a.doomed[i] ? a.hp[i] : 70, [0, -4, 0], dead || hurt ? 'fall' : 'melee');
  a.doomed[i] = 0;
  if (!a.hp[i]) {
    a.thrown[i] = 0;
    return true;
  }
  // A row whose floor has gone falls as one, but it does not get up as one.
  const late = a.thrownPush[i] ? 0 : (b.look[i] % 7) * 4;
  // The man the boot met stays down for a moment. Those he took with him only lose their feet.
  lie(g, i, hurt ? FLOORED + late : a.thrownRoot[i] === i + 1 ? DOWN + late : Math.max(8, 12 - ticks));
  return true;
}
