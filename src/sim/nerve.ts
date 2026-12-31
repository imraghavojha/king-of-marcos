import type { Game } from './index.ts';
import type { Vec3 } from '../shared/types.ts';
import { WEAPON_STATS } from '../shared/weapons.ts';
import { leads } from './answers.ts';
import { anim as A, unit as U, counter } from './state.ts';
import { buried } from './heed.ts';
import { mannered } from './manner.ts';
import { armedAgain, contact, reel } from './body.ts';

// What a man does in the first second after something terrible happens near him.
//
// 1. A shot, a blast or a death reaches him after a short delay of his own. The
//    delay grows with distance, so a start runs down a column like a shout.
// 2. He jerks and turns to the noise.
// 3. He decides, by trade, company, courage and temper: shields up, cover,
//    pray, run, or charge. After that the ordinary army code has him again.

export const HOLD = { none: 0, shield: 1, pray: 2, shout: 3, toss: 4, yield: 5, /** In dust so thick that he sees nothing (gust.ts). */ dust: 6, /** On one knee beside a fallen man, for his weapon (body.ts). */ arm: 7, /** On one knee, his eyes on the enemy: he gets no further just now (recovery.ts). */ low: 8 } as const;

const NEAR = 10,
  // The start travels down a column at about this many ticks per metre.
  // A posed man further than this from the shooter turns and stares, and stays the mission's.
  ROUSE = 14,
  PACE = 1.1,
  LONGEST = 55;
const POSED_SPECTATOR = 6,
  POSED_FLEEING = 7,
  POSED_GUARD = 3;

