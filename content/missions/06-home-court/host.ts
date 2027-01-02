import { wound } from '../../../src/sim/combat.ts';
import type { Game } from '../../../src/sim/index.ts';
import type { MissionContext } from '../../../src/sim/mission.ts';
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
/** Who has used it, if he is still on his feet: the game's own answer (`usedBy`), as the player. Not the nearest one and not whoever has the key down. */
export const user = (c: MissionContext, prop: string) => c.players.find((p) => p.id === c.usedBy(prop) && p.health > 0);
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
