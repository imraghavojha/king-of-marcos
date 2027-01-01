import { Button } from '../../src/shared/types.ts';
import type { Game } from '../../src/sim/index.ts';

/** Ticks between letting go of the key and pressing it again: a quarter of a second. */
const LIFTS = 8;
interface Hand { on: string | undefined; drags: boolean; bears: boolean; lifted: boolean; at: number; up: number }
const thumbs = new WeakMap<Game, Map<number, Hand>>();
/**
 * The use key under the thumb of somebody who reads the screen. He holds it as long as the screen offers the same thing. When that is done, or something else
 * stands there, he lets go and presses again. A key that is only held goes on to nothing: one press is one deed (grasp() in src/sim/offers.ts). Without this a script
 * leans on the key for good, takes the gun and never lays it down, although the screen asks him to all the time.
 * Asked for in every tick in which the script wants the key. A tick without it, and the next one is a new press.
 */
export function thumb(g: Game, player = 0): number {
  let hands = thumbs.get(g); if (!hands) thumbs.set(g, (hands = new Map()));
  const p = g.s.players[player], old = hands.get(player), last = old?.at === g.s.time - 1 ? old : undefined, drags = p.dragging !== undefined, bears = !!p.carrying;
  // What he drags along he keeps hold of, whatever they pass.
  const on = drags ? last?.on : p.on?.join('/'), done = !!last && ((last.drags && !drags) || (last.on !== undefined && last.on !== on));
  const up = done ? g.s.time + LIFTS : last?.up ?? 0;
  // He has just lifted somebody, and "Set down" is not what he wants now.
  const lifted = !!last && bears && (last.lifted || !last.bears);
  hands.set(player, { on, drags, bears, lifted, at: g.s.time, up });
  return lifted || g.s.time < up ? 0 : Button.use;
}
