import type { Game } from './index.ts';
import type { PlayerState, Vec3 } from '../shared/types.ts';
import { UNITS } from '../shared/constants.ts';
import { anim as A, counter, unit as U } from './state.ts';
import { launch, wound } from './combat.ts';
import { HAND } from './body.ts';
import { mayControl, spared } from './control.ts';
import { guardOf, rules, warned } from './pressure.ts';

// Men on ground that moves: floors that tip, slabs in the air. heave.ts carries them and lets them slide.
// Here is what they do about it. Who holds on keeps shooting, or grabs somebody who slides past. Who cannot
// get to a player throws what he has.

const on = [-1, -1, -1, -1];
/** On which piece every player stands. */
export function slabTick(g: Game) {
  on.fill(-1);
  const c = g.world.course;
  if (!c?.def.pieces?.length) return;
  g.s.players.forEach((p, k) => {
    if (p.health > 0) on[k] = ground(g, c.under(p.position, g.s.time), ...p.position);
  });
}
/** So far down to the floor under a thing, metres, and it is still part of that floor: a suitcase, a box, a plank, the low end of a slab that has come down. Somebody up there is in reach from below, see `aloof` in army.ts, and whoever stands there gets down by himself. */
const LOW = 1;
/** The piece on which somebody at this place has come away from the rest of the ground, or -1. What only lies there is no ground of its own, or he stands on a suitcase for ever. */
function ground(g: Game, piece: number, x: number, y: number, z: number): number {
  const w = g.world, c = w.course!;
  for (let n = 0; piece >= 0 && n < 4; n++) {
    const floor = w.groundHeight(x, z, y + 0.05, true);
    // Water between them is as good as air.
    if (floor > y - LOW) return w.waterHeight(x, z) > floor + 0.4 ? piece : -1;
    const next = c.top(x, z, y - 0.05, g.s.time);
    if (next < y - LOW) return piece;
    piece = c.found;
    y = next;
  }
  return piece;
}
/** He and this player stand on different ground, with air in between. Nobody walks across that. */
export function apart(g: Game, i: number, k: number) {
  const c = g.world.course;
  if (!c?.def.pieces?.length) return false;
  const b = g.s.army.view, mine = ground(g, g.s.army.aboard[i] - 1, b.x[i], b.y[i], b.z[i]);
  // Treads laid over the existing floor are continuous with it. Their
  // start tick only changes the seats the renderer shows.
  return mine !== on[k] && ((mine >= 0 && !c.def.pieces[mine].from?.keepFloor && c.age(mine) > 0) ||
    (on[k] >= 0 && !c.def.pieces[on[k]].from?.keepFloor && c.age(on[k]) > 0));
}
/** Metres a second downwards from which a man is falling: more than half a metre deep, so no step of a stair. Then he does nothing else until he is down. */
export const FALLS = -4;
/** And from which he really falls: in his second tick. A mission that stands a man on something the world has no floor for puts him back in every tick, and he starts to fall anew each time. */
export const STARTS = -0.7;
/** He has left the floor with nothing under him. Whoever fights across a gap stands still, and he would stand still in the air. */
export function dropping(g: Game, i: number, k: number) {
  const a = g.s.army,
    b = a.view,
    y = b.y[i];
  if (b.engine[i] || a.climb[i] || a.deck[i] || a.thrown[i] || b.water[i] || (!a.cling[i] && !a.wind[i] && a.vy[i] > FALLS && !apart(g, i, k))) return false;
  // He keeps the way he had, and lands on the next flight of a stair and not in its well.
  if (a.vy[i] <= FALLS && g.s.time - a.goAt[i] < 90) {
    const X = b.x[i] + a.goX[i] / 30,
      Z = b.z[i] + a.goZ[i] / 30;
    if (!g.world.blocked(X, y, Z, 0.28, 1.65)) {
      b.x[i] = X;
      b.z[i] = Z;
    }
  }
  const under = g.world.groundHeight(b.x[i], b.z[i], y + 0.41);
  // For a man who walks that is a step, for one who falls the last bit of his way.
  if (under > y - 0.42 && a.vy[i] > FALLS) return false;
  // The first tick of it does not take the bow out of his hands: whoever is held goes on drawing. That tick may have come from authority.ts already.
  // It counts on from there: set to the same speed every tick, he hung in the air until his shot wherever that file has no say.
  if (a.wind[i] && a.vy[i] > STARTS) {
    a.vy[i] -= 0.6;
    b.y[i] = Math.max(under, y + a.vy[i] / 30);
    return false;
  }
  a.cling[i] = a.wind[i] = a.hurl[i] = 0;
  a.vy[i] -= 0.6;
  const to = y + a.vy[i] / 30;
  b.y[i] = Math.max(under, to);
  b.anim[i] = A.knockdown;
  b.phase[i] = 0.5;
  if (to > under) return true;
  const hard = a.vy[i] < -12;
  a.vy[i] = 0;
  if (hard) wound(g, i, 150, [0, -4, 0], 'fall');
  return true;
}
const throws = new Set<number>([U.levy, U.manAtArms, U.spearman, U.knight, U.sergeant, U.penitent]);
/** Raises an axe, a spear or a stone to throw. It takes a marksman's turn, and as long to see coming. */
export function mayHurl(g: Game, i: number, k: number, p: PlayerState, d: number) {
  const s = g.s,
    a = s.army,
    b = a.view,
    c = g.crowd,
    q = p.position;
  if (a.delay[i] || a.vy[i] < STARTS || spared(g, p, i) || d < 3 || d > 19 || !throws.has(b.unit[i]) || a.maimed[i] & HAND || b.flags[i] & 8 || !p.health) return false;
  const rule = rules(g),
    guard = guardOf(g, p);
  if (c.arrows[k] >= rule.ranged || s.time < guard.shot) return false;
  if (g.world.covered(b.x[i], b.y[i] + 1.7, b.z[i], q[0], q[1] + 1.1, q[2])) return false;
  c.arrows[k]++;
  guard.shot = s.time + Math.round(rule.shots * 0.7);
  a.hurl[i] = 1;
  a.second[i] = 0;
  a.wind[i] = a.windup[i] = warned(g, 26);
  a.target[i] = p.id;
  // Where he will be, if he goes on like this. Who slides has to be led.
  const t = 0.35 + d / 17 + 26 / 30;
  a.aimX[i] = q[0] + p.velocity[0] * t * 0.55;
  a.aimY[i] = q[1] + 1;
  a.aimZ[i] = q[2] + p.velocity[2] * t * 0.55;
  b.yaw[i] = Math.atan2(b.x[i] - q[0], b.z[i] - q[2]);
  b.anim[i] = A.throw;
  b.phase[i] = 0;
  g.events.push({ type: 'rangedWarning', soldier: b.id[i], player: p.id, unit: UNITS[b.unit[i]], position: [b.x[i], b.y[i] + 1.4, b.z[i]], ticks: a.wind[i] });
  return true;
}
export function hurl(g: Game, i: number, from: Vec3) {
  const a = g.s.army,
    b = a.view,
    dx = a.aimX[i] - from[0],
    dz = a.aimZ[i] - from[2],
    d = Math.max(0.5, Math.hypot(dx, dz)),
    t = Math.max(0.3, d / 17);
  a.hurl[i] = 0;
  a.delay[i] = 80;
  launch(g, 'arrow', from, [dx / t, (a.aimY[i] - from[1]) / t + 4.905 * t, dz / t], true, 17, 9.81, undefined, 0, 210, b.id[i]);
  counter(g.s, 'slabs/thrown');
}
/** The floor has tipped and he holds on to something. True while that is all he can do. */
export function clinging(g: Game, i: number, k: number, p: PlayerState, d: number) {
  const s = g.s,
    a = s.army,
    b = a.view,
    q = p.position;
  if (!a.cling[i]) return false;
  a.cling[i]--;
  if (a.wind[i]) return false;
  b.yaw[i] = Math.atan2(b.x[i] - q[0], b.z[i] - q[2]);
  // Somebody comes past, sliding or running. He gets hold of him.
  const m = guardOf(g, p);
  if (d < 1.5 && Math.abs(b.y[i] - q[1]) < 1.3 && !m.held && s.time >= m.grab && mayControl(g, p, i)) {
    m.held = i + 1;
    m.until = s.time + 36;
    m.grab = s.time + 150;
    a.pressKind[i] = 2;
    a.target[i] = p.id;
    counter(s, 'slabs/grabbed');
  }
  if (m.held === i + 1) {
    b.anim[i] = A.carry;
    return true;
  }
  if (mayHurl(g, i, k, p, d)) return true;
  b.anim[i] = A.brace;
  b.phase[i] = (b.phase[i] + 0.02) % 1;
  // A marksman goes on to his own code and may shoot from where he hangs.
  return throws.has(b.unit[i]);
}
