import type { Game } from './index.ts';
import { Button as B, type PlayerState, type Vec3 } from '../shared/types.ts';
import { HAUL } from '../shared/movement.ts';
import { counter, dist, unit as U, type Inventory } from './state.ts';
import { carry } from './blocks.ts';
import { HOLD } from './nerve.ts';
import { grips } from './offers.ts';

// Hold use on a friend who is down and walk backwards: he comes with you. Both of you can
// shoot, he looks behind you, and he does not bleed. Stand still and the revive begins.

const ARM = 0.95,
  REACH = 2.24,
  /** Standing still this long means help, not a rest. */
  STILL = 9;

export function canReach(g: Game, p: PlayerState, at: Vec3) {
  return (
    dist(p.position, at) < REACH * REACH &&
    !g.world.covered(at[0], at[1] + 0.6, at[2], p.position[0], p.position[1] + 1, p.position[2])
  );
}

export function letGo(g: Game, p: PlayerState) {
  const id = p.dragging;
  if (id === undefined) return;
  delete p.dragging;
  delete p.hands;
  if (typeof id === 'number') {
    const q = g.s.players[g.playerIndex(id)];
    if (q?.draggedBy === p.id) {
      delete q.draggedBy;
      q.velocity[0] = q.velocity[2] = 0;
    }
  } else {
    const h = g.runtime.person(id);
    if (h?.mode === 'drag') {
      h.mode = 'wait';
      delete h.player;
    }
  }
  g.events.push({ type: 'drag', player: p.id, who: id, on: false });
}

function take(g: Game, p: PlayerState, k: Inventory) {
  let best = REACH * REACH,
    who: number | string | undefined;
  for (const q of g.s.players)
    if (q !== p && grips(g, p, 'player', q.id) && q.stance === 'downed' && q.draggedBy === undefined && dist(q.position, p.position) < best && canReach(g, p, q.position)) {
      best = dist(q.position, p.position);
      who = q.id;
    }
  // A press on somebody wounded has just lifted him. Walking backwards at once means the other thing.
  if (who === undefined && p.carrying && g.s.time - k.lifted < 15) {
    who = p.carrying;
    g.runtime.act({ person: who, mode: 'drop' });
  }
  if (who === undefined) return false;
  p.dragging = who;
  if (typeof who === 'number') g.s.players[g.playerIndex(who)].draggedBy = p.id;
  else {
    const h = g.runtime.person(who)!;
    h.mode = 'drag';
    h.player = p.id;
    h.position = [...h.position];
  }
  g.events.push({ type: 'drag', player: p.id, who, on: true });
  counter(g.s, 'drag');
  return true;
}

/** After his own step. The friend's own movement then follows the velocity he is given here, on every machine alike. */
export function haul(g: Game, p: PlayerState, k: Inventory) {
  if ((p.dragging === undefined || typeof p.dragging === 'string') && carry(g, p, k)) return;
  const f = k.frame,
    back = f.moveY < -0.3,
    able = !!(f.buttons & B.use) && p.health > 0 && p.vehicle === null && !p.netTicks && !p.floored && !p.swimming && !g.s.weaponsLowered;
  if (!able) return letGo(g, p);
  if (p.dragging === undefined) {
    if (!back || !take(g, p, k)) return;
    k.still = 0;
  }
  k.still = back ? 0 : k.still + 1;
  const friend = typeof p.dragging === 'number' ? g.s.players[g.playerIndex(p.dragging)] : undefined,
    h = typeof p.dragging === 'string' ? g.runtime.person(p.dragging) : undefined,
    at = friend?.position ?? h?.position;
  if (!at || (friend && (friend.stance !== 'downed' || friend.draggedBy !== p.id)) || (h && (h.mode !== 'drag' || h.player !== p.id || h.health === 0)) || k.still >= STILL)
    return letGo(g, p);
  let dx = p.position[0] - at[0],
    dz = p.position[2] - at[2],
    d = Math.hypot(dx, dz);
  if (d > 2.6 || Math.abs(p.position[1] - at[1]) > 1.6) return letGo(g, p);
  // He is caught on something. So are you, until you go round it.
  // Unless he has only just caught up on several steps: his line was stuck, and the other one follows in a moment.
  if (k.moves && k.moves.length > 1) k.late = g.s.time + 20;
  if (d > REACH - 0.1 && !(k.late && g.s.time < k.late)) {
    const x = at[0] + (dx / d) * (REACH - 0.1),
      z = at[2] + (dz / d) * (REACH - 0.1);
    if (!g.world.blocked(x, p.position[1], z, 0.31, 1.29)) {
      p.position[0] = x;
      p.position[2] = z;
      p.velocity[0] = p.velocity[2] = 0;
    }
    dx = p.position[0] - at[0];
    dz = p.position[2] - at[2];
    d = Math.hypot(dx, dz);
  }
  const pull = Math.min(HAUL * 2, Math.max(0, d - ARM) * 30) / Math.max(0.01, d);
  if (friend) {
    friend.velocity[0] = dx * pull;
    friend.velocity[2] = dz * pull;
  } else if (h) {
    const w = g.world;
    for (const axis of [0, 2] as const) {
      const x = at[0] + (axis === 0 ? (dx * pull) / 30 : 0),
        z = at[2] + (axis === 2 ? (dz * pull) / 30 : 0),
        y = w.groundHeight(x, z, at[1] + 0.41);
      if (w.blocked(x, y, z, 0.25, 0.8)) continue;
      at[0] = x;
      at[1] = Math.max(y, at[1] - 0.2);
      at[2] = z;
    }
  }
  if (g.s.time % 6 === 0) shouted(g, p);
  pursue(g, p);
}

