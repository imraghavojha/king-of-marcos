/**
 * The switch for single trunks. A trunk in this list is drawn but has NO BODY in that mission, for nobody: the scripted way of a vehicle still leads through it. Take the
 * line out when the way is bent, and the trunk is solid again for everybody. The number is the row in trunks.bin; `owner` is who bends the way.
 * EMPTY BY SUNDAY 27 DECEMBER, 09:00 (lead). Every contact report prints what is left.
 */
export interface Ghost { trunk: number; mission: string; owner: string; what: string }
export const GHOSTS: readonly Ghost[] = [
];
export const ghostsOf = (mission: string) => GHOSTS.filter((g) => g.mission === mission).map((g) => g.trunk);
