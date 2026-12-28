import { G } from '../shared/bodies.ts';
import { TICK_DT as dt } from '../shared/constants.ts';
import type { PlayerState } from '../shared/types.ts';
import { hurt } from './combat.ts';
import type { Game } from './index.ts';
import { counter } from './state.ts';

// A fall of his own: off a roof, through a hole, past the lip he wanted to catch. Up to four metres his legs take it. From there on it costs health, more with every
// metre, and out of eight he stays down and waits for a friend. Not his own, and free: what a blow, a blast or a set piece threw him into (he is off his feet
// before he lands), what he leaves while it carries him, and water that is deep enough.

/** Metres from which it hurts, metres from which nobody gets up by himself, and what the first of them costs. */
export const HURTS = 4, LAYS = 8, FIRST = 15;
/** Metres of water that break a fall. */
const SOFT = 0.8;

/** Health a fall from so many metres costs. */
export const costs = (metres: number) => (metres < HURTS ? 0 : metres >= LAYS ? 100 : Math.round(FIRST + ((100 - FIRST) * (metres - HURTS)) / (LAYS - HURTS)));

/** The fall he is in: the highest he was in it, and where his last step ended. Kept only while he is in the air. */
export type Drop = [top: number, x: number, y: number, z: number];
/** More than this in one step and somebody has put him there: a rescue, a checkpoint, a mission. Nothing he fell before that counts. */
const MOVED = 1.5;

/** Before the step: the fall he is in, or none if it is not his own doing. */
export function falling(p: PlayerState, last: Drop | undefined): Drop | undefined {
  if (p.velocity[1] >= 0 || p.health <= 0 || p.floored || p.vehicle !== null || p.deck !== undefined || p.swimming || p.under || p.stunt || p.hooked !== undefined || p.draggedBy !== undefined || p.motion?.rode !== undefined) return undefined;
  const [x, y, z] = p.position;
  return last && Math.hypot(x - last[1], y - last[2], z - last[3]) < MOVED ? [Math.max(last[0], y), x, y, z] : [y, x, y, z];
}
/** After the step, with the speed he came down with. Returns the fall as long as it goes on. */
export function lands(g: Game, p: PlayerState, drop: Drop, down: number): Drop | undefined {
  const [x, y, z] = p.position;
  if (p.velocity[1] < -1) return [drop[0], x, y, z];
  // By his speed as well: whoever slid down something, or was held up on his way, did not fall all of it.
  const metres = Math.min(drop[0] - y, (down + (G * dt) / 2) ** 2 / (2 * G));
  if (metres < HURTS || p.stance === 'air' || p.stunt || p.swimming || p.under || p.vehicle !== null || p.deck !== undefined || p.health <= 0) return undefined;
  const w = g.world;
  if ((w.waterHeight?.(x, z, y + 0.9) ?? -Infinity) - y > SOFT) return undefined;
  // One that moves is a set piece.
  const c = w.course, on = c ? c.under(p.position, c.now) : -1;
  if (on >= 0 && Math.hypot(...c!.speedAt(on, p.position, c!.now)) > 0.5) return undefined;
  counter(g.s, 'fall/own');
  hurt(g, p, costs(metres), [x, y, z]);
  return undefined;
}
