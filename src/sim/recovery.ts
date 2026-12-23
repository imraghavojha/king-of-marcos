import type { Game } from './index.ts';
import type { Army } from './state.ts';
import { anim, unit, counter, ACTIVE } from './state.ts';
import type { Vec3 } from '../shared/types.ts';

// Sample actual travel rather than the walk animation or contact counter.
// Turning in place or oscillating at a door is still a stall.
function reset(a: Army, i: number, t: number) {
  const b = a.view;
  a.anchorX[i] = b.x[i];
  a.anchorZ[i] = b.z[i];
  a.anchorY[i] = b.y[i];
  a.progress[i] = t;
}

const directions = Array.from({ length: 12 }, (_, j) => [Math.sin((j * Math.PI) / 6), Math.cos((j * Math.PI) / 6)]);
/** The next stretch of the real way, in the reversed form Detour uses. */
function mapped(g: Game, i: number, x: number, y: number, z: number, q: Vec3) {
  const { land } = g;
  if (!land) return;
  const from = land.near([x, y, z], 2),
    k = g.crowd.near[i],
    flow = g.crowd.flows[k];
  if (from < 0) return;
  // The field around the player serves everybody. Nobody searches for himself.
  flow.update(g.world, ...q);
  let steps = flow.field!.way(from, 26);
  if (!steps.length) steps = g.crowd.far(land, k, g.s.acts.wide[k] ?? -1).way(from, 26);
  if (steps.length < 2) return;
  const way = land.corners(steps),
    n = Math.min(way.length / 3, 12),
    path = new Float32Array(n * 2 + 1);
  path[0] = path.length - 2;
  for (let k = 0; k < n; k++) {
    path[path.length - 2 - k * 2] = way[k * 3];
    path[path.length - 1 - k * 2] = way[k * 3 + 2];
  }
  return path;
}
/**
 * Corners can leave a gap a hand's breadth too narrow for a man's circle, which the
 * squares of the map do not show. He turns his shoulder and squeezes past, but only
 * on the real way to where he is going.
 */
function squeeze(g: Game, i: number, q: Vec3) {
  const a = g.s.army,
    b = a.view,
    w = g.world,
    x = b.x[i],
    y = b.y[i],
    z = b.z[i];
  if (a.jam[i] % 24 === 17 || !a.detour[i]) {
    const path = mapped(g, i, x, y, z, q);
    if (!path || path[0] < 3) return false;
    // One good step along the way. From where he stands the next corner may be behind a wall.
    const k = path[0],
      u = path[k - 2] - path[k],
      v = path[k - 1] - path[k + 1],
      step = Math.min(1, 1.3 / Math.max(0.01, Math.hypot(u, v)));
    a.paths.delete(i);
    a.wayX[i] = path[k] + u * step;
    a.wayZ[i] = path[k + 1] + v * step;
    a.detour[i] = 40;
  }
  const dx = a.wayX[i] - x,
    dz = a.wayZ[i] - z,
    d = Math.max(0.01, Math.hypot(dx, dz)),
    X = x + (dx / d) * 0.05,
    Z = z + (dz / d) * 0.05,
    floor = w.groundHeight(X, Z, y + 0.42);
  if (Math.abs(floor - y) > 0.42 || w.blocked(X, Math.max(y, floor), Z, 0.13, 1.6)) return false;
  b.x[i] = X;
  b.z[i] = Z;
  b.y[i] = floor;
  a.detour[i]--;
  return true;
}
/** A short local detour. Even outside a player's flow field the rank can
 * follow the wall until a doorway appears. No snapping through geometry. */
