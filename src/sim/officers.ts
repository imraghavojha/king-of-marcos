import type { Game } from './index.ts';
import { strength } from './army.ts';
import { unit as U } from './state.ts';

/** From this size on a group is a crowd. It has one officer for about 25 men, never fewer than one. */
const CROWD = 12,
  MEN = 25;
export const officersFor = (men: number) => (men < CROWD ? 0 : Math.max(1, Math.round(men / MEN)));
const RANKS = new Set<number>([U.levy, U.spearman, U.manAtArms, U.penitent, U.knight, U.crossbowman, U.longbowman]);
/** People who only watch. */
const SPECTATOR = 6;

/**
 * A crowd breaks when its officer falls, so a crowd without one can only be shot man by man.
 * Whoever has just been spawned is looked at together with the rest of his group, and if
 * there are too few officers, some of the new men become sergeants and standard-bearers.
 * `alone`: they came by themselves, and officers of others with the same name do not count.
 */
export function appoint(g: Game, first: number, count: number, alone = false) {
  const a = g.s.army,
    v = a.view,
    group = a.group[first],
    fresh = (i: number) => i >= first && i < first + count;
  let men = 0,
    officers = 0;
  for (let i = 0; i < v.count; i++) {
    // Men without a group name have nothing to do with each other.
    if (a.hp[i] <= 0 || a.group[i] !== group || ((alone || !group) && !fresh(i)) || v.pose[i] === SPECTATOR) continue;
    men++;
    if (v.unit[i] === U.sergeant || v.unit[i] === U.bearer) officers++;
  }
  const missing = officersFor(men) - officers,
    fit: number[] = [];
  if (missing <= 0) return;
  for (let i = first; i < first + count; i++) if (RANKS.has(v.unit[i]) && !a.boss[i] && !v.engine[i] && v.pose[i] !== SPECTATOR) fit.push(i);
  for (let n = 0; n < Math.min(missing, fit.length); n++) {
    // Spread out, so that each has his own men around him.
    const i = fit[Math.floor(((n + 0.5) * fit.length) / Math.min(missing, fit.length))],
      rank = (officers + n) % 2 ? U.bearer : U.sergeant;
    v.unit[i] = rank;
    v.shield[i] = 0;
    v.flags[i] &= ~1;
    a.hp[i] = a.max[i] = strength[rank];
    a.morale[i] = 62;
  }
}
