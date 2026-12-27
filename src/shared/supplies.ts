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
/** What a friend can spare for somebody who has nothing left: enough to get away with, not to go on as before. */
export const handful = (id: WeaponId, plan: Supplies = 'full') => (plan === 'full' ? undefined : some(id, 0.5));
/** What is in one box, for each of them. */
export const inBox = (id: WeaponId, plan: Supplies = 'full') => (plan === 'full' ? 3 * WEAPON_STATS[id].magazine : some(id, PLAN[plan].box));
