// He lies there shot down and aims. The lens for whoever lies there (fallen.ts) looks at his hips, and the cross is the middle of the picture: it was on his own back, and he emptied a magazine without seeing at whom
// (03, docs/evidence/codex/review-fights-1.md). So as long as he aims or shoots it hangs over the shoulder of his body as it is drawn, higher than that and beside it, and looks where his hand points, at nothing else.
import type { Vec3 } from '../../shared/types.ts';
import type { Down } from './fallen.ts';

/** Metres over his chest, beside it and behind it. At 1.9 m a body 0.6 m lower is 17 degrees under the cross, whichever way it lies. */
const OVER = 0.6, BESIDE = 0.6, BEHIND = 1.9, /** Least room to a side before it takes the other one, and metres from walls. */ LEAST = 0.3, ROOM = 0.2;
/** Seconds after a shot that he counts as shooting. */
export const SHOOTS = 1.2;
/** Where the lens hangs. `side`: 1 the right shoulder, -1 the left. `free`: metres until something solid is in the way. */
export function overHim(feet: Readonly<Vec3>, body: Readonly<Down>, yaw: number, pitch: number, side: number, free: (from: Vec3, to: Vec3, far: number) => number): Vec3 {
  const at: Vec3 = [0, 1, 2].map((i) => feet[i] + body.hips[i] * 0.5 + body.head[i] * 0.5) as Vec3; at[1] = Math.max(at[1], feet[1] + 0.3);
  const go = (to: Vec3, far: number) => { const m = Math.max(0, Math.min(far, free([...at], to, far + ROOM) - ROOM)); for (let i = 0; i < 3; i++) at[i] += to[i] * m; return m; };
  go([0, 1, 0], Math.max(OVER, feet[1] + body.head[1] + 0.2 - at[1]));
  const right = (way: number): Vec3 => [Math.cos(yaw) * way, 0, -Math.sin(yaw) * way], way = Math.sign(side) || 1, here = free([...at], right(way), BESIDE + ROOM) - ROOM;
  go(right(here < LEAST && free([...at], right(-way), BESIDE + ROOM) - ROOM > here ? -way : way), BESIDE);
  // It swings round him with his hand, but never so low that the floor is in the way, nor so high that he lies under the cross.
  const tip = Math.max(-0.6, Math.min(0.1, pitch)), c = Math.cos(tip); go([Math.sin(yaw) * c, -Math.sin(tip), Math.cos(yaw) * c], BEHIND);
  return at;
}
