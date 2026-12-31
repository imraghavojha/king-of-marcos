import { Button } from '../../src/shared/types.ts';
import type { Game } from '../../src/sim/index.ts';

/** Ticks between letting go of the key and pressing it again: a quarter of a second. */
const LIFTS = 8;
const thumbs = new WeakMap<Game, Map<number, { on: string | undefined; at: number; up: number }>>();
/**
 * The use key under the thumb of somebody who reads the screen. He holds it as long as the screen offers the same thing. When that is done, or something else
 * stands there, he lets go and presses again. A key that is only held goes on to nothing: one press is one deed (grasp() in src/sim/offers.ts). Without this a script
 * leans on the key for good, takes the gun and never lays it down, although the screen asks him to all the time.
 */
export function thumb(g: Game, player = 0): number {
  let hands = thumbs.get(g); if (!hands) thumbs.set(g, (hands = new Map()));
  const p = g.s.players[player], last = hands.get(player);
  // What he drags along he keeps hold of, whatever they pass.
  const on = p.dragging !== undefined ? last?.on : p.on?.join('/'), held = last && last.at === g.s.time - 1;
  const up = held && last.on !== undefined && last.on !== on ? g.s.time + LIFTS : last && last.up <= g.s.time + LIFTS ? last.up : 0;
  hands.set(player, { on, at: g.s.time, up });
  return g.s.time < up ? 0 : Button.use;
}