/** Whoever drags walks a straight line at a known pace, so a blow aimed at them is struck on the move. */
function pursue(g: Game, p: PlayerState) {
  const a = g.s.army,
    b = a.view,
    w = g.world;
  for (let i = 0; i < b.count; i++) {
    if (!a.wind[i] || a.cast[i] !== p.id + 1 || a.target[i] !== p.id || a.stun[i] || !a.hp[i]) continue;
    const dx = p.position[0] - b.x[i],
      dz = p.position[2] - b.z[i],
      d = Math.hypot(dx, dz);
    if (d < 1.4) continue;
    const sx = (dx / d) * (HAUL / 30),
      sz = (dz / d) * (HAUL / 30),
      y = w.groundHeight(b.x[i] + sx, b.z[i] + sz, b.y[i] + 0.41);
    if (Math.abs(y - b.y[i]) > 0.4 || w.blocked(b.x[i] + sx, y, b.z[i] + sz, 0.28, 1.66)) continue;
    b.x[i] += sx;
    b.y[i] = y;
    b.z[i] += sz;
    a.aimX[i] += sx;
    a.aimZ[i] += sz;
  }
}

/** Two go after a pair like that. The others would rather shout. */
function shouted(g: Game, p: PlayerState) {
  const s = g.s,
    a = s.army,
    b = a.view,
    near: number[] = [];
  for (let i = 0; i < b.count; i++) {
    if (!a.hp[i] || b.pose[i] || a.passive[i] || a.panic[i] || a.stun[i] || b.engine[i] || a.boss[i]) continue;
    const u = b.unit[i];
    if (u === U.crossbowman || u === U.longbowman || u === U.firePot || u === U.dog || b.flags[i] & 8) continue;
    if (a.special[i] || (b.x[i] - p.position[0]) ** 2 + (b.z[i] - p.position[2]) ** 2 > 400) continue;
    near.push(i);
  }
  const d = (i: number) => (b.x[i] - p.position[0]) ** 2 + (b.z[i] - p.position[2]) ** 2;
  // Those who are already on their way stay on it. They leave a shield wall for this.
  const busy = (i: number) => (a.wind[i] ? 2 : a.rage[i] ? 1 : 0);
  near.sort((i, j) => busy(j) - busy(i) || d(i) - d(j) || i - j);
  for (const i of near.slice(0, 2)) {
    a.rage[i] = Math.max(a.rage[i], 8);
    a.cast[i] = p.id + 1;
  }
  for (const i of near.slice(2)) {
    // A blow already on its way is not taken back.
    if (a.wind[i]) continue;
    a.cast[i] = 0;
    a.recoil[i] = Math.max(a.recoil[i], 10);
    if (d(i) < 40) {
      // Too close to only shout. He is given a place further back, as if in a line.
      const x = b.x[i] - p.position[0],
        z = b.z[i] - p.position[2],
        l = Math.max(0.1, Math.hypot(x, z));
      a.slotX[i] = p.position[0] + (x / l) * 7.5;
      a.slotZ[i] = p.position[2] + (z / l) * 7.5;
      a.slotYaw[i] = Math.atan2(x, z);
      a.slotUntil[i] = s.time + 7;
      continue;
    }
    a.sourceX[i] = p.position[0];
    a.sourceZ[i] = p.position[2];
    a.hold[i] = HOLD.shout;
    a.holdTicks[i] = 8;
  }
}
