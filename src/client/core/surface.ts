// What one sees of the ground where it does not lie where the feet are: the churned field of the stadium lies up to a quarter of a metre over the lawn he walks on.
// Feet, bullets and rays do not know it. A lens under it looks out from below the world.
import type { Vec3 } from '../../shared/types.ts';
import type { World } from '../../sim/world.ts';

/** Height of what is drawn there, or -Infinity where nothing lies on the ground. */
export type Top = (x: number, z: number) => number;
const tops = new Set<Top>();
/** Something is drawn over the ground from now on. Returns what takes it away again. */
export function lies(top: Top): () => void { tops.add(top); return () => { tops.delete(top); }; }
/** The highest ground one sees there, not counting what is higher than `below`: a floor over his head is no ground. */
export function surface(world: Pick<World, 'groundHeight'> | null, x: number, z: number, below: number): number {
  let y = world ? world.groundHeight(x, z, below) : -Infinity; for (const top of tops) { const t = top(x, z); if (t <= below) y = Math.max(y, t); } return y;
}
/** Things one cannot see through that only are drawn: rows of benches, a parapet, the wall of a way in. For the lens they are walls, bullets and feet do not know them. */
export type Cover = (x: number, z: number) => readonly [under: number, top: number] | null;
const covers = new Set<Cover>();
export function hides(cover: Cover): () => void { covers.add(cover); return () => { covers.delete(cover); }; }
/** Highest of them there, -Infinity without any. */
export function cover(x: number, z: number): number { let y = -Infinity; for (const c of covers) y = Math.max(y, c(x, z)?.[1] ?? y); return y; }
/** Metres one sees along a line until it goes into one of them. Whoever stands underneath sees what is there with him. */
export function covered(from: Readonly<Vec3>, d: Readonly<Vec3>, far: number): number {
  // Far away in longer steps: what covers is wider than that.
  if (covers.size) for (let t = 0.1; t < far; t += Math.min(0.3, Math.max(0.1, t * 0.03))) for (const c of covers) { const y = from[1] + d[1] * t, at = c(from[0] + d[0] * t, from[2] + d[2] * t); if (at && y < at[1] && y > at[0]) return t; } return far;
}
