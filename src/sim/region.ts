import type { Area } from './mission.ts';

/** An area with corners. y is the middle of its height range and height half of that range. */
export function polygon(points: readonly (readonly [number, number])[], y: number, height?: number): Area {
  let x = 0,
    z = 0;
  for (const p of points) {
    x += p[0] / points.length;
    z += p[1] / points.length;
  }
  const radius = Math.max(...points.map((p) => Math.hypot(p[0] - x, p[1] - z)));
  return { center: [x, y, z], radius, height, points };
}

export function inside(a: Area, x: number, y: number, z: number) {
  if ((a.center[0] - x) ** 2 + (a.center[2] - z) ** 2 > a.radius ** 2) return false;
  if (Math.abs(y - a.center[1]) > (a.height ?? Infinity)) return false;
  const p = a.points;
  if (!p) return true;
  let odd = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0])
      odd = !odd;
  return odd;
}
