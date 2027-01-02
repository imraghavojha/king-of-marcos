import type { Game } from './index.ts';
import type { Army } from './state.ts';
import { anim, unit, counter, ACTIVE } from './state.ts';
import { outside } from './continuity.ts';
import { hold, HOLD } from './nerve.ts';
import type { Vec3 } from '../shared/types.ts';
import { fit } from '../shared/stride.ts';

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
const RAIL = 3, /** Ticks he waits there for whoever stands in front of him. Four of the drum of 6 stood in a door, each waiting for the next one, and for good. */ QUEUES = 90;
/**
 * A man who gains no ground, at an angled door or on a half-turn stair, walks a few squares exactly
 * from centre to centre. Land.passes() has tried that line. Whoever stands on it is waited for.
 * True while this moves him.
 */
function ride(g: Game, i: number) {
  const a = g.s.army,
    b = a.view,
    c = g.crowd,
    { land, world: w } = g,
    x = b.x[i],
    y = b.y[i],
    z = b.z[i],
    k = c.near[i],
    near = c.flows[k].field;
  const start = !a.rail[i];
  if (start) {
    // The closest middle of a square he can get to in a straight line.
    let sq = -1,
      best = 1.3;
    for (let u = -1; u <= 1; u++)
      for (let v = -1; v <= 1; v++) {
        const j = land.at(x + u, y, z + v, 0.6);
        if (j < 0) continue;
        const r = Math.hypot(land.x[j] - x, land.z[j] - z);
        if (r >= best) continue;
        let free = true;
        for (let n = 1; n <= 4 && free; n++) {
          const X = x + ((land.x[j] - x) * n) / 4,
            Z = z + ((land.z[j] - z) * n) / 4;
          free = !w.blocked(X, Math.max(y, w.groundHeight(X, Z, y + 0.42)), Z, 0.1, 1.5);
        }
        if (!free) continue;
        best = r;
        sq = j;
      }
    if (sq < 0) {
      if (a.stalls[i] < 4) return false;
      const own = land.near([x, y, z], 1);
      a.stalls[i] = 0;
      if (own >= 0 && outside(g, x, y, z) && outside(g, ...land.point(own))) [b.x[i], b.y[i], b.z[i]] = land.point(own);
      // In plain sight he stands guard. Better than walking against a wall.
      else a.sentry[i] = 150;
      return false;
    }
    a.rail[i] = 7;
    a.railTo[i] = sq;
  }
  const field = near && near.cost[a.railTo[i]] >= 0 ? near : c.far(land, k, g.s.acts.wide[k] ?? -1);
  let to = a.railTo[i];
  if (!(field.cost[to] > 0) || land.y[to] > 1e5) {
    a.rail[i] = 0;
    return false;
  }
  let dx = land.x[to] - x,
    dz = land.z[to] - z,
    d = Math.hypot(dx, dz);
  if (d < 0.06) {
    a.railTo[i] = to = field.parent[to];
    if (!--a.rail[i]) return false;
    dx = land.x[to] - x;
    dz = land.z[to] - z;
    d = Math.hypot(dx, dz);
  }
  const step = Math.min(1, fit(RAIL) / 30 / Math.max(0.001, d)),
    X = x + dx * step,
    Z = z + dz * step,
    Y = w.groundHeight(X, Z, Math.max(y, Math.min(land.y[to], y + 0.5)) + 0.42);
  // The street map predates the course. A route through the fill of a ramp would
  // leave him inside concrete until freePosition put him metres away at its edge.
  // Drop that route before entering the piece and let ordinary steering take over.
  // Consecutive map squares can cut a corner even when both centres are
  // clear. Stop before entering solid scenery, but let someone already
  // caught in it get out. The higher sole keeps the stair tread below him.
  const sole = Math.max(y, Y);
  const enters = (r: number) => w.blocked(X, sole + 0.15, Z, r, 1.25, true) && !w.blocked(x, y + 0.15, z, r, 1.25, true);
  if (Math.abs(Y - y) > 0.9 || (w.course && w.course.overlap(X, sole, Z, 0.28, 1.66) > 0.03) || enters(0.22) || enters(0.02)) {
    a.rail[i] = 0;
    return false;
  }
  a.jam[i] = a.detour[i] = 0;
  a.paths.delete(i);
  b.yaw[i] = Math.atan2(-dx, -dz);
  for (let u = Math.floor(X) - 1; u <= Math.floor(X) + 1; u++)
    for (let v = Math.floor(Z) - 1; v <= Math.floor(Z) + 1; v++)
      for (let j = c.buckets[c.hash(u, v)], n = 12; j >= 0 && n--; j = c.links[j]) {
        if (j === i || Math.abs(b.y[j] - Y) > 1) continue;
        const r = (b.x[j] - X) ** 2 + (b.z[j] - Z) ** 2;
        // Only somebody in front of him, or two would wait for each other.
        const ahead = ((b.x[j] - x) * dx + (b.z[j] - z) * dz) / Math.max(0.001, d);
        // Of two on rails the lower number goes first when they start from one place or meet head on. Otherwise nobody walks through the man in front.
        if (r > 0.3 || ahead <= 0 || (a.rail[j] && j > i && (ahead < 0.15 || Math.cos(b.yaw[j] - b.yaw[i]) < 0))) continue;
        if (g.s.time - a.progress[i] > QUEUES) { a.rail[i] = 0; return false; }
        b.anim[i] = anim.idle;
        return true;
      }
  b.x[i] = X;
  b.y[i] = Y;
  b.z[i] = Z;
  b.anim[i] = anim.walk;
  b.phase[i] = (b.phase[i] + 0.04) % 1;
  return true;
}
/** He is not stuck, he is taking the wall down. */
const breaks = (g: Game, i: number) => {
  const u = g.s.army.view.unit[i];
  return u === unit.engineer || u === unit.sapper || (g.s.army.view.flags[i] >> 5 === 4 && u === unit.levy) || g.mission.contingent === 'guild';
};
/** Every step he tries is refused, but there is room somewhere. The way there that leads most towards his goal. */
function opening(g: Game, i: number, dx: number, dz: number) {
  const a = g.s.army,
    b = a.view,
    w = g.world,
    x = b.x[i],
    y = b.y[i],
    z = b.z[i];
  let best = -Infinity;
  for (let j = 0; j < directions.length; j++) {
    const [u, v] = directions[j];
    let free = 0;
    for (const r of [0.08, 0.3, 0.6, 0.9]) {
      const X = x + u * r,
        Z = z + v * r,
        H = w.groundHeight(X, Z, y + 0.42);
      if (Math.abs(H - y) > 0.5 || w.blocked(X, Math.max(y, H), Z, 0.28, 1.66)) break;
      free = r;
    }
    if (free < 0.3) continue;
    // Not always the same one, or he would come back to where he is.
    const rank = (u * dx + v * dz) / Math.max(0.1, Math.hypot(dx, dz)) + free * 0.5 + (((j * 5 + a.attempt[i] * 7) % 12) / 12) * Math.min(1.5, a.attempt[i] * 0.4);
    if (rank <= best) continue;
    best = rank;
    a.wayX[i] = x + u * free;
    a.wayZ[i] = z + v * free;
  }
  return best > -Infinity;
}
const WALK = anim.walk,
  RUN = anim.run;
