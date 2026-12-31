import type { Game } from '../../src/sim/index.ts';
import { propInReach } from '../../src/sim/offers.ts';
import type { PlayerState } from '../../src/shared/types.ts';
import { eyeHeight } from '../../src/shared/movement.ts';

/**
 * Where somebody looks who reaches for the nearest thing that wants the use key. The key means what he looks at (src/sim/offers.ts), so a test that
 * presses it has to look as well. With nothing in reach he looks north, as he did before.
 */
export function looks(g: Game, p: PlayerState) {
  let at: readonly number[] | undefined, near = Infinity;
  g.s.props.forEach((q, i) => { const d = Math.hypot(...q.position.map((n, k) => n - p.position[k])); if (d < near && propInReach(g, p, i)) { near = d; at = q.position; } });
  if (!at) return { yaw: 0, pitch: 0 };
  const x = at[0] - p.position[0], z = at[2] - p.position[2];
  return { yaw: Math.atan2(-x, -z), pitch: Math.max(-1.2, Math.min(1.2, Math.atan2(at[1] - p.position[1] - eyeHeight(p), Math.hypot(x, z)))) };
}