/** Repeatable per man and moment, without spending the shared random numbers. */
function temper(g: Game, i: number, salt: number) {
  let h = Math.imul(g.s.army.view.look[i] + 1, 0x9e3779b1) ^ Math.imul(i + 7, 0x85ebca6b) ^ Math.imul(salt + 3, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  return (h ^ (h >>> 13)) >>> 0;
}

/** Something happened at x, z. Those who hear it look toward sx, sz. */
export function startle(g: Game, x: number, y: number, z: number, sx: number, sz: number, reach: number) {
  const s = g.s,
    a = s.army,
    b = a.view,
    r2 = reach * reach;
  for (let i = 0; i < b.count; i++) {
    const dx = b.x[i] - x,
      dz = b.z[i] - z,
      d2 = dx * dx + dz * dz;
    if (d2 > r2 || !a.hp[i] || a.steady[i] > s.time || Math.abs(b.y[i] - y) > 12) continue;
    if (b.engine[i] || a.diver[i] === 2 || b.pose[i] === POSED_FLEEING) continue;
    // The stands came to watch a fight. Only one right beside them ends that.
    if (b.pose[i] === POSED_SPECTATOR && d2 > 9) continue;
    // Men already in the fight jerk only for something close.
    if (a.alarm[i] && d2 > NEAR * NEAR * 0.25) continue;
    const d = Math.sqrt(d2),
      h = temper(g, i, s.time);
    const delay = d < NEAR ? 1 + (h % 7) : Math.min(LONGEST, 7 + (d - NEAR) * PACE + (h % 6));
    if (a.startle[i] && a.startle[i] <= delay) continue;
    a.startle[i] = delay;
    if (d < ROUSE) a.roused[i] = 1;
    a.sourceX[i] = sx;
    a.sourceZ[i] = sz;
  }
}

/** Distance from a man to a shot's path is all that matters to him, so walk the path in steps. */
function shotPasses(g: Game, o: Vec3, d: Vec3) {
  const w = g.world,
    s = g.s,
    a = s.army,
    b = a.view;
  let length = Math.min(70, w.terrainRay(o, d, 70));
  if (w.ray(...o, ...d, length) >= 0) length = Math.min(length, w.distance);
  const flat = d[0] * d[0] + d[2] * d[2];
  for (let i = 0; i < b.count; i++) {
    if (!a.hp[i] || a.startle[i] === 1 || a.steady[i] > s.time) continue;
    const x = b.x[i] - o[0],
      z = b.z[i] - o[2],
      t = Math.max(0, Math.min(length, (x * d[0] + z * d[2]) / Math.max(0.001, flat)));
    const u = x - d[0] * t,
      v = z - d[2] * t,
      near = u * u + v * v;
    if (near > 6.25 || Math.abs(b.y[i] + 1 - o[1] - d[1] * t) > 2.5) continue;
    if (b.engine[i] || a.diver[i] === 2 || b.pose[i] === POSED_FLEEING) continue;
    if (b.pose[i] === POSED_SPECTATOR && near > 1) continue;
    const delay = 1 + (temper(g, i, s.time) % 5);
    if (a.startle[i] && a.startle[i] <= delay) continue;
    a.startle[i] = delay;
    a.roused[i] = 1;
    a.sourceX[i] = o[0];
    a.sourceZ[i] = o[2];
  }
}

/** Called by the explosion itself, because a mission may set one off after the soldiers have had their turn. */
export function blasted(g: Game, o: Vec3, radius: number, kind: string) {
  if (g.s.weaponsLowered || g.s.duel?.accepted) return;
  startle(g, o[0], o[1], o[2], o[0], o[2], 45);
  if (kind !== 'firework') pressureWave(g, o, radius);
}
/**
 * Who is just outside the deadly radius, or lived through it: he staggers, ducks, hears nothing for one to three
 * seconds and has forgotten what he was doing. Behind a wall nobody feels it.
 */
function pressureWave(g: Game, o: Vec3, radius: number) {
  const s = g.s,
    a = s.army,
    b = a.view,
    reach = Math.min(radius * 2.2, radius + 9);
  for (let i = 0; i < b.count; i++) {
    const dx = b.x[i] - o[0],
      dz = b.z[i] - o[2],
      d = Math.hypot(dx, dz);
    if (d > reach || !(a.hp[i] > 0) || Math.abs(b.y[i] - o[1]) > radius + 2) continue;
    if (b.engine[i] || a.boss[i] || b.unit[i] === U.boss || a.diver[i] === 2 || a.thrown[i] || b.pose[i] === POSED_SPECTATOR || b.pose[i] === POSED_FLEEING) continue;
    if (g.world.covered(o[0], o[1] + 0.8, o[2], b.x[i], b.y[i] + 1.3, b.z[i])) continue;
    const near = Math.min(1, Math.max(0, (reach - d) / Math.max(1, reach - radius)));
    a.deaf[i] = s.time + 28 + Math.round(34 * near) + (temper(g, i, 9) % 24);
    a.wind[i] = a.special[i] = a.press[i] = a.pressKind[i] = a.cast[i] = a.coast[i] = 0;
    a.slotUntil[i] = a.call[i] = 0;
    // A rider keeps his seat, and the horse its way.
    // In a pose nothing counts a stun down. There the start does it.
    if (b.flags[i] & 8 || a.climb[i] || b.pose[i]) continue;
    const push = (1 + 3 * near) / Math.max(0.3, d);
    a.vx[i] += dx * push;
    a.vz[i] += dz * push;
    a.stun[i] = Math.max(a.stun[i], 5 + Math.round(3 * near));
    contact(g, i, { what: 'stagger', cause: 'blast', at: o, push: [a.vx[i], 1.5 * near, a.vz[i]], ticks: a.stun[i], metres: reel(Math.hypot(a.vx[i], a.vz[i]), a.stun[i]) });
  }
  counter(s, 'blast/wave');
}
/** True while his ears ring. */
export function ringing(g: Game, i: number) {
  const a = g.s.army,
    b = a.view,
    left = a.deaf[i] - g.s.time;
  if (left <= 0) return false;
  a.wind[i] = a.special[i] = a.cast[i] = a.coast[i] = 0;
  b.anim[i] = left > 26 && b.look[i] % 3 ? A.cower : left < 14 ? A.idle : A.brace;
  b.phase[i] = (b.phase[i] + 0.03) % 1;
  // Towards the end he looks round for the others.
  if (left < 26) b.yaw[i] += Math.sin(left * 0.35 + i) * 0.05;
  return true;
}

function listen(g: Game) {
  const events = g.events;
  let gun: Vec3 | null = null,
    blast: Vec3 | null = null;
  for (let k = 0; k < events.length; k++) {
    const e = events[k];
    if (e.type === 'shot') {
      const noise = WEAPON_STATS[e.weapon].noise,
        [x, y, z] = e.origin;
      if (e.weapon === 'knife' || e.weapon === 'poleaxe') continue;
      gun = e.origin;
      startle(g, x, y, z, x, z, noise);
      if (WEAPON_STATS[e.weapon].pellets) shotPasses(g, e.origin, e.direction);
    } else if (e.type === 'explosion') {
      // Heard already, see blasted().
      blast = e.position;
    } else if (e.type === 'soldierDeath') {
      const [x, y, z] = e.position,
        f = e.impulse,
        l = Math.max(0.01, Math.hypot(f[0], f[2]));
      // They look where the blow came from, not at the man on the ground.
      const from = e.cause === 'bullet' ? gun : e.cause === 'blast' ? blast : null;
      const sx = from ? from[0] : x - (f[0] / l) * 8,
        sz = from ? from[2] : z - (f[2] / l) * 8;
      if (leads(g, e.soldier, e.unit) && !buried(g, e.soldier)) officerDown(g, x, y, z, sx, sz);
      else startle(g, x, y, z, sx, sz, e.cause === 'melee' ? 6 : NEAR);
    }
  }
}

function nearestPlayer(g: Game, i: number) {
  const b = g.s.army.view;
  let best = g.s.players[0],
    d = Infinity;
  for (const p of g.s.players) {
    const r = (p.position[0] - b.x[i]) ** 2 + (p.position[2] - b.z[i]) ** 2;
    if (p.health > 0 && r < d) {
      d = r;
      best = p;
    }
  }
  return best;
}
function wake(g: Game, i: number) {
  const a = g.s.army,
    b = a.view;
  a.passive[i] = 0;
  if (!b.pose[i]) return;
  b.pose[i] = 0;
  a.paths.delete(i);
  a.progress[i] = a.attempt[i] = a.detour[i] = a.sentry[i] = 0;
  b.anim[i] = A.idle;
}

/** Room for how many more posed men in the fight. A host sends its next men when the first ones fall. */
function room(g: Game, each: number) {
  const s = g.s,
    a = s.army,
    b = a.view;
  let free = each * s.players.length;
  for (let i = 0; i < b.count && free > 0; i++) {
    if (!a.hp[i] || b.pose[i] || a.passive[i]) continue;
    for (const p of s.players)
      if ((p.position[0] - b.x[i]) ** 2 + (p.position[2] - b.z[i]) ** 2 < 3600) {
        free--;
        break;
      }
  }
  return Math.max(0, free);
}

/** A troop stands up together. Only a host too big for that sends its men by the handful. */
function troop(g: Game, i: number) {
  const a = g.s.army,
    b = a.view,
    men: number[] = [];
  // In acts the population decides which squads get up.
  if (g.mission.acts || !a.group[i]) return;
  for (let j = 0; j < b.count; j++)
    if (a.group[j] === a.group[i] && a.hp[j] > 0) {
      if (men.length === 24) return;
      men.push(j);
    }
  if (room(g, 20) <= 0) return;
  for (const j of men) {
    if (!b.pose[j] || b.pose[j] === POSED_FLEEING || a.calm[j]) continue;
    a.sworn[j] = 1;
    if (!a.startle[j]) a.startle[j] = 2 + (temper(g, j, 9) % 14);
    a.steady[j] = 0;
    a.sourceX[j] = a.sourceX[i];
    a.sourceZ[j] = a.sourceZ[i];
  }
}

let searches = 0;
/** A place within a few steps that a shot from the source cannot reach. */
export function shelter(g: Game, i: number, ticks: number, open = true) {
  const s = g.s,
    a = s.army,
    b = a.view,
    w = g.world,
    x = b.x[i],
    y = b.y[i],
    z = b.z[i],
    sx = a.sourceX[i],
    sz = a.sourceZ[i];
  const dx = x - sx,
    dz = z - sz,
    d = Math.max(0.5, Math.hypot(dx, dz)),
    nx = dx / d,
    nz = dz / d;
  let best = 49,
    X = 0,
    Z = 0;
  if (w.boxes.length && searches < 6) {
    searches++;
    let tries = 0;
    for (const j of w.nearby(x, z)) {
      if (!(w.hp[j] > 0) || tries > 10) continue;
      const c = w.boxes[j].panel.center,
        u = c[0] + nx * 0.95,
        v = c[2] + nz * 0.95,
        r = (u - x) ** 2 + (v - z) ** 2;
      if (r >= best) continue;
      tries++;
      if (w.blocked(u, y, v, 0.3, 1.7) || Math.abs(w.groundHeight(u, v, y + 0.41) - y) > 0.5) continue;
      if (!w.covered(u, y + 1, v, sx, y + 1.5, sz) || w.covered(x, y + 0.6, z, u, y + 0.6, v)) continue;
      best = r;
      X = u;
      Z = v;
    }
  }
  // He is behind the only thing there is, or there is none, and he is not to go about in the open.
  if (!open && (best === 49 || best < 1)) return false;
  if (best === 49) {
    // Nothing to hide behind. Get out of the line and away from the others.
    const h = temper(g, i, 11),
      far = 2.4 + (h % 5) * 0.55;
    for (let k = 0; k < 2; k++) {
      const side = (h >> 4) % 2 === k ? 1 : -1,
        u = x - nz * side * far + nx * 0.8,
        v = z + nx * side * far + nz * 0.8;
      if (w.blocked(u, y, v, 0.3, 1.7) || Math.abs(w.groundHeight(u, v, y + 0.41) - y) > 0.5) continue;
      if (w.covered(x, y + 0.6, z, u, y + 0.6, v)) continue;
      X = u;
      Z = v;
      best = 0;
      break;
    }
    if (best) return false;
  }
  a.coverX[i] = X;
  a.coverZ[i] = Z;
  a.coverUntil[i] = s.time + ticks;
  return true;
}
const ROUND = [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]];
/** Ground there and a step round it, nowhere more than half a metre lower. */
export const firm = (g: Game, x: number, y: number, z: number) => ROUND.every(([u, v]) => g.world.groundHeight(x + u, z + v, y + 0.42) > y - 0.5);
/**
 * A bow that is wound and whose turn does not come: somebody else is shooting at the same player. He does not stand there and
 * wait. With a big shield he pulls it out of the ground, comes three metres closer behind it and plants it again, until he is ten
 * metres away, and then goes round him. Everybody else goes aside or behind something, and is seen somewhere else the next time.
 */