/**
 * Nobody walks on the spot. Who gets nowhere for a second stops moving his legs, and a group that is stuck breaks up: one goes round at once, one kneels
 * and keeps his eyes on the enemy, one shouts. After two and a half he gives up, stands, and tries another way later. Who has given up three times in one place, unseen, is put back on the map.
 */
export function balk(g: Game) {
  const s = g.s,
    a = s.army,
    b = a.view;
  for (let i = 0; i < b.count; i++) {
    if (!(a.hp[i] > 0) || b.pose[i] || b.engine[i] || a.herd[i]) continue;
    const x = b.x[i],
      z = b.z[i];
    if ((x - a.treadX[i]) ** 2 + (z - a.treadZ[i]) ** 2 > 0.16) {
      a.treadX[i] = x;
      a.treadZ[i] = z;
      a.treadAt[i] = s.time;
      if (a.balked[i] && (x - a.balkX[i]) ** 2 + (z - a.balkZ[i]) ** 2 > 4) a.balked[i] = 0;
      continue;
    }
    // Whoever carries a shield before him walks as well, though it doesn't say so. Something is in his way if he does not get on.
    if (b.anim[i] !== WALK && b.anim[i] !== RUN && !(b.anim[i] === anim.shieldWall && a.jam[i] > 5)) {
      a.treadAt[i] = s.time;
      continue;
    }
    const late = s.time - a.treadAt[i];
    if (late < 30) continue;
    b.anim[i] = a.passive[i] ? anim.idle : b.shield[i] ? anim.shieldWall : anim.brace;
    // Distant ranks update their walk only once every eight ticks. Keep them
    // on the way round the wall instead of stopping to shout at a distant target.
    if (late === 30 && g.crowd.distance[i] <= 38 && !a.passive[i] && !a.hold[i] && !a.band[i] && !a.balked[i]) {
      const near = s.players[g.crowd.near[i]],
        role = (b.look[i] + i) % 3;
      if (role === 0) {
        // Another way, now.
        a.paths.delete(i);
        a.detour[i] = a.gap[i] = 0;
        a.attempt[i]++;
        a.jam[i] = Math.max(a.jam[i], 20);
      } else if (near && near.health > 0 && Math.hypot(near.position[0] - x, near.position[2] - z) > 5) {
        a.sourceX[i] = near.position[0];
        a.sourceZ[i] = near.position[2];
        hold(g, i, role === 1 ? HOLD.low : HOLD.shout, role === 1 ? 45 : 26);
      }
      counter(s, 'sim/breaksUp');
    }
    if (late < 75 || a.passive[i] || breaks(g, i)) continue;
    a.treadAt[i] = s.time;
    a.paths.delete(i);
    a.detour[i] = a.gap[i] = a.rail[i] = 0;
    a.attempt[i]++;
    if (!a.balked[i]) {
      a.balkX[i] = x;
      a.balkZ[i] = z;
    }
    if (a.balked[i] < 255) a.balked[i]++;
    counter(s, 'sim/balked');
    const k = g.crowd.near[i],
      p = s.players[k],
      up = p ? p.position[1] - b.y[i] : 0;
    // He is right under or over a player and there is no way up or down. From further off he can at least throw something.
    if (p && Math.abs(up) > 1.1 && Math.hypot(p.position[0] - x, p.position[2] - z) < 5) a.aloof[i] = s.time + 260;
    else if (b.look[i] % 3 === 0 && !a.balked[i]) hold(g, i, HOLD.shout, 24);
    else a.sentry[i] = a.balked[i] > 2 ? 200 : 45 + (b.look[i] % 60);
    if (a.balked[i] === 3) counter(s, 'sim/stuck');
    if (a.balked[i] < 3 || !outside(g, x, b.y[i], z)) continue;
    const own = g.land ? g.land.near([x, b.y[i], z], 4) : -1;
    if (own === undefined || own < 0) continue;
    const to = g.land!.point(own);
    if (!outside(g, ...to) || g.world.blocked(to[0], to[1], to[2], 0.28, 1.6)) continue;
    [b.x[i], b.y[i], b.z[i]] = to;
    a.balked[i] = 0;
  }
}
/** He keeps four to eight metres away from somebody he cannot get to. True while he is on his way there. */
export function backOff(g: Game, i: number, q: Vec3, d: number) {
  if (d > 8) return false;
  const a = g.s.army,
    b = a.view,
    w = g.world;
  // Far enough to see him over the edge he stands behind.
  if (d > 3.6 && !w.covered(b.x[i], b.y[i] + 1.7, b.z[i], q[0], q[1] + 1.1, q[2])) return false;
  const away = d > 0.3 ? Math.atan2(b.x[i] - q[0], b.z[i] - q[2]) : i * 2.4;
  for (const turn of [0, 0.7, -0.7, 1.4, -1.4]) {
    const X = b.x[i] + Math.sin(away + turn) * 0.06,
      Z = b.z[i] + Math.cos(away + turn) * 0.06,
      Y = w.groundHeight(X, Z, b.y[i] + 0.42);
    if (Math.abs(Y - b.y[i]) > 0.42 || w.blocked(X, Y, Z, 0.28, 1.66)) continue;
    b.x[i] = X;
    b.y[i] = Y;
    b.z[i] = Z;
    // Backwards, with his eyes on him.
    b.yaw[i] = Math.atan2(b.x[i] - q[0], b.z[i] - q[2]);
    b.anim[i] = WALK;
    b.phase[i] = (b.phase[i] + 0.03) % 1;
    return true;
  }
  return false;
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
  if (g.land && !(b.flags[i] & 8)) {
    if (a.rail[i] && ride(g, i)) return true;
    // Sliding along a door frame looks like walking. Only ground he has covered counts.
    if (!a.progress[i] || (a.anchorX[i] - x) ** 2 + (a.anchorZ[i] - z) ** 2 + (a.anchorY[i] - y) ** 2 > 0.64) {
      reset(a, i, t);
      a.stalls[i] = 0;
    }
    // In turns with the search below, which knows about cars and wreckage that no map shows.
    if ((t - a.progress[i] > 28 || a.jam[i] > 16) && a.stalls[i] % 3 < 2) {
      a.stalls[i]++;
      reset(a, i, t);
      if (ride(g, i)) return true;
    }
    if (Math.abs(q[1] - y) > 2.2) {
      // Another storey and further away than the near field reaches: down the stairs, not towards the wall he is behind.
      const k = g.crowd.near[i],
        sq = g.land.at(x, y, z, 0.91);
      if (sq >= 0 && !(g.crowd.flows[k].field && g.crowd.flows[k].cost[sq] >= 0)) {
        const wide = g.crowd.far(g.land, k, s.acts.wide[k] ?? -1);
        if (wide.cost[sq] > 1) {
          const next = wide.parent[sq];
          a.wayX[i] = g.land.x[next];
          a.wayZ[i] = g.land.z[next];
          a.detour[i] = 0;
          return true;
        }
      }
    }
  }
  // Only after everything else had its chance, and not for those who are breaking through.
  if (a.jam[i] && t - a.treadAt[i] > 45 && (t + i) % 12 === 0 && !breaks(g, i) && opening(g, i, q[0] - x, q[2] - z)) {
    a.paths.delete(i);
    a.detour[i] = 14;
    a.attempt[i]++;
    counter(s, 'sim/opening');
    return true;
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
  // This was the turn of the search. Next time the rails again, and at some point he gives up and stands guard.
  if (a.stalls[i] % 3 === 2) a.stalls[i]++;
  const dx = q[0] - x,
    dz = q[2] - z,
    d = Math.max(0.1, Math.hypot(dx, dz));
  if (!g.crowd.replanned && w.boxes.length && (a.boss[i] || far || a.attempt[i] >= 1) && d > 4) {
    g.crowd.replanned = true;
    // The map of the level knows the way at once. What has changed since is only found by feeling along the walls.
    const path = g.land && (far || a.attempt[i] % 4) && a.jam[i] < 32 ? mapped(g, i, x, y, z, q) : g.crowd.detour.find(w, x, y, z, q, g.land ? 260 : 900);
    if (path) {
      // Counted here too. Otherwise the same useless way would be found again and again.
      a.attempt[i]++;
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
        H = w.groundHeight(X, Z, y + 0.41);
      if (Math.abs(H - y) <= 0.5 && !w.blocked(X, H, Z, 0.28, 1.66) && !w.blocked(x + turn * box.c * 0.1, y, z - turn * box.s * 0.1, 0.28, 1.66)) {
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
    // An edge right in front of him counts too, not only one a step away.
    if (w.blocked(x + u * 0.1, Math.max(y, w.groundHeight(x + u * 0.1, z + v * 0.1, y + 0.41)), z + v * 0.1, 0.28, 1.66)) continue;
    for (let n = 1; n <= 10; n++) {
      const X = x + u * n * 0.32,
        Z = z + v * n * 0.32,
        H = w.groundHeight(X, Z, h + 0.41);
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

/** Soldiers make room for civilians as well as players. Only someone standing
 * under their own weight needs a place here. The carrier already has one. */
export function separate(g: Game) {
  const s = g.s;
  for (const h of s.people) {
    if (h.mode === 'wait' && (h.kind === 'student' || h.kind === 'neighbour') && h.health !== 0 && !h.hang && h.grip === undefined)
      around(g, h.position, 0, true);
  }
  for (const p of s.players) {
    if (!p.health || p.vehicle !== null || p.deck !== undefined || p.swimming || p.stance === 'mantle' || p.stance === 'air') continue;
    around(g, p.position, p.yaw, false);
  }
}

// The nearest way out can point straight into a workbench. Try either
// shoulder along it before bracing against it.
const SIDES = [0, 0.8, -0.8, 1.45, -1.45];
function around(g: Game, q: Vec3, yaw: number, waiting: boolean) {
  const a = g.s.army, b = a.view, w = g.world, radius = waiting ? 0.52 : 0.65;
  for (let n = 0; n < g.crowd.count; n++) {
    const i = g.crowd.index[n];
    if (waiting && g.crowd.distance[i] > 14) break;
    if (
      !a.hp[i] ||
      a.passive[i] ||
      a.climb[i] ||
      (waiting && (a.thrown[i] || a.deck[i] || (b.flags[i] & 8))) ||
      b.engine[i] ||
      b.unit[i] === unit.dog ||
      Math.abs(b.y[i] - q[1]) > 0.85
    )
      continue;
    const dx = b.x[i] - q[0],
      dz = b.z[i] - q[2],
      d2 = dx * dx + dz * dz;
    if (d2 >= radius * radius) continue;
    const d = Math.sqrt(d2),
      step = Math.min(waiting ? 0.09 : 0.15, radius + 0.01 - d);
    const ux = d > 0.001 ? dx / d : -Math.sin(yaw), uz = d > 0.001 ? dz / d : -Math.cos(yaw);
    let moved = false;
    for (let k = 0; k < (waiting ? SIDES.length : 1); k++) {
      const angle = SIDES[k], cos = Math.cos(angle), sin = Math.sin(angle);
      const x = b.x[i] + (ux * cos + uz * sin) * step, z = b.z[i] + (uz * cos - ux * sin) * step;
      const y = w.groundHeight(x, z, b.y[i] + 0.41);
      if (Math.abs(y - b.y[i]) >= 0.4 || w.blocked(x, y, z, 0.28, 1.66)) continue;
      b.x[i] = x;
      b.z[i] = z;
      b.y[i] = y;
      moved = true;
      break;
    }
    if (!moved && !a.wind[i] && !a.special[i]) b.anim[i] = anim.brace;
  }
}
