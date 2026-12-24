import type { Vec3 } from '../../src/shared/types.ts';
import { gait } from '../../src/shared/gait.ts';
import type { World } from '../../src/sim/world.ts';

// A slow offline pilot can afford a finer graph than an individual soldier.
// Edges sample both feet and shoulders, with a separate key at each elevation.
interface Link {
  p: Vec3;
  cost: number;
  rank: number;
  prev?: Link;
}
function search(w: World, from: Vec3, to: Vec3, tolerance: number, drop = 0.65): Vec3[] {
  const heap: Link[] = [];
  function push(item: Link) {
    let k = heap.length;
    while (k && heap[(k - 1) >> 1].rank > item.rank) {
      heap[k] = heap[(k - 1) >> 1];
      k = (k - 1) >> 1;
    }
    heap[k] = item;
  }
  function pop() {
    const node = heap[0],
      tail = heap.pop()!;
    if (heap.length) {
      let k = 0;
      while (k * 2 + 1 < heap.length) {
        let j = k * 2 + 1;
        if (j + 1 < heap.length && heap[j + 1].rank < heap[j].rank) j++;
        if (heap[j].rank >= tail.rank) break;
        heap[k] = heap[j];
        k = j;
      }
      heap[k] = tail;
    }
    return node;
  }
  const seen = new Set<number>();
  push({ p: from, cost: 0, rank: 0 });
  const dist = (p: Vec3) => Math.hypot(p[0] - to[0], p[2] - to[2], (p[1] - to[1]) * 3);
  let best = heap[0];
  while (heap.length && seen.size < 98000) {
    const current = pop(),
      [x, y, z] = current.p;
    const key = Math.round(2 * x) + Math.round(2 * z) * 65536 + Math.round(2 * y) * 4294967296;
    if (seen.has(key)) continue;
    seen.add(key);
    if (dist(current.p) < dist(best.p)) best = current;
    if (Math.hypot(x - to[0], z - to[2]) < tolerance && Math.abs(y - to[1]) < 1.2) {
      best = current;
      break;
    }
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        if (!a && !b) continue;
        const u = x + a * 0.5,
          v = z + b * 0.5;
        // Heights are cheap, bodies are not. Where the search has been already, nobody needs to fit.
        const X = x + a * 0.25,
          Z = z + b * 0.25,
          half = w.groundHeight(X, Z, y + 0.39);
        if (half > y + 0.39 || half < y - drop) continue;
        const foot = w.groundHeight(u, v, half + 0.39);
        if (foot > half + 0.39 || foot < half - drop) continue;
        if (seen.has(Math.round(2 * u) + Math.round(2 * v) * 65536 + Math.round(2 * foot) * 4294967296)) continue;
        if (w.blocked(X, half, Z, 0.337, 1.75) || w.blocked(u, foot, v, 0.337, 1.75)) continue;
        const p: Vec3 = [u, foot, v],
          cost = current.cost + (a && b ? 0.707 : 0.5);
        push({ p, cost, rank: cost + 1.65 * dist(p), prev: current });
      }
  }
  const route: Vec3[] = [];
  for (let n: Link | undefined = best; n?.prev; n = n.prev) route.push(n.p);
  if (typeof process !== 'undefined' && process.argv.includes('trace') && dist(best.p) > 4)
    console.log(
      'path short',
      to,
      best.p.map((v) => +v.toFixed(1)),
    );
  return route.reverse();
}

export function navigator(w: World) {
  const previous: string[] = [];
  const routes = new Map<string, Vec3[]>();
  const trackers = new Map<string, { last: Vec3; idle: number; tries: number; separate: number }>();
  return (p: Vec3, end: Vec3, id: string, who: number, tolerance = 1.15) => {
    const key = [id, who, ...end].join('/');
    if (previous[who] !== key) {
      routes.delete(previous[who]);
      trackers.delete(previous[who]);
      previous[who] = key;
    }
    if (!trackers.has(key)) trackers.set(key, { last: [...p], idle: 0, tries: 0, separate: 0 });
    const t = trackers.get(key)!;
    if (Math.hypot(t.last[0] - p[0], t.last[1] - p[1], t.last[2] - p[2]) < 0.02) t.idle++;
    else {
      t.idle = 0;
      t.last = [...p];
    }
    // A fall through an open stair or a shove off a ramp can leave
    // a perfectly good path on a floor we are no longer standing on.
    const first = routes.get(key)?.[0];
    t.separate = first && Math.abs(first[1] - p[1]) > 2.5 ? t.separate + 1 : 0;
    if (!routes.has(key) || (t.idle === 15 && t.tries < 3) || (t.separate === 21 && t.tries < 4)) {
      // A broken tread can leave a full quarter-flight to step down
      // from the northwest lookout. Try the intact stair first.
      const drop = id === 'Cross the catwalk' && t.tries > 0 ? 1.4 : 0.65;
      routes.set(key, search(w, [...p], end, tolerance, drop));
      t.tries++;
    }
    const route = routes.get(key)!;
    while (route.length && Math.hypot(route[0][0] - p[0], route[0][2] - p[2]) < (gait.on ? 0.42 : 0.125)) route.shift();
    if (t.tries >= 3 && t.idle >= 10 && route.length) {
      return [p[0] + Math.sin(t.idle / 6), p[1], p[2] + Math.cos(t.idle / 6)] as Vec3;
    }
    if (t.idle >= 8 && t.idle < 15 && route.length) {
      const [x, , z] = route[0];
      return [p[0] - (z - p[2]), p[1], p[2] + (x - p[0])] as Vec3;
    }
    return route[0] ?? end;
  };
}