export function restless(g: Game, i: number, q: Vec3, d: number) {
  const s = g.s,
    a = s.army,
    b = a.view,
    w = g.world;
  if (!b.shield[i]) {
    a.sourceX[i] = q[0];
    a.sourceZ[i] = q[2];
    if (shelter(g, i, 48, false)) {
      s.counters['sim/restless'] = (s.counters['sim/restless'] ?? 0) + 1;
      return;
    }
  }
  const x = b.x[i],
    y = b.y[i],
    z = b.z[i],
    X = (q[0] - x) / d,
    Z = (q[2] - z) / d,
    on = b.shield[i] ? Math.min(3, d - 10) : 0,
    // To and fro: whoever always goes the same way ends up behind the houses. From far off they come a little closer each time.
    side = (temper(g, i, 57) ^ Math.floor(s.time / 240)) & 1 ? 1 : -1,
    near = d > 12 ? 0.9 : d < 7 ? -0.9 : 0;
  // Closer. As close as he dares already, or a wall or a ledge there: two metres round him, to the one side or the other.
  for (const [u, v] of [...(on < 1 ? [] : [[X * on, Z * on]]), [Z * side * 2.2 + X * near, -X * side * 2.2 + Z * near], [-Z * side * 2.2 + X * near, X * side * 2.2 + Z * near]]) {
    const tx = x + u,
      tz = z + v;
    if (w.blocked(tx, y, tz, 0.34, 1.7) || w.covered(x, y + 0.6, z, tx, y + 0.6, tz) || Math.abs(w.groundHeight(tx, tz, y + 0.42) - y) > 0.4) continue;
    // Nor over an edge, or so near one that a push is enough: at the dam one strolled off the wall.
    if (!firm(g, x + u / 2, y, z + v / 2) || !firm(g, tx, y, tz)) continue;
    // Right under a wall nobody up there sees him any more, nor he them.
    if (Math.abs(q[1] - y) > 1.5 && w.covered(tx, y + 1.5, tz, q[0], q[1] + 1.4, q[2])) continue;
    a.coverX[i] = tx;
    a.coverZ[i] = tz;
    a.coverUntil[i] = s.time + 40;
    if (b.shield[i]) a.deployed[i] = 0;
    const what = b.shield[i] ? 'sim/closer' : 'sim/restless';
    s.counters[what] = (s.counters[what] ?? 0) + 1;
    return;
  }
}

