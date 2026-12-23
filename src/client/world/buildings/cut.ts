/** Is a point inside a convex outline given as x,y pairs? */
export function clipConvex(outline: readonly number[], x: number, y: number): boolean {
  let sign = 0;
  for (let i = 0, j = outline.length - 2; i < outline.length; j = i, i += 2) {
    const cross = (outline[i] - outline[j]) * (y - outline[j + 1]) - (outline[i + 1] - outline[j + 1]) * (x - outline[j]);
    if (Math.abs(cross) < 1e-9) continue;
    if (sign && Math.sign(cross) !== sign) return false;
    sign = Math.sign(cross);
  }
  return true;
}
