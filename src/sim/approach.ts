import type { Game } from './index.ts';
import type { Vec3 } from '../shared/types.ts';
import { dist } from './state.ts';

// Point to a walkable turn on a blocked opening approach. The UI sees an
// intermediate marker. The mission still evaluates the original destination.
export function approach(g: Game) {
  const s = g.s,
    m = g.mission,
    status = s.objective;
  if (!status?.target || s.players.length !== 1) return status;
  const o = m.objectives[s.step];
  // The lowered-weapon procession also uses a moving objective. When a
  // wall cuts across the line, lead the player around its end.
  const escort = s.weaponsLowered && o?.kind === 'script';
  if (s.step !== 0 && !escort) return status;
  if (s.approach.markerState?.id !== status.id && s.approach.marker) {
    s.approach.marker = null;
    s.approach.pressing = 0;
  }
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
  if (a.marker && (dist(a.marker, p.position) < (escort ? 1.2 : 0.5) || a.until < s.time)) {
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
  if (!escort && !w.covered(x, y + 0.8, z, goal[0], goal[1] + 0.8, goal[2])) {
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
      h = w.groundHeight(u, v, y + 0.41);
    // Do not cut a corner diagonally just because the shoulders can see
    // over the obstacle. The feet still have to follow the first bend.
    if (escort && Math.abs(u - x) > 0.05 && Math.abs(v - z) > 0.05) break;
    if (Math.abs(h - y) > 0.55 || w.covered(x, y + 0.8, z, u, h + 0.8, v)) break;
    point = [u, h, v];
  }
  if (!point || (!escort && dist(point, p.position) < 1)) return status;
  // The handoff radius must leave room for the player's shoulders at
  // the corner. A stopped procession waits while its escort takes the turn.
  if (escort) {
    const dx = point[0] - x,
      dz = point[2] - z,
      d = Math.hypot(dx, dz);
    const X = point[0] + (dx * 1.15) / d,
      Z = point[2] + (dz * 1.15) / d,
      h = w.groundHeight(X, Z, y + 0.41);
    if (Math.abs(h - y) < 0.55 && !w.blocked(X, h, Z, 0.31, 1.75) && !w.covered(x, y + 0.8, z, X, h + 0.8, Z))
      point = [X, h, Z];
  }
  a.until = s.time + 240;
  a.marker = point;
  a.markerState = { ...status, target: point };
  return a.markerState;
}