export function recover(g: Game, i: number, q: Vec3, expected: boolean) {
  const s = g.s,
    a = s.army,
    b = a.view,
    x = b.x[i],
    y = b.y[i],
    z = b.z[i],
    w = g.world;
  if (!expected) {
    a.paths.delete(i);
    a.progress[i] = 0;
    a.detour[i] = 0;
    return false;
  }
  const t = s.time;
  if (g.land && Math.abs(q[1] - y) > 2.2 && a.jam[i] < 17) {
    // Another storey and further away than the near field reaches: down the stairs, not towards the wall he is behind.
    const k = g.crowd.near[i],
      sq = g.land.at(x, y, z, 0.91);
    if (sq >= 0 && !(g.crowd.flows[k].field && g.crowd.flows[k].cost[sq] >= 0)) {
      const wide = g.crowd.far(g.land, k, s.acts.wide[k] ?? -1);
      if (wide.cost[sq] > 1) {
        // Sliding along a door frame looks like walking. Only ground he has covered counts.
        if (!a.progress[i] || (a.anchorX[i] - x) ** 2 + (a.anchorZ[i] - z) ** 2 + (a.anchorY[i] - y) ** 2 > 0.8) reset(a, i, t);
        if (t - a.progress[i] > 30) {
          a.jam[i] = 17;
          if (squeeze(g, i, q)) return true;
        }
        const next = wide.parent[sq];
        a.wayX[i] = g.land.x[next];
        a.wayZ[i] = g.land.z[next];
        a.detour[i] = 0;
        return true;
      }
    }
  }
  if (g.land && a.jam[i] > 16 && !(b.flags[i] & 8)) {
    // In turns with the search below, which knows about cars and wreckage that no map shows.
    if (a.jam[i] % 64 < 32) {
      if (squeeze(g, i, q)) return true;
    } else if (a.jam[i] % 64 === 32) {
      a.detour[i] = 0;
      a.paths.delete(i);
      a.attempt[i] = Math.max(1, a.attempt[i]);
    }
  }
  if (a.paths.size && a.paths.has(i)) {
    const path = a.paths.get(i)!;
    if (a.jam[i] >= 24 || !a.detour[i]) a.paths.delete(i);
    else {
      while (path[0] > 0 && (path[path[0]] - x) ** 2 + (path[path[0] + 1] - z) ** 2 < 0.035) path[0] -= 2;
      if (path[0] > 0) {
        a.wayX[i] = path[path[0]];
        a.wayZ[i] = path[path[0] + 1];
        a.detour[i]--;
        return true;
      }
      a.paths.delete(i);
    }
    a.detour[i] = 0;
  }
  if (a.detour[i]) {
    if (--a.detour[i] && (a.wayX[i] - x) ** 2 + (a.wayZ[i] - z) ** 2 > 0.12) return true;
    a.detour[i] = 0;
    reset(a, i, t);
  }
  if (!a.progress[i]) {
    reset(a, i, t);
    return false;
  }
  if ((t + i) % 9 !== 0) return false;
  // Beyond the flow field a man can pace to and fro past a corner for ever. There only real ground counts.
  const far = (q[0] - x) ** 2 + (q[2] - z) ** 2 > 961;
  if ((a.anchorX[i] - x) ** 2 + (a.anchorY[i] - y) ** 2 + (a.anchorZ[i] - z) ** 2 > (far ? 6.8 : 0.64)) {
    reset(a, i, t);
    a.attempt[i] = 0;
    return false;
  }
  if (t - a.progress[i] < (far ? 48 : 37) || g.crowd.probes >= 4) return false;
  g.crowd.probes++;
  reset(a, i, t);
  const dx = q[0] - x,
    dz = q[2] - z,
    d = Math.max(0.1, Math.hypot(dx, dz));
  if (!g.crowd.replanned && w.boxes.length && (a.boss[i] || far || a.attempt[i] >= 1) && d > 4) {
    g.crowd.replanned = true;
    // The map of the level knows the way at once. What has changed since is only found by feeling along the walls.
    const path = g.land && (far || a.attempt[i] % 4) && a.jam[i] < 32 ? mapped(g, i, x, y, z, q) : g.crowd.detour.find(w, x, y, z, q, g.land ? 260 : 900);
    if (path) {
      a.paths.set(i, path);
      a.detour[i] = path.length * 9;
      a.wayX[i] = path[path[0]];
      a.wayZ[i] = path[path[0] + 1];
      a.jam[i] = 0;
      counter(s, 'sim/replan');
      return true;
    }
  }
  // Trace a long wall to its nearest end rather than oscillate along
  // a short detour and repeatedly return to the same blocked cell.
  if (d > 8 && a.jam[i]) {
    const hit = w.ray(x, y + 1, z, dx / d, 0, dz / d, 2);
    if (hit >= 0) {
      const box = w.boxes[hit],
        panel = box.panel;
      const offset = (x - panel.center[0]) * box.c - (z - panel.center[2]) * box.s;
      let turn = offset === 0 ? (i % 2 ? 1 : -1) : Math.sign(offset);
      if (a.attempt[i] % 3 === 2) turn *= -1;
      const length = Math.max(2, Math.min(18, panel.half[0] - Math.abs(offset) + 1.3));
      const X = x + turn * box.c * 0.55,
        Z = z - turn * box.s * 0.55,
        H = w.groundHeight(X, Z, y + 0.39);
      if (Math.abs(H - y) <= 0.5 && !w.blocked(X, H, Z, 0.28, 1.66)) {
        a.wayX[i] = x + turn * box.c * length + w.normal[0] * 0.2;
        a.wayZ[i] = z - turn * box.s * length + w.normal[2] * 0.2;
        a.detour[i] = Math.min(240, Math.round(23 * length));
        a.attempt[i]++;
        counter(s, 'sim/edge');
        counter(s, 'sim/flank');
        return true;
      }
    }
  }
  const side = (b.look[i] + (a.attempt[i] >> 1)) & 1 ? 1 : -1;
  let score = -Infinity;
  for (let j = 0; j < directions.length; j++) {
    const u = directions[j][0],
      v = directions[j][1];
    let h = y;
    for (let n = 1; n <= 10; n++) {
      const X = x + u * n * 0.32,
        Z = z + v * n * 0.32,
        H = w.groundHeight(X, Z, h + 0.39);
      if (H > h + 0.39 || H < h - 0.55 || w.blocked(X, H, Z, 0.28, 1.66)) break;
      h = H;
      if (n < 4) continue;
      const rank =
        (u * dx + v * dz) / d +
        ((side * (u * dz - v * dx)) / d) * 0.83 +
        n * 0.11 -
        Math.abs(q[1] - h) * 0.12 -
        (b.count > ACTIVE ? Math.min(g.crowd.density[g.crowd.cell(X, Z)], 3) * 0.22 : 0);
      if (rank > score) {
        score = rank;
        a.wayX[i] = X;
        a.wayZ[i] = Z;
      }
    }
  }
  a.attempt[i]++;
  if (score === -Infinity || a.attempt[i] % 4 === 0) {
    // Cover the entrance and look for a new approach. Never retire a
    // mission actor or turn a live enemy into a completed clear objective.
    a.sentry[i] = 45 + (b.look[i] % 46);
    counter(s, 'sim/sentry');
    return false;
  }
  a.detour[i] = 66;
  counter(s, 'sim/flank');
  return true;
}

