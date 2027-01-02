import type { PlayerState } from '../shared/types.ts';
import type { Game } from './index.ts';

// Whoever hangs over an edge is shot at and not hit. He can neither step aside nor get behind anything, and both hands are full: a shot there is a fright and no
// question. It is decided when the string is let go, for he may have gone over the edge after the call. Whoever climbs a ladder moves on, and is not meant.

const EDGE: readonly string[] = ['hang', 'pull', 'held', 'lift'];
/** He hangs, climbs over the edge, or somebody has his hand and pulls him up. */
export const overEdge = (p: PlayerState) => !!p.stunt && EDGE.includes(p.stunt.kind);

/** Metres to the side, x and z, at which a shot from there goes past him by a good metre, and past every friend beside him too. `n`: any number of the one who shoots. */
export function past(g: Game, p: PlayerState, x: number, z: number, n: number): [number, number] {
  const [px, , pz] = p.position, d = Math.hypot(px - x, pz - z) || 1, sx = -(pz - z) / d, sz = (px - x) / d;
  // How far to the side of him the others are, as seen from there.
  const others = g.s.players.filter((q) => q !== p && q.health > 0).map((q) => (q.position[0] - px) * sx + (q.position[2] - pz) * sz);
  let off = 0;
  for (let k = 0; k < 12; k++) {
    off = ((n + k) % 2 ? -1 : 1) * (1.1 + (n % 3) * 0.35 + (k >> 1) * 0.5);
    if (others.every((o) => Math.abs(o - off) > 0.9)) break;
  }
  return [sx * off, sz * off];
}