export function hold(g: Game, i: number, what: number, ticks: number) {
  const a = g.s.army;
  a.hold[i] = what;
  a.holdTicks[i] = ticks;
}
/** Out of the shooter's sight if there is such a place, else simply far away. */
function refuge(g: Game, i: number) {
  const a = g.s.army,
    b = a.view,
    w = g.world,
    x = b.x[i],
    y = b.y[i],
    z = b.z[i],
    away = Math.atan2(x - a.sourceX[i], z - a.sourceZ[i]),
    h = temper(g, i, 21);
  a.fleeX[i] = a.fleeZ[i] = 0;
  if (!w.boxes.length || refuges >= 5) return;
  refuges++;
  let best = -Infinity;
  for (let n = 0; n < 7; n++) {
    const turn = ((n + 1) >> 1) * (n & 1 ? 1 : -1) * 0.42,
      r = 13 + ((h >> n) & 7),
      X = x + Math.sin(away + turn) * r,
      Z = z + Math.cos(away + turn) * r,
      Y = w.groundHeight(X, Z, y + 1.2);
    if (Math.abs(Y - y) > 2 || w.blocked(X, Y, Z, 0.35, 1.7)) continue;
    const score = (w.covered(a.sourceX[i], y + 1.5, a.sourceZ[i], X, Y + 1.2, Z) ? 10 : 0) - Math.abs(turn) * 3 - (w.covered(x, y + 1, z, X, Y + 1, Z) ? 4 : 0);
    if (score > best) {
      best = score;
      a.fleeX[i] = X;
      a.fleeZ[i] = Z;
    }
  }
  if (best === -Infinity) return;
  // A wall is in the way? Then first to its nearer end.
  const dx = a.fleeX[i] - x,
    dz = a.fleeZ[i] - z,
    d = Math.max(0.1, Math.hypot(dx, dz)),
    j = w.ray(x, y + 0.9, z, dx / d, 0, dz / d, d);
  if (j < 0) return;
  const { panel, c, s: sin } = w.boxes[j],
    along = (x - panel.center[0]) * c - (z - panel.center[2]) * sin,
    side = (x - panel.center[0]) * sin + (z - panel.center[2]) * c > 0 ? 1 : -1,
    end = (along < 0 ? -1 : 1) * (panel.half[0] + 0.75);
  if (Math.abs(end - along) > 14) return;
  a.paths.delete(i);
  a.wayX[i] = panel.center[0] + end * c - side * 0.7 * sin;
  a.wayZ[i] = panel.center[2] - end * sin - side * 0.7 * c;
  a.detour[i] = 170;
}
let refuges = 0;
export function run(g: Game, i: number, ticks: number) {
  const a = g.s.army,
    b = a.view;
  a.panic[i] = Math.max(a.panic[i], ticks);
  a.wind[i] = a.special[i] = a.hold[i] = a.cast[i] = 0;
  refuge(g, i);
  // A shield is the first thing a frightened man no longer needs.
  if (b.shield[i] && !b.engine[i]) {
    b.shield[i] = 0;
    b.flags[i] &= ~1;
  }
}

