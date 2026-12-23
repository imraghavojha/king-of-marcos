import type { Game } from './index.ts';
import type { PlayerState, Vec3 } from '../shared/types.ts';
import { TICK_DT as dt } from '../shared/constants.ts';
import { anim as A, counter } from './state.ts';

// More than one way to a player. Flankers get a route that avoids the last stretch
// of everybody else's. Men who would have to walk round a building take a window.

export interface Ways {
  /** Where the player stood when this was worked out. */
  goal: Vec3;
  /** The stretch flankers may not use. */
  shut: [number, number] | null;
  /** Panels of closed windows and doors near the player. */
  gaps: number[];
}
const EVERY = 45,
  LAST = 6;

export function waysTick(g: Game) {
  const s = g.s,
    c = g.crowd,
    w = g.world,
    b = s.army.view;
  if (!w.boxes.length) return;
  for (let k = 0; k < s.players.length; k++) {
    const p = s.players[k],
      q = p.position;
    if ((s.time + k * 11) % EVERY || !p.health) continue;
    const ways: Ways = (s.ways[p.id] = { goal: [q[0], q[1], q[2]], shut: null, gaps: [] });
    const flow = c.flows[k];
    let looked = 0;
    for (let n = 0; n < c.count && looked < 6; n++) {
      const i = c.index[n],
        d = c.distance[i];
      if (d > 26) break;
      if (d < 9 || c.near[i] !== k || !s.army.hp[i]) continue;
      looked++;
      flow.update(w, ...q);
      let m = flow.next(b.x[i], b.z[i], w, b.y[i]);
      if (m < 0) continue;
      while (flow.cost[m] > LAST) m = flow.parent[m];
      ways.shut = [flow.tx(m), flow.tz(m)];
      break;
    }
    if (!looked) continue;
    const found: [number, number][] = [];
    for (const j of w.around(q[0], q[2], 9)) {
      const { panel, owner } = w.boxes[j];
      if ((panel.kind !== 'window' && panel.kind !== 'door') || owner !== j || !(w.hp[j] > 0) || panel.furnishing) continue;
      const o = panel.center;
      if (Math.abs(o[1] - q[1] - 1.2) > 1.7) continue;
      const d = Math.hypot(o[0] - q[0], o[2] - q[2]);
      if (d < 9) found.push([d, j]);
    }
    found.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    ways.gaps = found.slice(0, 8).map((f) => f[1]);
  }
}

/** The next step of a way round, or -1 if there is none worth taking. */
export function flank(g: Game, i: number, k: number, p: PlayerState, direct: number) {
  const ways = g.s.ways[p.id];
  if (!ways?.shut) return -1;
  const b = g.s.army.view,
    f = g.crowd.flanks[k];
  f.avoid(ways.shut[0], ways.shut[1], 2.1);
  f.update(g.world, ...ways.goal);
  const cost = f.distance(b.x[i], b.y[i], b.z[i]);
  if (cost < 3 || (direct >= 0 && cost > direct * 2.5 + 16)) return -1;
  return f.next(b.x[i], b.z[i], g.world, b.y[i]);
}

/** Goes to a closed window or door, breaks it and steps through. True while it has him. */
export function breakIn(g: Game, i: number, p: PlayerState, direct: number, out: { x: number; z: number; pace: number }) {
  const s = g.s,
    a = s.army,
    b = a.view,
    w = g.world,
    x = b.x[i],
    y = b.y[i],
    z = b.z[i],
    q = p.position;
  if (!a.gap[i]) {
    if ((s.time + i) % 15) return false;
    const gaps = s.ways[p.id]?.gaps;
    if (!gaps?.length) return false;
    let best = direct < 0 ? 26 : (direct - 3) / 1.6;
    for (const j of gaps) {
      if (!(w.hp[j] > 0)) continue;
      const c = w.boxes[j].panel.center,
        d = Math.hypot(c[0] - x, c[2] - z) + Math.hypot(c[0] - q[0], c[2] - q[2]);
      // From outside only, on the same storey, and with nothing else in between.
      if (d >= best || c[1] - y > 2.3 || c[1] < y || w.covered(x, y + 1.2, z, c[0], Math.max(y + 1.2, c[1]), c[2], j)) continue;
      best = d;
      const box = w.boxes[j];
      a.gap[i] = (x - c[0]) * box.s + (z - c[2]) * box.c > 0 ? -(j + 1) : j + 1;
    }
    if (!a.gap[i]) return false;
    a.gapTicks[i] = 200;
  }
  const j = Math.abs(a.gap[i]) - 1,
    c = w.boxes[j].panel.center;
  if (!--a.gapTicks[i]) {
    a.gap[i] = 0;
    return false;
  }
  const box = w.boxes[j],
    side = (x - c[0]) * box.s + (z - c[2]) * box.c,
    inward = Math.sign(a.gap[i]);
  if (w.hp[j] > 0) {
    out.x = c[0] - x;
    out.z = c[2] - z;
    out.pace = 4;
    const reach = Math.abs((x - c[0]) * box.c - (z - c[2]) * box.s) - box.panel.half[0];
    if (Math.abs(side) > 1 || reach > 0.4) return true;
    out.pace = 0;
    b.yaw[i] = Math.atan2(-inward * box.s, -inward * box.c);
    b.anim[i] = A.attackHigh;
    b.phase[i] = (b.phase[i] + dt * 1.9) % 1;
    if ((s.time + i) % 16 === 0) {
      w.damage(g, j, 48, [inward * box.s * 5, 1, inward * box.c * 5], [c[0], Math.min(c[1], y + 1.5), c[2]]);
      if (!(w.hp[j] > 0)) {
        counter(s, 'ways/broken');
        a.gapTicks[i] = 60;
      }
    }
    return true;
  }
  // Through it, and a step into the room before he looks for the player again.
  if (inward * side > 0.7) {
    a.gap[i] = 0;
    return false;
  }
  out.x = c[0] + inward * box.s * 1.3 - x;
  out.z = c[2] + inward * box.c * 1.3 - z;
  out.pace = 3;
  return true;
}
