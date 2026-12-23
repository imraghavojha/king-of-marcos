import type { Game } from './index.ts';
import type { Vec3 } from '../shared/types.ts';
import { dist } from './state.ts';

// Point to a walkable turn on a blocked opening approach. The UI sees an
// intermediate marker. The mission still evaluates the original destination.
export function approach(g: Game) {
  const s = g.s,
    m = g.mission,
    status = s.objective;
  if (s.step !== 0 || !status?.target || s.players.length !== 1) return status;
  const o = m.objectives[0];
  if (!o?.area || s.duel || o.phases?.length || o.vehicle || o.kind === 'stealth' || o.kind === 'boss') return status;
  const p = s.players[0],
    f = s.kit[0].frame,
    a = s.approach,
    w = g.world;
  if (
    !p.health ||
    p.vehicle !== null ||
    p.swimming ||
    p.motion?.action === 'ladder' ||
    dist(status.target, p.position) < 4
  ) {
    a.marker = null;
    a.pressing = 0;
    return status;
  }
  if (a.marker && (dist(a.marker, p.position) < 0.5 || a.until < s.time)) {
    a.marker = null;
    if (a.until >= s.time && a.ladder) a.pressing = 90;
  }
  if (a.marker && a.markerState) {
    a.markerState.progress = status.progress;
    return a.markerState;
  }
  if (a.pressing < 90 && (Math.hypot(f.moveX, f.moveY) < 0.5 || dist(a.origin, p.position) > 0.64)) {
    a.origin[0] = p.position[0];
    a.origin[1] = p.position[1];
    a.origin[2] = p.position[2];
    a.pressing = 0;
    return status;
  }
  if (++a.pressing < 90 || g.crowd.replanned) return status;
  a.pressing = 0;
  const [x, y, z] = p.position;
  let goal = status.target;
  if (goal[1] - y > 2 && m.ladders) {
    let best = Infinity;
    for (let i = 0; i < m.ladders.length; i++) {
      const l = m.ladders[i];
      if (w.ladderState[i] || Math.abs(l.foot[1] - y) > 2 || Math.abs(l.foot[1] + l.height - status.target[1]) > 2)
        continue;
      const cost = dist(l.foot, status.target) + dist(l.foot, p.position);
      if (cost < best) {
        best = cost;
        goal = l.foot;
      }
    }
  }
  a.ladder = goal !== status.target;
  if (!w.covered(x, y + 0.8, z, goal[0], goal[1] + 0.8, goal[2])) {
    if (!a.ladder || dist(goal, p.position) < 0.34) return status;
    a.marker = goal;
    a.until = s.time + 300;
    a.markerState = { ...status, target: goal };
    return a.markerState;
  }
  const path = g.crowd.detour.find(w, x, y, z, goal);
  if (!path) return status;
  let point: Vec3 | undefined;
  for (let i = path[0]; i > 0 && i >= path[0] - 12; i -= 2) {
    const u = path[i],
      v = path[i + 1],
      h = w.groundHeight(u, v, y + 0.39);
    if (Math.abs(h - y) > 0.55 || w.covered(x, y + 0.8, z, u, h + 0.8, v)) break;
    point = [u, h, v];
  }
  if (!point || dist(point, p.position) < 1) return status;
  a.until = s.time + 240;
  a.marker = point;
  a.markerState = { ...status, target: point };
  return a.markerState;
}