const officer = (u: number) => u === U.sergeant || u === U.bearer;
/** One officer holds twenty or thirty men. All who see him fall stop for a moment. */
function officerDown(g: Game, x: number, y: number, z: number, sx: number, sz: number) {
  const s = g.s,
    a = s.army,
    b = a.view;
  counter(s, 'courage/officer');
  for (let i = 0; i < b.count; i++) {
    if (!a.hp[i] || a.boss[i] || a.calm[i] || b.engine[i] || a.diver[i] === 2 || officer(b.unit[i])) continue;
    if (b.pose[i] === POSED_SPECTATOR || b.pose[i] === POSED_FLEEING || Math.abs(b.y[i] - y) > 8) continue;
    if ((b.x[i] - x) ** 2 + (b.z[i] - z) ** 2 > 625) continue;
    a.shaken[i] = 1;
    a.steady[i] = 0;
    a.roused[i] = 1;
    a.startle[i] = 1 + (temper(g, i, 31) % 7);
    a.sourceX[i] = sx;
    a.sourceZ[i] = sz;
  }
}
/** Percent who run and who stand when an officer falls, by company. The rest want his killer. */
const crumble: [number, number][] = [
  [60, 25],
  // Pilgrims pray, the Red Boar withdraws, the hunters scatter, the Guild gives up, and the last two stay.
  [22, 66],
  [26, 62],
  [48, 14],
  [90, 8],
  [4, 88],
  [12, 78],
];
function crack(g: Game, i: number) {
  const s = g.s,
    a = s.army,
    b = a.view,
    u = b.unit[i],
    h = temper(g, i, 41),
    [most, stay] = crumble[b.flags[i] >> 5] ?? crumble[0],
    // In the middle of a rush it is too late to turn round.
    flee = inSquad(g, i)?.rush && g.crowd.distance[i] < 12 ? most * 0.25 : most;
  let roll = h % 100;
  // They have seen worse.
  if (b.flags[i] >> 5 === 5 && roll >= flee && mannered(g, i)) return;
  if (u === U.penitent) roll = 99;
  else if (u === U.knight || u === U.porter) roll = Math.max(roll, flee);
  if (roll < flee) {
    a.morale[i] = 4;
    // The Guild works for its foreman. Without him every other man puts his tools down.
    if (b.flags[i] >> 5 === 4 && h & 1024) {
      counter(s, 'courage/yield');
      a.wind[i] = a.special[i] = a.cast[i] = 0;
      if (b.shield[i] && !b.engine[i]) {
        b.shield[i] = 0;
        b.flags[i] &= ~1;
      }
      // Two to three seconds on his knees, and then he makes off: see standing(). He used to kneel there for up to eleven, and fought on afterwards.
      hold(g, i, HOLD.yield, 60 + (h >>> 11) % 36);
      contact(g, i, { what: 'yield', push: [0, 0, 0], ticks: a.holdTicks[i] });
      return;
    }
    counter(s, 'courage/run');
    run(g, i, 240 + (h >>> 8) % 120);
  } else if (roll < flee + stay) {
    a.morale[i] = Math.min(a.morale[i], 30);
    counter(s, 'courage/stand');
    hold(g, i, b.flags[i] >> 5 === 1 ? HOLD.pray : HOLD.shield, 60 + (h >>> 8) % 60);
  } else {
    a.morale[i] = 95;
    a.panic[i] = 0;
    a.rage[i] = 210;
    counter(s, 'courage/rage');
  }
}

