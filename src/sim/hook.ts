import type { Game } from './index.ts';
import { Button as B, type PlayerState, type Vec3 } from '../shared/types.ts';
import { anim as A, counter, dist, type Inventory } from './state.ts';
import { hurt } from './combat.ts';
import { letGo } from './drag.ts';
import { exit } from './vehicles.ts';
import { stepTo, turnTo } from './lure.ts';

// A hookman who catches somebody away from his friends does not pull once, he keeps pulling: backwards,
// towards his own line. The man on the rope can turn and shoot his pistol, but only a friend gets him off:
// by hitting the hookman, by cutting the rope, or with a hand on his collar. Alone he tears at it himself.

const PULL = 2.2,
  /** After this many ticks he is among them. */
  THERE = 180,
  /** Never again before this many ticks, for anybody. */
  RARE = 1200,
  /** With a friend this close it is only the old short pull. */
  FRIEND = 6,
  ROPE = 1.5,
  LOOSEN = 12,
  TUGS = 5,
  HURRY = 75,
  CLOSE = 1.5,
  LONGEST = 16;

export interface Hooked {
  slot: number;
  id: number;
  player: number;
  since: number;
  /** Where the hookman backs off to. */
  line: Vec3;
  /** His life a tick ago. */
  life: number;
  /** The last ticks at which the man on the rope tore at it. */
  tugs: number[];
  loosen: number;
  /** Ticks for which the rope has hung on something. */
  snag: number;
  at: Vec3;
  /** His buttons a tick ago. */
  last: number;
}

const standing = (q: PlayerState) => q.health > 0 && q.stance !== 'dead';

/** Is this a throw he will hold on to? */
export function holds(g: Game, p: PlayerState) {
  const s = g.s;
  return (
    !s.hook &&
    s.time >= s.hookAfter &&
    p.hooked === undefined &&
    p.health > 0 &&
    // Not if somebody could simply reach out.
    s.players.every((q) => q === p || !standing(q) || dist(q.position, p.position) > FRIEND * FRIEND)
  );
}

export function hookOn(g: Game, i: number, p: PlayerState) {
  const s = g.s,
    a = s.army,
    b = a.view,
    x = b.x[i],
    z = b.z[i];
  exit(g, p);
  if (p.carrying) g.runtime.act({ person: p.carrying, mode: 'drop' });
  letGo(g, p);
  // His own line is where most of his friends stand. Without any he goes back the way he looks from.
  let n = 0,
    X = 0,
    Z = 0;
  for (let j = 0; j < b.count; j++) {
    if (j === i || !a.hp[j] || b.pose[j] || a.passive[j] || b.engine[j]) continue;
    if ((b.x[j] - x) ** 2 + (b.z[j] - z) ** 2 > 900 || Math.abs(b.y[j] - b.y[i]) > 3) continue;
    // Those already round the victim are no line.
    if (dist([b.x[j], b.y[j], b.z[j]], p.position) < 25) continue;
    n++;
    X += b.x[j];
    Z += b.z[j];
  }
  const dx = x - p.position[0],
    dz = z - p.position[2],
    d = Math.max(0.1, Math.hypot(dx, dz));
  const line: Vec3 = n > 1 ? [X / n, b.y[i], Z / n] : [x + (dx / d) * 9, b.y[i], z + (dz / d) * 9];
  s.hook = { slot: i, id: b.id[i], player: p.id, since: s.time, line, life: a.hp[i], tugs: [], loosen: 0, snag: 0, at: [...p.position], last: s.kit[g.playerIndex(p.id)].frame.buttons };
  s.hookAfter = s.time + RARE;
  p.hooked = b.id[i];
  p.hookedAt = s.time;
  g.events.push({ type: 'hook', player: p.id, soldier: b.id[i], position: [...p.position], ticks: THERE });
  counter(s, 'hook/on');
}

function free(g: Game, how: 'hit' | 'cut' | 'freed' | 'torn' | 'over', by?: number) {
  const s = g.s,
    h = s.hook!,
    p = s.players[g.playerIndex(h.player)],
    a = s.army;
  s.hook = null;
  s.hookAfter = s.time + RARE;
  if (p) {
    delete p.hooked;
    delete p.hookedAt;
    p.velocity[0] = p.velocity[2] = 0;
    g.events.push({ type: 'unhook', player: p.id, soldier: h.id, how, position: [...p.position], ...(by !== undefined && { by }) });
  }
  if (a.view.id[h.slot] === h.id && a.hp[h.slot] > 0) {
    a.delay[h.slot] = Math.max(a.delay[h.slot], 120);
    // The rope comes back with nothing on it, and he sits down.
    if (how !== 'over') a.stun[h.slot] = Math.max(a.stun[h.slot], 14);
  }
  counter(s, 'hook/' + how);
}

