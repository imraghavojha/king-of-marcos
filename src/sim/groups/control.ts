import type { Game } from '../index.ts';
import type { PlayerState } from '../../shared/types.ts';
import { guardOf } from '../pressure.ts';
import { state } from './core.ts';

// Nothing takes a player's control away twice within twenty seconds, and never two things at once.
// This is the book in which everything is written down that does: hooks, nets, hands, horses, waves.

const APART = 600;

/** Something has hold of him at this moment, whoever sent it. */
export function held(g: Game, p: PlayerState) {
  return (
    p.hooked !== undefined ||
    !!p.netTicks ||
    !!p.blindTicks ||
    !!p.swept ||
    guardOf(g, p).held > 0 ||
    p.stance === 'downed'
  );
}
/** Every tick: also what single men do counts. */
export function book(g: Game) {
  const grips = (state(g).grips ??= {});
  for (const p of g.s.players) if (held(g, p)) grips[p.id] = { at: g.s.time, by: grips[p.id]?.by ?? '' };
}
/** May somebody take hold of him now? */
export function free(g: Game, p: PlayerState) {
  const last = state(g).grips?.[p.id];
  return !held(g, p) && (!last || g.s.time - last.at >= APART);
}
export function took(g: Game, p: PlayerState, by: string) {
  (state(g).grips ??= {})[p.id] = { at: g.s.time, by };
}
