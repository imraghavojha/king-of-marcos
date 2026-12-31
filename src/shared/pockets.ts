import type { WeaponId, Snapshot, PlayerState } from './types.ts';
import type { Junk } from './toss.ts';

/** One thing at each occupied loop. A brick covers its neighbour on the right. */
export type Find = Junk | 'dressing' | 'repair' | WeaponId;
export interface Pack {
  loops: [Find | null, Find | null, Find | null];
  slot: number;
  opened?: number;
  tending?: number;
  offering?: number;
  moved?: number;
}
// Six ticks to choose a loop. Treatment still takes two seconds.
export const OPEN = 6, TEND = 60;
export const freshPack = (): Pack => ({ loops: [null, null, null], slot: 0 });
export const bundle = (gun: WeaponId) => gun === 'crossbow' ? 1 : 2;
export const anchor = (bag: Pack, slot: number) => slot && bag.loops[slot - 1] === 'brick' ? slot - 1 : slot;
export const fits = (bag: Pack, slot: number, item: Find) =>
  slot >= 0 && slot < 3 && slot === anchor(bag, slot) && !bag.loops[slot] &&
  (item !== 'brick' || (slot < 2 && !bag.loops[slot + 1]));
export function turn(bag: Pack, by: number) {
  const was = bag.slot;
  do bag.slot = (bag.slot + by + 3) % 3;
  while (anchor(bag, bag.slot) !== bag.slot && bag.slot !== was);
}
export const packed = (bag: Pack | undefined, id: WeaponId) => bag ? bag.loops.reduce((n, item) => n + (item === id ? bundle(id) : 0), 0) : 0;

/** Garments that cover the shoulder straps also prevent taking off the bag. */
export function wearingPack(mission: string, p: PlayerState, now: Pick<Snapshot,'told'>) {
  if (p.unarmed || !(parseInt(mission, 10) >= 2)) return false;
  const when = (id: string) => now.told?.find(event => event.id === id)?.at ?? -1;
  if (mission === '05-still-water') return when('coat/taken/' + p.id) <= when('coat/off/' + p.id);
  if (mission === '07-high-water') return when('life/vest/on/' + p.id) < 0;
  if (mission === '08-command-performance') return when('part/coats') < 0;
  return true;
}
