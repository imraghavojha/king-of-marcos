import type { WeaponId } from './types.ts';
import { startingReserve, WEAPON_STATS } from './weapons.ts';

/**
 * How much lies about. `full` is how it always was: sixty spare rounds with a pistol, and nobody ever looked at the number.
 * `army`: a fight against many costs most of what one carries, and what lies off the way is worth the detour.
 * `lean`: a third of that, for the missions one gets through quietly.
 */
export type Supplies = 'full' | 'army' | 'lean';
/** In magazines: what he can carry for one gun besides what is in it, what comes with a gun one finds, and what is in a box for each of them. */
const PLAN = { army: { most: 2, found: 1, box: 1 }, lean: { most: 1, found: 0.4, box: 0.4 } } as const;
/** A crossbow holds one bolt, and nobody carries just one more. */
const some = (id: WeaponId, share: number) => Math.min(startingReserve(id), Math.max(1, Math.round(Math.max(5, WEAPON_STATS[id].magazine) * share)));

/** Hand grenades he sets out with. */
export const grenades = (plan: Supplies = 'full') => (plan === 'full' ? 3 : 1);
/** The most spare rounds he carries for it. */
export const carries = (id: WeaponId, plan: Supplies = 'full') => (plan === 'full' ? startingReserve(id) : some(id, PLAN[plan].most));
/** Spare rounds that lie beside a gun one finds, or that one begins with. */
export const comesWith = (id: WeaponId, plan: Supplies = 'full') => (plan === 'full' ? startingReserve(id) : some(id, PLAN[plan].found));
/**
 * What somebody gets who has nothing left, in magazines: from a fallen man he walks over or sees fall, out of a friend's bag, in his own last pocket.
 * Half a magazine lasted four seconds. With this he fights for about ten and then has to have moved on.
 */
export const handful = (id: WeaponId, plan: Supplies = 'full') => some(id, plan === 'lean' ? 0.55 : 0.7);
/** What is in one box, for each of them. Whoever comes to it with nothing finds more. */
export const inBox = (id: WeaponId, plan: Supplies = 'full', empty = false) => (plan === 'full' ? 3 * WEAPON_STATS[id].magazine : some(id, empty ? Math.max(0.8, PLAN[plan].box) : PLAN[plan].box));
