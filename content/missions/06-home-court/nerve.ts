import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import { host, mark } from './host.ts';

/**
 * Who has gone down, and where, for as long as this game runs. It lives outside the saved state on purpose: a checkpoint
 * takes the party back in time, and the men who beat them should not be sent again.
 */
const falls = new WeakMap<object, { at: Set<string>; count: number; down: Set<number> }>();
const record = (c: MissionContext) => {
  const g = host(c);
  let r = falls.get(g);
  if (!r) falls.set(g, (r = { at: new Set(), count: 0, down: new Set() }));
  return r;
};
/** Call it every tick from a mission that uses `extra`. */
export function watch(c: MissionContext) {
  const r = record(c);
  for (const p of c.players) {
    if (p.health > 0) r.down.delete(p.id);
    else if (!r.down.has(p.id)) { r.down.add(p.id); r.count++; r.at.add(c.id); }
  }
}
/** True while nobody has gone down in this objective, and the party has not been struggling all along. */
export const steady = (c: MissionContext) => { const r = record(c); return !r.at.has(c.id) && r.count < 3 * Math.max(1, c.players.length); };

/** Somebody is on their feet. A checkpoint must never be taken while the whole party is on the floor. */
export const upright = (c: MissionContext) => c.players.some((p) => p.health > 0);

/** Reinforcements that only come for a party that is still on its feet. Decided once, at the given second. */
export function extra(c: MissionContext, at: number, ...actions: Action[]) {
  if (c.elapsed < at || !mark(c, 'extra/' + c.id + '/' + at) || !steady(c)) return;
  for (const a of actions) c.act(a);
}
