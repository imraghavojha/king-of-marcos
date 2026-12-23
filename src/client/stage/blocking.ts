import { BOSSES } from '../../shared/look.ts';
import { UNITS } from '../../shared/constants.ts';
import type { ClientContext } from '../core/context.ts';
import type { Snapshot } from '../../shared/types.ts';

// An army renderer can omit a non-combat slot when it yields the part.
// Both renderers must make the same decision for the very same snapshot.
const claims = new WeakMap<Snapshot, Set<number>>();
const active = new WeakSet<ClientContext>();
export function allowStageRoles(ctx: ClientContext) {
  active.add(ctx);
}
export function yieldStageRole(ctx: ClientContext, i: number): boolean {
  const s = ctx.snapshot;
  if (!s || !active.has(ctx) || ctx.level?.mission.id !== '03-dine-in') return false;
  const a = s.soldiers;
  if (a.unit[i] !== UNITS.indexOf('boss')) return false;
  const speaker = BOSSES[(a.look[i] & 1023) % BOSSES.length];
  if (speaker !== 'quartermaster' || (s.bossPhase !== 'supper' && s.bossPhase !== 'audience')) return false;
  let ids = claims.get(s);
  if (!ids) claims.set(s, (ids = new Set()));
  ids.add(a.id[i]);
  return true;
}
export function staged(s: Snapshot, i: number) {
  return claims.get(s)?.has(s.soldiers.id[i]) ?? false;
}
