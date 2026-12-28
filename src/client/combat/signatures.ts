import type { WeaponId } from '../../shared/types.ts';

// Presentation only. Sim recoil, damage, magazine and shot rhythm remain authoritative.
export interface Signature {
  report: string;
  /** How hard the muzzle blows: light, smoke, dust from the ground. The fire is half as many metres across, `flame` is how far it reaches down range as a share of that, `jets` how many burst out sideways. */
  flash: number; flame: number; jets: number;
  tint: number;
  smoke: number;
  /** The gun in the hands: seconds to come back, radians the muzzle climbs, radians it twists, metres it is driven back. */
  recovery: number; rise: number; roll: number; push: number;
  /** The camera: metres back, radians up, radians of roll, seconds to settle. */
  view: readonly [back: number, climb: number, roll: number, settle: number];
  eject: number;
  hull: number;
  diameter: number;
  length: number;
  throwSpeed: number;
  impact: number;
}

type Gun = [flash: number, flame: number, jets: number, tint: number, smoke: number];
type Hands = [recovery: number, rise: number, roll: number, push: number];
/** Ejection delay (-1 keeps the case), colour, diameter and length in metres as measured on the real one (7.62 x 51, 5.56 x 45, 9 x 19, 12/70, .30-30, .30-06, .50), speed. */
type Case = [eject: number, hull: number, diameter: number, length: number, throwSpeed: number];
const none: Case = [-1, 0, 0, 0, 0], quiet: Gun = [0, 0, 0, 0, 0], still = [0, 0, 0, .2] as const;

function feel(report: string, [flash, flame, jets, tint, smoke]: Gun, [recovery, rise, roll, push]: Hands, view: Signature['view'],
              [eject, hull, diameter, length, throwSpeed]: Case, impact: number): Signature {
  return { report, flash, flame, jets, tint, smoke, recovery, rise, roll, push, view, eject, hull, diameter, length, throwSpeed, impact };
}

