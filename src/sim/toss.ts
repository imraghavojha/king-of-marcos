import { bandsNotice } from './bands.ts';
import type { Game } from './index.ts';
import { Button as B, type PlayerState, type Vec3 } from '../shared/types.ts';
import { TOSS_GRAVITY, isJunk, tossFrom, type Junk } from '../shared/toss.ts';
import { anim as A, counter, type Inventory, type Projectile } from './state.ts';
import { launch, wound } from './combat.ts';
import { lure } from './lure.ts';
import { pose } from './roles.ts';
import { plant } from './phone.ts';

// One thing off the street next to the grenades: a bottle, a brick, a telephone. A bottle is loud,
// a brick is hard. Holding the key shows where it goes, letting go throws it.

const THINGS: Record<Junk, { noise: number; hurts: number; daze: number }> = {
  bottle: { noise: 14, hurts: 8, daze: 30 },
  brick: { noise: 9, hurts: 20, daze: 45 },
  phone: { noise: 0, hurts: 5, daze: 0 },
};

/** The slot holds one. What was in it stays where the new thing lay. */
export function pocket(g: Game, p: PlayerState, n: number) {
  const pick = g.s.pickups[n],
    what = pick.reward as Junk;
  if (p.holding === 'tray') return;
  if (p.holding) g.s.pickups[n] = { position: pick.position, reward: p.holding };
  else g.s.pickups.splice(n, 1);
  p.holding = what;
  g.events.push({ type: 'pocket', player: p.id, what });
}

/** True in a tick in which the throwing key belongs to the thing in his hand. */
export function tossing(g: Game, p: PlayerState, k: Inventory) {
  if (!p.holding || p.holding === 'tray') return false;
  if (k.frame.buttons & B.throwItem) {
    p.arming = true;
    return true;
  }
  if (!p.arming) return false;
  delete p.arming;
  const what = p.holding,
    { origin, velocity } = tossFrom(p);
  delete p.holding;
  k.cooldown = Math.max(k.cooldown, 14);
  launch(g, what, origin, velocity, false, THINGS[what].hurts, TOSS_GRAVITY, undefined, 0, 210, p.id);
  counter(g.s, 'toss/' + what);
  return true;
}

/** `struck`: the man in its way, or -1. */
export function landed(g: Game, m: Projectile, struck: number) {
  if (!isJunk(m.kind)) return;
  const at: Vec3 = [...m.position],
    { noise, daze, hurts } = THINGS[m.kind],
    a = g.s.army,
    b = a.view;
  if (m.kind === 'phone') return plant(g, at, m.owner);
  bandsNotice(g, at);
  g.events.push({ type: 'clatter', kind: m.kind, position: at, reach: noise, ...(struck >= 0 && { soldier: b.id[struck] }) });
  if (struck >= 0 && !b.engine[struck] && !a.boss[struck] && !(b.flags[struck] & 8) && !a.deck[struck] && !a.thrown[struck]) {
    const l = Math.max(0.1, Math.hypot(m.velocity[0], m.velocity[2]));
    if (b.pose[struck]) pose(g, struck, 'join');
    a.passive[struck] = 0;
    if (m.kind === 'brick') {
      b.shield[struck] = 0;
      b.flags[struck] &= ~1;
    }
    wound(g, struck, hurts, [(m.velocity[0] / l) * 2, 0, (m.velocity[2] / l) * 2], 'melee');
    if (a.hp[struck] > 0) {
      a.dazed[struck] = a.dazedFor[struck] = b.flags[struck] & 2 ? daze >> 1 : daze;
      a.press[struck] = a.pressKind[struck] = a.hold[struck] = a.climb[struck] = 0;
      counter(g.s, 'toss/hit');
    }
  }
  lure(g, at, noise);
}

/** Seeing stars. True while that is all he does. */
export function dazed(g: Game, i: number) {
  const a = g.s.army,
    b = a.view;
  if (!a.dazed[i]) return false;
  const left = --a.dazed[i];
  a.stun[i] = left ? 2 : 0;
  a.wind[i] = a.special[i] = 0;
  a.vx[i] = a.vz[i] = 0;
  b.y[i] = g.world.groundHeight(b.x[i], b.z[i], b.y[i] + 0.41);
  b.anim[i] = A.stagger;
  b.phase[i] = 1 - left / a.dazedFor[i];
  return true;
}
