import type { WeaponId } from '../../shared/types.ts';

// Presentation only. Sim recoil, damage, magazine and shot rhythm remain authoritative.
export interface Signature {
  report: string;
  flash: number;
  tint: number;
  smoke: number;
  recovery: number;
  rise: number;
  roll: number;
  push: number;
  eject: number;
  hull: number;
  diameter: number;
  length: number;
  throwSpeed: number;
  impact: number;
}

function feel(report:string, flash:number, tint:number, smoke:number,
              recovery:number, rise:number, roll:number, push:number,
              eject:number, hull:number, diameter:number, length:number, throwSpeed:number, impact:number):Signature {
  return {report,flash,tint,smoke,recovery,rise,roll,push,eject,hull,diameter,length,throwSpeed,impact};
}

const brass=0xd9a24e;
export const SIGNATURES:Record<WeaponId,Signature> = {
  // report, diameter and colour of flash, smoke count, recovery seconds, lift, cant, setback,
  // ejection delay (-1 retains case), case tint, diameter, length, ejection speed, target response
  pistol:          feel('pistol-crack', .24,0xffdc9c,2,.118,2.8,.63,.62,.029,brass,.01,.019,2.6,.77),
  revolver:        feel('cylinder-boom',.46,0xffb658,5,.295,3.15,1.07,.73,-1,brass,.011,.033,.8,1.15),
  pumpShotgun:     feel('pump-thunder', .66,0xffae54,6,.32,1.92,.45,1.26,.287,0xbb2918,.019,.065,2.2,.76),
  doubleBarrel:    feel('break-roar',   .79,0xffc977,8,.39,2.11,-.74,1.22,-1,0xbb5218,.019,.069,1.2,.9),
  autoShotgun:     feel('auto-bark',    .54,0xffdc86,4,.184,1.58,-.42,1.28,.054,0x346b4d,.019,.068,3.4,.68),
  huntingRifle:    feel('hunting-clap', .39,0xfff3d0,2,.29,1.43,.58,1.43,.372,brass,.012,.063,1.3,1.32),
  leverAction:     feel('lever-snap',   .37,0xffb965,4,.21,2,-.71,1.07,.167,0xd98e3d,.012,.051,3.1,1.17),
  carbine:         feel('carbine-pop',  .23,0xffecaf,1,.087,1.77,.53,.92,.031,brass,.01,.045,4.2,.89),
  battleRifle:     feel('battle-crack', .45,0xffd084,3,.147,1.61,-.64,1.31,.047,0xa88950,.012,.051,3.7,1.19),
  fiftyCal:        feel('brake-blast',  .89,0xffe5bc,7,.525,1.26,.34,1.54,.424,brass,.021,.099,1.57,1.85),
  beltFed:         feel('belt-rattle',  .34,0xffbe58,2,.104,1.46,.91,1.21,.038,0xb1935e,.012,.051,3.9,.94),
  grenadeLauncher: feel('launcher-thump',.27,0xff974a,7,.37,1.38,-.4,1.01,-1,0xb59456,.041,.046,.81,1.42),
  grenade:         feel('grenade-spoon',0,0,0,.33,0,0,0,-1,0,0,0,0,1.2),
  dynamite:        feel('fuse-hiss',0,0,0,.46,0,0,0,-1,0,0,0,0,1.45),
  propane:         feel('tank-heave',0,0,0,.71,0,0,0,-1,0,0,0,0,1.65),
  firework:        feel('rocket-whistle',.13,0xff8940,4,.16,0,0,0,-1,0,0,0,0,.63),
  crossbow:        feel('string-slap',0,0,0,.154,-1.07,.43,-.8,-1,0,0,0,0,.93),
  knife:           feel('knife-slice',0,0,0,.19,0,0,0,-1,0,0,0,0,.58),
  poleaxe:         feel('axe-sweep',0,0,0,.61,0,0,0,-1,0,0,0,0,1.56),
};
