import type { World } from './world.ts';

// A man who walks into something goes on along it. Walls stand at any angle here, so x and z alone will not do.

/** Where glide() puts him: x, z and the ground there. */
export const slid = [0, 0, 0];
function free(w: World, x: number, y: number, z: number, wide: number, tall: number) {
  const floor = w.groundHeight(x, z, y + 0.42);
  if (floor > y + 0.42 || w.blocked(x, Math.max(y, floor), z, wide, tall)) return false;
  slid[0] = x;
  slid[1] = z;
  slid[2] = floor;
  return true;
}
/** The step from x, z to X, Z was stopped by trunk or post `post`, which is round: he stays at the bark and goes on along it. False if there is no room beside it either. */
export function slideTrunk(w: World, post: number, x: number, y: number, z: number, X: number, Z: number, wide: number, tall: number) {
  const t = w.trees!, cx = (t.gap(post, X, Z, y, y + tall), t.ax), cz = t.az, R = t.data[post * 6 + 3] + wide + 0.002;
  let ux = X - cx, uz = Z - cz, l = Math.sqrt(ux * ux + uz * uz);
  if (l < 1e-4) { ux = x - cx; uz = z - cz; l = Math.sqrt(ux * ux + uz * uz) || 1; }
  const px = cx + (ux / l) * R, pz = cz + (uz / l) * R, h = w.groundHeight(px, pz, y + 0.42);
  // Never farther than he wanted to go, except out of the bark in which something has put him.
  if (h > y + 0.42 || w.blocked(px, Math.max(y, h), pz, wide, tall)) return false;
  slid[0] = px;
  slid[1] = pz;
  slid[2] = h;
  return true;
}
/**
 * The step from x, z to X, Z was stopped by box `wall`. Along its face, or through it when he stands in its doorway.
 * Not quite head on he keeps most of his pace, or he would creep past every door post.
 */
export function glide(w: World, wall: number, x: number, y: number, z: number, X: number, Z: number, wide: number, tall: number) {
  const { panel: p, c, s } = w.boxes[wall],
    mx = X - x,
    mz = Z - z,
    whole = Math.hypot(mx, mz);
  if (whole < 0.004) return false;
  const across = (x - p.center[0]) * s + (z - p.center[2]) * c,
    // Beside the thickness of the wall: in the doorway, or at its end.
    within = Math.abs(across) < p.half[2] + wide - 0.02;
  for (const through of within ? [true, false] : [false]) {
    const ax = through ? s : c,
      az = through ? c : -s,
      along = mx * ax + mz * az;
    if (Math.abs(along) < whole * 0.12) continue;
    const step = Math.sign(along) * Math.max(Math.abs(along), whole * 0.6);
    if (free(w, x + ax * step, y, z + az * step, wide, tall)) return true;
  }
  return false;
}
/** Nothing else went. Half to one side, if that leads on at all. */
export function askew(w: World, x: number, y: number, z: number, X: number, Z: number, wide: number, tall: number) {
  const mx = X - x,
    mz = Z - z,
    step = Math.hypot(mx, mz) * 0.707;
  if (step < 0.003) return false;
  const first = mx * mz >= 0 ? 1 : -1;
  // The two diagonals, the better one first.
  for (const turn of [first, -first]) {
    const sign = mx + mz * turn > 0 ? 1 : -1;
    if (Math.abs(mx + mz * turn) < step * 0.1) continue;
    if (free(w, x + sign * step, y, z + sign * turn * step, wide, tall)) return true;
  }
  return false;
}
