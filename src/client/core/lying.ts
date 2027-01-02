// He lies there shot down and aims. The lens for whoever lies there (fallen.ts) looks at his hips, and the cross is the middle of the picture: it was on his own back, and he emptied a magazine without seeing at whom
// (03, docs/evidence/codex/review-fights-1.md). So as long as he aims or shoots it hangs over the shoulder of his body as it is drawn, higher than that and beside it, and looks where his hand points, at nothing else.
import type { Vec3 } from '../../shared/types.ts';
import type { Down } from './fallen.ts';

/** Metres over his chest, the lowest first: where a wall or rubble behind him leaves no room it looks over him from higher up. Beside it and behind it. At 1.9 m a body 0.6 m lower is 17 degrees under the cross, whichever way it lies. */
const OVER = [0.6, 1, 1.4], BESIDE = 0.6, BEHIND = 1.9, /** So much of that is enough. */ ENOUGH = 1.3, /** What a metre of height is worth where there is no distance, and the other shoulder costs. */ HEIGHT = 0.6, OTHER = 0.25, /** Metres from walls. */ ROOM = 0.2, /** What the way it has is worth more than another. */ KEEPS = 0.35;
/** Seconds after a shot that he counts as shooting. */
export const SHOOTS = 1.2;
/** Where the lens hangs. `side`: 1 the right shoulder, -1 the left. `free`: metres until something solid is in the way. */
export function overHim(feet: Readonly<Vec3>, body: Readonly<Down>, yaw: number, pitch: number, side: number, free: (from: Vec3, to: Vec3, far: number) => number, /** The way it took last, kept until another one is clearly better: stones roll past him, and it jumped to and fro. */ keeps: { way: number } = { way: -1 }): Vec3 {
  const chest: Vec3 = [0, 1, 2].map((i) => feet[i] + body.hips[i] * 0.5 + body.head[i] * 0.5) as Vec3; chest[1] = Math.max(chest[1], feet[1] + 0.3);
  // It swings round him with his hand, but never so low that the floor is in the way, nor so high that he lies under the cross.
  const tip = Math.max(-0.6, Math.min(0.1, pitch)), c = Math.cos(tip), back: Vec3 = [Math.sin(yaw) * c, -Math.sin(tip), Math.cos(yaw) * c], way = Math.sign(side) || 1;
  const go = (at: Vec3, to: Vec3, far: number) => { const m = Math.max(0, Math.min(far, free([...at], to, far + ROOM) - ROOM)); for (let i = 0; i < 3; i++) at[i] += to[i] * m; return m; };
  // His chest may lie in the rubble: where the game has him there is always air.
  const from: Vec3 = free([...chest], [0, 1, 0], 0.7) < 0.65 ? [feet[0], feet[1] + 0.5, feet[2]] : chest, top = Math.max(0, feet[1] + body.head[1] + 0.2 - chest[1] - OVER[0]);
  let best = -9, place = from, took = -1, n = 0;
  for (const over of OVER) for (const hand of [way, -way]) {
    const at: Vec3 = [...from], up = go(at, [0, 1, 0], chest[1] - from[1] + over + top), out = go(at, [Math.cos(yaw) * hand, 0, -Math.sin(yaw) * hand], BESIDE), far = go(at, back, BEHIND);
    const near = Math.min(far, ENOUGH), worth = near + HEIGHT * up * (1 - near / ENOUGH) + Math.min(out, 0.4) - (hand === way ? 0 : OTHER) - (over - OVER[0]) * 0.1 + (n === keeps.way ? KEEPS : 0); if (worth > best + 1e-6) { best = worth; place = at; took = n; } n++;
  }
  keeps.way = took; return place;
}
