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
export function forget(ctx: MissionContext, key: string) {
  delete host(ctx).s.counters[key];
}

/** Visits living, hostile, ordinary soldiers. */
export function eachSoldier(ctx: MissionContext, visit: (i: number, x: number, y: number, z: number) => void) {
  const a = host(ctx).s.army, v = a.view;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.engine[i]) visit(i, v.x[i], v.y[i], v.z[i]);
}

/**
 * Whoever one of these pieces goes through while it moves does not live. The engine asks that for players only: soldiers stayed inside, and were put down
 * beside it seconds later, up to eleven metres away. Whoever stands on the piece itself rides on it. Every fourth tick, as for players.
 */
export function crushes(ctx: MissionContext, pieces: readonly string[], push: Vec3) {
  const g = host(ctx), course = g.world.course;
  if (!course || ctx.tick % 4) return;
  const was = course.now, ids = pieces.map((id) => course.piece(id)), hit: number[] = [];
  course.now = g.s.time;
  if (ids.some((i) => course.moving(i))) eachSoldier(ctx, (i, x, y, z) => {
    if (!(course.overlap(x, y, z, 0.28, 1.6) > 0.12) || !ids.includes(course.found) || !course.moving(course.found)) return;
    if (!ids.includes(course.under([x, y, z], course.now))) hit.push(i);
  });
  course.now = was;
  for (const i of hit) wound(g, i, g.s.army.boss[i] ? 200 : g.s.army.hp[i], push, 'crush');
}

/** Flat distance from the nearest standing player to a point. */
export function reach(ctx: MissionContext, at: Vec3): number {
  let best = Infinity;
  for (const p of ctx.players) if (p.health > 0) best = Math.min(best, Math.hypot(p.position[0] - at[0], p.position[2] - at[2]));
  return best;
}
