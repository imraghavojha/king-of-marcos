import { bandsNotice } from './bands.ts';
import type { Game } from './index.ts';
import type { Vec3 } from '../shared/types.ts';
import { anim as A, unit as U, counter } from './state.ts';
import { explode } from './combat.ts';
import { lure, stepTo, turnTo } from './lure.ts';

// A telephone taped to dynamite. For five seconds nobody who came to swing something at somebody can think
// of anything else. It is meant for a friend with ten men on top of him, and it works at your own feet too.

export const RINGS = 150;
const HEARD = 22,
  BURST = 6,
  /** Metres per tick, a little faster than they come at a player. */
  PACE = 4.6 / 30,
  /** In the last second one in three of those right beside it understands. */
  LATE = 27;

/** Those who keep their heads, are too high up to hear it, or have something better to do. */
const DEAF = new Set([
  U.knight, U.sergeant, U.crossbowman, U.longbowman, U.firePot, U.cavalry, U.boss, U.duelist, U.hornblower, U.priest,
  U.engineer, U.siphoneer, U.falconer, U.surgeon, U.looter,
]);

export function plant(g: Game, at: Vec3, owner?: number) {
  const s = g.s,
    a = s.army,
    b = a.view,
    id = ++s.serial;
  at[1] = g.world.groundHeight(at[0], at[2], at[1] + 0.3);
  s.phones.push({ id, position: at, until: s.time + RINGS, ...(owner !== undefined && { owner }) });
  bandsNotice(g, at);
  g.events.push({ type: 'ring', id, position: [...at], ticks: RINGS, reach: HEARD });
  counter(s, 'phone/rings');
  for (let i = 0; i < b.count; i++) {
    if (!a.hp[i] || b.pose[i] || a.passive[i] || a.panic[i] || a.boss[i] || a.deck[i] || a.diver[i] === 2) continue;
    if (b.engine[i] || b.flags[i] & (8 | 16) || DEAF.has(b.unit[i])) continue;
    const d = Math.hypot(b.x[i] - at[0], b.z[i] - at[2]);
    if (d > HEARD || Math.abs(b.y[i] - at[1]) > 7) continue;
    a.call[i] = id;
    // The start runs outward, like every other one.
    a.callAt[i] = s.time + 6 + Math.floor(d * 0.7) + (b.look[i] % 9);
    counter(s, 'phone/called');
  }
  lure(g, at, HEARD);
}

export function phoneTick(g: Game) {
  const { phones } = g.s;
  for (let n = 0; n < phones.length; n++) {
    const p = phones[n];
    if (g.s.time < p.until) continue;
    phones.splice(n--, 1);
    counter(g.s, 'phone/burst');
    explode(g, [p.position[0], p.position[1] + 0.15, p.position[2]], BURST, 'dynamite');
  }
}

/** Running to it, standing round it, or running from it. True while that is all he does. */
export function called(g: Game, i: number) {
  const s = g.s,
    a = s.army,
    b = a.view;
  if (!a.call[i]) return false;
  const lane = s.phones.findIndex((p) => p.id === a.call[i]),
    phone = s.phones[lane];
  if (!phone || a.panic[i]) {
    a.call[i] = 0;
    return false;
  }
  // A blow already on its way still falls.
  if (s.time < a.callAt[i] || a.wind[i] || a.special[i]) return false;
  a.hold[i] = a.press[i] = a.pressKind[i] = a.cast[i] = a.sentry[i] = a.gap[i] = 0;
  const at = phone.position,
    x = b.x[i],
    z = b.z[i],
    dx = x - at[0],
    dz = z - at[2],
    d = Math.max(0.05, Math.hypot(dx, dz)),
    left = phone.until - s.time;
  if (left < LATE - (b.look[i] % 8) && ((d < 2.2 && b.look[i] % 3 === 1) || b.anim[i] === A.flee)) {
    stepTo(g, i, [x + (dx / d) * 3, b.y[i], z + (dz / d) * 3], PACE, lane);
    b.anim[i] = A.flee;
    b.phase[i] = (b.phase[i] + 0.06) % 1;
    return true;
  }
  const before = d < 1.3 ? d : stepTo(g, i, at, Math.min(PACE, (d - 1.2) / 3), lane),
    moved = Math.hypot(b.x[i] - x, b.z[i] - z);
  if (before > 1.4 && moved > 0.03) {
    b.anim[i] = A.run;
    b.phase[i] = (b.phase[i] + 0.055) % 1;
  } else {
    turnTo(g, i, Math.atan2(dx, dz), 0.3);
    // One bends down to it, the others look over his shoulder.
    b.anim[i] = d < 1.8 && b.look[i] % 3 === 2 ? A.kneel : A.brace;
    b.phase[i] = (b.phase[i] + 0.027) % 1;
  }
  return true;
}
