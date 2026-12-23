import type { Game } from '../../../src/sim/index.ts';
import type { MissionContext, Objective } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

// Shared by missions 6 to 10. The only place that reaches past MissionContext. When hooks are given the world and a
// small saved memory, change these functions and nothing else. Marks live in the saved counters, so a checkpoint
// restores them and the hooks themselves stay stateless.

export const host = (ctx: MissionContext) => (ctx as unknown as { g: Game }).g;

/** Remembers the moment `key` happened, once. True the first time. */
export function mark(ctx: MissionContext, key: string): boolean {
  const c = host(ctx).s.counters;
  if (c[key] !== undefined) return false;
  c[key] = ctx.tick;
  return true;
}
/** Seconds since `key` was marked, or -1. */
export function since(ctx: MissionContext, key: string): number {
  const at = host(ctx).s.counters[key];
  return at === undefined ? -1 : (ctx.tick - at) / 30;
}
export function forget(ctx: MissionContext, key: string) {
  delete host(ctx).s.counters[key];
}

/** Visits living, hostile, ordinary soldiers. */
export function eachSoldier(ctx: MissionContext, visit: (i: number, x: number, y: number, z: number) => void) {
  const a = host(ctx).s.army, v = a.view;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.engine[i]) visit(i, v.x[i], v.y[i], v.z[i]);
}

/** Flat distance from the nearest standing player to a point. */
export function reach(ctx: MissionContext, at: Vec3): number {
  let best = Infinity;
  for (const p of ctx.players) if (p.health > 0) best = Math.min(best, Math.hypot(p.position[0] - at[0], p.position[2] - at[2]));
  return best;
}

/**
 * Movement refuses every step that starts inside a panel, so a vault or a falling plate can leave a player wedged for good.
 * After half a second in that state, set them down on the nearest clear floor. Remove once stepMovement can back out itself.
 */
export function unwedge(ctx: MissionContext) {
  const g = host(ctx), w = g.world, c = g.s.counters;
  for (const p of g.s.players) {
    const key = 'wedged/' + p.id, [x, y, z] = p.position;
    if (p.health <= 0 || p.vehicle !== null || p.stance === 'mantle' || !w.blocked(x, y, z, 0.3, 1.1)) { c[key] = 0; continue; }
    // Someone falling past a ledge touches it for a moment. Someone caught between two walls stays.
    if ((c[key] = (c[key] ?? 0) + 1) < (p.stance === 'air' ? 30 : 15)) continue;
    search: for (const r of [0.3, 0.6, 0.9, 1.3, 1.7]) for (let k = 0; k < 12; k++) {
      const X = x + Math.cos(k * 0.524) * r, Z = z + Math.sin(k * 0.524) * r, floor = w.groundHeight(X, Z, y + 0.6);
      if (Math.abs(floor - y) > 1.6 || w.blocked(X, floor, Z, 0.34, 1.75)) continue;
      p.position = [X, floor, Z];
      p.velocity = [0, 0, 0];
      c[key] = 0;
      break search;
    }
  }
}
/** Adds the safety net to every objective of a mission. */
export const guarded = (list: Objective[]): Objective[] => list.map((o) => ({ ...o, update(c) { unwedge(c); o.update?.(c); } }));