// Avoid pushing a partner off a step or out of a revive. Walkers may pass
// through each other in a one-person doorway when no side space is free.
export function separate(g: Game) {
  const s = g.s,
    a = s.army,
    b = a.view,
    w = g.world;
  for (let j = 0; j < s.players.length; j++) {
    const p = s.players[j],
      q = p.position;
    if (
      !p.health ||
      p.vehicle !== null ||
      p.deck !== undefined ||
      p.swimming ||
      p.stance === 'mantle' ||
      p.stance === 'air'
    )
      continue;
    for (let k = 0; k < j; k++) {
      const other = s.players[k],
        r = other.position;
      if (!other.health || other.vehicle !== null || Math.abs(r[1] - q[1]) > 0.52) continue;
      const dx = q[0] - r[0],
        dz = q[2] - r[2],
        d = Math.sqrt(dx * dx + dz * dz);
      if (d >= 0.58) continue;
      const step = Math.min(0.1, (0.59 - d) * 0.5);
      const x = q[0] + (d > 0.001 ? dx / d : Math.cos(p.yaw)) * step,
        z = q[2] + (d > 0.001 ? dz / d : -Math.sin(p.yaw)) * step;
      const y = w.groundHeight(x, z, q[1] + 0.32);
      if (Math.abs(y - q[1]) < 0.32 && !w.blocked(x, y, z, 0.31, 1.75)) {
        q[0] = x;
        q[2] = z;
      }
    }
    for (let n = 0; n < g.crowd.count; n++) {
      const i = g.crowd.index[n];
      if (
        !a.hp[i] ||
        a.passive[i] ||
        a.climb[i] ||
        b.engine[i] ||
        b.unit[i] === unit.dog ||
        Math.abs(b.y[i] - q[1]) > 0.85
      )
        continue;
      const dx = b.x[i] - q[0],
        dz = b.z[i] - q[2],
        d2 = dx * dx + dz * dz;
      if (d2 >= 0.65 * 0.65) continue;
      const d = Math.sqrt(d2),
        step = Math.min(0.15, 0.66 - d);
      const x = b.x[i] + (d > 0.001 ? dx / d : -Math.sin(p.yaw)) * step,
        z = b.z[i] + (d > 0.001 ? dz / d : -Math.cos(p.yaw)) * step;
      const y = w.groundHeight(x, z, b.y[i] + 0.39);
      if (Math.abs(y - b.y[i]) < 0.4 && !w.blocked(x, y, z, 0.28, 1.66)) {
        b.x[i] = x;
        b.z[i] = z;
        b.y[i] = y;
      } else if (!a.wind[i] && !a.special[i]) b.anim[i] = anim.brace;
    }
  }
}