/** Their plan has come to nothing. As if an officer had fallen, or worse. */
export function waver(g: Game, i: number, from: readonly number[], worse: boolean) {
  const a = g.s.army;
  a.sourceX[i] = from[0];
  a.sourceZ[i] = from[2];
  a.wind[i] = a.press[i] = 0;
  if (worse && a.view.look[i] % 5) {
    a.morale[i] = 4;
    run(g, i, 200 + (temper(g, i, 61) % 120));
  } else crack(g, i);
}
const inSquad = (g: Game, i: number) => g.s.squads[g.s.players[g.crowd.near[i]]?.id];
function decide(g: Game, i: number) {
  const s = g.s,
    a = s.army,
    b = a.view,
    u = b.flags[i] & 8 ? U.cavalry : b.unit[i],
    team = b.flags[i] >> 5,
    h = temper(g, i, s.time),
    roll = h % 100,
    late = (h >>> 9) % 30,
    pilgrim = team === 1;
  if (a.boss[i] || a.deck[i] || u === U.dog || u === U.cavalry) return;
  if (u === U.penitent) {
    a.rage[i] = Math.max(a.rage[i], 90 + late);
    return;
  }
  if (u === U.sergeant || u === U.hornblower) return hold(g, i, HOLD.shout, 20);
  if (u === U.priest) return hold(g, i, HOLD.pray, 40 + late);
  if (mannered(g, i)) {
    // Under fire each contingent does something else. See MANNERS.md.
    if (team === 1) return void (roll < 25 || a.morale[i] < 14 ? hold(g, i, HOLD.pray, 50 + 2 * late) : 0);
    if (team === 3 || team === 5) return;
    if (team === 4) return hold(g, i, HOLD.shield, 26 + late);
    if (team === 6) return b.shield[i] ? hold(g, i, HOLD.shield, 12 + (late >> 1)) : undefined;
  }
  // Fear is what he lost already plus his nature. Nothing here is certain.
  const nerve = a.morale[i] - (pilgrim ? 6 : 0) + (team === 6 || team === 5 ? 12 : 0) + (roll % 23) - 11;
  if (nerve < 22) return run(g, i, 110 + 3 * late);
  // A few men have a plan, and he has a part in it.
  if (inSquad(g, i) && a.part[i]) return;
  if (u === U.levy && nerve < 31) {
    if (h & 64) return hold(g, i, HOLD.pray, 60 + 2 * late);
    return run(g, i, 80 + 2 * late);
  }
  if (b.shield[i]) return hold(g, i, HOLD.shield, 30 + late);
  if (u === U.crossbowman || u === U.longbowman || u === U.firePot || u === U.looter || (team === 2 && u !== U.knight)) {
    if (shelter(g, i, 60 + 2 * late)) {
      a.delay[i] = Math.max(a.delay[i], 24 + late);
      counter(s, 'nerve/cover');
    }
    return;
  }
  if (u === U.knight || u === U.sapper || u >= U.pavise) return;
  if (u === U.spearman) return hold(g, i, HOLD.shield, 14 + late);
  if (roll < 40) {
    a.rage[i] = Math.max(a.rage[i], 60 + late);
    counter(s, 'nerve/charge');
  } else if (roll < 80) shelter(g, i, 34 + late);
}

