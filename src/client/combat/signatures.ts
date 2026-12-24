import type { WeaponId } from '../../shared/types.ts';

// Presentation only. Sim recoil, damage, magazine and shot rhythm remain authoritative.
export interface Signature {
  report: string;
  /** Muzzle flash across, metres. `flame` is how far it reaches down range as a share of that, `jets` how many burst out sideways. */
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
/** Ejection delay (-1 keeps the case), colour, diameter, length, speed. */
type Case = [eject: number, hull: number, diameter: number, length: number, throwSpeed: number];
const none: Case = [-1, 0, 0, 0, 0], quiet: Gun = [0, 0, 0, 0, 0], still = [0, 0, 0, .2] as const;

function feel(report: string, [flash, flame, jets, tint, smoke]: Gun, [recovery, rise, roll, push]: Hands, view: Signature['view'],
              [eject, hull, diameter, length, throwSpeed]: Case, impact: number): Signature {
  return { report, flash, flame, jets, tint, smoke, recovery, rise, roll, push, view, eject, hull, diameter, length, throwSpeed, impact };
}

const brass = 0xf0b95a;
export const SIGNATURES: Record<WeaponId, Signature> = {
  // Snaps up in the wrists and is back before the next squeeze.
  pistol:          feel('pistol-crack',   [.5, .8, 0, 0xffe6bf, 2],     [.14, .15, .05, .034],  [.018, .006, .004, .11],  [0, brass, .01, .019, 2.6], .77),
  // Rolls right over the hand, fire out of the cylinder gap.
  revolver:        feel('cylinder-boom',  [.95, .75, 2, 0xffc987, 4],   [.36, .34, .1, .05],    [.036, .019, .012, .26],  [-1, brass, .011, .033, .8], 1.15),
  // A shove, then the hand goes to work.
  pumpShotgun:     feel('pump-thunder',   [1.15, 1.05, 0, 0xffc27d, 5], [.36, .15, .04, .095],  [.075, .023, .012, .3],   [.287, 0xd4301d, .019, .065, 2.2], .76),
  // The biggest kick you can hold with bare arms.
  doubleBarrel:    feel('break-roar',     [1.4, 1.1, 0, 0xffcf8c, 6],   [.44, .21, -.075, .115],[.1, .032, -.018, .38],   [-1, 0xd46a1d, .019, .069, 1.2], .9),
  // Drives forward, a piston rather than a slap.
  autoShotgun:     feel('auto-bark',      [1, .9, 0, 0xffdc9e, 3],      [.19, .085, -.035, .075],[.052, .012, -.008, .17], [0, 0x3f8a5c, .019, .068, 3.4], .68),
  // One hard, clean blow with a long way back.
  huntingRifle:    feel('hunting-clap',   [.62, 1.3, 0, 0xfff3d8, 2],    [.36, .125, .045, .1],  [.066, .021, .009, .32],  [.372, brass, .012, .063, 1.3], 1.32),
  leverAction:     feel('lever-snap',     [.82, .9, 0, 0xffc98a, 4],    [.27, .125, -.05, .072],[.045, .015, -.01, .24],  [.167, 0xf0ab4c, .012, .051, 3.1], 1.17),
  // Buzzes in the shoulder. The picture hardly moves.
  carbine:         feel('carbine-pop',    [.48, .8, 0, 0xfff0c8, 1],    [.09, .03, .02, .03],   [.016, .0035, .003, .08], [0, brass, .01, .045, 4.2], .89),
  battleRifle:     feel('battle-crack',   [.7, .8, 2, 0xffdba0, 2],    [.155, .06, -.03, .055],[.032, .008, -.006, .14], [0, 0xd0a95c, .012, .051, 3.7], 1.19),
  // The brake throws fire to both sides and the whole body goes back.
  fiftyCal:        feel('brake-blast',    [1.3, .85, 2, 0xffedcf, 7],    [.62, .13, .03, .165],  [.15, .042, .014, .52],   [.424, brass, .021, .099, 1.57], 1.85),
  // Climbs into a steady hammering, twisting left and right.
  beltFed:         feel('belt-rattle',    [.78, .7, 0, 0xffce85, 1],    [.085, .028, .035, .036],[.022, .004, .006, .085],[0, 0xd8b168, .012, .051, 3.9], .94),
  grenadeLauncher: feel('launcher-thump', [.55, .6, 0, 0xffa866, 5],    [.42, .17, -.05, .085], [.055, .02, -.009, .34],  [-1, 0xd8b168, .041, .046, .81], 1.42),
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
export type Moment = 'magazine' | 'dry' | 'draw' | 'wall' | 'case' | 'steel' | 'flesh' | 'shield' | 'open' | 'insert' | 'chamber' | 'cycle';
export type MomentListener = (moment: Moment, position: readonly [number, number, number], strength: number, weapon?: WeaponId) => void;

/**
 * How far a kick is out `t` seconds after the shot, 0 to 1. Full at the very first frame, then a quick return that swings a little
 * past the middle. The same curve for hands and camera, at each one's own speed.
 */
export function kickCurve(t: number, settle: number): number {
  const x = t / settle;
  return x >= 1.6 ? 0 : Math.exp(-3.1 * x) * Math.cos(Math.min(2.6, x * 2.5)) * (1 - x / 1.6);
}