/** A friend beside the man on the rope holds use. */
export function canFree(g: Game, p: PlayerState) {
  const h = g.s.hook;
  if (!h || h.player === p.id || !p.health) return false;
  const q = g.s.players[g.playerIndex(h.player)];
  return !!q && dist(q.position, p.position) < 5 && !g.world.covered(p.position[0], p.position[1] + 1, p.position[2], q.position[0], q.position[1] + 1, q.position[2]);
}
/** Nobody left who could help him. */
export const alone = (g: Game, p: PlayerState) => !g.s.players.some((q) => q !== p && standing(q));

/** Distance from a point to the rope, on the ground. */
function toRope(p: Vec3, a: Vec3, b: Vec3) {
  const x = b[0] - a[0],
    z = b[2] - a[2],
    t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[2] - a[2]) * z) / Math.max(0.01, x * x + z * z)));
  return Math.hypot(p[0] - a[0] - x * t, p[2] - a[2] - z * t);
}

/** After the players and before the army. The velocity given here moves him in his own next step, on every machine alike. */
export function hookTick(g: Game) {
  const s = g.s,
    h = s.hook!,
    a = s.army,
    b = a.view,
    i = h.slot,
    k = g.playerIndex(h.player),
    p = s.players[k];
  if (!p || p.health <= 0 || p.stance === 'dead' || p.vehicle !== null || !a.hp[i] || b.id[i] !== h.id || b.pose[i] || a.panic[i] || a.thrown[i]) return free(g, 'over');
  const kit = s.kit[k] as Inventory,
    now = s.time,
    man: Vec3 = [b.x[i], b.y[i], b.z[i]];
  // Somebody else hit him. The victim's own pistol only counts if it kills.
  const own = kit.fireTick === now || kit.meleeTick === now,
    others = s.players.some((q, j) => q !== p && (s.kit[j].fireTick === now || s.kit[j].meleeTick === now));
  if (a.hp[i] < h.life - 0.01 && (others || !own)) return free(g, 'hit', s.players.find((q, j) => q !== p && (s.kit[j].fireTick === now || s.kit[j].meleeTick === now))?.id);
  h.life = a.hp[i];
  if (a.dazed[i]) return free(g, 'hit');
  let helping: PlayerState | undefined;
  for (let j = 0; j < s.players.length; j++) {
    const q = s.players[j];
    if (q === p || !standing(q)) continue;
    if (s.kit[j].meleeTick === now && toRope(q.position, man, p.position) < ROPE && Math.abs(q.position[1] - p.position[1]) < 2) return free(g, 'cut', q.id);
    if (s.kit[j].frame.buttons & B.use && canFree(g, q)) helping = q;
  }
  h.loosen = helping ? h.loosen + 1 : 0;
  if (helping && h.loosen >= LOOSEN) return free(g, 'freed', helping.id);
  const pressed = kit.frame.buttons & ~h.last & (B.melee | B.use);
  h.last = kit.frame.buttons;
  if (pressed && alone(g, p)) {
    h.tugs = [...h.tugs.filter((t) => now - t < HURRY), now];
    g.events.push({ type: 'tug', player: p.id, left: TUGS - h.tugs.length });
    if (h.tugs.length >= TUGS) return free(g, 'torn');
  }
  const dx = man[0] - p.position[0],
    dz = man[2] - p.position[2],
    d = Math.max(0.01, Math.hypot(dx, dz)),
    age = now - h.since;
  if (d > LONGEST || Math.abs(man[1] - p.position[1]) > 4) return free(g, 'over');
  const pull = d > CLOSE ? PULL : 0;
  // Caught behind something solid the rope goes slack after a second and a half.
  h.snag = pull && Math.hypot(p.position[0] - h.at[0], p.position[2] - h.at[2]) < 0.02 && age > 2 ? h.snag + 1 : 0;
  h.at = [...p.position];
  if (h.snag > 45) return free(g, 'over');
  p.velocity[0] = (dx / d) * pull;
  p.velocity[2] = (dz / d) * pull;
  if (age >= THERE && age % 15 === 0) hurt(g, p, 10, man);
}

/** Hand over hand, backwards. True while he has somebody on the rope. */
export function hauling(g: Game, i: number) {
  const s = g.s,
    h = s.hook,
    b = s.army.view;
  if (!h || h.slot !== i) return false;
  const p = s.players[g.playerIndex(h.player)];
  if (!p) return false;
  const d = Math.hypot(p.position[0] - b.x[i], p.position[2] - b.z[i]),
    left = Math.max(1, THERE - (s.time - h.since)) / 30,
    // He backs off just so fast that they meet when the time is up.
    pace = left > 0.1 ? Math.max(0, Math.min(PULL, PULL - (d - CLOSE) / left)) : 0;
  if (pace > 0.1 && Math.hypot(h.line[0] - b.x[i], h.line[2] - b.z[i]) > 0.6) stepTo(g, i, h.line, pace / 30, 2);
  turnTo(g, i, Math.atan2(b.x[i] - p.position[0], b.z[i] - p.position[2]), 1);
  s.army.wind[i] = s.army.hold[i] = 0;
  b.anim[i] = A.operate;
  b.phase[i] = (b.phase[i] + 0.035) % 1;
  return true;
}