/** One man is certain. He gets up, and his people with him. */
export function alertOne(g: Game, i: number, at: readonly number[]) {
  const a = g.s.army;
  a.wits[i] = 0;
  a.startle[i] = 1 + (temper(g, i, 51) % 5);
  a.steady[i] = 0;
  a.roused[i] = 1;
  // A handful gets up when one of them is sure. A host only sends some.
  let same = 0;
  for (let j = 0; j < a.view.count && same <= 24; j++) if (a.group[j] === a.group[i] && a.hp[j] > 0) same++;
  if (same <= 24) a.sworn[i] = 1;
  a.sourceX[i] = at[0];
  a.sourceZ[i] = at[2];
}

/** For the director and the population: has this man noticed that there is a fight? */
export function noticed(g: Game, i: number) {
  const a = g.s.army;
  return a.hp[i] > 0 && !a.passive[i] && !a.view.pose[i];
}

/** Runs before the army moves. Handles every man, posed and distant ones too. */
export function nerveTick(g: Game) {
  const s = g.s,
    a = s.army,
    b = a.view;
  searches = refuges = 0;
  if (s.weaponsLowered || s.duel?.accepted) return;
  if (g.events.length) listen(g);
  let free = -1;
  for (let i = 0; i < b.count; i++) {
    // A knife in the back makes no sound, but its owner knows. A hit on a parked engine cannot start it rolling.
    if (!b.engine[i] && b.pose[i] && b.pose[i] !== POSED_SPECTATOR && b.pose[i] !== POSED_FLEEING && a.hp[i] < a.max[i] && a.hp[i] > 0 && !a.startle[i] && s.players.length) {
      const q = nearestPlayer(g, i).position;
      a.startle[i] = a.roused[i] = 1;
      a.calm[i] = 0;
      a.sourceX[i] = q[0];
      a.sourceZ[i] = q[2];
    }
    if (!a.startle[i] && !a.flinch[i]) continue;
    if (!a.hp[i]) {
      a.startle[i] = a.flinch[i] = 0;
      continue;
    }
    if (a.startle[i]) {
      if (--a.startle[i]) continue;
      // Someone being thrown about reacts once he has his feet again. A posed man who was hit gets up first
      // and staggers then, because in a pose nothing counts his stun down.
      if (b.pose[i] ? a.thrown[i] || a.dazed[i] : a.stun[i] || a.climb[i] || a.vy[i]) {
        a.startle[i] = 2;
        continue;
      }
      if (b.pose[i] === POSED_SPECTATOR) {
        b.pose[i] = POSED_FLEEING;
        b.anim[i] = A.flee;
        continue;
      }
      let up = !a.calm[i];
      if (up && b.pose[i]) {
        // Being hurt is reason enough. Otherwise only so many step forward at once.
        if (a.roused[i] > 0 || a.unrest[i] > 1) troop(g, i);
        if (free < 0) free = room(g, 8);
        // One shot far off is none of his business. A fight that goes on is.
        up = a.hp[i] < a.max[i] || a.sworn[i] > 0 || ((a.roused[i] > 0 || a.unrest[i] > 1) && free > 0);
        if (!up && a.roused[i] > 0) a.kept[i] = s.time + 240 + (temper(g, i, 52) % 120);
        if (!up && a.unrest[i] < 9) a.unrest[i]++;
        if (up) free--;
      }
      if (up) wake(g, i);
      else if (b.pose[i]) b.pose[i] = POSED_GUARD;
      a.roused[i] = a.sworn[i] = 0;
      a.steady[i] = s.time + 100 + (temper(g, i, 5) % 110);
      // A blow already on its way, or a horn at his lips, goes on.
      if (a.shaken[i]) a.wind[i] = a.special[i] = a.press[i] = a.panic[i] = a.rage[i] = 0;
      if (a.wind[i] || a.special[i] || a.panic[i] || a.rage[i]) {
        a.alarm[i] = 1;
        continue;
      }
      // A Lantern Brother does not jerk.
      a.flinch[i] = b.flags[i] >> 5 === 5 && !a.shaken[i] ? 1 : a.shaken[i] ? 12 : a.alarm[i] ? 6 : 9 + (temper(g, i, 2) % 4);
      b.phase[i] = 0;
    }
    if (a.stun[i]) {
      a.flinch[i] = 0;
      continue;
    }
    // Finish the turn exactly when the jerk ends.
    const left = a.flinch[i],
      goal = Math.atan2(b.x[i] - a.sourceX[i], b.z[i] - a.sourceZ[i]),
      turn = Math.atan2(Math.sin(goal - b.yaw[i]), Math.cos(goal - b.yaw[i]));
    b.yaw[i] += turn / Math.max(1, left - 2);
    if (b.unit[i] !== U.dog && !(b.flags[i] & 8)) {
      b.anim[i] = A.stagger;
      b.phase[i] = Math.min(0.95, b.phase[i] + 0.085);
    }
    if (--a.flinch[i]) continue;
    const first = !a.alarm[i];
    a.alarm[i] = 1;
    if (!a.cast[i]) a.recoil[i] = 12 + (temper(g, i, 3) % 18);
    if (b.pose[i]) {
      b.anim[i] = A.brace;
      // He would still answer the next shot if it came closer.
      a.alarm[i] = 0;
      continue;
    }
    if (a.shaken[i]) {
      a.shaken[i] = 0;
      crack(g, i);
    } else if (first) decide(g, i);
  }
}

