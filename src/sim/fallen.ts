import { ANIMS, UNITS } from '../shared/constants.ts';
import type { PlayerState, UnitId } from '../shared/types.ts';
import type { Game } from './index.ts';

// Who of the fallen still has rounds on him. On its own, so that both salvage.ts, which hands them out, and crew.ts, where a friend points them out, can ask.

/** Nobody carries rounds in a collar or under a robe with a censer. */
export const NONE = new Set<UnitId>(['dog', 'boss', 'cavalry']), DEATH = ANIMS.indexOf('death');
/** Whether rounds are counted here at all, and a fight is on. */
export const counts = (g: Game) => ((g.mission.supplies && g.mission.supplies !== 'full') || g.mission.id === '04-new-year') && !g.s.weaponsLowered && !g.s.openingHold;
/** Has the man in this slot something that nobody has taken yet? */
export function loaded(g: Game, n: number) {
  const a = g.s.army, v = a.view;
  return a.hp[n] <= 0 && !!a.fallen[n] && a.searched[n] !== a.fallen[n] && v.anim[n] === DEATH && !NONE.has(UNITS[v.unit[n]]);
}
/** A fallen man with rounds on him whom this player sees, no further than this. For the friend who points him out (crew.ts). */
export function lies(g: Game, p: PlayerState, reach: number) {
  const { army: a } = g.s, v = a.view, [x, y, z] = p.position;
  if (counts(g)) for (let n = 0; n < v.count; n++)
    if (loaded(g, n) && Math.abs(v.y[n] - y) < 1.2 && Math.hypot(v.x[n] - x, v.z[n] - z) < reach && !g.world.covered(x, y + 1.55, z, v.x[n], v.y[n] + 0.3, v.z[n])) return true;
  return false;
}
