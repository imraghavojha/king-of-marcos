import { UNITS } from '../shared/constants.ts';
import { lookOf, protection } from '../shared/look.ts';
import type { Game } from './index.ts';
import { unit as U } from './state.ts';

// What a man visibly wears decides what a shot meets. Worked out once, when he is admitted, and kept in one
// byte: two bits each for torso, head, arms and legs. Cloth stops no bullet and counts as nothing.

export const NONE = 0,
  MAIL = 1,
  /** Small plates riveted inside cloth. From a distance it looks like cloth, so a square hit from a pistol goes through. */
  COAT = 2,
  PLATE = 3;
const SHIFT = { torso: 0, head: 2, arm: 4, leg: 6 } as const;
/** What a shot needs to go through, straight on. A pistol has 0.62, a revolver 1.4, a carbine 1.85, a shotgun pellet 1.08. */
const BODY = [0, 0.48, 0.55, 1.25],
  // Thinner, and full of joints. A pistol gets through when it hits squarely.
  LIMB = [0, 0.2, 0.5, 0.5];
/** Where the breastplate ends and only the skirt of mail hangs below it, above the feet. */
const WAIST = 0.92;

export function dress(g: Game, i: number) {
  const a = g.s.army,
    b = a.view,
    u = b.unit[i];
  // The commanders keep the strength their fights are built on.
  if (u === U.boss) a.armour[i] = PLATE | (PLATE << SHIFT.head);
  else if (u === U.dog || b.engine[i]) a.armour[i] = 0;
  else {
    const look = lookOf(UNITS[u], b.look[i]),
      worn = (part: 'head' | 'torso' | 'arm' | 'leg') => {
        const p = protection(look, part);
        return p === 'plate' ? PLATE : p === 'mail' ? MAIL : NONE;
      };
    a.armour[i] =
      (look.body === 'coatOfPlates' ? COAT : worn('torso')) | (worn('head') << SHIFT.head) | (worn('arm') << SHIFT.arm) | (worn('leg') << SHIFT.leg);
  }
  // A blow on the head dazes a man in a steel hat for half as long.
  if (((a.armour[i] >> SHIFT.head) & 3) === PLATE) b.flags[i] |= 2;
  else b.flags[i] &= ~2;
}

/** What he wears where the shot lands, `h` metres above his feet. */
export function wears(armour: number, part: keyof typeof SHIFT, h: number) {
  const kind = (armour >> SHIFT[part]) & 3;
  return part === 'torso' && h < WAIST ? (kind === PLATE ? MAIL : kind === COAT ? NONE : kind) : kind;
}
export const strength = (kind: number, part: keyof typeof SHIFT) => (part === 'arm' || part === 'leg' ? LIMB : BODY)[kind];