/** Standing his ground: shields up, on his knees, or shouting. True while that is all he does. */
export function standing(g: Game, i: number, d: number) {
  const a = g.s.army,
    b = a.view,
    what = a.hold[i];
  // Nobody finishes a prayer with an enemy at arm's length.
  const full = a.holdTicks[i] === 1 && d >= 4.5 && !a.panic[i];
  if (!a.holdTicks[i] || !--a.holdTicks[i] || (what !== HOLD.yield && what !== HOLD.dust && d < (what === HOLD.pray ? 2.2 : 4.5)) || a.panic[i] || a.rage[i]) {
    a.hold[i] = a.holdTicks[i] = 0;
    if (what === HOLD.arm && full) armedAgain(g, i);
    if (what === HOLD.yield && !a.panic[i]) run(g, i, 240 + (temper(g, i, 43) % 120));
    return false;
  }
  if (what === HOLD.dust) {
    // One in three turns about and looks for him. The others keep their arm before their face.
    const looks = b.look[i] % 3 === 0;
    if (looks) b.yaw[i] += 0.045 * Math.sin((g.s.time + b.look[i]) * 0.06);
    b.anim[i] = looks ? A.idle : b.look[i] % 3 === 1 ? A.cower : A.flinch;
    b.phase[i] = looks ? (b.phase[i] + 0.03) % 1 : 0.4 + 0.12 * Math.sin((g.s.time + b.look[i]) * 0.5);
    return true;
  }
  b.yaw[i] = Math.atan2(b.x[i] - a.sourceX[i], b.z[i] - a.sourceZ[i]);
  b.anim[i] = what === HOLD.yield ? A.cower : what === HOLD.arm || what === HOLD.low ? A.kneel : what === HOLD.pray ? A.pray : what === HOLD.shout ? A.cheer : what === HOLD.toss ? A.throw : b.shield[i] ? A.shieldWall : A.brace;
  b.phase[i] = (b.phase[i] + 0.03) % 1;
  return true;
}
