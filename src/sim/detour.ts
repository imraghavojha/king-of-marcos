import type { World } from './world.ts';
import type { Vec3 } from '../shared/types.ts';

// Flood out from the blocked rank, not from a player who can be on the
// opposite side of the district. Only return waypoints reachable on foot.
const N = 49,
  H = N >> 1,
  M = N * N,
  STEP = 0.75;
const offset = [1, -1, N, -N];
export class Detour {
  private prev = new Int16Array(M);
  private queue = new Int16Array(M);
  private floor = new Float32Array(M);
  private depth = new Uint8Array(M);

  /** reach: how many squares to look at. With a map only what lies in the way right here matters. */
  find(w: World, x: number, y: number, z: number, q: Vec3, reach = 900) {
    const start = H + H * N,
      prev = this.prev,
      queue = this.queue,
      foot = this.floor,
      cost = this.depth;
    prev.fill(-1);
    prev[start] = start;
    foot[start] = y;
    cost[start] = 0;
    queue[0] = start;
    let size = 1,
      best = start,
      score = Math.hypot(x - q[0], z - q[2], y - q[1]) - 0.75;
    for (let head = 0; head < size && head < reach; head++) {
      const from = queue[head],
        c = from % N,
        r = Math.floor(from / N);
      if (!c || !r || c === N - 1 || r === N - 1) continue;
      const X = x + (c - H) * STEP,
        Z = z + (r - H) * STEP;
      for (let k = 0; k < 4; k++) {
        const to = from + offset[k];
        if (prev[to] !== -1) continue;
        const u = x + ((to % N) - H) * STEP,
          v = z + (Math.floor(to / N) - H) * STEP;
        let h = foot[from],
          ok = true;
        for (let s = 1; s <= 3; s++) {
          const px = X + ((u - X) * s) / 3,
            pz = Z + ((v - Z) * s) / 3;
          const floor = w.groundHeight(px, pz, h + 0.41);
          if (floor > h + 0.4 || floor < h - 0.55 || w.blocked(px, floor, pz, 0.29, 1.66)) {
            ok = false;
            break;
          }
          h = floor;
        }
        if (!ok) continue;
        prev[to] = from;
        foot[to] = h;
        cost[to] = cost[from] + 1;
        queue[size++] = to;
        const rank = Math.hypot(u - q[0], v - q[2], (h - q[1]) * 1.5) + cost[to] * 0.06;
        if (rank < score) {
          best = to;
          score = rank;
        }
      }
    }
    if (best === start) return;
    // Store in reverse order. A waypoint is consumed with no list shifts.
    const path = new Float32Array(cost[best] * 2 + 1);
    path[0] = path.length - 2;
    let cursor = 1;
    for (let at = best; at !== start; at = prev[at]) {
      path[cursor++] = x + ((at % N) - H) * STEP;
      path[cursor++] = z + (Math.floor(at / N) - H) * STEP;
    }
    return path;
  }
}
