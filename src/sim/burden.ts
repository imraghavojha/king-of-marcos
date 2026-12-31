import type { Game } from './index.ts';
import { Button as B, type PlayerState, type Vec3 } from '../shared/types.ts';
import { helpless } from './control.ts';
import { counter, dist, type Inventory } from './state.ts';
import { grips } from './offers.ts';

// Two ways to bring somebody wounded home. On your shoulders is quick, but both hands are full, whoever
// swings at you hits him too, and a good blow puts you both on the ground. By the collar is slow, but you
// are between him and them and the pistol is up. He cannot die of it. He passes out, and that costs time.

const SHOULDERS = 0.8,
  COLLAR = 0.2,
  /** Ticks on the ground after a blow, and how long nobody can do it again. */
  FLOORED = 24,
  STEADY = 75,
  /** Arrows hurt. Only somebody within arm's reach knocks a man down. */
  ARM = 4,
  TEND = 42,
  ROUSED = 60;

/** Every counted wound of a player with somebody in tow. */
export function jolt(g: Game, p: PlayerState, amount: number, from: Vec3) {
  const id = p.carrying ?? (typeof p.dragging === 'string' ? p.dragging : undefined);
  if (id === undefined) return;
  const h = g.runtime.person(id);
  if (h?.kind !== 'wounded') return;
  const carried = p.carrying === id,
    k = g.s.kit[g.playerIndex(p.id)];
  h.health = Math.max(0, (h.health ?? 100) - amount * (carried ? SHOULDERS : COLLAR));
  const near = dist(p.position, from) < ARM * ARM;
  if (carried && (!h.health || (near && g.s.time >= k.sure))) {
    g.runtime.act({ person: id, mode: 'drop' });
    h.position = [...p.position];
    // Not on top of a net or a hook, and not twice in a row.
    if (near && g.s.time >= (g.s.controls[p.id]?.next ?? 0) && !helpless(g, p)) {
      p.floored = FLOORED;
      k.sure = g.s.time + FLOORED + STEADY;
      p.reloading = false;
      k.reload = k.stage = 0;
      g.events.push({ type: 'felled', player: p.id, from, who: id });
      counter(g.s, 'carry/felled');
    }
  }
  if (!h.health) {
    k.tend = 0;
    g.events.push({ type: 'faint', who: id, position: [...h.position], on: true });
    counter(g.s, 'carry/faint');
  }
}

/** Somebody unconscious at his feet, who has to come round before he can be moved. */
export function fainted(g: Game, p: PlayerState, h: Game['s']['people'][number]) {
  return h.health === 0 && h.mode === 'wait' && dist(h.position, p.position) < 5 && !p.carrying;
}
/** Hold use beside him, as with a friend who is down. */
export function tend(g: Game, p: PlayerState, k: Inventory) {
  const h = k.frame.buttons & B.use && p.health > 0 && !p.floored && p.vehicle === null ? g.s.people.find((h, i) => grips(g, p, 'person', i) && fainted(g, p, h)) : undefined;
  if (!h) {
    k.tend = 0;
    return;
  }
  if (++k.tend < TEND) return;
  k.tend = 0;
  h.health = ROUSED;
  g.events.push({ type: 'faint', who: h.id, position: [...h.position], on: false });
}
