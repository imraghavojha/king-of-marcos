import type { Vec3 } from '../../src/shared/types.ts';
import type { World } from '../../src/sim/world.ts';

// Half-metre search over compiled floors with a player's shoulders and step height. Shared by the bots and b-routes.ts.
interface Node { p: Vec3; cost: number; rank: number; from?: Node }
export interface Route { points: Vec3[]; length: number; reached: boolean; end: Vec3 }

export function route(w: World, from: Vec3, to: Vec3, near = 1.2, limit = 120000): Route {
  const heap: Node[] = [], seen = new Set<number>();
  const left = (p: Vec3) => Math.hypot(p[0] - to[0], p[2] - to[2], (p[1] - to[1]) * 2);
  const push = (n: Node) => {
    let k = heap.length;
    for (; k && heap[(k - 1) >> 1].rank > n.rank; k = (k - 1) >> 1) heap[k] = heap[(k - 1) >> 1];
    heap[k] = n;
  };
  const pop = () => {
    const top = heap[0], tail = heap.pop()!;
    if (heap.length) {
      let k = 0;
      for (let j = 1; j < heap.length; j = k * 2 + 1) {
        if (j + 1 < heap.length && heap[j + 1].rank < heap[j].rank) j++;
        if (heap[j].rank >= tail.rank) break;
        heap[k] = heap[j];
        k = j;
      }
      heap[k] = tail;
    }
    return top;
  };
  // Pressed against a rail, the search would start inside its margin. Step clear of it first.
  if (w.blocked(...from, 0.34, 1.75)) {
    search: for (const r of [0.2, 0.4, 0.6, 0.8]) for (let k = 0; k < 12; k++) {
      const x = from[0] + Math.cos(k * 0.524) * r, z = from[2] + Math.sin(k * 0.524) * r, y = w.groundHeight(x, z, from[1] + 0.39);
      if (Math.abs(y - from[1]) < 0.6 && !w.blocked(x, y, z, 0.34, 1.75)) { from = [x, y, z]; break search; }
    }
  }
  let best: Node = { p: [...from], cost: 0, rank: left(from) };
  push(best);
  let reached = false;
  while (heap.length && seen.size < limit) {
    const n = pop(), [x, y, z] = n.p, key = (Math.round(x * 2) + 8192) * 67108864 + (Math.round(z * 2) + 8192) * 4096 + Math.round(y * 2) + 2048;
    if (seen.has(key)) continue;
    seen.add(key);
    if (left(n.p) < left(best.p)) best = n;
    if (Math.hypot(x - to[0], z - to[2]) < near && Math.abs(y - to[1]) < 1) { best = n; reached = true; break; }
    // A ladder is one long step between its foot and standing room beside its top, over a parapet if need be.
    (w.ladders ?? []).forEach((l, k) => {
      if (w.ladderState[k]) return;
      const top = l.foot[1] + l.height, side = Math.hypot(x - l.foot[0], z - l.foot[2]), go = (q: Vec3) => { const cost = n.cost + l.height * 1.5; push({ p: q, cost, rank: cost + left(q), from: n }); };
      if (side < 1.6 && Math.abs(y - top) < 1.7 && y > l.foot[1] + 1) return go([...l.foot]);
      if (side > 0.55 || Math.abs(y - l.foot[1]) > 0.6) return;
      for (const r of [0.9, 1.4, 1.7]) for (let j = 0; j < 12; j++) {
        const X = l.foot[0] + Math.cos(j * 0.524) * r, Z = l.foot[2] + Math.sin(j * 0.524) * r, h = w.groundHeight(X, Z, top + 0.5);
        if (h > top - 1.6 && !w.blocked(X, h, Z, 0.34, 1.75)) go([X, h, Z]);
      }
    });
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      if (!a && !b) continue;
      let foot = y, open = true;
      for (const k of [0.25, 0.5]) {
        const X = x + a * k, Z = z + b * k, h = w.groundHeight(X, Z, foot + 0.39);
        if (h < foot - 0.65 || w.blocked(X, h, Z, 0.34, 1.75)) { open = false; break; }
        foot = h;
      }
      // Wading is slow and deep water is not a path.
      const depth = Math.max(0, w.waterHeight(x + a / 2, z + b / 2) - foot);
      if (!open) {
        // Climb a ledge or drop off one, as the movement code allows a player to.
        const X = x + a, Z = z + b, h = w.groundHeight(X, Z, y + 1.85);
        if ((h > y + 0.39 || (h < y - 0.6 && h > y - 3)) && !w.blocked(X, h, Z, 0.34, 1.75) && !w.blocked(h > y ? x : X, Math.max(h, y), h > y ? z : Z, 0.32, 1.75)) {
          const cost = n.cost + 14 + Math.abs(h - y) * 2;
          push({ p: [X, h, Z], cost, rank: cost + left([X, h, Z]), from: n });
        }
        continue;
      }
      if (depth > 1.1) continue;
      const cost = n.cost + (a && b ? 0.707 : 0.5) * (1 + depth * 2), p: Vec3 = [x + a / 2, foot, z + b / 2];
      push({ p, cost, rank: cost + left(p), from: n });
    }
  }
  const points: Vec3[] = [];
  for (let n: Node | undefined = best; n; n = n.from) points.push(n.p);
  return { points: points.reverse(), length: best.cost, reached, end: best.p };
}
