import type { Game } from './index.ts';
import type { PlayerState } from '../shared/types.ts';
import { counter, dist } from './state.ts';

// Nothing annoys more than being passed from a net to a hook to a dog. Whatever takes a player's
// control goes through here: one thing at a time, twenty seconds apart, never while somebody else strikes,
// and nobody else strikes while it lasts.

export interface Control {
  /** Soldier id of the man who may take it, or has. */
  by: number;
  /** He has drawn back his arm. Until this tick everybody else waits. */
  until: number;
  /** Nothing takes control again before this tick. */
  next: number;
}
const APART = 600,
  // After an attempt that missed.
  MISSED = 240,
  /** Nets in a whole mission. */
  NETS = 2;

export function controlOf(g: Game, p: PlayerState): Control {
  return (g.s.controls[p.id] ??= { by: 0, until: 0, next: 0 });
}
/** Is he in a net, on a hook, in somebody's grip, blinded, or on the ground? */
export const helpless = (g: Game, p: PlayerState) =>
  !!(p.netTicks || p.hooked !== undefined || p.blindTicks || p.floored || g.s.guards[p.id]?.held);

/** Keeps the time between two losses of control, whatever caused them. */
export function controlTick(g: Game) {
  for (const p of g.s.players) {
    if (!helpless(g, p)) continue;
    controlOf(g, p).next = g.s.time + APART;
  }
}
/** May this man try to take his control now? */
export function mayControl(g: Game, p: PlayerState, i: number) {
  const s = g.s,
    a = s.army,
    c = controlOf(g, p);
  if (s.time < c.next || s.time < c.until || helpless(g, p) || p.health <= 0 || (p.stunt && p.stunt.kind !== 'skid')) return false;
  for (let n = 0; n < g.crowd.count; n++) {
    const j = g.crowd.index[n];
    if (g.crowd.distance[j] > 60) break;
    if (j !== i && a.hp[j] > 0 && a.target[j] === p.id && (a.wind[j] || a.press[j])) return false;
  }
  // A commander is led by the story and not in that list.
  for (let j = 0; j < a.view.count; j++) if (a.boss[j] && j !== i && a.hp[j] > 0 && a.target[j] === p.id && a.press[j]) return false;
  return !s.missiles.some((m) => m.enemy && dist(m.position, p.position) < 625);
}
/** He begins. The others hold back until it is decided. */
export function reach(g: Game, p: PlayerState, i: number, ticks: number) {
  const c = controlOf(g, p);
  c.by = g.s.army.view.id[i];
  c.until = g.s.time + ticks + 2;
  c.next = c.until + MISSED;
  counter(g.s, 'control/tried');
}
/** For things that take control for a moment and leave no mark on the player: a short pull, a dog at his leg. */
export function took(g: Game, p: PlayerState) {
  controlOf(g, p).next = g.s.time + APART;
  counter(g.s, 'control/taken');
}
/** Somebody else is at it, or he cannot defend himself. Nobody starts a blow now. */
export function spared(g: Game, p: PlayerState, i: number) {
  const c = g.s.controls[p.id];
  return helpless(g, p) || (!!c && g.s.time < c.until && c.by !== g.s.army.view.id[i]);
}
export const netsLeft = (g: Game) => (g.s.counters['net/thrown'] ?? 0) < NETS;