/** Fired brass: dull and brownish. Brighter or yellower, it was the most colourful thing in a dark street: the picture's own colours make it yellower still. */
const brass = 0x857660;
export const SIGNATURES: Record<WeaponId, Signature> = {
  // Snaps up in the wrists and is back before the next squeeze.
  pistol:          feel('pistol-crack',   [.5, .8, 0, 0xffe6bf, 2],     [.3, .5, .05, .03],  [.018, .008, .004, .11],  [0, brass, .01, .019, 2.6], .77),
  // Rolls right over the hand, fire out of the cylinder gap.
  revolver:        feel('cylinder-boom',  [.95, .75, 2, 0xffc987, 4],   [.44, .66, .1, .045],    [.04, .05, .014, .26],  [-1, brass, .011, .033, .8], 1.15),
  // A shove, then the hand goes to work.
  pumpShotgun:     feel('pump-thunder',   [1.15, 1.05, 0, 0xffc27d, 5], [.64, .245, .05, .1],  [.085, .06, .014, .44],   [.287, 0xd4301d, .0205, .07, 2.2], .76),
  // The biggest kick you can hold with bare arms.
  doubleBarrel:    feel('break-roar',     [1.4, 1.1, 0, 0xffcf8c, 6],   [.66, .54, -.085, .12],[.11, .078, -.02, .25],   [-1, 0xd46a1d, .0205, .07, 1.2], .9),
  // Drives forward, a piston rather than a slap.
  autoShotgun:     feel('auto-bark',      [1, .9, 0, 0xffdc9e, 3],      [.24, .17, -.04, .078],[.055, .02, -.009, .17], [0, 0x3f8a5c, .0205, .07, 3.4], .68),
  // One hard, clean blow with a long way back.
  huntingRifle:    feel('hunting-clap',   [.62, 1.3, 0, 0xfff3d8, 2],    [.6, .28, .045, .1],  [.072, .042, .01, .5],  [.372, brass, .012, .063, 1.3], 1.32),
  leverAction:     feel('lever-snap',     [.82, .9, 0, 0xffc98a, 4],    [.36, .27, -.05, .075],[.05, .026, -.01, .28],  [.167, brass, .011, .052, 3.1], 1.17),
  // Buzzes in the shoulder. The picture hardly moves.
  carbine:         feel('carbine-pop',    [.48, .8, 0, 0xfff0c8, 1],    [.1, .036, .02, .032],   [.016, .004, .003, .08], [0, brass, .01, .045, 4.2], .89),
  battleRifle:     feel('battle-crack',   [.7, .8, 2, 0xffdba0, 2],    [.18, .085, -.03, .058],[.034, .01, -.006, .14], [0, brass, .012, .051, 3.7], 1.19),
  // The brake throws fire to both sides and the whole body goes back.
  fiftyCal:        feel('brake-blast',    [1.3, .85, 2, 0xffedcf, 7],    [.72, .26, .035, .17],  [.16, .085, .016, .66],   [.424, brass, .021, .099, 1.57], 1.85),
  // Climbs into a steady hammering, twisting left and right.
  beltFed:         feel('belt-rattle',    [.78, .7, 0, 0xffce85, 1],    [.09, .032, .035, .038],[.022, .0045, .006, .085],[0, brass, .012, .051, 3.9], .94),
  grenadeLauncher: feel('launcher-thump', [.55, .6, 0, 0xffa866, 5],    [.6, .38, -.05, .09], [.06, .04, -.01, .42],  [-1, brass, .041, .046, .81], 1.42),
  grenade:         feel('grenade-spoon',  quiet, [.33, 0, 0, 0], still, none, 1.2),
  dynamite:        feel('fuse-hiss',      quiet, [.46, 0, 0, 0], still, none, 1.45),
  propane:         feel('tank-heave',     quiet, [.71, 0, 0, 0], still, none, 1.65),
  firework:        feel('rocket-whistle', [.3, .6, 0, 0xffa060, 4], [.2, .03, 0, .02], [.012, .004, 0, .16], none, .63),
  crossbow:        feel('string-slap',    quiet, [.16, -.012, .005, -.012], [.01, -.004, .002, .14], none, .93),
  knife:           feel('knife-slice',    quiet, [.19, 0, 0, 0], still, none, .58),
  poleaxe:         feel('axe-sweep',      quiet, [.61, 0, 0, 0], still, none, 1.56),
};

/** Things that make a sound at an exact frame and have no event of their own. */
/** `wall`: a wall cracks or loses its skin, strength 0.33, 0.67 or 1. It has no weapon. */
/** `magazine`: an empty one hits the ground, strength 0 to 1. `dry`: the trigger of an empty gun. `draw`: a gun comes up into the hands. */
export type Moment = 'magazine' | 'dry' | 'draw' | 'wall' | 'case' | 'steel' | 'flesh' | 'shield' | 'open' | 'insert' | 'chamber' | 'cycle'
  /** A man in the thick of the dust. `strength` is his `look`, which says whose man he is. */
  | 'cough' | 'lost';
export type MomentListener = (moment: Moment, position: readonly [number, number, number], strength: number, weapon?: WeaponId) => void;

/**
 * How far the muzzle and the view are up `t` seconds after the shot, 0 to 1. A third of it is there in the very first picture. The rest
 * climbs while the shoulder gives, a fifth of the way through, and then it comes back and swings a little past the middle.
 * With light guns that is one picture; with a 12 bore a tenth of a second. Measured in The Last of Us Part II, see README.
 */
export function kickCurve(t: number, settle: number): number {
  const x = t / settle, top = 0.22;
  if (x >= 1.6) return 0;
  if (x < top) return 0.3 + 0.7 * Math.sin((x / top) * Math.PI / 2);
  const u = ((x - top) * 1.6) / (1.6 - top);
  return Math.exp(-2 * u) * Math.cos(Math.min(2.6, u * 2.3)) * (1 - u / 1.6);
}

/** How far the gun is driven back. All of it in the first picture: that is the blow. */
export function shoveCurve(t: number, settle: number): number {
  const x = t / settle;
  return x >= 1.6 ? 0 : Math.exp(-3.1 * x) * Math.cos(Math.min(2.6, x * 2.5)) * (1 - x / 1.6);
}
