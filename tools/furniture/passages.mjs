import { World } from '../../src/sim/world.ts';
import { STEP } from '../../src/shared/over.ts';
import { contains } from './arba.mjs';

// Probe across the whole opening. A working line through it before dressing must still exist after.
export function passages(b) {
  const world = new World([b]),
    doors = [];
  for (const [id, p] of b.panels.entries()) {
    if (!p.opening || p.pitch || !['partition', 'wall'].includes(p.kind)) continue;
    const [a, h, e, k] = p.opening;
    if (k - h < 1.75 || e - a < 0.6 || h + p.half[1] > 0.35) continue;
    const [x, y, z] = p.center,
      c = Math.cos(p.yaw),
      s = Math.sin(p.yaw),
      ways = [];
    for (const j of [6, 5, 7, 4, 8, 3, 9, 2, 10, 1, 11, 0, 12]) {
      const u = a + 0.3 + ((e - a - 0.6) * j) / 12;
      const way = [-0.3, 0, 0.3].map((d) => [x + u * c + d * s, y + h, z - u * s + d * c]);
      if (way.every((at) => !world.blocked(...at, 0.3, 1.75))) ways.push(way);
    }
    if (ways.length) doors.push({ id, ways });
  }
  return doors;
}
export function blocks(box, at) {
  const [x, y, z] = at,
    high = box.center[1] + box.half[1],
    low = box.center[1] - box.half[1];
  return high > y + STEP && low < y + 1.75 && contains(box, [x, box.center[1], z], 0.301);
}
export function protect(doors, items) {
  const needed = [],
    keep = [];
  for (const { ways } of doors) {
    const near = items.filter((o) =>
      o.boxes.some(
        (f) =>
          Math.abs(f.center[0] - ways[0][1][0]) < 7 && Math.abs(f.center[2] - ways[0][1][2]) < 7 && Math.abs(f.center[1] - ways[0][1][1]) < 3,
      ),
    );
    let best;
    for (const way of ways) {
      const hits = near.filter((o) => o.boxes.some((f) => way.some((at) => blocks(f, at))));
      if (!best || best.hits.length > hits.length) best = { hits, way };
      if (!hits.length) break;
    }
    keep.push(...best.way);
    for (const item of best.hits) if (!needed.includes(item)) needed.push(item);
  }
  return { needed, keep };
}
